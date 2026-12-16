import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Phone, Mail } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import EnquiryForm from '../components/EnquiryForm';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

export default function ContactPage() {
  const { settings } = useTheme();
  const [cmsPage, setCmsPage] = useState(null);
  const pageRef = useRef(null);

  useGsapReveal(pageRef, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/pages/contact');
        if (active && data?.data) setCmsPage(data.data);
      } catch {
        // fallback used
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div ref={pageRef}>
      <SEOHead
        title={cmsPage?.seo?.metaTitle || 'Contact Us'}
        description="Get in touch with EduPro Academy student support, admissions, and technical assistance."
      />

      <PageHero
        eyebrow="We're Here to Help"
        title={cmsPage?.title || 'Contact EduPro Academy'}
        subtitle={
          cmsPage?.subtitle ||
          'Have a question regarding course enrollment, payment receipts, access codes, or partnerships? Reach out anytime.'
        }
        breadcrumbs={[{ label: 'Contact Us' }]}
      />

      <section className="py-12 sm:py-18">
        <div className="container-custom">
          <div
            data-gsap="stagger-parent"
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14"
          >
            <SpotlightCard data-gsap="stagger-item" className="group p-6 sm:p-7">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-dark text-lg mb-1">Email Support</h3>
              <p className="text-xs text-slate-500 mb-3">24/7 ticket & admissions inbox</p>
              <a
                href={`mailto:${settings?.contactEmail || 'support@eduproacademy.com'}`}
                className="text-sm font-bold text-primary hover:underline break-all"
              >
                {settings?.contactEmail || 'support@eduproacademy.com'}
              </a>
            </SpotlightCard>

            <SpotlightCard data-gsap="stagger-item" className="group p-6 sm:p-7">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110">
                <Phone className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-dark text-lg mb-1">Phone & WhatsApp</h3>
              <p className="text-xs text-slate-500 mb-3">Mon – Sat, 9:30 AM – 8:00 PM IST</p>
              <a
                href={`tel:${settings?.contactPhone || '+919876543210'}`}
                className="text-sm font-bold text-primary hover:underline"
              >
                {settings?.contactPhone || '+91 98765 43210'}
              </a>
            </SpotlightCard>

            <SpotlightCard data-gsap="stagger-item" className="group p-6 sm:p-7">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary group-hover:bg-gradient-to-br group-hover:from-primary group-hover:to-accent group-hover:text-white flex items-center justify-center mb-4 transition-all duration-300 group-hover:scale-110">
                <MapPin className="w-5 h-5" />
              </div>
              <h3 className="font-extrabold text-dark text-lg mb-1">Campus & HQ</h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                {settings?.address ||
                  'Level 8, Cyber Towers, Hitech City, Bengaluru, Karnataka 560103'}
              </p>
            </SpotlightCard>
          </div>

          <div data-gsap="fade-up" className="max-w-3xl mx-auto">
            <EnquiryForm
              heading="Send Us a Direct Message"
              subheading="Select a course or 'General Career Counseling' and our team will reply promptly."
            />
          </div>
        </div>
      </section>
    </div>
  );
}
