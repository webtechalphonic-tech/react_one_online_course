import React from 'react';
import {
  Code2,
  KeyRound,
  Award,
  Headphones,
  FolderDown,
  Briefcase,
  Clock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const DEFAULT_MARQUEE_ITEMS = [
  {
    icon: Code2,
    label: '100% Practical Live Projects',
    badgeTone: 'from-violet-500 to-indigo-600',
  },
  {
    icon: KeyRound,
    label: 'Instant Course Access Code',
    badgeTone: 'from-emerald-500 to-teal-600',
  },
  {
    icon: Award,
    label: 'Industry-Verified Certificates',
    badgeTone: 'from-amber-500 to-orange-500',
  },
  {
    icon: Headphones,
    label: '1-on-1 Mentor Doubt Support',
    badgeTone: 'from-sky-500 to-blue-600',
  },
  {
    icon: FolderDown,
    label: 'Downloadable Source Code & PDFs',
    badgeTone: 'from-fuchsia-500 to-purple-600',
  },
  {
    icon: Briefcase,
    label: 'Career & Interview Preparation',
    badgeTone: 'from-rose-500 to-pink-600',
  },
  {
    icon: Clock,
    label: 'Lifetime & Flexible Validity',
    badgeTone: 'from-indigo-500 to-violet-600',
  },
  {
    icon: ShieldCheck,
    label: '100% Secure Razorpay Checkout',
    badgeTone: 'from-teal-500 to-emerald-600',
  },
  {
    icon: Sparkles,
    label: 'Exclusive Course Scholarship Coupons',
    badgeTone: 'from-amber-400 to-yellow-600',
  },
];

/**
 * Full-screen seamless infinite Marquee bar with 9+ icon-adorned items.
 * Duplicated into two equal wide halves (18 items per half) so even 4K ultra-wide screens
 * stay 100% filled edge-to-edge with zero blank space.
 */
export default function PremiumMarquee({ items = DEFAULT_MARQUEE_ITEMS, variant = 'dark' }) {
  const baseList = items?.length >= 7 ? items : DEFAULT_MARQUEE_ITEMS;
  // Double inside each half so each 50% track easily exceeds 3840px width
  const halfTrack = [...baseList, ...baseList];
  const isDark = variant === 'dark';

  const renderTrackHalf = (keyPrefix, ariaHidden = false) => (
    <div
      aria-hidden={ariaHidden || undefined}
      className="flex items-center gap-3.5 sm:gap-4 pr-3.5 sm:pr-4 shrink-0"
    >
      {halfTrack.map((item, idx) => {
        const Icon = item.icon || Sparkles;
        return (
          <div
            key={`${keyPrefix}-${idx}`}
            className={`inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl shrink-0 transition-transform duration-300 hover:scale-[1.03] ${
              isDark
                ? 'bg-white/[0.08] border border-white/15 text-white backdrop-blur-md shadow-sm'
                : 'bg-white border border-slate-200/90 text-slate-800 shadow-sm'
            }`}
          >
            <span
              className={`w-8 h-8 rounded-xl bg-gradient-to-br ${
                item.badgeTone || 'from-primary to-accent'
              } text-white flex items-center justify-center shrink-0 shadow-sm`}
            >
              <Icon className="w-4 h-4" />
            </span>
            <span className="text-xs sm:text-sm font-semibold tracking-tight whitespace-nowrap">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className={`marquee-wrapper relative w-full overflow-hidden py-4 select-none ${
        isDark
          ? 'bg-dark-editorial border-y border-white/10'
          : 'bg-gradient-to-r from-slate-50 via-white to-slate-50 border-y border-slate-200/80'
      }`}
    >
      {/* Subtle Left & Right Edge Soft Fade Masks */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 z-10 bg-gradient-to-r ${
          isDark ? 'from-[#0E132A] to-transparent' : 'from-white to-transparent'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 z-10 bg-gradient-to-l ${
          isDark ? 'from-[#1B194B] to-transparent' : 'from-white to-transparent'
        }`}
      />

      <div className="animate-marquee-infinite">
        {renderTrackHalf('track-a', false)}
        {renderTrackHalf('track-b', true)}
      </div>
    </div>
  );
}
