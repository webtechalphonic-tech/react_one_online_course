import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Search,
  ShoppingCart,
  Menu,
  X,
  User,
  LogIn,
  UserPlus,
  LogOut,
  LayoutDashboard,
  BookOpen,
  KeyRound,
  ArrowRight,
  Loader2,
  ChevronDown,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../context/ThemeContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency, resolveMediaUrl } from '../utils/formatters';
import { isHexDark } from '../utils/theme';
import { gsap, prefersReducedMotion } from '../utils/gsapAnimations';
import { MagneticWrap } from './ui/AnimatedPrimitives';
import api from '../services/api';

const FALLBACK_NAV = [
  { id: 'home', label: 'Home', url: '/', enabled: true, children: [] },
  { id: 'courses', label: 'Courses', url: '/courses', enabled: true, children: [] },
  { id: 'shop', label: 'Shop', url: '/shop', enabled: true, children: [] },
  { id: 'offers', label: 'Offers', url: '/offers', enabled: true, children: [] },
  { id: 'blog', label: 'Blog', url: '/blog', enabled: true, children: [] },
  { id: 'dashboard', label: 'Student Dashboard', url: '/dashboard', enabled: true, children: [] },
  { id: 'enquiry', label: 'Enquire Now', url: '/enquiry', enabled: true, children: [] },
];

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const { settings, isDarkTheme, headerConfig } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [hoveredDropdown, setHoveredDropdown] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const debouncedQuery = useDebounce(searchQuery, 260);
  const headerRef = useRef(null);
  const searchContainerRef = useRef(null);
  const userMenuRef = useRef(null);

  // GSAP Initial Navbar Entrance Animation
  useEffect(() => {
    const el = headerRef.current;
    if (!el || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.fromTo(
        '[data-nav-brand]',
        { y: -14, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.55, clearProps: 'all' }
      )
        .fromTo(
          '[data-nav-item]',
          { y: -12, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.04, clearProps: 'all' },
          '-=0.35'
        )
        .fromTo(
          '[data-nav-actions] > *',
          { y: -10, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, clearProps: 'all' },
          '-=0.32'
        );
    }, el);

    return () => ctx.revert();
  }, []);

  // Clean sticky scroll elevation state
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setUserMenuOpen(false);
    setHoveredDropdown(null);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = debouncedQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    let active = true;
    setSearching(true);
    (async () => {
      try {
        const { data } = await api.get(`/courses/search?q=${encodeURIComponent(q)}`);
        if (active) setSearchResults(data?.data || []);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    navigate(`/courses?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  // Dynamic Header CMS Tokens
  const logos = headerConfig?.logos || {};
  const layout = headerConfig?.layout || { type: 'standard', isSticky: true };
  const comp = headerConfig?.components || {};
  const ann = comp.announcementBar || {};
  const style = headerConfig?.styling || {};
  const resp = headerConfig?.responsive || {};

  const navItems = (headerConfig?.menuItems?.length ? headerConfig.menuItems : FALLBACK_NAV).filter(
    (item) => item.enabled !== false
  );

  const mainLogoUrl =
    isDarkTheme && logos.lightLogo
      ? logos.lightLogo
      : logos.mainLogo || settings?.logo || '';
  const mobileLogoUrl = logos.mobileLogo || mainLogoUrl;
  const currency = settings?.currencySymbol || '₹';

  // Resolve Dark-Theme safe colors even if Header Builder stored default light hex tokens
  const resolvedLinkColor = isDarkTheme
    ? style.linkColor && !isHexDark(style.linkColor)
      ? style.linkColor
      : '#CBD5E1'
    : style.linkColor || '#475467';

  const resolvedActiveColor = isDarkTheme
    ? '#C4B5FD'
    : style.activeMenuColor || 'var(--color-primary)';

  const resolvedBrandTextColor = isDarkTheme
    ? '#F8FAFC'
    : style.textColor || '#0F172A';

  const resolvedHeaderBg = isDarkTheme
    ? settings?.theme?.headerBackground && isHexDark(settings.theme.headerBackground)
      ? settings.theme.headerBackground
      : 'rgba(11, 17, 32, 0.92)'
    : isScrolled
    ? style.stickyBackground || 'rgba(255, 255, 255, 0.92)'
    : layout.type === 'transparent'
    ? 'rgba(255, 255, 255, 0.85)'
    : style.backgroundColor || 'rgba(255, 255, 255, 0.96)';

  const resolvedBorderColor = isDarkTheme
    ? 'rgba(148, 163, 184, 0.15)'
    : isScrolled
    ? 'rgba(226, 232, 240, 0.95)'
    : style.borderColor || '#F1F5F9';

  const renderMenuLink = (item) => {
    const isExternal = item.url?.startsWith('http');
    if (isExternal) {
      return (
        <a
          href={item.url}
          target={item.openInNewTab ? '_blank' : undefined}
          rel="noreferrer"
          style={{ color: resolvedLinkColor, fontSize: style.fontSize || '14px' }}
          className="nav-link-animated px-3 py-2 rounded-xl font-medium hover:text-primary transition-colors inline-flex items-center gap-1"
        >
          {item.label}
        </a>
      );
    }

    return (
      <NavLink
        to={item.url || '/'}
        end={item.url === '/'}
        target={item.openInNewTab ? '_blank' : undefined}
        style={({ isActive }) => ({
          color: isActive ? resolvedActiveColor : resolvedLinkColor,
          fontSize: style.fontSize || '14px',
          fontWeight: isActive ? '600' : style.fontWeight || '500',
        })}
        className={({ isActive }) =>
          `nav-link-animated px-3 py-2 rounded-xl transition-all duration-200 inline-flex items-center gap-1 ${
            isActive
              ? 'is-active bg-primary/15 font-semibold'
              : 'hover:bg-slate-100/70 hover:text-primary'
          }`
        }
      >
        <span>{item.label}</span>
        {item.children?.filter((c) => c.enabled !== false).length > 0 && (
          <ChevronDown className="w-3.5 h-3.5 opacity-70 transition-transform duration-200 group-hover/nav:rotate-180" />
        )}
      </NavLink>
    );
  };

  return (
    <>
      {/* Dynamic Announcement Bar */}
      {ann.enabled !== false && ann.text && (
        <div
          style={{
            backgroundColor: ann.backgroundColor || '#1E1B4B',
            color: ann.textColor || '#FFFFFF',
          }}
          className="px-4 py-2 text-center text-xs font-medium z-50 relative border-b border-white/10"
        >
          <div className="container-custom flex items-center justify-center gap-2 flex-wrap">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="tracking-wide">{ann.text}</span>
            {ann.linkText && (
              <Link
                to={ann.linkUrl || '/offers'}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-[11px] font-bold transition-colors"
              >
                {ann.linkText} <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Optional Utility Top Contact Bar */}
      {(comp.showTopBarContact || layout.type === 'two_row') && (
        <div className="hidden md:block bg-slate-950 text-slate-300 text-xs py-2 border-b border-slate-800/80">
          <div className="container-custom flex items-center justify-between">
            <div className="flex items-center gap-5">
              <a
                href={`tel:${comp.contactPhone || settings?.contactPhone}`}
                className="flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-accent" />
                {comp.contactPhone || settings?.contactPhone}
              </a>
              <a
                href={`mailto:${comp.contactEmail || settings?.contactEmail}`}
                className="flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-accent" />
                {comp.contactEmail || settings?.contactEmail}
              </a>
            </div>
            <span className="text-indigo-300 font-medium">
              Instant Course Activation & Verified Access Codes
            </span>
          </div>
        </div>
      )}

      {/* Main Sticky Glass Navbar */}
      <header
        ref={headerRef}
        style={{
          backgroundColor: resolvedHeaderBg,
          borderBottom:
            style.showBorder !== false ? `1px solid ${resolvedBorderColor}` : 'none',
          fontFamily: style.fontFamily ? `'${style.fontFamily}', 'Poppins', sans-serif` : undefined,
        }}
        className={`${
          layout.isSticky !== false ? 'sticky top-0 left-0 right-0 w-full' : 'relative'
        } z-50 backdrop-blur-xl transition-all duration-300 ${
          isScrolled
            ? isDarkTheme
              ? 'shadow-[0_12px_32px_-10px_rgba(0,0,0,0.65)]'
              : 'shadow-[0_10px_30px_-10px_rgba(16,24,40,0.09)]'
            : 'shadow-[0_1px_2px_rgba(16,24,40,0.03)]'
        }`}
      >
        <div className="container-custom">
          <div
            style={{
              minHeight: `${
                isScrolled
                  ? Math.max(64, (style.headerHeight || 76) - 8)
                  : style.headerHeight || 76
              }px`,
            }}
            className={`flex items-center justify-between py-2.5 gap-3 transition-all duration-300 ${
              layout.type === 'centered' ? 'flex-col lg:flex-row' : ''
            }`}
          >
            {/* Brand Logo */}
            <Link
              to="/"
              data-nav-brand
              className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
            >
              {mainLogoUrl ? (
                <>
                  <img
                    src={resolveMediaUrl(mainLogoUrl)}
                    alt={logos.altText || settings?.websiteName}
                    style={{
                      height: `${logos.height || 40}px`,
                      width: 'auto',
                    }}
                    className="hidden sm:block object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <img
                    src={resolveMediaUrl(mobileLogoUrl)}
                    alt={logos.altText || settings?.websiteName}
                    style={{ height: `${Math.min(38, logos.height || 36)}px`, width: 'auto' }}
                    className="sm:hidden object-contain"
                  />
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary via-accent to-secondary text-white flex items-center justify-center shadow-md shadow-primary/20 group-hover:scale-105 group-hover:rotate-[-3deg] transition-all duration-300">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div className="leading-tight">
                    <span
                      style={{ color: resolvedBrandTextColor }}
                      className="font-heading font-extrabold text-lg sm:text-xl tracking-tight block"
                    >
                      {settings?.websiteName || 'EduPro Academy'}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary hidden sm:block">
                      Learn • Build • Succeed
                    </span>
                  </div>
                </>
              )}
            </Link>

            {/* Desktop Navigation with Multi-Level Dropdowns */}
            {layout.type !== 'minimal' && (
              <nav
                style={{ gap: `${style.navSpacing ?? 4}px` }}
                className="hidden xl:flex items-center"
              >
                {navItems.map((item, idx) => {
                  const activeChildren = (item.children || []).filter((c) => c.enabled !== false);
                  return (
                    <div
                      key={item.id || idx}
                      data-nav-item
                      className="relative group/nav"
                      onMouseEnter={() => activeChildren.length && setHoveredDropdown(idx)}
                      onMouseLeave={() => setHoveredDropdown(null)}
                    >
                      {renderMenuLink(item)}

                      <AnimatePresence>
                        {hoveredDropdown === idx && activeChildren.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.98 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className="absolute left-0 top-full pt-2.5 w-60 z-50"
                          >
                            <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-elevated border border-slate-200/80 p-2">
                              {activeChildren.map((child, cIdx) => (
                                <Link
                                  key={child.id || cIdx}
                                  to={child.url || '/courses'}
                                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-700 hover:bg-primary/8 hover:text-primary transition-all group/sub"
                                >
                                  <span>{child.label}</span>
                                  <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover/sub:opacity-100 group-hover/sub:translate-x-0 transition-all" />
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </nav>
            )}

            {/* Right Controls */}
            <div data-nav-actions className="flex items-center gap-2 sm:gap-2.5">
              {/* Search Button & Live MongoDB Search Modal */}
              {comp.showSearchIcon !== false && (
                <div ref={searchContainerRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setSearchOpen((prev) => !prev)}
                    aria-label="Search courses"
                    className={`p-2.5 rounded-xl border transition-all duration-200 ${
                      searchOpen
                        ? 'border-primary bg-primary/10 text-primary shadow-sm'
                        : 'border-slate-200/90 bg-white/80 text-slate-600 hover:border-primary/60 hover:text-primary hover:-translate-y-0.5'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                  </button>

                  <AnimatePresence>
                    {searchOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-x-3 top-24 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 bg-white/98 backdrop-blur-xl rounded-2xl shadow-elevated border border-slate-200/80 p-3.5 z-50"
                      >
                        <form onSubmit={handleSearchSubmit} className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            autoFocus
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search courses, skills, categories..."
                            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                          />
                          {searchQuery && (
                            <button
                              type="button"
                              onClick={() => setSearchQuery('')}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </form>

                        {searchQuery.trim().length >= 2 && (
                          <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-slate-100">
                            {searching ? (
                              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                Searching catalog...
                              </div>
                            ) : searchResults.length > 0 ? (
                              <>
                                {searchResults.map((course) => (
                                  <Link
                                    key={course._id}
                                    to={`/course/${course.slug}`}
                                    onClick={() => setSearchOpen(false)}
                                    className="flex items-center gap-3 py-2.5 px-2 rounded-xl hover:bg-primary/5 transition-colors group"
                                  >
                                    <img
                                      src={
                                        resolveMediaUrl(course.thumbnail) ||
                                        'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=200&q=75'
                                      }
                                      alt={course.title}
                                      className="w-12 h-10 rounded-lg object-cover shrink-0 bg-slate-100"
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-dark group-hover:text-primary truncate transition-colors">
                                        {course.title}
                                      </p>
                                      <p className="text-[11px] text-slate-500 truncate">
                                        {course.category?.name || 'Course'}
                                      </p>
                                    </div>
                                    <span className="text-xs font-bold text-primary shrink-0">
                                      {formatCurrency(course.sellingPrice, currency)}
                                    </span>
                                  </Link>
                                ))}
                                <button
                                  type="button"
                                  onClick={handleSearchSubmit}
                                  className="w-full pt-2.5 pb-1 text-xs font-semibold text-primary hover:underline flex items-center justify-center gap-1"
                                >
                                  View all results <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <div className="py-6 text-center text-xs text-slate-500">
                                No matching courses found
                              </div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Cart Icon */}
              {comp.showCartIcon !== false && (
                <Link
                  to="/cart"
                  aria-label="Shopping Cart"
                  className="relative p-2.5 rounded-xl border border-slate-200/90 bg-white/80 text-slate-700 hover:border-primary/60 hover:text-primary hover:-translate-y-0.5 transition-all duration-200"
                >
                  <ShoppingCart className="w-4 h-4" />
                  {comp.showCartCount !== false && cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-r from-primary to-accent text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
                      {cartCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Desktop User Icon with Hover Dropdown (Login & Register for Guests, Account Menu for Students) */}
              {isAuthenticated ? (
                <div
                  ref={userMenuRef}
                  className="relative"
                  onMouseEnter={() => setUserMenuOpen(true)}
                  onMouseLeave={() => setUserMenuOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((p) => !p)}
                    aria-label="Account menu"
                    className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200/90 hover:border-primary/60 transition-all duration-200 bg-white/90 hover:shadow-sm"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent text-white text-xs font-bold flex items-center justify-center uppercase shadow-sm">
                      {user?.name?.charAt(0) || 'S'}
                    </div>
                    <span className="text-xs font-semibold text-dark hidden sm:block max-w-[100px] truncate">
                      {user?.name?.split(' ')[0]}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform duration-200 ${
                        userMenuOpen ? 'rotate-180 text-primary' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        className="absolute right-0 top-full pt-2.5 w-60 z-50"
                      >
                        <div className="bg-white/98 backdrop-blur-xl rounded-2xl shadow-elevated border border-slate-200/80 p-2">
                          <div className="px-3.5 py-2.5 border-b border-slate-100 mb-1">
                            <p className="text-xs font-bold text-dark truncate">{user?.name}</p>
                            <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                          </div>
                          <Link
                            to="/dashboard"
                            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-primary/8 hover:text-primary transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4" /> Student Dashboard
                          </Link>
                          <Link
                            to="/dashboard/my-courses"
                            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-primary/8 hover:text-primary transition-colors"
                          >
                            <BookOpen className="w-4 h-4" /> My Courses
                          </Link>
                          <Link
                            to="/dashboard/redeem"
                            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-primary/8 hover:text-primary transition-colors"
                          >
                            <KeyRound className="w-4 h-4" /> Redeem Access Code
                          </Link>
                          <Link
                            to="/dashboard/profile"
                            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-primary/8 hover:text-primary transition-colors"
                          >
                            <User className="w-4 h-4" /> My Profile
                          </Link>
                          <div className="border-t border-slate-100 mt-1 pt-1">
                            <button
                              type="button"
                              onClick={logout}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <LogOut className="w-4 h-4" /> Sign Out
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                (comp.showLoginButton !== false || comp.showRegisterButton !== false) && (
                  <div
                    ref={userMenuRef}
                    className="relative hidden sm:block"
                    onMouseEnter={() => setUserMenuOpen(true)}
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <button
                      type="button"
                      onClick={() => setUserMenuOpen((p) => !p)}
                      aria-label="Student Account"
                      className={`p-2.5 rounded-xl border transition-all duration-200 ${
                        userMenuOpen
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-slate-200/90 bg-white/80 text-slate-700 hover:border-primary/60 hover:text-primary hover:-translate-y-0.5'
                      }`}
                    >
                      <User className="w-4 h-4" />
                    </button>

                    <AnimatePresence>
                      {userMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.97 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          className="absolute right-0 top-full pt-2.5 w-60 z-50"
                        >
                          <div className="bg-white/98 backdrop-blur-xl rounded-2xl shadow-elevated border border-slate-200/80 p-3 space-y-2">
                            <div className="px-2 py-1.5 border-b border-slate-100 mb-1">
                              <p className="text-xs font-bold text-dark">Student Portal</p>
                              <p className="text-[11px] text-slate-400">
                                Sign in or create your free account
                              </p>
                            </div>

                            {comp.showLoginButton !== false && (
                              <Link
                                to="/login"
                                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50/80 hover:bg-primary/10 hover:text-primary transition-all group/login"
                              >
                                <span className="flex items-center gap-2.5">
                                  <LogIn className="w-4 h-4 text-primary" />
                                  <span>Login</span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover/login:opacity-100 group-hover/login:translate-x-0.5 transition-all" />
                              </Link>
                            )}

                            {comp.showRegisterButton !== false && (
                              <Link
                                to="/register"
                                className="btn-primary w-full py-2.5 px-3.5 text-xs justify-between"
                              >
                                <span className="flex items-center gap-2">
                                  <UserPlus className="w-4 h-4" />
                                  <span>Register</span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              )}

              {/* Dynamic Magnetic Header CTA */}
              {comp.showCtaButton !== false && (
                <MagneticWrap strength={0.18} className="hidden md:inline-block">
                  <Link
                    to={comp.ctaButtonUrl || '/courses'}
                    style={{
                      background: style.buttonBackground || undefined,
                      color: style.buttonTextColor || '#FFFFFF',
                      borderRadius: style.buttonRadius || 'var(--radius-btn)',
                    }}
                    className="btn-primary text-xs sm:text-sm px-4.5 py-2.5"
                  >
                    <span>{comp.ctaButtonText || 'Explore Courses'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </MagneticWrap>
              )}

              {/* Mobile Hamburger */}
              <button
                type="button"
                onClick={() => setMobileOpen((p) => !p)}
                aria-label="Open menu"
                style={{ color: isDarkTheme ? '#F8FAFC' : resp.hamburgerColor || '#101828' }}
                className="xl:hidden p-2.5 rounded-xl border border-slate-200 bg-white/80 hover:border-primary transition-colors"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: 'easeInOut' }}
              className="xl:hidden overflow-hidden bg-white/98 backdrop-blur-xl border-t border-slate-100"
            >
              <div className="container-custom py-4 space-y-1.5">
                {navItems.map((item, idx) => (
                  <div key={item.id || idx}>
                    <NavLink
                      to={item.url || '/'}
                      end={item.url === '/'}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                    </NavLink>
                    {(item.children || [])
                      .filter((c) => c.enabled !== false)
                      .map((sub, sIdx) => (
                        <Link
                          key={sub.id || sIdx}
                          to={sub.url || '/courses'}
                          className="block pl-8 pr-4 py-2 text-xs font-medium text-slate-500 hover:text-primary"
                        >
                          ↳ {sub.label}
                        </Link>
                      ))}
                  </div>
                ))}

                {!isAuthenticated && (
                  <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                    <Link
                      to="/login"
                      className="btn-outline py-2.5 text-center text-sm justify-center"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="btn-primary py-2.5 text-center text-sm justify-center"
                    >
                      Register
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
