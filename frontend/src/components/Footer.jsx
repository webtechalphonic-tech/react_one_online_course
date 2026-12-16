import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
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

  const companyName = content.companyName || settings?.websiteName || 'EduPro Academy';
  const companyDesc =
    content.companyDescription ||
    settings?.footerDescription ||
    'Premium online learning platform delivering industry-vetted courses, real-world capstone projects, instant course access codes, and career mentorship.';
  const contactPhone = content.contactPhone || settings?.contactPhone || '+91 98765 43210';
  const whatsappNumber =
    content.whatsappNumber ||
    settings?.whatsappNumber ||
    settings?.contactPhone ||
    '+91 98765 43210';
  const contactEmail = content.contactEmail || settings?.contactEmail || 'support@eduproacademy.com';
  const officeAddress =
    content.officeAddress || settings?.address || 'Level 8, Cyber Towers, Bengaluru, India';
  const businessHours = content.businessHours || 'Mon – Sat: 9:30 AM – 8:00 PM IST';
  const footerLogo = content.footerLogo || settings?.logo || '';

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
        news.successMessage || 'Subscribed to EduPro learning updates & exclusive coupon alerts!'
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
              { label: 'Engineering Blog', url: '/blog' },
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

  return (
    <>
      <footer
        ref={footerRef}
        style={{
          backgroundColor: design.backgroundColor || '#0B1020',
          color: design.textColor || '#94A3B8',
          fontFamily: design.fontFamily ? `'${design.fontFamily}', 'Poppins', sans-serif` : undefined,
        }}
        className="relative overflow-hidden pt-16 pb-8 border-t border-slate-800/80"
      >
        {/* Top Luminous Gradient Line & Ambient Orbs */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-accent/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/4 w-96 h-96 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-10 w-80 h-80 rounded-full bg-accent/10 blur-3xl"
        />

        <div className="container-custom relative z-10">
          {/* Dynamic Glassmorphic Newsletter Command Bar */}
          {news.enabled !== false && (
            <div
              data-gsap="fade-up"
              style={{
                background: news.backgroundColor
                  ? news.backgroundColor
                  : 'linear-gradient(125deg, rgb(var(--color-secondary-rgb)) 0%, rgb(var(--color-primary-rgb)) 60%, rgb(var(--color-accent-rgb)) 100%)',
              }}
              className="relative overflow-hidden rounded-3xl p-6 sm:p-10 mb-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-elevated border border-white/15"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl"
              />
              <div className="max-w-xl relative z-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-bold uppercase tracking-widest mb-2.5">
                  <Sparkles className="w-3 h-3" /> Insider Dispatch
                </span>
                <h3 className="text-xl sm:text-2xl lg:text-[1.65rem] font-extrabold text-white mb-1.5 leading-snug">
                  {news.heading || 'Get Course Launch Alerts & Exclusive Discount Coupons'}
                </h3>
                <p className="text-indigo-100/90 text-sm leading-relaxed">
                  {news.description ||
                    'Join 25,000+ engineers and lifelong learners receiving weekly career roadmaps and special offers.'}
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
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-900 hover:-translate-y-0.5 transition-all shrink-0 shadow-md"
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
              style={{ borderBottom: `1px solid ${design.borderColor || 'rgba(30, 41, 59, 0.8)'}` }}
              className={`grid grid-cols-1 md:grid-cols-2 ${
                layout === 'three_column' ? 'lg:grid-cols-3' : 'lg:grid-cols-12'
              } gap-10 pb-12`}
            >
              {/* Brand Column */}
              <div
                data-gsap="stagger-item"
                className={layout === 'three_column' ? '' : 'lg:col-span-4 space-y-4'}
              >
                <Link to="/" className="inline-flex items-center gap-2.5 group">
                  {footerLogo ? (
                    <img
                      src={resolveMediaUrl(footerLogo)}
                      alt={companyName}
                      className="h-9 w-auto object-contain"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent text-white flex items-center justify-center shadow-md shadow-primary/25 group-hover:scale-105 transition-transform">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                  )}
                  <span
                    style={{ color: design.headingColor || '#FFFFFF' }}
                    className="font-heading font-extrabold text-xl tracking-tight"
                  >
                    {companyName}
                  </span>
                </Link>

                <p className="text-sm leading-relaxed mt-3 text-slate-400">{companyDesc}</p>

                {/* Social Icons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  {social.youtube?.enabled !== false &&
                    (social.youtube?.url || settings?.socialLinks?.youtube) && (
                      <a
                        href={social.youtube?.url || settings.socialLinks.youtube}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="YouTube"
                        className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                      >
                        <Youtube className="w-4 h-4" />
                      </a>
                    )}
                  {social.linkedin?.enabled !== false &&
                    (social.linkedin?.url || settings?.socialLinks?.linkedin) && (
                      <a
                        href={social.linkedin?.url || settings.socialLinks.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="LinkedIn"
                        className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                      >
                        <Linkedin className="w-4 h-4" />
                      </a>
                    )}
                  {social.instagram?.enabled !== false &&
                    (social.instagram?.url || settings?.socialLinks?.instagram) && (
                      <a
                        href={social.instagram?.url || settings.socialLinks.instagram}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Instagram"
                        className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                      >
                        <Instagram className="w-4 h-4" />
                      </a>
                    )}
                  {social.x?.enabled !== false &&
                    (social.x?.url || settings?.socialLinks?.twitter) && (
                      <a
                        href={social.x?.url || settings.socialLinks.twitter}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="X"
                        className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                      >
                        <Twitter className="w-4 h-4" />
                      </a>
                    )}
                  {social.facebook?.enabled && social.facebook?.url && (
                    <a
                      href={social.facebook.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Facebook"
                      className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:border-primary hover:bg-primary text-slate-300 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                    >
                      <Facebook className="w-4 h-4" />
                    </a>
                  )}
                  {whatsappChatUrl && (
                    <a
                      href={whatsappChatUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                      className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500 text-emerald-400 hover:text-white hover:-translate-y-0.5 flex items-center justify-center transition-all"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  )}
                </div>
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
                      <ul className="space-y-2.5 text-sm">
                        {popularCourses.length > 0 ? (
                          popularCourses.map((c) => (
                            <li key={c._id}>
                              <Link
                                to={`/course/${c.slug}`}
                                style={{ color: design.linkColor || '#94A3B8' }}
                                className="inline-flex items-center gap-1.5 hover:text-white hover:translate-x-1 transition-all duration-200 line-clamp-1"
                              >
                                <span>{c.title}</span>
                              </Link>
                            </li>
                          ))
                        ) : (
                          <li>
                            <Link
                              to="/courses"
                              className="hover:text-white hover:translate-x-1 inline-block transition-all"
                            >
                              All Industry Courses
                            </Link>
                          </li>
                        )}
                      </ul>
                    ) : col.columnType === 'contact' ? (
                      <div className="space-y-3 text-sm">
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-accent shrink-0 mt-1" />
                          <span>{officeAddress}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Phone className="w-4 h-4 text-accent shrink-0" />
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
                          <Mail className="w-4 h-4 text-accent shrink-0" />
                          <a
                            href={`mailto:${contactEmail}`}
                            className="hover:text-white transition-colors"
                          >
                            {contactEmail}
                          </a>
                        </div>
                        {businessHours && (
                          <div className="flex items-center gap-2.5 text-xs opacity-80">
                            <Clock className="w-4 h-4 text-accent shrink-0" />
                            <span>{businessHours}</span>
                          </div>
                        )}
                        <div className="pt-1.5">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-emerald-400 font-medium">
                            <ShieldCheck className="w-4 h-4" /> Secure Razorpay Verified
                          </span>
                        </div>
                      </div>
                    ) : (
                      <ul className="space-y-2.5 text-sm">
                        {(col.links || [])
                          .filter((l) => l.enabled !== false)
                          .map((lnk, lIdx) => (
                            <li key={lnk.id || lIdx}>
                              <Link
                                to={lnk.url || '/'}
                                style={{ color: design.linkColor || '#94A3B8' }}
                                className="inline-flex items-center gap-1 hover:text-white hover:translate-x-1 transition-all duration-200"
                              >
                                <span>{lnk.label}</span>
                              </Link>
                            </li>
                          ))}
                        {idx === 1 && (
                          <li>
                            <a
                              href={adminPortalUrl}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-accent hover:translate-x-1 transition-all duration-200"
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
            </p>
            <div className="flex flex-wrap items-center gap-5">
              {bottomLinks.map((bl, i) => (
                <Link key={i} to={bl.url || '/'} className="hover:text-slate-200 transition-colors">
                  {bl.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Quick-Chat Button */}
      {whatsappChatUrl && (
        <a
          href={whatsappChatUrl}
          target="_blank"
          rel="noreferrer"
          title={`Chat on WhatsApp (${whatsappNumber})`}
          className="fixed bottom-5 left-5 z-40 group inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-[0_12px_28px_-6px_rgba(16,185,129,0.55)] hover:-translate-y-0.5 hover:scale-105 transition-all duration-300"
        >
          <MessageCircle className="w-5 h-5 fill-white/20 group-hover:rotate-6 transition-transform" />
          <span className="hidden sm:inline">Chat on WhatsApp</span>
        </a>
      )}
    </>
  );
}
