import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Clock,
  Globe,
  BarChart3,
  ShieldCheck,
  Award,
  CheckCircle2,
  PlayCircle,
  ShoppingCart,
  ArrowRight,
  Copy,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Lock,
  FileText,
  Calendar,
  Tag,
  X,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import EnquiryForm from '../components/EnquiryForm';
import { SpotlightCard, MagneticWrap } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  calculateDiscountPercent,
  formatDate,
  resolveMediaUrl,
} from '../utils/formatters';
import api from '../services/api';

export default function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { settings } = useTheme();
  const { hasActiveAccess } = useAuth();
  const { addToCart, isInCart, validateCoupon } = useCart();
  const pageRef = useRef(null);

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [courseCoupons, setCourseCoupons] = useState([]);
  const [selectedCouponId, setSelectedCouponId] = useState(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [openModuleIdx, setOpenModuleIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [applyingBuyNow, setApplyingBuyNow] = useState(false);

  const currency = settings?.currencySymbol || '₹';

  useGsapReveal(pageRef, [loading, slug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    (async () => {
      try {
        const { data } = await api.get(`/courses/${slug}`);
        if (!active) return;
        const c = data?.data?.course;
        setCourse(c);
        setModules(data?.data?.modules || []);
        setActiveMediaIndex(0);

        if (c?._id) {
          const cpnRes = await api.get(`/coupons/course/${c._id}`);
          if (active) {
            const list = cpnRes.data?.data?.coupons || [];
            setCourseCoupons(list);
            if (list.length > 0) {
              setSelectedCouponId(list[0]._id);
            }
          }
        }
      } catch {
        if (active) setCourse(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug]);

  const galleryItems = useMemo(() => {
    if (!course) return [];
    const imgs = [];
    if (course.featuredImage) imgs.push({ type: 'image', url: course.featuredImage });
    else if (course.thumbnail) imgs.push({ type: 'image', url: course.thumbnail });

    if (Array.isArray(course.galleryImages)) {
      course.galleryImages.forEach((img) => {
        if (img && !imgs.some((i) => i.url === img)) {
          imgs.push({ type: 'image', url: img });
        }
      });
    }
    if (imgs.length === 0) {
      imgs.push({
        type: 'image',
        url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85',
      });
    }
    return imgs;
  }, [course]);

  const activeCoupon = useMemo(() => {
    if (!courseCoupons.length) return null;
    return courseCoupons.find((c) => c._id === selectedCouponId) || courseCoupons[0];
  }, [courseCoupons, selectedCouponId]);

  if (loading) {
    return (
      <div className="container-custom py-12 animate-pulse space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 h-96 bg-slate-200 rounded-3xl" />
          <div className="lg:col-span-5 h-96 bg-slate-200 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container-custom py-24 text-center">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-dark mb-2">Course Not Found</h1>
        <p className="text-slate-500 text-sm mb-6">
          The course you are looking for may have been moved or unpublished.
        </p>
        <Link to="/courses" className="btn-primary">
          <span>Browse All Courses</span>
        </Link>
      </div>
    );
  }

  const enrolled = hasActiveAccess(course._id);
  const inCart = isInCart(course._id);
  const baseDiscount =
    course.discountPercentage ||
    calculateDiscountPercent(course.originalPrice, course.sellingPrice);

  const handleCopyCoupon = (code) => {
    navigator.clipboard.writeText(code);
    toast.success(`Coupon "${code}" copied!`);
  };

  const handleApplyAndBuyNow = async (couponToUse) => {
    if (enrolled) {
      navigate(`/learn/${course.slug}`);
      return;
    }
    setApplyingBuyNow(true);
    try {
      const ok = await addToCart(course, { silent: true });
      if (ok && couponToUse?.code) {
        await validateCoupon(couponToUse.code, [course._id]);
      }
      navigate('/checkout');
    } finally {
      setApplyingBuyNow(false);
    }
  };

  const handleStandardBuyNow = async () => {
    if (enrolled) {
      navigate(`/learn/${course.slug}`);
      return;
    }
    const ok = await addToCart(course, { silent: inCart });
    if (ok) navigate('/checkout');
  };

  const totalLessons = modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);

  return (
    <div ref={pageRef}>
      <SEOHead
        title={course.seo?.metaTitle || course.title}
        description={course.seo?.metaDescription || course.shortDescription}
        keywords={course.seo?.focusKeywords?.join(', ')}
        ogImage={resolveMediaUrl(course.seo?.ogImage || course.featuredImage || course.thumbnail)}
        canonicalUrl={course.seo?.canonicalUrl}
        type="product"
      />

      {/* Editorial Breadcrumb Ribbon */}
      <div className="hero-mesh-bg bg-editorial-grid border-b border-slate-200/70 py-4">
        <div className="container-custom flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
          <Link to="/" className="hover:text-primary font-medium">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <Link to="/courses" className="hover:text-primary font-medium">
            Courses
          </Link>
          {course.category?.name && (
            <>
              <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <Link
                to={`/courses?category=${course.category._id}`}
                className="hover:text-primary font-medium"
              >
                {course.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
          <span className="text-dark font-bold truncate">{course.title}</span>
        </div>
      </div>

      {/* MAIN E-COMMERCE COURSE PRODUCT SECTION */}
      <section className="py-8 sm:py-12">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-10 items-start">
            {/* ================= LEFT SIDE: CINEMA MEDIA, OVERVIEW, CURRICULUM & AUTO-ENQUIRY ================= */}
            <div className="lg:col-span-7 space-y-8">
              {/* Featured Image / Gallery + Preview Video Trigger */}
              <div data-gsap="image-reveal" className="card-premium p-3 sm:p-4">
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video group">
                  <img
                    src={resolveMediaUrl(galleryItems[activeMediaIndex]?.url)}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85';
                    }}
                    alt={course.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  {course.previewVideo && (
                    <button
                      type="button"
                      onClick={() => setShowPreviewModal(true)}
                      className="absolute inset-0 bg-slate-950/40 hover:bg-slate-950/55 transition-colors flex flex-col items-center justify-center text-white group/play"
                    >
                      <div className="w-18 h-18 p-4 rounded-full bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-glow group-hover/play:scale-110 transition-transform duration-300">
                        <PlayCircle className="w-9 h-9" />
                      </div>
                      <span className="mt-3.5 px-4 py-1.5 rounded-full bg-slate-950/80 border border-white/15 backdrop-blur-md text-xs font-semibold">
                        Watch Free Course Preview
                      </span>
                    </button>
                  )}
                </div>

                {/* Thumbnail Navigation */}
                {(galleryItems.length > 1 || course.previewVideo) && (
                  <div className="flex items-center gap-2.5 mt-3.5 overflow-x-auto pb-1">
                    {galleryItems.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveMediaIndex(idx)}
                        className={`relative w-20 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                          activeMediaIndex === idx
                            ? 'border-primary ring-2 ring-primary/20 scale-[1.02]'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={resolveMediaUrl(item.url)}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                    {course.previewVideo && (
                      <button
                        type="button"
                        onClick={() => setShowPreviewModal(true)}
                        className="w-24 h-14 rounded-xl bg-slate-950 text-white text-[11px] font-semibold flex flex-col items-center justify-center gap-1 shrink-0 hover:bg-primary transition-colors"
                      >
                        <PlayCircle className="w-4 h-4" />
                        Preview
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* What You Will Learn */}
              {course.whatYouWillLearn?.length > 0 && (
                <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
                  <span className="section-eyebrow mb-3">
                    <Sparkles className="w-3.5 h-3.5" /> Key Outcomes
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-dark mb-5">
                    What You Will Master
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {course.whatYouWillLearn.map((point, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-surface/80 border border-slate-100 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </div>
                    ))}
                  </div>
                </SpotlightCard>
              )}

              {/* Full Course Overview */}
              <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-8">
                <h2 className="text-xl sm:text-2xl font-extrabold text-dark mb-4">
                  Course Overview & Architecture
                </h2>
                <div className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line space-y-3">
                  {course.fullDescription || course.shortDescription}
                </div>

                {/* Instructor Info */}
                <div className="mt-7 pt-6 border-t border-slate-100 flex items-center gap-4">
                  <div className="w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-extrabold text-lg flex items-center justify-center shrink-0 shadow-sm">
                    {(course.instructorName || 'E').charAt(0)}
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-primary font-bold">
                      Lead Instructor
                    </p>
                    <p className="text-base font-extrabold text-dark">
                      {course.instructorName || 'EduPro Principal Faculty'}
                    </p>
                    {course.instructorBio && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {course.instructorBio}
                      </p>
                    )}
                  </div>
                </div>
              </SpotlightCard>

              {/* Smooth Accordion Course Curriculum */}
              <div data-gsap="fade-up" className="card-premium p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                  <div>
                    <span className="section-eyebrow mb-2.5">Syllabus Breakdown</span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-dark">
                      Course Curriculum
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      {modules.length} Modules • {totalLessons} Structured Lessons •{' '}
                      {course.duration || 'Comprehensive Hours'}
                    </p>
                  </div>
                </div>

                {modules.length > 0 ? (
                  <div className="space-y-3">
                    {modules.map((mod, mIdx) => {
                      const isOpen = openModuleIdx === mIdx;
                      return (
                        <div
                          key={mod._id || mIdx}
                          className={`rounded-2xl border overflow-hidden transition-all duration-300 ${
                            isOpen
                              ? 'border-primary/35 shadow-soft'
                              : 'border-slate-200/80 hover:border-primary/25'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setOpenModuleIdx(isOpen ? -1 : mIdx)}
                            className="w-full px-5 py-4 bg-slate-50/80 hover:bg-slate-50 flex items-center justify-between gap-4 text-left transition-colors"
                          >
                            <div className="flex items-center gap-3.5">
                              <span
                                className={`w-8 h-8 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                                  isOpen
                                    ? 'bg-primary text-white'
                                    : 'bg-primary/10 text-primary'
                                }`}
                              >
                                {String(mIdx + 1).padStart(2, '0')}
                              </span>
                              <div>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                                  Module {mIdx + 1}
                                </span>
                                <h3 className="font-bold text-sm sm:text-base text-dark">
                                  {mod.title}
                                </h3>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs text-slate-500 hidden sm:inline font-medium">
                                {mod.lessons?.length || 0} lessons
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 text-primary transition-transform duration-300 ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                          </button>

                          <div
                            className={`grid transition-all duration-300 ease-out ${
                              isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="divide-y divide-slate-100 bg-white border-t border-slate-100">
                                {(mod.lessons || []).map((lesson, lIdx) => (
                                  <div
                                    key={lesson._id || lIdx}
                                    className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm hover:bg-slate-50/70 transition-colors"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      {lesson.isFreePreview ? (
                                        <PlayCircle className="w-4 h-4 text-primary shrink-0" />
                                      ) : (
                                        <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                                      )}
                                      <span className="text-slate-700 font-medium truncate">
                                        {lesson.title}
                                      </span>
                                      {lesson.resources?.length > 0 && (
                                        <FileText
                                          className="w-3.5 h-3.5 text-slate-400 shrink-0"
                                          title="Includes downloadable resources"
                                        />
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2.5 shrink-0">
                                      {lesson.isFreePreview && course.previewVideo && (
                                        <button
                                          type="button"
                                          onClick={() => setShowPreviewModal(true)}
                                          className="px-2.5 py-0.5 rounded-full bg-primary/10 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
                                        >
                                          Preview
                                        </button>
                                      )}
                                      <span className="text-xs text-slate-400 font-mono">
                                        {lesson.duration || '15:00'}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    Detailed module breakdown will be unlocked immediately in your learning dashboard.
                  </p>
                )}
              </div>

              {/* COURSE ENQUIRY FORM WITH AUTOMATIC LOCKED COURSE SELECTION */}
              <div id="course-enquiry" data-gsap="fade-up">
                <EnquiryForm
                  lockedCourse={{ _id: course._id, title: course.title }}
                  heading="Have a Question About This Course?"
                  subheading={`Ask our academic team anything about "${course.title}" — syllabus depth, prerequisites, or group enrollments.`}
                />
              </div>
            </div>

            {/* ================= RIGHT SIDE: LUXURY STICKY BUY BOX + COURSE-WISE COUPON CARD ================= */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              {/* Primary Product Buy Box */}
              <SpotlightCard data-gsap="fade-up" className="p-6 sm:p-7">
                {/* Category & Rating */}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
                  <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
                    {course.category?.name || 'Professional Bootcamp'}
                  </span>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/60 text-xs font-bold text-amber-600">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{Number(course.rating || 4.9).toFixed(1)}</span>
                    <span className="text-slate-400 font-medium">
                      ({course.reviewsCount || 180})
                    </span>
                  </div>
                </div>

                {/* Title & Short Description */}
                <h1 className="text-2xl sm:text-[1.75rem] font-extrabold text-dark leading-snug mb-2.5">
                  {course.title}
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  {course.shortDescription}
                </p>

                {/* Pricing Block */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-surface via-white to-primary/[0.04] border border-slate-200/80 mb-5">
                  <div className="flex items-baseline flex-wrap gap-2.5">
                    <span className="text-3xl sm:text-4xl font-extrabold text-dark font-heading">
                      {formatCurrency(course.sellingPrice, currency)}
                    </span>
                    {course.originalPrice > course.sellingPrice && (
                      <>
                        <span className="text-base text-slate-400 line-through font-medium">
                          {formatCurrency(course.originalPrice, currency)}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-extrabold shadow-sm">
                          {baseDiscount}% OFF
                        </span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Includes full HD lessons, downloadable project starter kits & unique access code
                  </p>
                </div>

                {/* Course Metadata Grid */}
                <div className="grid grid-cols-2 gap-3 mb-6 text-xs">
                  <div className="p-3 rounded-xl border border-slate-100 bg-surface/60 flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="text-slate-400 block">Duration</span>
                      <span className="font-bold text-dark">{course.duration || '36 Hours'}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-100 bg-surface/60 flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="text-slate-400 block">Access Validity</span>
                      <span className="font-bold text-dark">
                        {course.accessValidityDays
                          ? `${course.accessValidityDays} Days`
                          : 'Lifetime Access'}
                      </span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-100 bg-surface/60 flex items-center gap-2.5">
                    <BarChart3 className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="text-slate-400 block">Course Level</span>
                      <span className="font-bold text-dark">{course.level || 'All Levels'}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl border border-slate-100 bg-surface/60 flex items-center gap-2.5">
                    <Globe className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <span className="text-slate-400 block">Language</span>
                      <span className="font-bold text-dark">{course.language || 'English'}</span>
                    </div>
                  </div>
                </div>

                {/* Primary CTAs */}
                {enrolled ? (
                  <Link
                    to={`/learn/${course.slug}`}
                    className="w-full py-3.5 px-6 rounded-btn bg-emerald-600 text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-emerald-700 hover:-translate-y-0.5 transition-all shadow-md"
                  >
                    <CheckCircle2 className="w-5 h-5" /> You Own This Course — Continue Learning
                  </Link>
                ) : (
                  <div className="space-y-3">
                    <MagneticWrap strength={0.14} className="block w-full">
                      <button
                        type="button"
                        onClick={handleStandardBuyNow}
                        className="btn-primary w-full py-3.5 text-sm sm:text-base"
                      >
                        <span>Buy Now</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </MagneticWrap>
                    <button
                      type="button"
                      onClick={() => (inCart ? navigate('/cart') : addToCart(course))}
                      className="btn-outline w-full py-3 text-sm"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{inCart ? 'View in Cart' : 'Add to Cart'}</span>
                    </button>
                  </div>
                )}

                {/* Guarantees */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500" /> Instant Enrollment
                  </span>
                  {course.certificateEnabled !== false && (
                    <span className="flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-primary" /> Certificate Included
                    </span>
                  )}
                </div>
              </SpotlightCard>

              {/* ================= SPECIAL COURSE-WISE PROMOTIONAL COUPON OFFER CARD ================= */}
              {!enrolled && activeCoupon && (
                <div
                  data-gsap="fade-up"
                  className="rounded-3xl p-6 border-2 border-primary/30 bg-gradient-to-br from-primary/[0.08] via-white to-accent/[0.13] shadow-elevated relative overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-primary to-accent text-white text-xs font-bold shadow-sm">
                      <Sparkles className="w-3.5 h-3.5" /> Special Offer
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 text-xs font-extrabold">
                      {activeCoupon.discountType === 'percentage'
                        ? `EXTRA ${activeCoupon.discountValue}% OFF`
                        : `FLAT ${formatCurrency(activeCoupon.discountValue, currency)} OFF`}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-base sm:text-lg text-dark mb-1">
                    {activeCoupon.title || `Exclusive Coupon for ${course.title}`}
                  </h3>

                  {/* Multi-Coupon Switcher */}
                  {courseCoupons.length > 1 && (
                    <div className="my-3">
                      <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                        Available Coupons ({courseCoupons.length}) — Best Offer Selected:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {courseCoupons.map((cpn, idx) => (
                          <button
                            key={cpn._id}
                            type="button"
                            onClick={() => setSelectedCouponId(cpn._id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                              activeCoupon._id === cpn._id
                                ? 'bg-primary text-white border-primary shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-primary'
                            }`}
                          >
                            {cpn.code} {idx === 0 ? '★' : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Price Breakdown Box */}
                  <div className="my-4 p-4 rounded-2xl bg-white/95 border border-primary/15 space-y-1.5 text-xs shadow-sm">
                    <div className="flex justify-between text-slate-500">
                      <span>Original Price:</span>
                      <span className="line-through">
                        {formatCurrency(course.originalPrice || course.sellingPrice, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Course Offer Price:</span>
                      <span className="font-semibold">
                        {formatCurrency(course.sellingPrice, currency)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Coupon Savings ({activeCoupon.code}):</span>
                      <span>- {formatCurrency(activeCoupon.calculatedDiscount, currency)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline">
                      <span className="font-bold text-dark text-sm">Final Price After Coupon:</span>
                      <span className="text-xl font-extrabold text-primary font-heading">
                        {formatCurrency(activeCoupon.finalPriceAfterCoupon, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Coupon Code Pill + Copy */}
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-dashed border-primary mb-3">
                    <div className="flex items-center gap-2 pl-1.5">
                      <Tag className="w-4 h-4 text-primary" />
                      <span className="font-mono font-extrabold text-sm text-primary tracking-wider">
                        {activeCoupon.code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(activeCoupon.code)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Coupon
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={applyingBuyNow}
                    onClick={() => handleApplyAndBuyNow(activeCoupon)}
                    className="btn-primary w-full py-3.5 px-5 text-sm"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {applyingBuyNow
                        ? 'Applying Offer...'
                        : `Apply & Buy Now at ${formatCurrency(
                            activeCoupon.finalPriceAfterCoupon,
                            currency
                          )}`}
                    </span>
                  </button>

                  {activeCoupon.expiryDate && (
                    <p className="text-center text-[11px] text-slate-500 mt-2.5 font-medium">
                      Offer expires on {formatDate(activeCoupon.expiryDate)}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Course Preview Video Modal */}
      {showPreviewModal && course.previewVideo && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-950 rounded-3xl overflow-hidden max-w-3xl w-full border border-slate-800 shadow-2xl">
            <div className="px-5 py-3.5 flex items-center justify-between border-b border-slate-800 text-white">
              <span className="text-sm font-bold truncate">Preview: {course.title}</span>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {course.previewVideo.includes('youtube.com') ||
              course.previewVideo.includes('youtu.be') ? (
                <iframe
                  title="Course Preview"
                  src={course.previewVideo
                    .replace('watch?v=', 'embed/')
                    .replace('youtu.be/', 'youtube.com/embed/')}
                  className="w-full h-full"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                />
              ) : (
                <video
                  src={resolveMediaUrl(course.previewVideo)}
                  controls
                  autoPlay
                  className="w-full h-full"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
