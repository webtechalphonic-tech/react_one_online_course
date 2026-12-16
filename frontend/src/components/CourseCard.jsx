import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Clock,
  BookOpen,
  ShoppingCart,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Tag,
} from 'lucide-react';
import { formatCurrency, calculateDiscountPercent, resolveMediaUrl } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { SpotlightCard } from './ui/AnimatedPrimitives';

export default function CourseCard({ course }) {
  const navigate = useNavigate();
  const { addToCart, isInCart } = useCart();
  const { hasActiveAccess } = useAuth();
  const { settings } = useTheme();

  const currency = settings?.currencySymbol || '₹';
  const discount =
    course.discountPercentage ||
    calculateDiscountPercent(course.originalPrice, course.sellingPrice);
  const enrolled = hasActiveAccess(course._id);
  const inCart = isInCart(course._id);

  const handleBuyNow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (enrolled) {
      navigate(`/learn/${course.slug}`);
      return;
    }
    const ok = await addToCart(course, { silent: inCart });
    if (ok) navigate('/checkout');
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (enrolled) {
      navigate(`/learn/${course.slug}`);
      return;
    }
    if (inCart) {
      navigate('/cart');
      return;
    }
    await addToCart(course);
  };

  return (
    <SpotlightCard
      data-gsap="stagger-item"
      className="group flex flex-col overflow-hidden h-full"
    >
      {/* Thumbnail Showcase with Smooth Zoom & Glass Overlays */}
      <Link
        to={`/course/${course.slug}`}
        className="relative block h-52 sm:h-56 overflow-hidden bg-slate-100"
      >
        <img
          src={
            resolveMediaUrl(course.thumbnail || course.featuredImage) ||
            'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80'
          }
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src =
              resolveMediaUrl(course.featuredImage) &&
              e.currentTarget.src !== resolveMediaUrl(course.featuredImage)
                ? resolveMediaUrl(course.featuredImage)
                : 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80';
          }}
          alt={course.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-300" />

        {/* Top Badges */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/92 text-primary backdrop-blur-md shadow-sm border border-white/60">
            {course.category?.name || course.categoryName || 'Featured Track'}
          </span>
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-500 text-white shadow-sm">
              {discount}% OFF
            </span>
          )}
        </div>

        {/* Bottom Metadata Overlay */}
        <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between text-white text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 bg-slate-950/65 border border-white/15 backdrop-blur-md px-2.5 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-accent" />
            {course.duration || '24 Hours'}
          </span>
          {course.isPopular && (
            <span className="inline-flex items-center gap-1 bg-gradient-to-r from-primary to-accent px-2.5 py-1 rounded-lg font-semibold shadow-sm">
              <Sparkles className="w-3 h-3" /> Bestseller
            </span>
          )}
        </div>
      </Link>

      {/* Card Content */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col">
        {/* Rating & Level Row */}
        <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50/90 border border-amber-200/60 font-bold text-amber-600">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{Number(course.rating || 4.8).toFixed(1)}</span>
            <span className="text-slate-400 font-medium">({course.reviewsCount || 120})</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
            <BookOpen className="w-3.5 h-3.5 text-primary/75" />
            {course.level || 'All Levels'}
          </span>
        </div>

        {/* Course Title */}
        <Link
          to={`/course/${course.slug}`}
          className="block group-hover:text-primary transition-colors duration-200"
        >
          <h3 className="course-card-title font-heading font-bold text-base sm:text-[1.1rem] text-dark group-hover:text-primary line-clamp-2 leading-snug mb-2 transition-colors">
            {course.title}
          </h3>
        </Link>

        {/* Short Description */}
        <p className="text-slate-500 text-xs sm:text-sm line-clamp-2 leading-relaxed mb-4 flex-1">
          {course.shortDescription}
        </p>

        {/* Exclusive Coupon Ribbon if Present */}
        {course.featuredCouponCode && (
          <div className="mb-4 px-3 py-2 rounded-xl bg-gradient-to-r from-primary/6 to-accent/8 border border-dashed border-primary/30 flex items-center justify-between text-xs">
            <span className="text-slate-600 font-medium inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-primary" /> Extra Coupon
            </span>
            <span className="font-mono font-extrabold text-primary tracking-wider">
              {course.featuredCouponCode}
            </span>
          </div>
        )}

        {/* Pricing + Interactive CTA Row */}
        <div className="pt-4 border-t border-slate-100 mt-auto">
          <div className="flex items-baseline justify-between mb-3.5">
            <div className="flex items-baseline gap-2">
              <span className="course-product-price text-xl sm:text-2xl font-extrabold text-dark font-heading">
                {formatCurrency(course.sellingPrice, currency)}
              </span>
              {course.originalPrice > course.sellingPrice && (
                <span className="text-xs text-slate-400 line-through font-medium">
                  {formatCurrency(course.originalPrice, currency)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 font-semibold">
              {course.accessValidityDays ? `${course.accessValidityDays}d Access` : 'Lifetime'}
            </span>
          </div>

          {enrolled ? (
            <Link
              to={`/learn/${course.slug}`}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-btn bg-emerald-600 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-700 hover:-translate-y-0.5 transition-all shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> Continue Learning
            </Link>
          ) : (
            <div className="grid grid-cols-12 gap-2">
              <Link
                to={`/course/${course.slug}`}
                className="col-span-5 inline-flex items-center justify-center py-2.5 px-3 rounded-btn border border-slate-200/90 bg-slate-50/70 text-dark text-xs font-semibold hover:border-primary/50 hover:bg-primary/5 hover:text-primary transition-all"
              >
                Details
              </Link>
              <button
                type="button"
                onClick={handleAddToCart}
                title={inCart ? 'Go to Cart' : 'Add to Cart'}
                className={`col-span-2 inline-flex items-center justify-center rounded-btn border transition-all duration-200 ${
                  inCart
                    ? 'bg-primary/12 border-primary text-primary'
                    : 'border-slate-200/90 text-slate-600 hover:border-primary/50 hover:text-primary hover:bg-primary/5'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                className="col-span-5 btn-primary py-2.5 px-3 text-xs"
              >
                <span>Buy Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
