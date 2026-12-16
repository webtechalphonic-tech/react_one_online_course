import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building2,
  Lock,
  Tag,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

const checkoutSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email address is required'),
  phone: z.string().min(8, 'Valid phone number is required'),
  city: z.string().optional(),
  state: z.string().optional(),
  paymentMethod: z.enum(['razorpay', 'upi', 'debit_card', 'credit_card', 'net_banking']),
});

export default function CheckoutPage() {
  const { items, appliedCoupon, totals, validateCoupon, removeCoupon, clearCart } = useCart();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const { settings } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const pageRef = useRef(null);

  const [couponCode, setCouponCode] = useState('');
  const [processing, setProcessing] = useState(false);
  const [simulatedOrder, setSimulatedOrder] = useState(null);

  const currency = settings?.currencySymbol || '₹';

  useGsapReveal(pageRef, [items.length]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      city: user?.city || '',
      state: user?.state || '',
      paymentMethod: 'razorpay',
    },
  });

  const selectedMethod = watch('paymentMethod');

  useEffect(() => {
    if (user) {
      setValue('name', user.name || '');
      setValue('email', user.email || '');
      if (user.phone) setValue('phone', user.phone);
    }
  }, [user, setValue]);

  if (items.length === 0 && !simulatedOrder) {
    return (
      <div className="container-custom py-24 text-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-dark mb-2">
          No Courses in Checkout
        </h1>
        <p className="text-slate-500 text-sm mb-6">
          Add a course to your cart before proceeding to checkout.
        </p>
        <Link to="/courses" className="btn-primary">
          <span>Browse Courses</span>
        </Link>
      </div>
    );
  }

  const verifyPaymentOnBackend = async (verifyPayload) => {
    try {
      const { data } = await api.post('/payments/verify', verifyPayload);
      const result = data.data;
      if (result.token && !localStorage.getItem('edupro_token')) {
        localStorage.setItem('edupro_token', result.token);
      }
      await refreshUser();
      await clearCart();
      setSimulatedOrder(null);
      navigate('/payment-success', { state: { orderResult: result }, replace: true });
    } catch (err) {
      setSimulatedOrder(null);
      toast.error(err.friendlyMessage || 'Payment verification failed');
      navigate('/payment-failed', {
        state: { reason: err.friendlyMessage || 'Payment signature verification failed.' },
      });
    } finally {
      setProcessing(false);
    }
  };

  const onSubmit = async (billingValues) => {
    if (!isAuthenticated) {
      toast.info('Please log in or create a student account to complete enrollment.');
      navigate('/login?redirect=/checkout');
      return;
    }

    setProcessing(true);
    try {
      const payload = {
        courseIds: items.map((i) => i._id),
        couponCode: appliedCoupon?.code || undefined,
        billingDetails: {
          name: billingValues.name,
          email: billingValues.email,
          phone: billingValues.phone,
          city: billingValues.city,
          state: billingValues.state,
        },
        paymentMethod: billingValues.paymentMethod,
      };

      const { data } = await api.post('/payments/create-order', payload);
      const orderInit = data.data;

      if (orderInit.isFreeCompleted) {
        await refreshUser();
        await clearCart();
        navigate('/payment-success', { state: { orderResult: orderInit }, replace: true });
        return;
      }

      if (orderInit.mode === 'razorpay_live' && window.Razorpay && orderInit.razorpayKeyId) {
        const options = {
          key: orderInit.razorpayKeyId,
          amount: orderInit.amountInPaise,
          currency: orderInit.currency || 'INR',
          name: settings?.websiteName || 'EduPro Academy',
          description: `Enrollment for ${items.length} course(s)`,
          order_id: orderInit.razorpayOrderId,
          prefill: {
            name: billingValues.name,
            email: billingValues.email,
            contact: billingValues.phone,
          },
          theme: {
            color: settings?.theme?.primaryColor || '#6336C7',
          },
          handler: async function (response) {
            await verifyPaymentOnBackend({
              orderDbId: orderInit.orderDbId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
          },
          modal: {
            ondismiss: function () {
              setProcessing(false);
              toast.info('Payment window closed. Your cart is saved.');
            },
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          setProcessing(false);
          navigate('/payment-failed', {
            state: { reason: resp.error?.description || 'Transaction declined by bank.' },
          });
        });
        rzp.open();
      } else {
        setSimulatedOrder({
          ...orderInit,
          billing: billingValues,
        });
      }
    } catch (err) {
      setProcessing(false);
      toast.error(err.friendlyMessage || 'Could not initialize payment order');
    }
  };

  const paymentMethods = [
    {
      id: 'razorpay',
      label: 'Razorpay Smart Checkout',
      desc: 'All UPI, Cards, Wallets & EMI',
      icon: ShieldCheck,
    },
    {
      id: 'upi',
      label: 'UPI Instant Pay',
      desc: 'Google Pay, PhonePe, Paytm, BHIM',
      icon: Smartphone,
    },
    {
      id: 'credit_card',
      label: 'Credit Card',
      desc: 'Visa, Mastercard, RuPay, Amex',
      icon: CreditCard,
    },
    {
      id: 'debit_card',
      label: 'Debit Card',
      desc: 'All major Indian & international banks',
      icon: CreditCard,
    },
    {
      id: 'net_banking',
      label: 'Net Banking',
      desc: 'HDFC, ICICI, SBI, Axis & 50+ banks',
      icon: Building2,
    },
  ];

  return (
    <div ref={pageRef}>
      <SEOHead title="Secure Course Checkout" />

      <PageHero
        eyebrow="Step 2 of 2 • Encrypted Enrollment"
        title="Secure Checkout"
        subtitle="Instant course activation and unique access code delivery immediately after payment verification."
        breadcrumbs={[{ label: 'Cart', to: '/cart' }, { label: 'Checkout' }]}
        rightSlot={
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold shadow-sm">
            <Lock className="w-4 h-4" /> 256-Bit SSL Encrypted
          </div>
        }
      />

      <section className="py-10 sm:py-14">
        <div className="container-custom">
          {!isAuthenticated && (
            <div
              data-gsap="fade-up"
              className="mb-8 p-5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    Student Account Required for Enrollment
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Sign in or create your account in 20 seconds so your courses and access codes are linked directly to your dashboard.
                  </p>
                </div>
              </div>
              <div className="flex gap-2.5 shrink-0">
                <Link
                  to="/login?redirect=/checkout"
                  className="px-4 py-2 rounded-xl bg-white border border-amber-300 text-xs font-bold text-amber-900 hover:bg-amber-100/50 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register?redirect=/checkout"
                  className="btn-primary py-2 px-4 text-xs"
                >
                  <span>Register</span>
                </Link>
              </div>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            {/* Left Column: Billing Details & Payment Method */}
            <div className="lg:col-span-7 space-y-6">
              <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
                <h2 className="font-heading font-extrabold text-lg text-dark mb-5">
                  1. Student & Billing Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="label-premium">Full Name *</label>
                    <input
                      type="text"
                      {...register('name')}
                      className="input-premium"
                      placeholder="Aarav Sharma"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-premium">Email Address (for Access Code) *</label>
                    <input
                      type="email"
                      {...register('email')}
                      className="input-premium"
                      placeholder="aarav@example.com"
                    />
                    {errors.email && (
                      <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-premium">Phone Number *</label>
                    <input
                      type="tel"
                      {...register('phone')}
                      className="input-premium"
                      placeholder="+91 98765 43210"
                    />
                    {errors.phone && (
                      <p className="text-xs text-red-500 mt-1">{errors.phone.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-premium">City (Optional)</label>
                    <input
                      type="text"
                      {...register('city')}
                      className="input-premium"
                      placeholder="Bengaluru"
                    />
                  </div>
                  <div>
                    <label className="label-premium">State (Optional)</label>
                    <input
                      type="text"
                      {...register('state')}
                      className="input-premium"
                      placeholder="Karnataka"
                    />
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
                <h2 className="font-heading font-extrabold text-lg text-dark mb-5">
                  2. Select Payment Method
                </h2>
                <div className="space-y-3">
                  {paymentMethods.map((pm) => {
                    const Icon = pm.icon;
                    const active = selectedMethod === pm.id;
                    return (
                      <label
                        key={pm.id}
                        className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all duration-200 ${
                          active
                            ? 'border-primary bg-primary/[0.05] ring-2 ring-primary/15 shadow-sm'
                            : 'border-slate-200 hover:border-primary/40'
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <input
                            type="radio"
                            value={pm.id}
                            {...register('paymentMethod')}
                            className="accent-primary w-4 h-4"
                          />
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                              active
                                ? 'bg-primary text-white shadow-sm'
                                : 'bg-slate-100 text-primary'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-dark">{pm.label}</p>
                            <p className="text-xs text-slate-500">{pm.desc}</p>
                          </div>
                        </div>
                        {active && <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />}
                      </label>
                    );
                  })}
                </div>
              </SpotlightCard>
            </div>

            {/* Right Column: Order Summary */}
            <SpotlightCard
              data-gsap="fade-up"
              className="lg:col-span-5 p-6 sm:p-8 sticky top-24 space-y-5"
            >
              <h2 className="font-heading font-extrabold text-lg text-dark">Order Summary</h2>

              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item._id} className="py-3 flex items-center gap-3">
                    <img
                      src={
                        resolveMediaUrl(item.thumbnail) ||
                        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=200&q=75'
                      }
                      alt={item.title}
                      className="w-14 h-11 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-dark truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-400">
                        Orig: {formatCurrency(item.originalPrice, currency)}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-dark shrink-0">
                      {formatCurrency(item.sellingPrice, currency)}
                    </span>
                  </div>
                ))}
              </div>

              {appliedCoupon ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                  <span className="font-extrabold text-emerald-800 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> Coupon {appliedCoupon.code} (-
                    {formatCurrency(totals.couponDiscount, currency)})
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="text-red-600 font-bold hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Have a coupon code?"
                    className="input-premium py-2.5 text-xs font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => validateCoupon(couponCode)}
                    className="btn-secondary py-2.5 px-4 text-xs shrink-0"
                  >
                    Apply
                  </button>
                </div>
              )}

              <div className="space-y-2.5 text-sm pt-3 border-t border-slate-100">
                <div className="flex justify-between text-slate-500">
                  <span>Original Price</span>
                  <span>{formatCurrency(totals.originalSubtotal, currency)}</span>
                </div>
                {totals.courseSavings > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Course Offer Discount</span>
                    <span>- {formatCurrency(totals.courseSavings, currency)}</span>
                  </div>
                )}
                {totals.couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-bold">
                    <span>Applied Coupon ({appliedCoupon?.code})</span>
                    <span>- {formatCurrency(totals.couponDiscount, currency)}</span>
                  </div>
                )}
                {totals.taxAmount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Tax ({totals.taxRate}%)</span>
                    <span>+ {formatCurrency(totals.taxAmount, currency)}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="font-extrabold text-dark text-base">Final Payable Amount</span>
                  <span className="text-2xl font-extrabold text-primary font-heading">
                    {formatCurrency(totals.finalTotal, currency)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="btn-primary w-full py-4 text-sm sm:text-base"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Secure Order...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Pay {formatCurrency(totals.finalTotal, currency)} & Enroll Now</span>
                  </>
                )}
              </button>
            </SpotlightCard>
          </form>
        </div>
      </section>

      {/* Razorpay Sandbox / Test Gateway Modal */}
      {simulatedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100">
            <div className="bg-gradient-to-r from-secondary to-primary p-6 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                  Razorpay Test Mode
                </span>
                <h3 className="font-heading font-bold text-lg mt-1.5">
                  {settings?.websiteName || 'EduPro Academy'}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-indigo-100 block">Payable</span>
                <span className="text-xl font-extrabold">
                  {formatCurrency(simulatedOrder.amount, currency)}
                </span>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Order Reference:</span>
                  <span className="font-mono font-bold text-dark">
                    {simulatedOrder.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Gateway Order ID:</span>
                  <span className="font-mono text-slate-700">{simulatedOrder.razorpayOrderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Student:</span>
                  <span className="font-semibold text-dark">{simulatedOrder.billing?.email}</span>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Live Razorpay keys are not configured yet, so Signed Test Gateway Mode is active. Click below to complete server-side HMAC signature verification, enrollment, and unique Access Code generation.
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    verifyPaymentOnBackend({
                      orderDbId: simulatedOrder.orderDbId,
                      razorpay_order_id: simulatedOrder.razorpayOrderId,
                      razorpay_payment_id: simulatedOrder.testPaymentId,
                      razorpay_signature: simulatedOrder.testSignature,
                    })
                  }
                  className="w-full py-3.5 px-5 rounded-btn bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <CheckCircle2 className="w-4 h-4" /> Complete Test Payment Successfully
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSimulatedOrder(null);
                    setProcessing(false);
                    navigate('/payment-failed', {
                      state: { reason: 'Simulated payment cancellation / bank decline.' },
                    });
                  }}
                  className="w-full py-2.5 rounded-btn border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 transition-colors"
                >
                  Simulate Failed Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
