import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  Youtube,
  Linkedin,
  Twitter,
  Instagram,
  Facebook,
  MessageCircle,
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { resolveMediaUrl } from '../utils/formatters';
import { useGsapReveal } from '../utils/gsapAnimations';
import api from '../services/api';

export default function Footer() {
  const { settings, footerConfig } = useTheme();
  const toast = useToast();
  const footerRef = useRef(null);
  const [popularCourses, setPopularCourses] = useState([]);
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  useGsapReveal(footerRef, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/courses?limit=5&sort=popular');
        if (active && data?.data?.courses) {
          setPopularCourses(data.data.courses.slice(0, 5));
        }
      } catch {
        // silent fallback
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const content = footerConfig?.content || {};
  const news = footerConfig?.newsletter || {};
  const copy = footerConfig?.copyright || {};
  const design = footerConfig?.design || {};
  const social = footerConfig?.socialMedia || {};
  const layout = footerConfig?.layout || 'four_column';

  const companyName = content.companyName || settings?.websiteName || 'IT Learning Institute';
  const companyDesc =
    content.companyDescription ||
    settings?.footerDescription ||
    'Industry-focused IT training and online certification platform delivering hands-on coding bootcamps, live projects, instant course access codes, and career mentorship.';
  const contactPhone = content.contactPhone || settings?.contactPhone || '+91 7610541166';
  const whatsappNumber =
    content.whatsappNumber ||
    settings?.whatsappNumber ||
    settings?.contactPhone ||
    '+91 7610541166';
  const contactEmail = content.contactEmail || settings?.contactEmail || 'support@eduproacademy.com';
  const officeAddress =
    content.officeAddress || settings?.address || 'Level 8, Cyber Towers, Bengaluru, India';
  const businessHours = content.businessHours || 'Mon – Sat: 9:30 AM – 8:00 PM IST';
  const footerLogo = content.footerLogo || settings?.logo || '';
  const logoHeight = content.logoHeight || 42;
  const showCompanyNameNextToLogo = Boolean(content.showCompanyNameNextToLogo);
  const showWhatsappCard = content.showWhatsappCard !== false;
  const showMobileWhatsappBar = content.showMobileWhatsappBar !== false;
  const showTrustBadge = content.showTrustBadge !== false;
  const trustBadgeText = content.trustBadgeText || 'Secure Razorpay Verified';
  const showAdminPortalLink = content.showAdminPortalLink !== false;

  const waDigits = String(whatsappNumber || '').replace(/[^0-9]/g, '');
  const whatsappChatUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        `Hello ${companyName}, I would like guidance on your online courses.`
      )}`
    : '';

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribing(true);
    try {
      await api.post('/public/newsletter', { email: email.trim() });
      toast.success(
        news.successMessage || 'Subscribed to course launch updates & exclusive coupon alerts!'
      );
      setEmail('');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Could not subscribe right now');
    } finally {
      setSubscribing(false);
    }
  };

  const columns =
    footerConfig?.columns?.length > 0
      ? footerConfig.columns.filter((c) => c.enabled !== false)
      : [
          { id: 'pop', heading: 'Popular Courses', columnType: 'popular_courses', links: [] },
          {
            id: 'quick',
            heading: 'Quick Links',
            columnType: 'links',
            links: [
              { label: 'About Us', url: '/about' },
              { label: 'All Courses', url: '/courses' },
              { label: 'Categories', url: '/categories' },
              { label: 'Offers & Coupons', url: '/offers' },
              { label: 'Tech Blog', url: '/blog' },
              { label: 'FAQs', url: '/faq' },
              { label: 'Contact Us', url: '/contact' },
            ],
          },
          { id: 'contact', heading: 'Contact & Support', columnType: 'contact', links: [] },
        ];

  const bottomLinks =
    copy.bottomLinks?.length > 0
      ? copy.bottomLinks
      : [
          { label: 'Privacy Policy', url: '/privacy-policy' },
          { label: 'Terms & Conditions', url: '/terms-and-conditions' },
          { label: 'Refund Policy', url: '/refund-policy' },
        ];

  const adminPortalUrl = import.meta.env.VITE_ADMIN_PORTAL_URL || 'http://localhost:5174/admin';
  const socialBtnSize = design.socialIconSize || 38;
  const hoverLinkColor = design.hoverColor || '#F97316';

  return (
    <>
      <footer
        ref={footerRef}
        style={{
          backgroundColor:
            design.backgroundColor || settings?.theme?.footerBackground || '#111827',
          color: design.textColor || '#94A3B8',
          fontFamily: design.fontFamily ? `'${design.fontFamily}', 'Poppins', sans-serif` : undefined,
          fontSize: design.fontSize || '14px',
          paddingTop: `${design.paddingY || 64}px`,
          '--footer-link-hover': hoverLinkColor,
        }}
        className={`relative overflow-hidden ${
          showMobileWhatsappBar && whatsappChatUrl ? 'pb-24 md:pb-10' : 'pb-10'
        } border-t border-slate-800/80`}
      >
        {/* Top Luminous Brand Line & Warm Ambient Glow */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-primary/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-primary/12 blur-3xl"
        />

        <div className="container-custom relative z-10">
          {/* Dynamic Newsletter Banner */}
          {news.enabled !== false && (
            <div
              data-gsap="fade-up"
              style={{
                background: news.backgroundColor
                  ? news.backgroundColor
                  : 'linear-gradient(125deg, rgb(var(--color-primary-rgb)) 0%, rgb(var(--color-secondary-rgb)) 100%)',
              }}
              className="relative overflow-hidden rounded-3xl p-6 sm:p-10 mb-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-elevated border border-white/15"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl"
              />
              <div className="max-w-xl relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold uppercase tracking-widest mb-2.5">
                  <Sparkles className="w-3 h-3" /> Career & Course Dispatch
                </span>
                <h3 className="text-xl sm:text-2xl lg:text-[1.65rem] font-extrabold !text-white mb-1.5 leading-snug">
                  {news.heading || 'Get Course Launch Alerts & Exclusive Discount Coupons'}
                </h3>
                <p className="text-white/85 text-sm leading-relaxed">
                  {news.description ||
                    'Join thousands of developers and learners receiving weekly IT career roadmaps and special offers.'}
                </p>
              </div>
              <form
                onSubmit={handleNewsletter}
                className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5 relative z-10"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={news.placeholder || 'Enter your email address'}
                  className="px-4 py-3.5 rounded-xl bg-white/95 text-dark text-sm w-full sm:w-72 focus:outline-none focus:ring-4 focus:ring-white/30 shadow-sm"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#111827] text-white text-sm font-semibold hover:bg-slate-900 hover:-translate-y-0.5 transition-all shrink-0 shadow-md"
                >
                  <Send className="w-4 h-4" />
                  {subscribing ? 'Joining...' : news.buttonText || 'Subscribe'}
                </button>
              </form>
            </div>
          )}

          {/* Main Footer Grid */}
          {layout !== 'minimal' && (
            <div
              data-gsap="stagger-parent"
              style={{
                borderBottom: `1px solid ${design.borderColor || 'rgba(30, 41, 59, 0.8)'}`,
                gap: `${design.columnGap || 36}px`,
              }}
              className={`grid grid-cols-1 md:grid-cols-2 ${
                layout === 'three_column' ? 'lg:grid-cols-3' : 'lg:grid-cols-12'
              } pb-12`}
            >
              {/* Brand & Desktop WhatsApp Left Column */}
              <div
                data-gsap="stagger-item"
                className={layout === 'three_column' ? 'space-y-4' : 'lg:col-span-4 space-y-4'}
              >
                <Link to="/" className="inline-flex items-center gap-2.5 group">
                  {footerLogo ? (
                    <img
                      src={resolveMediaUrl(footerLogo)}
                      alt={companyName}
                      style={{ height: `${logoHeight}px`, width: 'auto' }}
                      className="object-contain bg-white/95 px-2.5 py-1.5 rounded-xl shadow-sm"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center shadow-md shadow-primary/30 group-hover:scale-105 transition-transform">
                      <Code2 className="w-5 h-5" />
                    </div>
                  )}
                  {(!footerLogo || showCompanyNameNextToLogo) && (
                    <span
                      style={{ color: design.headingColor || '#FFFFFF' }}
                      className="font-heading font-extrabold text-xl tracking-tight"
                    >
                      {companyName}
                    </span>
                  )}
                </Link>

                <p className="text-sm leading-relaxed text-slate-400">{companyDesc}</p>

                {/* Social Icons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {[
                    ['youtube', Youtube, settings?.socialLinks?.youtube],
                    ['linkedin', Linkedin, settings?.socialLinks?.linkedin],
                    ['instagram', Instagram, settings?.socialLinks?.instagram],
                    ['x', Twitter, settings?.socialLinks?.twitter],
                    ['facebook', Facebook, ''],
                  ].map(([key, Icon, fallbackUrl]) => {
                    const cfg = social[key];
                    const active = key === 'facebook' ? Boolean(cfg?.enabled) : cfg?.enabled !== false;
                    const targetUrl = cfg?.url || fallbackUrl;
                    if (!active || !targetUrl) return null;
                    return (
                      <a
                        key={key}
                        href={targetUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={key}
                        style={{ width: `${socialBtnSize}px`, height: `${socialBtnSize}px` }}
                        className="rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                      >
                        <Icon className="w-4 h-4" />
                      </a>
                    );
                  })}
                  {whatsappChatUrl && (
                    <a
                      href={whatsappChatUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                      style={{ width: `${socialBtnSize}px`, height: `${socialBtnSize}px` }}
                      className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500 text-emerald-400 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all md:hidden"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                </div>

                {/* Desktop Footer-Left Premium WhatsApp Quick-Connect Card */}
                {showWhatsappCard && whatsappChatUrl && (
                  <a
                    href={whatsappChatUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hidden md:flex items-center justify-between gap-3.5 mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-teal-500/10 border border-emerald-500/30 hover:border-emerald-400/70 hover:from-emerald-500/22 hover:to-teal-500/18 transition-all duration-300 group shadow-[0_10px_28px_-10px_rgba(16,185,129,0.35)]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/30 group-hover:scale-105 transition-transform">
                        <MessageCircle className="w-5 h-5 fill-white/20" />
                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80" />
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border-2 border-[#111827]" />
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400 block">
                          Online • Instant Support
                        </span>
                        <span className="text-sm font-extrabold text-white block truncate">
                          Chat on WhatsApp
                        </span>
                        <span className="text-xs text-slate-300/90 block truncate">
                          {whatsappNumber}
                        </span>
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 group-hover:bg-emerald-500 group-hover:text-white flex items-center justify-center shrink-0 transition-all">
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </a>
                )}
              </div>

              {/* Dynamic Columns */}
              {columns.map((col, idx) => {
                const colSpan =
                  layout === 'three_column'
                    ? ''
                    : col.columnType === 'contact'
                    ? 'lg:col-span-3'
                    : columns.length <= 3 && idx === 0
                    ? 'lg:col-span-3'
                    : 'lg:col-span-2';

                return (
                  <div key={col.id || idx} data-gsap="stagger-item" className={colSpan}>
                    <h4
                      style={{ color: design.headingColor || '#FFFFFF' }}
                      className="font-heading font-bold text-xs uppercase tracking-[0.16em] mb-4"
                    >
                      {col.heading}
                    </h4>

                    {col.columnType === 'popular_courses' ? (
                      <ul className="space-y-2.5">
                        {popularCourses.length > 0 ? (
                          popularCourses.map((c) => (
                            <li key={c._id}>
                              <Link
                                to={`/course/${c.slug}`}
                                style={{ color: design.linkColor || '#CBD5E1' }}
                                className="inline-flex items-center gap-1.5 hover:!text-[var(--footer-link-hover)] hover:translate-x-1 transition-all duration-200 line-clamp-1"
                              >
                                <span>{c.title}</span>
                              </Link>
                            </li>
                          ))
                        ) : (
                          <li>
                            <Link
                              to="/courses"
                              className="hover:!text-[var(--footer-link-hover)] hover:translate-x-1 inline-block transition-all"
                            >
                              All Industry Courses
                            </Link>
                          </li>
                        )}
                      </ul>
                    ) : col.columnType === 'contact' ? (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-primary shrink-0 mt-1" />
                          <span>{officeAddress}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Phone className="w-4 h-4 text-primary shrink-0" />
                          <a href={`tel:${contactPhone}`} className="hover:text-white transition-colors">
                            {contactPhone}
                          </a>
                        </div>
                        {whatsappChatUrl && (
                          <div className="flex items-center gap-2.5">
                            <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                            <a
                              href={whatsappChatUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-white transition-colors"
                            >
                              WhatsApp: {whatsappNumber}
                            </a>
                          </div>
                        )}
                        <div className="flex items-center gap-2.5">
                          <Mail className="w-4 h-4 text-primary shrink-0" />
                          <a
                            href={`mailto:${contactEmail}`}
                            className="hover:text-white transition-colors break-all"
                          >
                            {contactEmail}
                          </a>
                        </div>
                        {businessHours && (
                          <div className="flex items-center gap-2.5 text-xs opacity-80">
                            <Clock className="w-4 h-4 text-primary shrink-0" />
                            <span>{businessHours}</span>
                          </div>
                        )}
                        {showTrustBadge && (
                          <div className="pt-1.5">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-emerald-400 font-medium">
                              <ShieldCheck className="w-4 h-4" /> {trustBadgeText}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <ul className="space-y-2.5">
                        {(col.links || [])
                          .filter((l) => l.enabled !== false)
                          .map((lnk, lIdx) => {
                            const isExternal = lnk.url?.startsWith('http');
                            return (
                              <li key={lnk.id || lIdx}>
                                {isExternal ? (
                                  <a
                                    href={lnk.url}
                                    target={lnk.openInNewTab ? '_blank' : undefined}
                                    rel="noreferrer"
                                    style={{ color: design.linkColor || '#CBD5E1' }}
                                    className="inline-flex items-center gap-1 hover:!text-[var(--footer-link-hover)] hover:translate-x-1 transition-all duration-200"
                                  >
                                    <span>{lnk.label}</span>
                                  </a>
                                ) : (
                                  <Link
                                    to={lnk.url || '/'}
                                    target={lnk.openInNewTab ? '_blank' : undefined}
                                    style={{ color: design.linkColor || '#CBD5E1' }}
                                    className="inline-flex items-center gap-1 hover:!text-[var(--footer-link-hover)] hover:translate-x-1 transition-all duration-200"
                                  >
                                    <span>{lnk.label}</span>
                                  </Link>
                                )}
                              </li>
                            );
                          })}
                        {showAdminPortalLink && idx === 1 && (
                          <li>
                            <a
                              href={adminPortalUrl}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-primary hover:translate-x-1 transition-all duration-200"
                            >
                              <span>Admin Control Center</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Copyright Row */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>
              © {copy.copyrightYear || new Date().getFullYear()} {companyName}.{' '}
              {copy.copyrightText || 'All rights reserved.'}
              {copy.poweredByText ? ` • ${copy.poweredByText}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-5">
              {bottomLinks.map((bl, i) => (
                <Link
                  key={i}
                  to={bl.url || '/'}
                  className="hover:!text-[var(--footer-link-hover)] transition-colors"
                >
                  {bl.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* Phone / Mobile Sticky Bottom WhatsApp Quick-Chat Bar (Hidden on Desktop) */}
      {showMobileWhatsappBar && whatsappChatUrl && (
        <div className="fixed bottom-3 inset-x-3 z-40 md:hidden">
          <a
            href={whatsappChatUrl}
            target="_blank"
            rel="noreferrer"
            title={`Chat on WhatsApp (${whatsappNumber})`}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#065F46] via-emerald-600 to-teal-600 text-white shadow-[0_14px_32px_-6px_rgba(16,185,129,0.65)] border border-emerald-300/30 active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 fill-white/25" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-200 opacity-85" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-300" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-white leading-tight truncate">
                  Chat on WhatsApp
                </p>
                <p className="text-[11px] text-emerald-100 truncate">
                  Instant Course & Admission Help
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white text-emerald-700 text-xs font-extrabold shrink-0 shadow-sm">
              <span>Chat Now</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>
      )}
    </>
  );
}
