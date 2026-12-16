import React, { useRef } from 'react';
import { PhoneCall, Mail, Clock, ShieldCheck } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import EnquiryForm from '../components/EnquiryForm';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import { useTheme } from '../context/ThemeContext';

export default function EnquiryPage() {
  const { settings } = useTheme();
  const pageRef = useRef(null);

  useGsapReveal(pageRef, []);

  return (
    <div ref={pageRef}>
      <SEOHead
        title="Course Enquiry & Academic Counseling"
        description="Have questions about syllabus, career outcomes, or corporate batches? Reach out to EduPro Academy advisors."
      />

      <PageHero
        dark={true}
        align="center"
        eyebrow="Academic Advisory Desk"
        title="Get Personalized Course Guidance"
        subtitle="Select any course you are interested in below. Our academic counselors respond within a few hours with syllabus PDFs and scholarship eligibility."
        breadcrumbs={[{ label: 'Enquire Now' }]}
      />

      <section className="py-12 sm:py-18">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div data-gsap="fade-up" className="lg:col-span-7">
              <EnquiryForm
                heading="Submit Your Course Enquiry"
                subheading="Choose your interested course manually below and share your questions."
              />
            </div>

            <div data-gsap="stagger-parent" className="lg:col-span-5 space-y-5">
              <SpotlightCard data-gsap="stagger-item" className="p-6 sm:p-7 space-y-4">
                <h3 className="font-heading font-extrabold text-lg text-dark">
                  Direct Admissions Support
                </h3>
                <div className="flex items-start gap-3.5 text-sm">
                  <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-dark">Admissions Helpline</p>
                    <p className="text-slate-500">{settings?.contactPhone || '+91 98765 43210'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 text-sm">
                  <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-dark">Email Desk</p>
                    <p className="text-slate-500">
                      {settings?.contactEmail || 'support@eduproacademy.com'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 text-sm">
                  <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-dark">Counseling Hours</p>
                    <p className="text-slate-500">Monday – Saturday, 9:30 AM to 8:00 PM IST</p>
                  </div>
                </div>
              </SpotlightCard>

              <SpotlightCard
                data-gsap="stagger-item"
                className="p-6 sm:p-7 bg-gradient-to-br from-primary/[0.06] via-white to-accent/[0.08] border-primary/20"
              >
                <div className="flex items-center gap-2 text-primary font-extrabold text-sm mb-2">
                  <ShieldCheck className="w-5 h-5" /> Team & Corporate Training
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Need bulk access codes for 5+ engineers or university cohorts? Mention your team size in the enquiry form for custom bulk access code issuance.
                </p>
              </SpotlightCard>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
