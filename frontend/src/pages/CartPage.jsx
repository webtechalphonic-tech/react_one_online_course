import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Tag,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  X,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { PageHero, SpotlightCard, MagneticWrap } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, resolveMediaUrl } from '../utils/formatters';

export default function CartPage() {
  const { items, appliedCoupon, totals, removeFromCart, validateCoupon, removeCoupon } =
    useCart();
  const { settings } = useTheme();
  const navigate = useNavigate();
  const pageRef = useRef(null);

  const [couponInput, setCouponInput] = useState('');
  const [validating, setValidating] = useState(false);

  const currency = settings?.currencySymbol || '₹';

  useGsapReveal(pageRef, [items.length]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setValidating(true);
    try {
      const res = await validateCoupon(couponInput);
      if (res) setCouponInput('');
    } finally {
      setValidating(false);
    }
  };

  return (
    <div ref={pageRef}>
      <SEOHead title="Your Shopping Cart" />

      <PageHero
        eyebrow="Step 1 of 2 • Enrollment Bag"
        title="Your Learning Cart"
        subtitle="Review your selected courses and apply any eligible promotional coupon before secure checkout."
        breadcrumbs={[{ label: 'Cart' }]}
      />

      <section className="py-10 sm:py-16">
        <div className="container-custom">
          {items.length === 0 ? (
            <EmptyState
              icon={ShoppingCart}
              title="Your learning cart is empty"
              description="Explore our industry-ready courses and add a program to begin your enrollment."
              action={
                <Link to="/courses" className="btn-primary text-sm">
                  <span>Explore Courses</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Cart Items List */}
              <div data-gsap="stagger-parent" className="lg:col-span-8 space-y-4">
                {items.map((item) => (
                  <SpotlightCard
                    key={item._id}
                    data-gsap="stagger-item"
                    className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4 group"
                  >
                    <Link
                      to={`/course/${item.slug}`}
                      className="w-full sm:w-40 h-26 rounded-2xl overflow-hidden bg-slate-100 shrink-0"
                    >
                      <img
                        src={
                          resolveMediaUrl(item.thumbnail) ||
                          'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=75'
                        }
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        {item.category?.name || item.category || 'Course'}
                      </span>
                      <Link
                        to={`/course/${item.slug}`}
                        className="block font-heading font-extrabold text-base sm:text-lg text-dark hover:text-primary transition-colors line-clamp-1"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-1">
                        {item.duration || 'Full Curriculum'} • {item.level || 'All Levels'}
                      </p>
                    </div>

                    <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div className="text-right">
                        <span className="text-lg sm:text-xl font-extrabold text-dark font-heading block">
                          {formatCurrency(item.sellingPrice, currency)}
                        </span>
                        {item.originalPrice > item.sellingPrice && (
                          <span className="text-xs text-slate-400 line-through">
                            {formatCurrency(item.originalPrice, currency)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </SpotlightCard>
                ))}

                <div className="pt-3">
                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:gap-2.5 transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Continue Shopping</span>
                  </Link>
                </div>
              </div>

              {/* Order Summary & Coupon Box */}
              <SpotlightCard
                data-gsap="fade-up"
                className="lg:col-span-4 p-6 sm:p-7 space-y-5 sticky top-24"
              >
                <h2 className="font-heading font-extrabold text-lg text-dark">Order Summary</h2>

                {/* Coupon Input */}
                {appliedCoupon ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5" /> {appliedCoupon.code} Applied
                      </p>
                      <p className="text-[11px] text-emerald-600 mt-0.5 font-medium">
                        Extra savings of {formatCurrency(totals.couponDiscount, currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                      title="Remove coupon"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter Coupon Code"
                      className="input-premium py-2.5 text-xs font-mono uppercase"
                    />
                    <button
                      type="submit"
                      disabled={validating}
                      className="btn-secondary py-2.5 px-4 text-xs shrink-0"
                    >
                      {validating ? '...' : 'Apply'}
                    </button>
                  </form>
                )}

                {/* Totals Breakdown */}
                <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                  <div className="flex justify-between text-slate-500">
                    <span>Original Price ({items.length} items)</span>
                    <span>{formatCurrency(totals.originalSubtotal, currency)}</span>
                  </div>
                  {totals.courseSavings > 0 && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Course Offer Discount</span>
                      <span>- {formatCurrency(totals.courseSavings, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-700 font-semibold">
                    <span>Subtotal</span>
                    <span>{formatCurrency(totals.sellingSubtotal, currency)}</span>
                  </div>
                  {totals.couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>Coupon Discount ({appliedCoupon?.code})</span>
                      <span>- {formatCurrency(totals.couponDiscount, currency)}</span>
                    </div>
                  )}
                  {totals.taxAmount > 0 && (
                    <div className="flex justify-between text-slate-500">
                      <span>GST / Tax ({totals.taxRate}%)</span>
                      <span>+ {formatCurrency(totals.taxAmount, currency)}</span>
                    </div>
                  )}
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                    <span className="font-extrabold text-dark text-base">Final Payable</span>
                    <span className="text-2xl font-extrabold text-primary font-heading">
                      {formatCurrency(totals.finalTotal, currency)}
                    </span>
                  </div>
                </div>

                <MagneticWrap strength={0.14} className="block w-full">
                  <button
                    type="button"
                    onClick={() => navigate('/checkout')}
                    className="btn-primary w-full py-3.5 text-sm sm:text-base"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </MagneticWrap>

                <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  100% Secure Checkout & Instant Access Code
                </p>
              </SpotlightCard>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
