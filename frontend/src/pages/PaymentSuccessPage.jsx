import React, { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  LayoutDashboard,
  PlayCircle,
  Mail,
  Sparkles,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function PaymentSuccessPage() {
  const location = useLocation();
  const toast = useToast();
  const pageRef = useRef(null);
  const orderResult = location.state?.orderResult;

  useGsapReveal(pageRef, []);

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success(`Access code "${code}" copied!`);
  };

  return (
    <div ref={pageRef} className="hero-mesh-bg bg-editorial-grid min-h-[82vh] flex items-center">
      <SEOHead title="Enrollment Confirmed & Payment Successful" />

      <section className="py-14 sm:py-20 w-full">
        <div className="container-custom max-w-2xl">
          <SpotlightCard data-gsap="fade-up" className="p-7 sm:p-11 text-center">
            <div className="w-18 h-18 p-4 rounded-3xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/30 w-fit">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5" /> Payment Verified & Course Activated
            </span>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-dark mt-3.5 mb-2 tracking-tight">
              Welcome Aboard! Your Enrollment is Live
            </h1>
            <p className="text-sm sm:text-base text-slate-500 max-w-lg mx-auto leading-relaxed">
              Your order confirmation and unique course access code(s) have been generated and sent to your registered email address.
            </p>

            {orderResult ? (
              <div className="mt-8 text-left space-y-5">
                <div className="p-5 rounded-2xl bg-surface border border-slate-200/80 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Order ID:</span>
                    <span className="font-mono font-extrabold text-primary">
                      {orderResult.orderNumber}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Amount Paid:</span>
                    <span className="font-extrabold text-dark">
                      {formatCurrency(orderResult.finalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Status:</span>
                    <span className="font-extrabold text-emerald-600 uppercase">
                      Paid & Verified
                    </span>
                  </div>
                </div>

                {Array.isArray(orderResult.accessCodes) && orderResult.accessCodes.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-heading font-bold text-sm text-dark flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-primary" /> Your Unique Course Access Code(s)
                    </h3>
                    {orderResult.accessCodes.map((ac) => (
                      <div
                        key={ac.code}
                        className="p-4 sm:p-5 rounded-2xl border-2 border-dashed border-primary/35 bg-gradient-to-r from-primary/[0.06] to-accent/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-600">
                            {ac.courseTitle || 'Enrolled Course'}
                          </p>
                          <p className="font-mono text-lg font-extrabold text-primary tracking-wider mt-0.5">
                            {ac.code}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Status: Active & Linked •{' '}
                            {ac.expiresAt
                              ? `Valid until ${formatDate(ac.expiresAt)}`
                              : 'Lifetime Validity'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyCode(ac.code)}
                            className="px-3.5 py-2 rounded-xl bg-white border border-primary/30 text-primary text-xs font-bold flex items-center gap-1.5 hover:bg-primary/10 transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" /> Copy
                          </button>
                          {ac.courseSlug && (
                            <Link
                              to={`/learn/${ac.courseSlug}`}
                              className="btn-primary py-2 px-4 text-xs"
                            >
                              <PlayCircle className="w-3.5 h-3.5" />
                              <span>Start</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 text-indigo-900 text-xs flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-primary shrink-0" />
                  <span>
                    You can also view your access codes and tax invoices anytime inside your Student Dashboard.
                  </span>
                </div>
              </div>
            ) : null}

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link to="/dashboard" className="btn-primary w-full sm:w-auto">
                <LayoutDashboard className="w-4 h-4" />
                <span>Go to Student Dashboard</span>
              </Link>
              <Link to="/dashboard/orders" className="btn-outline w-full sm:w-auto">
                <span>View My Orders & Invoice</span>
              </Link>
            </div>
          </SpotlightCard>
        </div>
      </section>
    </div>
  );
}
