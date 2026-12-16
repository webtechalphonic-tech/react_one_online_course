import React from 'react';
import { Link } from 'react-router-dom';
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
  Zap,
  Rocket,
  GraduationCap,
  Flame,
  Star,
  Globe,
  Cpu,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const ICON_MAP = {
  Code2,
  KeyRound,
  Award,
  Headphones,
  FolderDown,
  Briefcase,
  Clock,
  ShieldCheck,
  Sparkles,
  Zap,
  Rocket,
  GraduationCap,
  Flame,
  Star,
  Globe,
  Cpu,
};

const DEFAULT_MARQUEE_ITEMS = [
  {
    id: 'mq-1',
    label: '100% Practical Industry Projects',
    badge: 'LIVE LABS',
    icon: 'Code2',
    accentHex: '#E05A2B',
    url: '/courses',
  },
  {
    id: 'mq-2',
    label: 'Instant Unique Course Access Code',
    badge: 'INSTANT',
    icon: 'KeyRound',
    accentHex: '#10B981',
    url: '/dashboard/redeem-code',
  },
  {
    id: 'mq-3',
    label: 'ISO & Industry-Verified Certificates',
    badge: 'VERIFIED',
    icon: 'Award',
    accentHex: '#F59E0B',
    url: '/courses',
  },
  {
    id: 'mq-4',
    label: '1-on-1 Senior Engineer Doubt Mentorship',
    badge: 'MENTORSHIP',
    icon: 'Headphones',
    accentHex: '#0EA5E9',
    url: '/enquiry',
  },
  {
    id: 'mq-5',
    label: 'Downloadable Source Code, Notes & PDFs',
    badge: 'RESOURCES',
    icon: 'FolderDown',
    accentHex: '#F97316',
    url: '/shop',
  },
  {
    id: 'mq-6',
    label: 'Dedicated Placement & Mock Interviews',
    badge: 'CAREER',
    icon: 'Briefcase',
    accentHex: '#8B5CF6',
    url: '/about',
  },
  {
    id: 'mq-7',
    label: 'Lifetime & Flexible Course Access',
    badge: 'FLEXIBLE',
    icon: 'Clock',
    accentHex: '#EC4899',
    url: '/courses',
  },
  {
    id: 'mq-8',
    label: '256-Bit Encrypted Razorpay Checkout',
    badge: 'SECURE',
    icon: 'ShieldCheck',
    accentHex: '#14B8A6',
    url: '/shop',
  },
  {
    id: 'mq-9',
    label: 'Special Course-Wise Scholarship Coupons',
    badge: 'SAVE UP TO 40%',
    icon: 'Sparkles',
    accentHex: '#E05A2B',
    url: '/offers',
  },
];

function resolveMarqueeTheme(preset, custom = {}, isGlobalDark = false) {
  if (preset === 'brand_gradient') {
    return {
      wrapperStyle: {
        background: 'linear-gradient(110deg, #111827 0%, #9A3412 28%, #E05A2B 68%, #C2410C 100%)',
        borderTop: '1px solid rgba(255,255,255,0.16)',
        borderBottom: '1px solid rgba(255,255,255,0.16)',
      },
      pillStyle: {
        background: 'rgba(17, 24, 39, 0.34)',
        border: '1px solid rgba(255, 255, 255, 0.24)',
        color: '#FFFFFF',
      },
      isLight: false,
      sepColor: 'rgba(255,255,255,0.65)',
      fadeLeft: 'linear-gradient(to right, #111827, transparent)',
      fadeRight: 'linear-gradient(to left, #C2410C, transparent)',
    };
  }
  if (preset === 'frosted_light' && !isGlobalDark) {
    return {
      wrapperStyle: {
        background: 'linear-gradient(90deg, #F8FAFC 0%, #FFFFFF 50%, #FFF7ED 100%)',
        borderTop: '1px solid rgba(226, 232, 240, 0.9)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.9)',
      },
      pillStyle: {
        background: '#FFFFFF',
        border: '1px solid #E2E8F0',
        color: '#111827',
        boxShadow: '0 6px 18px -6px rgba(15, 23, 42, 0.08)',
      },
      isLight: true,
      sepColor: '#E05A2B',
      fadeLeft: 'linear-gradient(to right, #F8FAFC, transparent)',
      fadeRight: 'linear-gradient(to left, #FFF7ED, transparent)',
    };
  }
  if (preset === 'custom') {
    const bg = custom.backgroundColor || '#0F172A';
    return {
      wrapperStyle: {
        background: bg,
        borderTop: `1px solid ${custom.pillBorder || 'rgba(255,255,255,0.14)'}`,
        borderBottom: `1px solid ${custom.pillBorder || 'rgba(255,255,255,0.14)'}`,
      },
      pillStyle: {
        background: custom.pillBackground || 'rgba(255,255,255,0.07)',
        border: `1px solid ${custom.pillBorder || 'rgba(255,255,255,0.14)'}`,
        color: custom.textColor || '#F8FAFC',
      },
      isLight: false,
      sepColor: custom.accentColor || '#E05A2B',
      fadeLeft: `linear-gradient(to right, ${bg}, transparent)`,
      fadeRight: `linear-gradient(to left, ${bg}, transparent)`,
    };
  }
  // Default: obsidian_luxury
  return {
    wrapperStyle: {
      background: 'linear-gradient(120deg, #090E1A 0%, #111827 50%, #172033 100%)',
      borderTop: '1px solid rgba(255,255,255,0.10)',
      borderBottom: '1px solid rgba(255,255,255,0.10)',
    },
    pillStyle: {
      background: 'rgba(255, 255, 255, 0.055)',
      border: '1px solid rgba(255, 255, 255, 0.13)',
      color: '#F8FAFC',
      boxShadow: '0 8px 24px -8px rgba(0, 0, 0, 0.35)',
    },
    isLight: false,
    sepColor: '#E05A2B',
    fadeLeft: 'linear-gradient(to right, #090E1A, transparent)',
    fadeRight: 'linear-gradient(to left, #172033, transparent)',
  };
}

/**
 * Ultra-Premium Dynamic Marquee Ribbon powered live by Admin Marquee Studio (/admin/marquee).
 * Edge-to-edge 4K infinite loop with glowing icon orbs, mini highlight tags, and sparkle separators.
 */
export default function PremiumMarquee({
  items: propItems,
  variant,
  placement = 'hero',
  compact = false,
}) {
  const { marqueeConfig, isDarkTheme } = useTheme();
  const cfg = marqueeConfig || {};

  // Respect master enable & placement flags from Admin Marquee Studio
  if (cfg.enabled === false) return null;
  if (placement === 'hero' && cfg.showBelowHero === false) return null;
  if (placement === 'global_top' && !cfg.showOnAllPagesTop) return null;

  const cmsActiveItems = Array.isArray(cfg.items)
    ? cfg.items.filter((it) => it && it.enabled !== false && it.label)
    : [];

  const sourceList =
    cmsActiveItems.length > 0
      ? cmsActiveItems
      : propItems?.length > 0
      ? propItems
      : DEFAULT_MARQUEE_ITEMS;

  // Duplicate inside each half so even 4K ultra-wide displays have zero blank gap
  const repeatCount = sourceList.length < 5 ? 4 : 2;
  const halfTrack = Array.from({ length: repeatCount }, () => sourceList).flat();

  const preset =
    cfg.stylePreset || (variant === 'light' ? 'frosted_light' : 'obsidian_luxury');
  const theme = resolveMarqueeTheme(preset, cfg.customColors, isDarkTheme);

  const speedSeconds = Number(cfg.speedSeconds) || 34;
  const pauseOnHover = cfg.pauseOnHover !== false;
  const showIcons = cfg.showIcons !== false;
  const showBadges = cfg.showBadges !== false && !compact;
  const showSeparators = cfg.showSeparators !== false;
  const verticalPad = compact ? 10 : Number(cfg.verticalPadding) || 18;
  const pillRadius =
    cfg.pillShape === 'rounded'
      ? '16px'
      : cfg.pillShape === 'minimal'
      ? '10px'
      : '9999px';

  const renderItemCapsule = (item, key) => {
    const IconComp =
      typeof item.icon === 'function' || typeof item.icon === 'object'
        ? item.icon
        : ICON_MAP[item.icon] || Sparkles;
    const accent = item.accentHex || '#E05A2B';

    const inner = (
      <div
        style={{
          ...theme.pillStyle,
          borderRadius: pillRadius,
        }}
        className={`group inline-flex items-center gap-2.5 ${
          compact ? 'px-3.5 py-1.5' : 'px-4 sm:px-5 py-2 sm:py-2.5'
        } backdrop-blur-md shrink-0 transition-all duration-300 hover:scale-[1.03] hover:border-primary/50`}
      >
        {showIcons && (
          <span
            style={{
              background: `linear-gradient(135deg, ${accent}, ${accent}CC)`,
              boxShadow: `0 4px 14px -2px ${accent}75`,
            }}
            className={`${
              compact ? 'w-6 h-6' : 'w-7 h-7 sm:w-8 sm:h-8'
            } rounded-full text-white flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-6`}
          >
            <IconComp className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5 sm:w-4 sm:h-4'} />
          </span>
        )}

        {showBadges && item.badge && (
          <span
            style={{
              backgroundColor: `${accent}22`,
              color: theme.isLight ? accent : '#FDBA74',
              borderColor: `${accent}45`,
            }}
            className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shrink-0"
          >
            {item.badge}
          </span>
        )}

        <span
          className={`${
            compact ? 'text-xs' : 'text-xs sm:text-[13.5px]'
          } font-bold tracking-tight whitespace-nowrap`}
        >
          {item.label}
        </span>
      </div>
    );

    if (item.url) {
      return item.url.startsWith('http') ? (
        <a key={key} href={item.url} target="_blank" rel="noreferrer" className="shrink-0">
          {inner}
        </a>
      ) : (
        <Link key={key} to={item.url} className="shrink-0">
          {inner}
        </Link>
      );
    }

    return (
      <div key={key} className="shrink-0">
        {inner}
      </div>
    );
  };

  const renderTrackRow = (reverseRow = false) => {
    const goRight = reverseRow ? cfg.direction !== 'right' : cfg.direction === 'right';
    return (
      <div
        style={{
          '--marquee-duration': `${speedSeconds}s`,
          animationDirection: goRight ? 'reverse' : 'normal',
        }}
        className="animate-marquee-infinite"
      >
        {[0, 1].map((halfIdx) => (
          <div
            key={halfIdx}
            aria-hidden={halfIdx === 1 || undefined}
            className="flex items-center gap-3.5 sm:gap-4 pr-3.5 sm:pr-4 shrink-0"
          >
            {halfTrack.map((item, idx) => (
              <React.Fragment key={`${halfIdx}-${idx}`}>
                {renderItemCapsule(item, `cap-${halfIdx}-${idx}`)}
                {showSeparators && (
                  <span
                    aria-hidden="true"
                    style={{ color: theme.sepColor }}
                    className="text-xs opacity-75 select-none shrink-0"
                  >
                    ✦
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div
      style={{
        ...theme.wrapperStyle,
        paddingTop: `${verticalPad}px`,
        paddingBottom: `${verticalPad}px`,
      }}
      className={`${
        pauseOnHover ? 'marquee-wrapper' : ''
      } relative w-full overflow-hidden select-none space-y-3`}
    >
      {/* Top Hairline Brand Shimmer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-primary/70 to-transparent"
      />

      {/* Left & Right Luxury Edge Vignettes */}
      <div
        aria-hidden="true"
        style={{ background: theme.fadeLeft }}
        className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 z-10"
      />
      <div
        aria-hidden="true"
        style={{ background: theme.fadeRight }}
        className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 z-10"
      />

      {renderTrackRow(false)}
      {!compact && cfg.dualRow && renderTrackRow(true)}
    </div>
  );
}
