import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Search, HelpCircle } from 'lucide-react';
import SEOHead from '../components/SEOHead';
import { PageHero, SpotlightCard } from '../components/ui/AnimatedPrimitives';
import { useGsapReveal } from '../utils/gsapAnimations';
import api from '../services/api';

export default function FaqPage() {
  const [faqs, setFaqs] = useState([]);
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(null);

  useGsapReveal(pageRef, [loading, filteredCount(faqs, query)]);

  function filteredCount(list, q) {
    return list.filter(
      (f) =>
        f.question?.toLowerCase().includes(q.toLowerCase()) ||
        f.answer?.toLowerCase().includes(q.toLowerCase())
    ).length;
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/public/faqs');
        if (active) setFaqs(data?.data || []);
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

  const filtered = faqs.filter(
    (f) =>
      f.question?.toLowerCase().includes(query.toLowerCase()) ||
      f.answer?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div ref={pageRef}>
      <SEOHead
        title="Frequently Asked Questions"
        description="Answers to common questions about course access codes, validity, payments, coupons, and certificates."
      />

      <PageHero
        align="center"
        eyebrow="Help & Knowledge Base"
        title="Frequently Asked Questions"
        subtitle="Everything you need to know about courses, coupon discounts, access code activation, and learning validity."
        breadcrumbs={[{ label: 'FAQs' }]}
      >
        <div className="relative max-w-lg mx-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search questions (e.g., access code, refund, certificate)..."
            className="input-premium pl-11 py-3.5 shadow-soft bg-white/95"
          />
        </div>
      </PageHero>

      <section className="py-12 sm:py-18">
        <div className="container-custom max-w-3xl">
          {loading ? (
            <div className="space-y-3.5 animate-pulse">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 bg-slate-200 rounded-2xl" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div data-gsap="stagger-parent" className="space-y-3.5">
              {filtered.map((faq, idx) => {
                const open = openIdx === idx;
                return (
                  <div
                    key={faq._id || idx}
                    data-gsap="stagger-item"
                    className={`card-premium overflow-hidden transition-all duration-300 ${
                      open ? 'border-primary/40 shadow-elevated' : 'hover:border-primary/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIdx(open ? -1 : idx)}
                      className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5">
                        <span
                          className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors ${
                            open ? 'bg-primary text-white' : 'bg-primary/8 text-primary'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-bold text-dark text-sm sm:text-base">
                          {faq.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-primary shrink-0 transition-transform duration-300 ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`grid transition-all duration-300 ease-out ${
                        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="px-6 pb-5 pt-2 pl-[4.25rem] border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
                          {faq.answer}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <SpotlightCard className="p-10 text-center">
              <HelpCircle className="w-10 h-10 text-primary mx-auto mb-3" />
              <p className="font-extrabold text-dark text-lg">No matching FAQs found</p>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-5">
                Still have a question? Send our academic team an enquiry directly.
              </p>
              <Link to="/enquiry" className="btn-primary text-sm">
                <span>Ask a Question</span>
              </Link>
            </SpotlightCard>
          )}
        </div>
      </section>
    </div>
  );
}
