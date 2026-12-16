import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Tag, Copy, ArrowRight, Calendar, Percent } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { EmptyState } from '../components/SkeletonCard';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, resolveMediaUrl } from '../utils/formatters';
import api from '../services/api';

export default function OffersPage() {
  const [offers, setOffers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  const { addToCart, validateCoupon } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  useGsapReveal(pageRef, [loading, offers.length, coupons.length]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/offers');
        if (active) {
          setOffers(data?.data?.offers || []);
          setCoupons(data?.data?.coupons || []);
        }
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

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    toast.success(`Coupon "${code}" copied to clipboard!`);
  };

  const handleApplyAndBuy = async (cpn) => {
    const targetCourse = cpn.applicableCourses?.[0] || cpn.applicableCourse;
    if (targetCourse && targetCourse._id) {
      const ok = await addToCart(targetCourse, { silent: true });
      if (ok) {
        await validateCoupon(cpn.code, [targetCourse._id]);
        navigate('/checkout');
        return;
      }
    }
    handleCopy(cpn.code);
    navigate('/courses');
  };

  return (
    <div ref={pageRef}>
      <SEOHead
        title="Exclusive Course Offers & Discount Coupons"
        description="Save on industry-ready bootcamps with verified course-specific and sitewide scholarship coupons."
      />

      <PageHero
        dark={true}
        align="center"
        eyebrow="Official Scholarship & Promo Center"
        title="Unlock Special Course Offers & Verified Coupons"
        subtitle="Copy a coupon code below or click Apply & Buy on any course-specific offer to automatically apply your discount at checkout."
        breadcrumbs={[{ label: 'Offers & Coupons' }]}
      />

      <section className="py-12 sm:py-18">
        <div className="container-custom space-y-16">
          {/* Featured Promotional Offer Banners */}
          {offers.length > 0 && (
            <div>
              <div data-gsap="fade-up" className="mb-7">
                <span className="section-eyebrow mb-2.5">Spotlight Deals</span>
                <h2 className="text-xl sm:text-3xl font-extrabold text-dark">
                  Featured Course Promotions
                </h2>
              </div>
              <div
                data-gsap="stagger-parent"
                className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                {offers.map((offer) => (
                  <SpotlightCard
                    key={offer._id}
                    data-gsap="stagger-item"
                    className="overflow-hidden flex flex-col sm:flex-row group"
                  >
                    {offer.bannerImage && (
                      <div className="w-full sm:w-52 h-48 sm:h-auto overflow-hidden shrink-0 bg-slate-100">
                        <img
                          src={resolveMediaUrl(offer.bannerImage)}
                          alt={offer.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      </div>
                    )}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/12 text-emerald-700 text-xs font-extrabold mb-2.5">
                          {offer.discountPercentage
                            ? `Save ${offer.discountPercentage}%`
                            : 'Limited-Time Offer'}
                        </span>
                        <h3 className="font-heading font-bold text-lg text-dark mb-1.5 group-hover:text-primary transition-colors">
                          {offer.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mb-4 leading-relaxed">
                          {offer.description}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3.5 border-t border-slate-100">
                        <span className="text-xs text-slate-400 flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5" />
                          {offer.endDate ? `Ends ${formatDate(offer.endDate)}` : 'Active Offer'}
                        </span>
                        <Link
                          to={offer.course?.slug ? `/course/${offer.course.slug}` : '/courses'}
                          className="text-xs font-extrabold text-primary inline-flex items-center gap-1 hover:gap-2 transition-all"
                        >
                          <span>{offer.course?.slug ? 'View Course' : 'Browse Courses'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </SpotlightCard>
                ))}
              </div>
            </div>
          )}

          {/* Active Coupons Grid */}
          <div>
            <div data-gsap="fade-up" className="mb-7">
              <span className="section-eyebrow mb-2.5">Verified Codes</span>
              <h2 className="text-xl sm:text-3xl font-extrabold text-dark">
                Active Discount Coupons
              </h2>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="card-premium h-56 animate-pulse bg-slate-100" />
                ))}
              </div>
            ) : coupons.length > 0 ? (
              <div
                data-gsap="stagger-parent"
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              >
                {coupons.map((cpn) => {
                  const linkedCourse = cpn.applicableCourses?.[0] || cpn.applicableCourse;
                  return (
                    <div
                      key={cpn._id}
                      data-gsap="stagger-item"
                      className="group relative overflow-hidden rounded-3xl p-6 border border-primary/20 bg-gradient-to-br from-white via-white to-primary/[0.06] shadow-soft hover:shadow-elevated hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                    >
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full bg-surface border border-primary/20 absolute -left-2.5 bottom-[74px]"
                      />
                      <span
                        aria-hidden="true"
                        className="w-5 h-5 rounded-full bg-surface border border-primary/20 absolute -right-2.5 bottom-[74px]"
                      />

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3.5">
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-primary to-accent text-white text-xs font-extrabold shadow-sm">
                            <Percent className="w-3 h-3" />
                            {cpn.discountType === 'percentage'
                              ? `${cpn.discountValue}% OFF`
                              : `${formatCurrency(cpn.discountValue)} OFF`}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                              cpn.isGlobal
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {cpn.isGlobal ? 'Global Coupon' : 'Course Exclusive'}
                          </span>
                        </div>

                        <h3 className="font-heading font-bold text-lg text-dark mb-1.5 group-hover:text-primary transition-colors">
                          {cpn.title || `Save with ${cpn.code}`}
                        </h3>

                        {linkedCourse ? (
                          <Link
                            to={`/course/${linkedCourse.slug}`}
                            className="text-xs font-bold text-primary hover:underline block mb-2.5"
                          >
                            Course: {linkedCourse.title}
                          </Link>
                        ) : (
                          <p className="text-xs text-slate-500 mb-2.5">
                            Valid on all eligible courses on EduPro Academy
                          </p>
                        )}

                        <div className="text-[11px] text-slate-400 space-y-0.5 mb-5">
                          {cpn.minOrderValue > 0 && (
                            <p>Min. Order: {formatCurrency(cpn.minOrderValue)}</p>
                          )}
                          {cpn.expiryDate && <p>Expires on: {formatDate(cpn.expiryDate)}</p>}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-dashed border-primary/20 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(cpn.code)}
                          className="flex-1 py-2.5 px-3 rounded-xl border border-dashed border-primary bg-primary/5 text-primary font-mono text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-colors"
                        >
                          <span>{cpn.code}</span>
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyAndBuy(cpn)}
                          className="btn-primary py-2.5 px-4 text-xs"
                        >
                          <span>{linkedCourse ? 'Apply & Buy' : 'Use Now'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Tag}
                title="No active public coupons right now"
                description="Check individual course pages for automatic course-specific promotional offers!"
                action={
                  <Link to="/courses" className="btn-primary text-sm">
                    <span>Browse Courses</span>
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
