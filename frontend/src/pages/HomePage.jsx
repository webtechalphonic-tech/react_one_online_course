import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Award,
  PlayCircle,
  Users,
  BookOpen,
  Star,
  CheckCircle2,
  Copy,
  Tag,
  ChevronDown,
  Lock,
  LayoutDashboard,
  Zap,
  Layers,
  Clock,
  BadgeCheck,
  Quote,
  Search,
  CreditCard,
  Rocket,
  Headphones,
  KeyRound,
  TrendingUp,
  HelpCircle,
  MessageCircle,
} from 'lucide-react';
import SEOHead from '../components/SEOHead';
import CourseCard from '../components/CourseCard';
import { CourseCardSkeleton } from '../components/SkeletonCard';
import EnquiryForm from '../components/EnquiryForm';
import PremiumMarquee from '../components/ui/PremiumMarquee';
import {
  SplitHeading,
  AnimatedCounter,
  MagneticWrap,
  SpotlightCard,
} from '../components/ui/AnimatedPrimitives';
import { gsap, prefersReducedMotion, useGsapReveal } from '../utils/gsapAnimations';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { resolveMediaUrl, formatDate } from '../utils/formatters';
import api from '../services/api';

const STAT_ICONS = [Users, BookOpen, Star, TrendingUp];
const STAT_TONES = [
  'from-primary to-secondary',
  'from-slate-800 to-slate-950',
  'from-amber-500 to-orange-600',
  'from-emerald-500 to-teal-600',
];

export default function HomePage() {
  const { settings, isDarkTheme } = useTheme();
  const { isAuthenticated, user, login } = useAuth();
  const { addToCart, validateCoupon } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const pageRef = useRef(null);
  const heroRef = useRef(null);

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [offers, setOffers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [customSections, setCustomSections] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Smooth GSAP Hero Entrance
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.fromTo(
        '[data-hero-badge]',
        { y: 16, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.55, clearProps: 'transform,opacity,visibility' }
      )
        .fromTo(
          '[data-hero-desc]',
          { y: 20, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.65, clearProps: 'transform,opacity,visibility' },
          '-=0.25'
        )
        .fromTo(
          '[data-hero-ctas] > *',
          { y: 18, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.6,
            stagger: 0.09,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.4'
        )
        .fromTo(
          '[data-hero-trust] > *',
          { y: 14, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.5,
            stagger: 0.07,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.3'
        )
        .fromTo(
          '[data-hero-visual]',
          { y: 24, autoAlpha: 0, scale: 0.97 },
          {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            duration: 0.9,
            ease: 'expo.out',
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.75'
        )
        .fromTo(
          '[data-hero-card]',
          { y: 18, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.6,
            stagger: 0.12,
            clearProps: 'transform,opacity,visibility',
          },
          '-=0.45'
        );
    }, heroEl);

    return () => ctx.revert();
  }, []);

  useGsapReveal(pageRef, [
    loadingCourses,
    selectedCat,
    coupons.length,
    testimonials.length,
    faqs.length,
    customSections.length,
  ]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [coursesRes, catsRes, homeRes] = await Promise.all([
          api.get('/courses?limit=6&featured=true'),
          api.get('/categories'),
          api.get('/public/home-data'),
        ]);
        if (!active) return;

        const fetchedCourses = coursesRes.data?.data?.courses || [];
        if (fetchedCourses.length > 0) {
          setCourses(fetchedCourses);
        } else {
          const allRes = await api.get('/courses?limit=6');
          if (active) setCourses(allRes.data?.data?.courses || []);
        }

        setCategories(catsRes.data?.data || []);
        const hd = homeRes.data?.data || {};
        setOffers(hd.offers || []);
        setCoupons(hd.coupons || []);
        setTestimonials(hd.testimonials || []);
        setFaqs(hd.faqs || []);
        setCustomSections(hd.customSections || []);
      } catch {
        // graceful fallback
      } finally {
        if (active) setLoadingCourses(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCourses =
    selectedCat === 'all'
      ? courses
      : courses.filter((c) => String(c.category?._id || c.category) === String(selectedCat));

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success(`Coupon code "${code}" copied to clipboard!`);
  };

  const handleApplyOfferCoupon = async (couponItem) => {
    if (couponItem.applicableCourse) {
      const added = await addToCart(couponItem.applicableCourse, { silent: true });
      if (added) {
        await validateCoupon(couponItem.code, [couponItem.applicableCourse._id]);
        navigate('/checkout');
        return;
      }
    }
    navigator.clipboard.writeText(couponItem.code);
    toast.success(`Code ${couponItem.code} copied! Select any eligible course to redeem.`);
    navigate('/courses');
  };

  const handleQuickLogin = async (e) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    setLoggingIn(true);
    try {
      await login(loginEmail, loginPassword);
      toast.success('Welcome back! Redirecting to your learning dashboard...');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Invalid credentials');
    } finally {
      setLoggingIn(false);
    }
  };

  const hp = settings?.homepage || {};
  const stats = settings?.statistics?.length
    ? settings.statistics
    : [
      { value: '48,500+', label: 'Active Students', sublabel: 'Learning globally' },
      { value: '120+', label: 'Industry Courses', sublabel: 'Hands-on bootcamps' },
      { value: '99.2%', label: 'Satisfaction Rate', sublabel: 'Verified completions' },
      { value: '32,000+', label: 'Career Transitions', sublabel: 'Top tech companies' },
    ];

  const whyChooseItems = hp.whyChooseUs?.length
    ? hp.whyChooseUs
    : [
      {
        title: 'Industry-Focused Curriculum',
        desc: 'Designed alongside staff engineers and hiring leads so every module maps directly to modern production workflows.',
        icon: Layers,
      },
      {
        title: 'Practitioner Instructors',
        desc: 'Learn architecture trade-offs, debugging habits, and system design from veterans building real-world products.',
        icon: Users,
      },
      {
        title: 'Hands-On Capstone Projects',
        desc: 'Ship portfolio-ready applications with downloadable starter kits, architecture blueprints, and code reviews.',
        icon: Zap,
      },
      {
        title: 'Flexible & Defined Validity',
        desc: 'Enjoy generous lifetime or structured cohort access windows with automated dashboard reminders.',
        icon: Clock,
      },
      {
        title: 'Instant Post-Payment Access',
        desc: 'Unlock your course lessons immediately upon payment along with a unique backup Course Access Code.',
        icon: ShieldCheck,
      },
      {
        title: 'Verified Certificates',
        desc: 'Earn shareable completion credentials upon finishing course milestones to showcase on LinkedIn and resumes.',
        icon: Award,
      },
    ];

  return (
    <div ref={pageRef}>
      <SEOHead
        title={settings?.seo?.metaTitle ? undefined : 'Industry-Ready Online Courses'}
        description={settings?.seo?.metaDescription}
      />

      {/* ================= 1. CLEAN LUXURY HERO BANNER ================= */}
      <section
        ref={heroRef}
        className="hero-mesh-bg relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-20"
      >
        {/* Dedicated Subtle Radial Dot Overlay (Zero Tiling Conflict!) */}
        <div
          aria-hidden="true"
          className="hero-dot-overlay pointer-events-none absolute inset-0"
        />

        {/* Soft Ambient Glow Spheres */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-28 w-[30rem] h-[30rem] rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 -right-24 w-[28rem] h-[28rem] rounded-full bg-accent/12 blur-3xl"
        />

        <div className="container-custom relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 xl:gap-12 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 space-y-6">
              <div data-hero-badge>
                <span className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white border border-primary/20 text-primary text-xs sm:text-sm font-bold shadow-sm">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span>
                    {hp.heroBadge || 'Trusted by 48,500+ Ambitious Learners Worldwide'}
                  </span>
                </span>
              </div>

              <SplitHeading
                as="h1"
                immediate={true}
                delay={0.06}
                accentLastWords={2}
                text={
                  hp.heroHeading ||
                  'Accelerate Your Tech Career With Industry-Engineered Courses'
                }
                className="text-3xl sm:text-5xl xl:text-[3.45rem] font-extrabold text-dark leading-[1.13] tracking-tight"
              />

              <p
                data-hero-desc
                className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl"
              >
                {hp.heroDescription ||
                  'Master production-grade software engineering, AI, data science, and cloud systems with hands-on projects, downloadable codebases, and instant dashboard access.'}
              </p>

              <div
                data-hero-ctas
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1"
              >
                <MagneticWrap strength={0.18}>
                  <Link
                    to={hp.heroPrimaryCtaLink || '/courses'}
                    className="btn-primary w-full sm:w-auto text-sm sm:text-base px-8 py-4"
                  >
                    <span>{hp.heroPrimaryCtaText || 'Explore Courses'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </MagneticWrap>

                <MagneticWrap strength={0.14}>
                  <Link
                    to="/shop"
                    className="btn-outline w-full sm:w-auto text-sm sm:text-base px-7 py-4"
                  >
                    <PlayCircle className="w-4 h-4 text-primary" />
                    <span>View All Courses</span>
                  </Link>
                </MagneticWrap>
              </div>

              {/* 3 Icon Feature Pills */}
              <div
                data-hero-trust
                className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl"
              >
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm text-xs sm:text-sm text-dark font-semibold">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span>Instant Access</span>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm text-xs sm:text-sm text-dark font-semibold">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <span>Certificates</span>
                </div>
                <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm text-xs sm:text-sm text-dark font-semibold">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-500 flex items-center justify-center shrink-0">
                    <Star className="w-4 h-4 fill-amber-400" />
                  </div>
                  <span>4.9/5 Rated</span>
                </div>
              </div>
            </div>

            {/* Right Framed Showcase Column */}
            <div className="lg:col-span-5 relative">
              {/* Decorative Backplate Halo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-3 rounded-[34px] bg-gradient-to-tr from-primary/20 via-accent/15 to-transparent blur-xl"
              />

              <div
                data-hero-visual
                className="relative rounded-[28px] overflow-hidden shadow-elevated border-4 border-white bg-slate-900 group"
              >
                <img
                  src={
                    resolveMediaUrl(hp.heroImage) ||
                    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85'
                  }
                  alt="EduPro Academy Learners"
                  className="w-full h-[350px] sm:h-[430px] object-cover transition-transform duration-1000 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />

                {/* Top-Right Rating Glass Pill */}
                <div
                  data-hero-card
                  className="absolute top-4 right-4 glass-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
                    <Star className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-dark leading-tight">4.9 / 5.0 Rated</p>
                    <p className="text-[10px] text-slate-500 font-semibold">Verified Learners</p>
                  </div>
                </div>

                {/* Bottom Glass Protection Bar */}
                <div
                  data-hero-card
                  className="absolute bottom-4 left-4 right-4 glass-panel rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                      <BadgeCheck className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-dark truncate">
                        Unique Access Code Protection
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Instant enrollment + email access code
                      </p>
                    </div>
                  </div>
                  <Link to="/offers" className="btn-primary py-2 px-3.5 text-xs shrink-0">
                    <span>Live Offers</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FULL-WIDTH INFINITE MARQUEE WITH 9+ ICON PILLS ================= */}
      <PremiumMarquee variant="dark" />

      {/* ================= 2. ICON-ENHANCED STATISTICS SECTION ================= */}
      <section className="py-14 sm:py-16 bg-white border-b border-slate-200/70">
        <div className="container-custom">
          <div
            data-gsap="stagger-parent"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {stats.map((stat, idx) => {
              const StatIcon = STAT_ICONS[idx % STAT_ICONS.length];
              const tone = STAT_TONES[idx % STAT_TONES.length];
              return (
                <SpotlightCard
                  key={idx}
                  data-gsap="stagger-item"
                  className="p-6 flex items-center gap-4"
                >
                  <div
                    className={`w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br ${tone} text-white flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <StatIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <AnimatedCounter
                      value={stat.value}
                      className="text-2xl sm:text-3xl font-extrabold text-dark font-heading tracking-tight block"
                    />
                    <span className="text-sm font-bold text-slate-700 block truncate">
                      {stat.label}
                    </span>
                    {stat.sublabel && (
                      <span className="text-xs text-slate-400 block truncate">{stat.sublabel}</span>
                    )}
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= 3. EXPLORE INDUSTRY-READY COURSES ================= */}
      <section className="py-16 sm:py-22">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <span data-gsap="fade-up" className="section-eyebrow mb-3">
                <Sparkles className="w-3.5 h-3.5" /> Flagship Programs
              </span>
              <SplitHeading
                as="h2"
                accentLastWords={1}
                text="Explore Industry-Ready Courses"
                className="text-2xl sm:text-4xl font-extrabold text-dark leading-tight"
              />
              <p
                data-gsap="fade-up"
                className="text-slate-500 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed"
              >
                Structured, project-driven bootcamps crafted to take you from core fundamentals to production mastery.
              </p>
            </div>
            <div data-gsap="fade-up">
              <Link to="/courses" className="btn-outline self-start md:self-auto text-sm">
                <span>View All Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Interactive Category Filter Pills */}
          {categories.length > 0 && (
            <div
              data-gsap="fade-up"
              className="flex items-center gap-2.5 overflow-x-auto pb-3 mb-9 no-scrollbar"
            >
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`px-4.5 p-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-300 ${selectedCat === 'all'
                  ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-primary/25'
                  : 'bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary'
                  }`}
              >
                All Tracks
              </button>
              {categories.slice(0, 6).map((cat) => {
                const active = String(selectedCat) === String(cat._id);
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => setSelectedCat(cat._id)}
                    className={`px-4.5 p-4 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-300 ${active
                      ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-md shadow-primary/25'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary'
                      }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Staggered Course Cards Grid */}
          {loadingCourses ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <CourseCardSkeleton key={n} />
              ))}
            </div>
          ) : filteredCourses.length > 0 ? (
            <div
              key={selectedCat}
              data-gsap="stagger-parent"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {filteredCourses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          ) : (
            <div className="card-premium p-12 text-center">
              <p className="text-slate-600 font-semibold">No courses found in this category yet.</p>
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className="mt-3 text-sm font-bold text-primary hover:underline"
              >
                Show all featured courses →
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ================= 4. EXCLUSIVE OFFERS & SCHOLARSHIP COUPONS ================= */}
      {(offers.length > 0 || coupons.length > 0) && (
        <section className="py-16 sm:py-20 bg-white border-y border-slate-200/70">
          <div className="container-custom">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span data-gsap="fade-up" className="section-eyebrow mb-3">
                  <Tag className="w-3.5 h-3.5" /> Limited-Time Savings
                </span>
                <SplitHeading
                  as="h2"
                  accentLastWords={2}
                  text="Exclusive Course Offers & Coupons"
                  className="text-2xl sm:text-4xl font-extrabold text-dark"
                />
              </div>
              <Link
                to="/offers"
                data-gsap="fade-up"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:gap-2.5 transition-all"
              >
                <span>See All Active Coupons</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div
              data-gsap="stagger-parent"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {coupons.slice(0, 3).map((cpn) => (
                <div
                  key={cpn._id}
                  data-gsap="stagger-item"
                  className="group relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.06] via-white to-accent/[0.1] p-6 sm:p-7 shadow-soft hover:shadow-elevated hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3.5">
                      <span className="px-3 py-1 rounded-full bg-gradient-to-r from-primary to-accent text-white text-xs font-extrabold shadow-sm">
                        {cpn.discountType === 'percentage'
                          ? `${cpn.discountValue}% EXTRA OFF`
                          : `₹${cpn.discountValue} FLAT OFF`}
                      </span>
                      {cpn.expiryDate && (
                        <span className="text-[11px] text-slate-500 font-semibold">
                          Ends {formatDate(cpn.expiryDate)}
                        </span>
                      )}
                    </div>
                    <h3 className="font-heading font-bold text-lg text-dark mb-1.5 group-hover:text-primary transition-colors">
                      {cpn.title || 'Special Course Scholarship Coupon'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
                      {cpn.isGlobal
                        ? 'Applicable across all courses on EduPro Academy.'
                        : cpn.applicableCourse
                          ? `Exclusive offer for: ${cpn.applicableCourse.title}`
                          : 'Special promotional discount on selected courses.'}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-dashed border-primary/25 flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(cpn.code)}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-dashed border-primary font-mono text-xs font-extrabold text-primary hover:bg-primary/5 transition-colors"
                    >
                      <span>{cpn.code}</span>
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyOfferCoupon(cpn)}
                      className="btn-primary py-2.5 px-4 text-xs"
                    >
                      <span>Apply Coupon</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= 5. HOW OUR PLATFORM WORKS (3-STEP VISUAL ARCHITECTURE) ================= */}
      <section className="py-16 sm:py-22">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span data-gsap="fade-up" className="section-eyebrow mb-3">
              Simple 3-Step Journey
            </span>
            <SplitHeading
              as="h2"
              accentLastWords={2}
              text="How Our Platform Works"
              className="text-2xl sm:text-4xl font-extrabold text-dark"
            />
            <p data-gsap="fade-up" className="text-slate-500 text-sm sm:text-base mt-2.5">
              Start learning in under two minutes with automated enrollment and instant access code delivery.
            </p>
          </div>

          <div data-gsap="stagger-parent" className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {[
              {
                step: '01',
                title: 'Find Your Course',
                desc: 'Explore our curated tracks, watch free preview lessons, inspect module syllabi, and apply course-specific coupons.',
                icon: Search,
                tone: 'from-primary to-secondary',
              },
              {
                step: '02',
                title: 'Checkout Securely',
                desc: 'Pay seamlessly via Razorpay, UPI, Cards, or Net Banking with server-verified pricing and instant tax invoices.',
                icon: CreditCard,
                tone: 'from-slate-800 to-slate-950',
              },
              {
                step: '03',
                title: 'Unlock Access & Start Learning',
                desc: 'Get enrolled automatically, receive your unique Course Access Code via email & dashboard, and stream HD lessons.',
                icon: Rocket,
                tone: 'from-emerald-500 to-teal-600',
              },
            ].map((item) => {
              const StepIcon = item.icon;
              return (
                <SpotlightCard
                  key={item.step}
                  data-gsap="stagger-item"
                  className="group p-7 sm:p-8 relative"
                >
                  <span className="text-6xl font-extrabold text-primary/[0.08] group-hover:text-primary/[0.14] transition-colors font-heading absolute top-4 right-6 select-none">
                    {item.step}
                  </span>
                  <div
                    className={`w-13 h-13 p-3.5 rounded-2xl bg-gradient-to-br ${item.tone} text-white flex items-center justify-center mb-5 shadow-md w-fit group-hover:scale-110 transition-transform duration-300`}
                  >
                    <StepIcon className="w-6 h-6" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-primary block mb-1">
                    Step {item.step}
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-dark mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= 6. WHY CHOOSE US (6-CARD ICON BENTO GRID) ================= */}
      <section className="py-16 sm:py-22 bg-white border-y border-slate-200/70">
        <div className="container-custom">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span data-gsap="fade-up" className="section-eyebrow mb-3">
              The EduPro Advantage
            </span>
            <SplitHeading
              as="h2"
              accentLastWords={2}
              text={`Why Learners Choose ${settings?.websiteName || 'EduPro Academy'}`}
              className="text-2xl sm:text-4xl font-extrabold text-dark"
            />
          </div>

          <div
            data-gsap="stagger-parent"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {whyChooseItems.map((item, idx) => {
              const IconComp = item.icon || ShieldCheck;
              return (
                <SpotlightCard key={idx} data-gsap="stagger-item" className="group p-6 sm:p-7">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white flex items-center justify-center mb-5 transition-all duration-300 group-hover:scale-110 shadow-sm">
                    <IconComp className="w-5 h-5" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-dark mb-2 group-hover:text-primary transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= 7. BALANCED CONSULTATION + STUDENT PORTAL & GUARANTEES ================= */}
      <section className="py-16 sm:py-22">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Free Consultation Form */}
            <div data-gsap="fade-up" className="lg:col-span-7 flex flex-col">
              <EnquiryForm
                heading="Book a Free 1-on-1 Course Consultation"
                subheading="Not sure which learning track fits your career goals? Drop your details and our academic advisor will guide you."
              />
            </div>

            {/* Right Column: Dark Student Portal + Icon-Rich Guarantees Card (Zero Blank Space!) */}
            <div
              data-gsap="fade-up"
              data-gsap-delay="0.1"
              className="lg:col-span-5 flex flex-col justify-between gap-6"
            >
              {/* Dark Student Login Card with Crisp White Typography */}
              <div className="bg-dark-editorial relative overflow-hidden rounded-[22px] p-7 sm:p-8 text-white shadow-elevated border border-white/15">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 w-60 h-60 rounded-full bg-accent/25 blur-3xl"
                />
                <div className="relative z-10">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 text-xs font-semibold text-white mb-4">
                    <LayoutDashboard className="w-3.5 h-3.5 text-amber-300" />
                    <span>Student Learning Portal</span>
                  </div>

                  {isAuthenticated ? (
                    <div className="space-y-4">
                      <h3 className="text-2xl font-extrabold !text-white tracking-tight">
                        Welcome back, {user?.name?.split(' ')[0]}!
                      </h3>
                      <p className="text-slate-200 text-sm leading-relaxed">
                        Jump straight into your enrolled courses, track lesson completion progress, or redeem a new course access code.
                      </p>
                      <div className="space-y-2.5 pt-1">
                        <Link
                          to="/dashboard"
                          className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-btn bg-white text-primary font-bold text-sm hover:bg-slate-50 transition-all shadow-md"
                        >
                          <span>Open Student Dashboard</span>
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                          to="/dashboard/redeem"
                          className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-btn bg-white/12 border border-white/20 text-white font-semibold text-sm hover:bg-white/20 transition-all"
                        >
                          <KeyRound className="w-4 h-4" />
                          <span>Redeem Course Access Code</span>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <h3 className="text-2xl font-extrabold !text-white mb-1.5 leading-snug">
                        Already an Enrolled Student?
                      </h3>
                      <p className="text-slate-300 text-xs sm:text-sm mb-5 leading-relaxed">
                        Sign in directly to access your video lessons, downloadable resources, orders, and course access codes.
                      </p>
                      <form onSubmit={handleQuickLogin} className="space-y-3.5">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                            Student Email
                          </label>
                          <input
                            type="email"
                            required
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="student@eduproacademy.com"
                            className="input-dark-glass"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                            Password
                          </label>
                          <input
                            type="password"
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                            className="input-dark-glass"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loggingIn}
                          className="w-full py-3.5 px-6 rounded-btn bg-primary text-white font-bold text-sm hover:opacity-95 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 shadow-md"
                        >
                          <Lock className="w-4 h-4" />
                          <span>{loggingIn ? 'Signing In...' : 'Login to Student Dashboard'}</span>
                        </button>
                      </form>
                      <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
                        <Link to="/forgot-password" className="hover:text-white hover:underline">
                          Forgot Password?
                        </Link>
                        <Link to="/register" className="font-bold text-white hover:underline">
                          Create New Account →
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Complementary Icon-Rich Enrollment & Support Benefits Card */}
              <SpotlightCard className="p-6 flex-1 flex flex-col justify-center">
                <h4 className="text-sm font-extrabold text-dark uppercase tracking-wider mb-3.5 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> What Every Student Receives
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      icon: KeyRound,
                      title: 'Backup Access Code',
                      sub: 'Instant dashboard + email delivery',
                      tone: 'bg-violet-500/10 text-violet-600',
                    },
                    {
                      icon: Headphones,
                      title: 'Direct Mentor Desk',
                      sub: 'Fast academic & technical help',
                      tone: 'bg-sky-500/10 text-sky-600',
                    },
                    {
                      icon: Award,
                      title: 'Verified Certificate',
                      sub: 'Shareable LinkedIn credentials',
                      tone: 'bg-amber-500/10 text-amber-600',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'Razorpay Protected',
                      sub: 'Encrypted UPI, Cards & NetBanking',
                      tone: 'bg-emerald-500/10 text-emerald-600',
                    },
                  ].map((b, i) => {
                    const BIcon = b.icon;
                    return (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-slate-50/90 border border-slate-100 flex items-start gap-2.5"
                      >
                        <div
                          className={`w-8 h-8 rounded-lg ${b.tone} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <BIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-dark leading-tight">{b.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{b.sub}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>

      {/* ================= DYNAMIC ADMIN CMS CUSTOM SECTIONS ================= */}
      {customSections.length > 0 && (
        <section className="py-10 space-y-8">
          <div className="container-custom space-y-8">
            {customSections.map((sec, idx) => (
              <div
                key={sec._id || idx}
                data-gsap="fade-up"
                style={{
                  backgroundColor:
                    !isDarkTheme && sec.backgroundColor ? sec.backgroundColor : undefined,
                }}
                className="card-premium rounded-3xl p-8 sm:p-12"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className={sec.image ? 'lg:col-span-7' : 'lg:col-span-12'}>
                    {sec.subtitle && <span className="section-eyebrow mb-3">{sec.subtitle}</span>}
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-dark mt-1 mb-3">
                      {sec.title}
                    </h2>
                    <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                      {sec.content}
                    </p>
                    {sec.buttonText && sec.buttonLink && (
                      <Link to={sec.buttonLink} className="btn-primary mt-6">
                        <span>{sec.buttonText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                  {sec.image && (
                    <div
                      data-gsap="image-reveal"
                      className="lg:col-span-5 overflow-hidden rounded-2xl"
                    >
                      <img
                        src={resolveMediaUrl(sec.image)}
                        alt={sec.title}
                        className="w-full h-64 sm:h-72 object-cover rounded-2xl"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================= 9. TESTIMONIALS SECTION ================= */}
      {testimonials.length > 0 && (
        <section className="py-16 sm:py-22 bg-white border-t border-slate-200/70">
          <div className="container-custom">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span data-gsap="fade-up" className="section-eyebrow mb-3">
                Learner Stories
              </span>
              <SplitHeading
                as="h2"
                accentLastWords={2}
                text="Loved by Engineers & Career Switchers"
                className="text-2xl sm:text-4xl font-extrabold text-dark"
              />
            </div>

            <div
              data-gsap="stagger-parent"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {testimonials.slice(0, 6).map((t) => (
                <SpotlightCard
                  key={t._id}
                  data-gsap="stagger-item"
                  className="p-6 sm:p-7 flex flex-col justify-between relative"
                >
                  <Quote
                    aria-hidden="true"
                    className="w-10 h-10 text-primary/10 absolute top-6 right-6"
                  />
                  <div>
                    <div className="flex items-center gap-1 text-amber-400 mb-4">
                      {Array.from({ length: t.rating || 5 }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed mb-6">
                      “{t.review}”
                    </p>
                  </div>
                  <div className="flex items-center gap-3.5 pt-4 border-t border-slate-100">
                    {t.studentImage ? (
                      <img
                        src={resolveMediaUrl(t.studentImage)}
                        alt={t.studentName}
                        className="w-11 h-11 rounded-full object-cover ring-2 ring-primary/15"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary to-accent text-white font-bold text-sm flex items-center justify-center shadow-sm">
                        {t.studentName?.charAt(0) || 'L'}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-dark truncate flex items-center gap-1.5">
                        <span>{t.studentName}</span>
                        <BadgeCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {t.role || t.course?.title || 'Verified Graduate'}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ================= 10. PREMIUM 2-COLUMN SPLIT FAQ SECTION ================= */}
      {faqs.length > 0 && (
        <section className="py-16 sm:py-22 border-t border-slate-200/70">
          <div className="container-custom">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Editorial Support Column */}
              <div data-gsap="fade-up" className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
                <div>
                  <span className="section-eyebrow mb-3">
                    <HelpCircle className="w-3.5 h-3.5" /> Knowledge & Support
                  </span>
                  <SplitHeading
                    as="h2"
                    accentLastWords={1}
                    text="Frequently Asked Questions"
                    className="text-2xl sm:text-4xl font-extrabold text-dark leading-tight"
                  />
                  <p className="text-sm sm:text-base text-slate-500 mt-3 leading-relaxed">
                    Everything you need to know about instant course unlocking, backup access codes, scholarship coupons, and completion certificates.
                  </p>
                </div>

                {/* Icon Highlights Box */}
                <SpotlightCard className="p-6 space-y-4">
                  {[
                    {
                      icon: KeyRound,
                      title: 'Instant Access & Backup Codes',
                      desc: 'Courses activate immediately after payment verification.',
                      tone: 'bg-primary/10 text-primary',
                    },
                    {
                      icon: Tag,
                      title: 'Course-Specific Coupons',
                      desc: 'Apply exclusive scholarship codes directly on product pages.',
                      tone: 'bg-emerald-500/10 text-emerald-600',
                    },
                    {
                      icon: MessageCircle,
                      title: 'Need Custom Guidance?',
                      desc: 'Our academic team responds quickly via WhatsApp & email.',
                      tone: 'bg-amber-500/10 text-amber-600',
                    },
                  ].map((item, idx) => {
                    const FIcon = item.icon;
                    return (
                      <div key={idx} className="flex items-start gap-3.5">
                        <div
                          className={`w-10 h-10 rounded-xl ${item.tone} flex items-center justify-center shrink-0`}
                        >
                          <FIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-dark">{item.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
                    <Link to="/enquiry" className="btn-primary py-2.5 px-5 text-xs">
                      <span>Ask an Advisor</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link to="/faq" className="btn-outline py-2.5 px-5 text-xs">
                      <span>All FAQs</span>
                    </Link>
                  </div>
                </SpotlightCard>
              </div>

              {/* Right Accordion Cards Column */}
              <div data-gsap="stagger-parent" className="lg:col-span-7 space-y-3.5">
                {faqs.slice(0, 6).map((faq, index) => {
                  const isOpen = openFaq === index;
                  return (
                    <div
                      key={faq._id}
                      data-gsap="stagger-item"
                      className={`rounded-2xl bg-white border overflow-hidden transition-all duration-300 ${isOpen
                        ? 'border-primary/45 shadow-elevated ring-4 ring-primary/[0.06]'
                        : 'border-slate-200/90 shadow-soft hover:border-primary/30'
                        }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : index)}
                        className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <span
                            className={`w-9 h-9 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 transition-all ${isOpen
                              ? 'bg-gradient-to-br from-primary to-accent text-white shadow-sm'
                              : 'bg-primary/10 text-primary'
                              }`}
                          >
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="font-bold text-sm sm:text-base text-dark leading-snug">
                            {faq.question}
                          </span>
                        </div>
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isOpen ? 'bg-primary/10 text-primary' : 'bg-slate-100 text-slate-500'
                            }`}
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''
                              }`}
                          />
                        </span>
                      </button>
                      <div
                        className={`grid transition-all duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                          }`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-6 pb-6 pt-3 sm:pl-[4.75rem] text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                            {faq.answer}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ================= 11. CLEAN ROYAL FINAL CTA BANNER ================= */}
      <section className="pb-16 sm:pb-24 pt-4">
        <div className="container-custom">
          <div
            data-gsap="fade-up"
            className="bg-dark-editorial rounded-[30px] p-8 sm:p-14 lg:p-16 text-center text-white shadow-elevated relative overflow-hidden border border-white/15"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[32rem] h-64 rounded-full bg-accent/25 blur-3xl"
            />
            <div className="max-w-2xl mx-auto relative z-10 space-y-5">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/12 border border-white/20 text-xs font-bold uppercase tracking-widest text-white">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Start Your Transformation
              </span>

              <h2 className="text-2xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.16] !text-white">
                {hp.finalCtaHeading ||
                  'Ready to Build Production-Grade Skills That Stand Out?'}
              </h2>

              <p className="text-slate-200 text-sm sm:text-base lg:text-lg leading-relaxed">
                {hp.finalCtaDescription ||
                  'Enroll today with instant video access, downloadable project codebases, and exclusive course coupons.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-3">
                <MagneticWrap strength={0.18}>
                  <Link
                    to="/courses"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-btn bg-primary text-white font-bold text-sm sm:text-base hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg"
                  >
                    <span>{hp.finalCtaButtonText || 'Explore All Courses'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </MagneticWrap>
                <MagneticWrap strength={0.14}>
                  <Link
                    to="/enquiry"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-btn bg-white/12 border border-white/25 text-white font-semibold text-sm sm:text-base hover:bg-white/20 hover:-translate-y-0.5 transition-all"
                  >
                    <span>Talk to an Advisor</span>
                  </Link>
                </MagneticWrap>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
