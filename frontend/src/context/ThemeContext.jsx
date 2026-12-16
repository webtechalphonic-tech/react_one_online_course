import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { applyThemeToDocument, DEFAULT_THEME, isThemeDark } from '../utils/theme';
import { resolveMediaUrl } from '../utils/formatters';

const ThemeContext = createContext(null);

const FALLBACK_SETTINGS = {
  websiteName: 'EduPro Academy',
  tagline: 'Master Industry-Ready Skills That Accelerate Your Career',
  contactEmail: 'support@eduproacademy.com',
  contactPhone: '+91 98765 43210',
  whatsappNumber: '+91 98765 43210',
  address: 'Level 8, Cyber Towers, Hitech City, Bengaluru, Karnataka 560103',
  currencySymbol: '₹',
  currencyCode: 'INR',
  taxPercentage: 0,
  allowRepurchase: false,
  socialLinks: {
    youtube: 'https://youtube.com',
    linkedin: 'https://linkedin.com',
    twitter: 'https://x.com',
    instagram: 'https://instagram.com',
  },
  seo: {
    metaTitle: 'EduPro Academy — Industry-Ready Online Courses & Bootcamps',
    metaDescription:
      'Learn Full-Stack Engineering, Data Science, AI, Product Design & Cloud Architecture from top industry practitioners.',
    keywords: 'online courses, coding bootcamp, web development, data science, AI courses, EduPro Academy',
  },
  theme: DEFAULT_THEME,
  statistics: [
    { label: 'Total Students', value: '48,500+', sublabel: 'Enrolled across 32 countries' },
    { label: 'Available Courses', value: '65+', sublabel: 'Industry-vetted programs' },
    { label: 'Student Satisfaction', value: '98.4%', sublabel: '4.9/5 average learner rating' },
    { label: 'Successful Learners', value: '39,200+', sublabel: 'Career transitions & promotions' },
  ],
  homepage: {
    heroBadge: 'Trusted by 48,500+ Ambitious Learners Worldwide',
    heroHeading: 'Accelerate Your Tech Career With Industry-Engineered Courses',
    heroDescription:
      'Master production-grade engineering, AI, data science, and product design through structured hands-on projects, real mentorship, and instant course access.',
    heroPrimaryCtaText: 'Explore Courses',
    heroPrimaryCtaLink: '/courses',
    heroSecondaryCtaText: 'View All Courses',
    heroSecondaryCtaLink: '/shop',
    heroImage:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=85',
    finalCtaHeading: 'Ready to Build Production-Grade Skills That Stand Out?',
    finalCtaDescription:
      'Join thousands of learners upgrading their careers with structured curricula, downloadable resources, and verified completion certificates.',
    finalCtaButtonText: 'Browse All Courses',
  },
};

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [headerConfig, setHeaderConfig] = useState(null);
  const [footerConfig, setFooterConfig] = useState(null);
  const [marqueeConfig, setMarqueeConfig] = useState(null);
  const [seoConfig, setSeoConfig] = useState(null);
  const [menus, setMenus] = useState([]);
  const [loadingSettings, setLoadingSettings] = useState(true);

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edupro_wishlist_v1') || '[]');
    } catch {
      return [];
    }
  });

  const toggleWishlist = useCallback((course) => {
    if (!course?._id) return;
    setWishlist((prev) => {
      const exists = prev.some((c) => String(c._id) === String(course._id));
      const next = exists
        ? prev.filter((c) => String(c._id) !== String(course._id))
        : [
            ...prev,
            {
              _id: course._id,
              title: course.title,
              slug: course.slug,
              thumbnail: course.thumbnail,
              sellingPrice: course.sellingPrice,
            },
          ];
      localStorage.setItem('edupro_wishlist_v1', JSON.stringify(next));
      return next;
    });
  }, []);

  const isInWishlist = useCallback(
    (courseId) => wishlist.some((c) => String(c._id) === String(courseId)),
    [wishlist]
  );

  const fetchCmsBundle = useCallback(async () => {
    try {
      const isDraft = window.location.search.includes('preview=draft');
      const { data } = await api.get(`/public/cms-config${isDraft ? '?preview=draft' : ''}`);
      const bundle = data?.data || {};

      const mergedSettings = {
        ...FALLBACK_SETTINGS,
        ...(bundle.settings || {}),
        theme: { ...DEFAULT_THEME, ...(bundle.settings?.theme || {}), ...(bundle.theme || {}) },
        homepage: { ...FALLBACK_SETTINGS.homepage, ...(bundle.settings?.homepage || {}) },
        seo: { ...FALLBACK_SETTINGS.seo, ...(bundle.settings?.seo || {}) },
        socialLinks: { ...FALLBACK_SETTINGS.socialLinks, ...(bundle.settings?.socialLinks || {}) },
      };

      setSettings(mergedSettings);
      setHeaderConfig(bundle.header || null);
      setFooterConfig(bundle.footer || null);
      setMarqueeConfig(bundle.marquee || null);
      setSeoConfig(bundle.seo || null);
      setMenus(bundle.menus || []);

      applyThemeToDocument(mergedSettings.theme, bundle.typography || null, bundle.customFonts || []);

      const fav = bundle.header?.logos?.favicon || mergedSettings.favicon;
      if (fav) {
        let link = document.querySelector("link[rel~='icon']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = resolveMediaUrl(fav);
      }
    } catch {
      applyThemeToDocument(DEFAULT_THEME);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    applyThemeToDocument(DEFAULT_THEME);
    fetchCmsBundle();
  }, [fetchCmsBundle]);

  const isDarkTheme = isThemeDark(settings?.theme);

  return (
    <ThemeContext.Provider
      value={{
        settings,
        isDarkTheme,
        headerConfig,
        footerConfig,
        marqueeConfig,
        seoConfig,
        menus,
        loadingSettings,
        refreshSettings: fetchCmsBundle,
        wishlist,
        toggleWishlist,
        isInWishlist,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
