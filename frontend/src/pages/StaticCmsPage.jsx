import React, { useState, useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import EnquiryForm from '../components/EnquiryForm';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { resolveMediaUrl } from '../utils/formatters';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

const DEFAULT_PAGES = {
  about: {
    title: 'About EduPro Academy',
    subtitle: 'Empowering Learners With Production-Grade Tech & Business Education',
    sections: [
      {
        title: 'Our Mission & Academic Philosophy',
        subtitle: 'Who We Are',
        content:
          'EduPro Academy was founded by principal engineers, data scientists, and product leaders to bridge the gap between theoretical tutorials and real-world engineering ownership.\n\nEvery course on our platform combines structured video modules, architectural deep-dives, downloadable production starter kits, and milestone assessments.',
        image:
          'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=1000&q=80',
        enabled: true,
      },
      {
        title: 'Built for Measurable Career Outcomes',
        subtitle: 'Why Thousands Trust Us',
        content:
          'Whether you are launching your first full-stack application, transitioning into AI engineering, or scaling distributed cloud systems, our curriculum emphasizes practical mastery, clean architecture, and real portfolio artifacts.',
        buttonText: 'Explore Our Courses',
        buttonLink: '/courses',
        enabled: true,
      },
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    subtitle: 'How We Collect, Protect, and Process Your Personal Information',
    sections: [
      {
        title: '1. Information We Collect',
        content:
          'We collect account details (name, email address, phone number), enrollment and learning progress records, and transaction metadata necessary to deliver your courses, certificates, and support notifications.',
        enabled: true,
      },
      {
        title: '2. Payment Security',
        content:
          'All payments are processed securely through PCI-DSS compliant Razorpay gateways. EduPro Academy never stores your raw credit/debit card numbers, UPI PINs, or net banking credentials on our servers.',
        enabled: true,
      },
      {
        title: '3. Data Protection & Your Rights',
        content:
          'We use industry-standard encryption, HTTP-only authentication tokens, and strict role-based access controls. You may request profile updates or account data export anytime by contacting our support desk.',
        enabled: true,
      },
    ],
  },
  'terms-and-conditions': {
    title: 'Terms & Conditions',
    subtitle: 'Platform Usage Guidelines, Intellectual Property & Enrollment Terms',
    sections: [
      {
        title: '1. License & Personal Course Access',
        content:
          'Upon purchasing a course or redeeming an official EduPro Course Access Code, you are granted a personal, non-transferable license to stream lessons and download learning resources for the specified validity duration.',
        enabled: true,
      },
      {
        title: '2. Intellectual Property Protection',
        content:
          'All course videos, project blueprints, PDFs, and assessments remain the exclusive intellectual property of EduPro Academy. Unauthorized redistribution, screen-recording piracy, or account sharing may result in access suspension.',
        enabled: true,
      },
      {
        title: '3. Pricing & Promotional Coupons',
        content:
          'Course prices, promotional offers, and coupon codes are validated server-side at checkout and are subject to configured validity dates and usage limits.',
        enabled: true,
      },
    ],
  },
  'refund-policy': {
    title: 'Refund & Cancellation Policy',
    subtitle: 'Transparent Guidelines for Course Purchases & Support Resolution',
    sections: [
      {
        title: '1. 7-Day Review Window',
        content:
          'Eligible course purchases qualify for a refund review within 7 calendar days of purchase provided less than 20% of the protected video curriculum has been consumed and no completion certificate has been issued.',
        enabled: true,
      },
      {
        title: '2. Redeemed Third-Party / Bulk Access Codes',
        content:
          'Courses activated via bulk or corporate access codes are governed by the respective institutional agreement and cannot be refunded for individual cash payouts.',
        enabled: true,
      },
      {
        title: '3. How to Request Assistance',
        content:
          'Reach out to our support desk with your Order ID (e.g., EDU-2026-XXXXX). Approved refunds are credited back to the original payment method within 5–7 business days.',
        buttonText: 'Contact Support Desk',
        buttonLink: '/contact',
        enabled: true,
      },
    ],
  },
};

export default function StaticCmsPage({ pageSlug }) {
  const params = useParams();
  const { isDarkTheme } = useTheme();
  const pageRef = useRef(null);
  const effectiveSlug = pageSlug || params.slug || 'about';
  const fallback = DEFAULT_PAGES[effectiveSlug] || {
    title: effectiveSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    subtitle: '',
    sections: [],
  };
  const [pageData, setPageData] = useState(fallback);
  const [loading, setLoading] = useState(true);

  useGsapReveal(pageRef, [loading, effectiveSlug, pageData?.sections?.length]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPageData(DEFAULT_PAGES[effectiveSlug] || fallback);
    (async () => {
      try {
        const isDraft = window.location.search.includes('preview=draft');
        const { data } = await api.get(
          `/public/pages/${effectiveSlug}${isDraft ? '?preview=draft' : ''}`
        );
        if (active && data?.data) {
          setPageData(data.data);
        }
      } catch {
        // use clean fallback
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [effectiveSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeSections = (pageData?.sections || [])
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div ref={pageRef}>
      <SEOHead
        title={pageData?.seo?.metaTitle || pageData?.title}
        description={pageData?.seo?.metaDescription || pageData?.subtitle}
      />

      <PageHero
        eyebrow="EduPro Academy"
        title={pageData?.title || ''}
        subtitle={pageData?.subtitle || ''}
        breadcrumbs={[{ label: pageData?.title || effectiveSlug }]}
      />

      {/* Dynamic CMS Sections */}
      <section className="py-12 sm:py-18">
        <div className="container-custom max-w-5xl space-y-8">
          {loading ? (
            <div className="space-y-5 animate-pulse">
              <div className="h-48 bg-slate-200 rounded-3xl" />
              <div className="h-48 bg-slate-200 rounded-3xl" />
            </div>
          ) : (
            activeSections.map((sec, idx) => (
              <SpotlightCard
                key={sec._id || idx}
                data-gsap="fade-up"
                style={{
                  backgroundColor:
                    !isDarkTheme &&
                    sec.backgroundColor &&
                    sec.backgroundColor.toUpperCase() !== '#FFFFFF'
                      ? sec.backgroundColor
                      : undefined,
                }}
                className="p-7 sm:p-11"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                  <div className={sec.image ? 'md:col-span-7' : 'md:col-span-12'}>
                    {sec.subtitle && <span className="section-eyebrow mb-3">{sec.subtitle}</span>}
                    {sec.title && (
                      <h2 className="text-xl sm:text-3xl font-extrabold text-dark mb-3.5 tracking-tight">
                        {sec.title}
                      </h2>
                    )}
                    <div className="text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                      {sec.content}
                    </div>
                    {sec.sectionType === 'custom_html' && sec.customHtml && (
                      <div
                        className="mt-4 prose max-w-none text-sm"
                        dangerouslySetInnerHTML={{ __html: sec.customHtml }}
                      />
                    )}
                    {sec.sectionType === 'video' && sec.videoUrl && (
                      <video
                        src={resolveMediaUrl(sec.videoUrl)}
                        controls
                        className="mt-5 w-full rounded-2xl shadow-soft"
                      />
                    )}
                    {sec.sectionType === 'contact_form' && (
                      <div className="mt-6">
                        <EnquiryForm compact heading={sec.title || 'Get in Touch'} />
                      </div>
                    )}
                    {Array.isArray(sec.highlights) && sec.highlights.length > 0 && (
                      <ul className="mt-5 space-y-2.5">
                        {sec.highlights.map((pt, i) => (
                          <li key={i} className="flex items-center gap-2.5 text-sm text-slate-700">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {sec.buttonText && sec.buttonLink && (
                      <Link to={sec.buttonLink} className="btn-primary mt-6 text-sm">
                        <span>{sec.buttonText}</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                  {sec.image && (
                    <div
                      data-gsap="image-reveal"
                      className="md:col-span-5 overflow-hidden rounded-2xl"
                    >
                      <img
                        src={resolveMediaUrl(sec.image)}
                        alt={sec.title || pageData?.title}
                        className="w-full h-64 sm:h-72 object-cover rounded-2xl shadow-soft"
                      />
                    </div>
                  )}
                </div>
              </SpotlightCard>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
