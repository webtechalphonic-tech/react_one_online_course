import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Sparkles } from 'lucide-react';
import { gsap, prefersReducedMotion, useMagneticHover } from '../../utils/gsapAnimations';

/**
 * Word-by-word masked typographic reveal using GSAP.
 */
export function SplitHeading({
  as: Tag = 'h1',
  text = '',
  className = '',
  accentLastWords = 0,
  immediate = false,
  delay = 0,
}) {
  const headingRef = useRef(null);
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  useEffect(() => {
    const el = headingRef.current;
    if (!el || prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      const wordNodes = el.querySelectorAll('[data-split-word]');
      if (!wordNodes.length) return;

      gsap.fromTo(
        wordNodes,
        { yPercent: 112, autoAlpha: 0, rotateZ: 1.5 },
        {
          yPercent: 0,
          autoAlpha: 1,
          rotateZ: 0,
          duration: 0.85,
          delay,
          stagger: 0.038,
          ease: 'power4.out',
          clearProps: 'transform,opacity,visibility',
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: 'top 89%',
                  once: true,
                },
              }),
        }
      );
    }, el);

    return () => ctx.revert();
  }, [text, immediate, delay]);

  const accentStartIdx = accentLastWords > 0 ? Math.max(0, words.length - accentLastWords) : words.length;

  return (
    <Tag ref={headingRef} aria-label={text} className={className}>
      {words.map((word, idx) => {
        const isAccent = idx >= accentStartIdx;
        return (
          <span
            key={`${word}-${idx}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-bottom pb-[0.09em] -mb-[0.09em] mr-[0.26em] last:mr-0"
          >
            <span
              data-split-word
              className={`inline-block will-change-transform ${
                isAccent ? 'text-gradient-brand' : ''
              }`}
            >
              {word}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}

/**
 * Animated number counter powered by GSAP + ScrollTrigger.
 * Supports strings like "48,500+", "99.4%", "4.9/5", "150+".
 */
export function AnimatedCounter({ value = '', className = '' }) {
  const spanRef = useRef(null);
  const raw = String(value ?? '');

  useEffect(() => {
    const el = spanRef.current;
    if (!el || prefersReducedMotion()) return undefined;

    const match = raw.match(/^([^0-9]*)([0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
    if (!match) return undefined;

    const [, prefix, numPart, suffix] = match;
    const cleanNum = parseFloat(numPart.replace(/,/g, ''));
    if (Number.isNaN(cleanNum)) return undefined;

    const hasCommas = numPart.includes(',');
    const decimalPlaces = numPart.includes('.') ? numPart.split('.')[1].length : 0;
    const counterObj = { val: 0 };

    const ctx = gsap.context(() => {
      gsap.to(counterObj, {
        val: cleanNum,
        duration: 1.75,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true,
        },
        onUpdate: () => {
          let formatted =
            decimalPlaces > 0
              ? counterObj.val.toFixed(decimalPlaces)
              : String(Math.round(counterObj.val));
          if (hasCommas) {
            const parts = formatted.split('.');
            parts[0] = Number(parts[0]).toLocaleString('en-IN');
            formatted = parts.join('.');
          }
          el.textContent = `${prefix}${formatted}${suffix}`;
        },
      });
    }, el);

    return () => ctx.revert();
  }, [raw]);

  return (
    <span ref={spanRef} className={className}>
      {raw}
    </span>
  );
}

/**
 * Magnetic wrapper for high-impact hero and banner CTAs.
 */
export function MagneticWrap({ children, strength = 0.22, className = 'inline-block' }) {
  const ref = useRef(null);
  useMagneticHover(ref, strength);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Interactive spotlight surface card that tracks pointer coordinates for a subtle ambient border/surface glow.
 */
export function SpotlightCard({ children, className = '', as: Tag = 'div', ...rest }) {
  const cardRef = useRef(null);
  const [coords, setCoords] = useState({ x: -300, y: -300, active: false });

  const handleMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <Tag
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      style={{
        '--spot-x': `${coords.x}px`,
        '--spot-y': `${coords.y}px`,
        '--spot-opacity': coords.active ? 1 : 0,
      }}
      className={`card-spotlight ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Editorial Page Hero Banner used across interior pages for a unified award-winning brand aesthetic.
 */
export function PageHero({
  eyebrow = 'EduPro Academy',
  title = '',
  subtitle = '',
  accentLastWords = 2,
  dark = false,
  align = 'left', // 'left' | 'center'
  breadcrumbs = [], // [{ label, to }]
  children,
  rightSlot = null,
}) {
  const heroRef = useRef(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      const items = el.querySelectorAll('[data-hero-fade]');
      if (items.length) {
        gsap.fromTo(
          items,
          { y: 20, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.75,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
          }
        );
      }
    }, el);
    return () => ctx.revert();
  }, [title]);

  const isCenter = align === 'center';

  return (
    <section
      ref={heroRef}
      className={`relative overflow-hidden border-b ${
        dark
          ? 'bg-dark-editorial text-white border-white/10 py-14 sm:py-20'
          : 'hero-mesh-bg border-slate-200/80 py-12 sm:py-16'
      }`}
    >
      {!dark && (
        <div
          aria-hidden="true"
          className="hero-dot-overlay pointer-events-none absolute inset-0"
        />
      )}
      {/* Ambient Decorative Glow Orbs */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl ${
          dark ? 'bg-accent/25' : 'bg-primary/12'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-28 -left-20 w-80 h-80 rounded-full blur-3xl ${
          dark ? 'bg-primary/30' : 'bg-accent/12'
        }`}
      />

      <div className="container-custom relative z-10">
        {breadcrumbs.length > 0 && (
          <nav
            data-hero-fade
            aria-label="Breadcrumb"
            className={`flex items-center gap-1.5 text-xs mb-4 flex-wrap ${
              isCenter ? 'justify-center' : ''
            } ${dark ? 'text-indigo-200/80' : 'text-slate-500'}`}
          >
            <Link to="/" className={dark ? 'hover:text-white' : 'hover:text-primary'}>
              Home
            </Link>
            {breadcrumbs.map((bc, idx) => (
              <React.Fragment key={idx}>
                <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                {bc.to ? (
                  <Link to={bc.to} className={dark ? 'hover:text-white' : 'hover:text-primary'}>
                    {bc.label}
                  </Link>
                ) : (
                  <span className={`font-semibold ${dark ? 'text-white' : 'text-dark'}`}>
                    {bc.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        <div
          className={
            rightSlot && !isCenter
              ? 'flex flex-col lg:flex-row lg:items-end justify-between gap-6'
              : isCenter
              ? 'max-w-3xl mx-auto text-center'
              : 'max-w-3xl'
          }
        >
          <div className={rightSlot && !isCenter ? 'max-w-2xl' : ''}>
            {eyebrow && (
              <div data-hero-fade className={`mb-3.5 ${isCenter ? 'flex justify-center' : ''}`}>
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide ${
                    dark
                      ? 'bg-white/12 text-indigo-100 border border-white/15 backdrop-blur-md'
                      : 'bg-white/90 text-primary border border-primary/20 shadow-sm backdrop-blur-md'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{eyebrow}</span>
                </span>
              </div>
            )}

            <SplitHeading
              as="h1"
              text={title}
              immediate={true}
              accentLastWords={dark ? 0 : accentLastWords}
              className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.14] ${
                dark ? 'text-white' : 'text-dark'
              }`}
            />

            {subtitle && (
              <p
                data-hero-fade
                className={`text-sm sm:text-base lg:text-lg mt-3.5 leading-relaxed ${
                  dark ? 'text-indigo-100/90' : 'text-slate-600'
                }`}
              >
                {subtitle}
              </p>
            )}

            {children && (
              <div data-hero-fade className="mt-6">
                {children}
              </div>
            )}
          </div>

          {rightSlot && (
            <div data-hero-fade className="shrink-0">
              {rightSlot}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
