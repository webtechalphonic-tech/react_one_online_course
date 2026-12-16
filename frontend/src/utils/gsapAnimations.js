import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Declarative GSAP + ScrollTrigger page reveal engine.
 * Automatically animates elements marked with data-gsap attributes inside containerRef
 * and cleanly reverts all timelines & ScrollTriggers on unmount or dependency change.
 */
export function useGsapReveal(containerRef, deps = []) {
  useEffect(() => {
    const scopeEl = containerRef?.current;
    if (!scopeEl || prefersReducedMotion()) return undefined;

    const mm = gsap.matchMedia();

    const ctx = gsap.context(() => {
      // 1. Fade-Up Elements
      const fadeEls = gsap.utils.toArray('[data-gsap="fade-up"]', scopeEl);
      fadeEls.forEach((el) => {
        const delay = Number(el.getAttribute('data-gsap-delay') || 0);
        gsap.fromTo(
          el,
          { y: 32, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.85,
            delay,
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: el,
              start: 'top 89%',
              once: true,
            },
          }
        );
      });

      // 2. Stagger Grids & Lists
      const staggerParents = gsap.utils.toArray('[data-gsap="stagger-parent"]', scopeEl);
      staggerParents.forEach((parent) => {
        const items = parent.querySelectorAll('[data-gsap="stagger-item"]');
        if (!items.length) return;
        gsap.fromTo(
          items,
          { y: 36, autoAlpha: 0, scale: 0.985 },
          {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            duration: 0.8,
            stagger: { amount: Math.min(0.55, items.length * 0.08), from: 'start' },
            ease: 'power3.out',
            clearProps: 'transform,opacity,visibility',
            scrollTrigger: {
              trigger: parent,
              start: 'top 87%',
              once: true,
            },
          }
        );
      });

      // 3. Image Curtain & Scale Reveal
      const imageFrames = gsap.utils.toArray('[data-gsap="image-reveal"]', scopeEl);
      imageFrames.forEach((frame) => {
        const img = frame.querySelector('img');
        gsap.fromTo(
          frame,
          { clipPath: 'inset(10% 3% 10% 3% round 24px)', autoAlpha: 0 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
            autoAlpha: 1,
            duration: 1.05,
            ease: 'expo.out',
            clearProps: 'clipPath,opacity,visibility',
            scrollTrigger: {
              trigger: frame,
              start: 'top 88%',
              once: true,
            },
          }
        );
        if (img) {
          gsap.fromTo(
            img,
            { scale: 1.14 },
            {
              scale: 1,
              duration: 1.25,
              ease: 'expo.out',
              clearProps: 'transform',
              scrollTrigger: {
                trigger: frame,
                start: 'top 88%',
                once: true,
              },
            }
          );
        }
      });

      // 4. Desktop-only Parallax & Ambient Float (disabled on mobile for crisp touch performance)
      mm.add('(min-width: 1024px)', () => {
        const parallaxEls = gsap.utils.toArray('[data-gsap="parallax"]', scopeEl);
        parallaxEls.forEach((el) => {
          const speed = Number(el.getAttribute('data-gsap-speed') || -24);
          gsap.to(el, {
            y: speed,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          });
        });

        const floatEls = gsap.utils.toArray('[data-gsap="float"]', scopeEl);
        floatEls.forEach((el, idx) => {
          gsap.to(el, {
            y: idx % 2 === 0 ? -10 : 10,
            duration: 3 + (idx % 3) * 0.6,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        });
      });
    }, scopeEl);

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 120);

    return () => {
      clearTimeout(refreshTimer);
      mm.revert();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Subtle magnetic cursor attraction for primary interactive buttons on desktop fine-pointer devices.
 */
export function useMagneticHover(elRef, strength = 0.22) {
  useEffect(() => {
    const el = elRef?.current;
    if (!el || prefersReducedMotion()) return undefined;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) {
      return undefined;
    }

    const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo(relX * strength);
      yTo(relY * strength);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);

    return () => {
      el.removeEventListener('mousemove', onMove);
      el.removeEventListener('mouseleave', onLeave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [elRef, strength]);
}

export { gsap, ScrollTrigger };
