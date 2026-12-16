import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Receipt, Download } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, formatDate } from '../utils/formatters';
import api from '../services/api';

export default function MyOrdersPage() {
  const { settings } = useTheme();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const currency = settings?.currencySymbol || '₹';

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/orders/my-orders');
        if (active) setOrders(data?.data || []);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadInvoice = (order) => {
    const siteName = settings?.websiteName || 'EduPro Academy';
    const itemsRows = (order.items || [])
      .map(
        (it, i) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;">${i + 1}</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:600;">${
            it.title || it.course?.title || 'Online Course'
          }</td>
          <td style="padding:10px;border-bottom:1px solid #e2e8f0;text-align:right;">${currency}${Number(
          it.sellingPrice || it.price || 0
        ).toLocaleString('en-IN')}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice - ${order.orderNumber}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #101828; padding: 40px; max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #6336C7; padding-bottom: 20px; margin-bottom: 24px; }
    .badge { background: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 700; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
    th { background: #f8fafc; text-align: left; padding: 10px; border-bottom: 2px solid #e2e8f0; }
    .totals { margin-top: 24px; width: 300px; margin-left: auto; font-size: 14px; }
    .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
    .grand { font-size: 18px; font-weight: 800; color: #6336C7; border-top: 2px solid #e2e8f0; padding-top: 10px !important; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:20px;text-align:right;">
    <button onclick="window.print()" style="background:#6336C7;color:#fff;border:none;padding:10px 20px;border-radius:8px;cursor:pointer;font-weight:600;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div>
      <h1 style="margin:0;color:#6336C7;font-size:24px;">${siteName}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#64748b;">${settings?.address || 'Bengaluru, India'}<br/>${settings?.contactEmail || 'support@eduproacademy.com'}</p>
    </div>
    <div style="text-align:right;">
      <h2 style="margin:0;font-size:18px;">TAX INVOICE</h2>
      <p style="margin:4px 0;font-size:13px;"><strong>Order ID:</strong> ${order.orderNumber}</p>
      <p style="margin:0 0 8px;font-size:12px;color:#64748b;">Date: ${formatDate(order.createdAt)}</p>
      <span class="badge">${order.paymentStatus}</span>
    </div>
  </div>
  <div style="font-size:13px;margin-bottom:20px;">
    <strong>Billed To:</strong><br/>
    ${order.billingDetails?.name || 'Student'}<br/>
    ${order.billingDetails?.email || ''}<br/>
    ${order.billingDetails?.phone || ''}
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Course Description</th><th style="text-align:right;">Amount</th></tr>
    </thead>
    <tbody>${itemsRows}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal:</span><span>${currency}${Number(order.subtotal || order.finalAmount || 0).toLocaleString('en-IN')}</span></div>
    ${
      order.couponDiscount > 0
        ? `<div style="color:#16a34a;"><span>Coupon (${order.couponCode || 'PROMO'}):</span><span>- ${currency}${Number(order.couponDiscount).toLocaleString('en-IN')}</span></div>`
        : ''
    }
    ${
      order.taxAmount > 0
        ? `<div><span>Tax:</span><span>+ ${currency}${Number(order.taxAmount).toLocaleString('en-IN')}</span></div>`
        : ''
    }
    <div class="grand"><span>Total Paid:</span><span>${currency}${Number(order.finalAmount || 0).toLocaleString('en-IN')}</span></div>
  </div>
  <p style="margin-top:40px;font-size:11px;color:#94a3b8;text-align:center;">This is a computer-generated invoice from ${siteName}.</p>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.write(html);
      win.document.close();
    }
  };

  return (
    <>
      <SEOHead title="My Orders & Invoices" />

      <div className="space-y-6">
        <div className="card-premium p-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-dark">My Orders & Invoices</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            View your complete purchase history, applied coupons, and download printable tax invoices.
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-slate-200 rounded-2xl" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No orders placed yet"
            description="Your purchased courses and downloadable tax receipts will appear here."
            action={
              <Link to="/courses" className="btn-primary text-sm">
                Browse Courses
              </Link>
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block card-premium overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">Order ID</th>
                      <th className="px-5 py-3.5">Courses</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Coupon</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5 text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((order) => (
                      <tr key={order._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-mono font-bold text-primary">
                          {order.orderNumber}
                        </td>
                        <td className="px-5 py-4 font-semibold text-dark max-w-xs">
                          {(order.items || [])
                            .map((i) => i.title || i.course?.title)
                            .filter(Boolean)
                            .join(', ') || 'Course Enrollment'}
                        </td>
                        <td className="px-5 py-4 font-bold text-dark">
                          {formatCurrency(order.finalAmount, currency)}
                        </td>
                        <td className="px-5 py-4">
                          {order.couponCode ? (
                            <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-mono text-xs font-bold">
                              {order.couponCode}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                              order.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-700'
                                : order.paymentStatus === 'refunded'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-500">
                          {formatDate(order.createdAt)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {order.paymentStatus === 'paid' && (
                            <button
                              type="button"
                              onClick={() => handleDownloadInvoice(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-dark hover:border-primary hover:text-primary"
                            >
                              <Download className="w-3.5 h-3.5" /> Invoice
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden space-y-3.5">
              {orders.map((order) => (
                <div key={order._id} className="card-premium p-4 space-y-2.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-primary">{order.orderNumber}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold capitalize">
                      {order.paymentStatus}
                    </span>
                  </div>
                  <p className="font-bold text-dark text-sm">
                    {(order.items || []).map((i) => i.title || i.course?.title).join(', ')}
                  </p>
                  <div className="flex justify-between text-slate-500">
                    <span>Paid: {formatCurrency(order.finalAmount, currency)}</span>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                  {order.paymentStatus === 'paid' && (
                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(order)}
                      className="w-full py-2 rounded-xl border border-slate-200 font-bold text-primary flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Tax Invoice
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
