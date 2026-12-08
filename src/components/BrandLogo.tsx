import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { HERO_PROFILE } from '../config/portfolio';
import { getPrefersReducedMotion } from '../utils/device';

interface BrandLogoProps {
  /** Optional override for the brand wordmark; defaults to HERO_PROFILE.brandName. */
  wordmark?: string;
  /** Play subtle entrance animation on initial mount. */
  animateEntrance?: boolean;
}

/**
 * RAKHMANALIYEV PORTFOLIO personal W-inspired geometric monogram + Light wordmark.
 */
export function BrandLogo({
  wordmark = HERO_PROFILE.brandName,
  animateEntrance = true,
}: BrandLogoProps) {
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !animateEntrance || getPrefersReducedMotion()) return;

    const mark = el.querySelector('.brand-logo-mark');
    const strokes = el.querySelectorAll('.brand-w-stroke');
    const text = el.querySelector('.logo-wordmark');

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.12 });
      if (mark) {
        tl.fromTo(
          mark,
          { autoAlpha: 0, x: -10, scale: 0.94 },
          { autoAlpha: 1, x: 0, scale: 1, duration: 0.85, ease: 'power3.out' },
          0
        );
      }
      if (strokes.length > 0) {
        tl.fromTo(
          strokes,
          { opacity: 0.25, y: -2 },
          { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out' },
          0.08
        );
      }
      if (text) {
        tl.fromTo(
          text,
          { autoAlpha: 0, x: -12, letterSpacing: '0.32em' },
          {
            autoAlpha: 1,
            x: 0,
            letterSpacing: '0.24em',
            duration: 0.95,
            ease: 'power3.out',
          },
          0.14
        );
      }
    }, el);

    return () => ctx.revert();
  }, [animateEntrance]);

  return (
    <span ref={rootRef} className="brand-logo-lockup">
      <svg
        className="brand-logo-mark"
        viewBox="0 0 36 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rp-w-silver" x1="3" y1="4" x2="33" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f4f8ff" />
            <stop offset="48%" stopColor="#b8d1f5" />
            <stop offset="80%" stopColor="#9d96df" />
            <stop offset="100%" stopColor="#6ea895" />
          </linearGradient>
          <linearGradient id="rp-w-accent" x1="12" y1="6" x2="24" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e5f0ff" />
            <stop offset="100%" stopColor="#6ea8ff" />
          </linearGradient>
        </defs>

        {/* Precision W-inspired architectural monogram */}
        <path
          className="brand-w-stroke"
          d="M4.2 6.5L10.8 25.5L18 11.2L25.2 25.5L31.8 6.5"
          stroke="url(#rp-w-silver)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner structural apex & wing line */}
        <path
          className="brand-w-stroke"
          d="M11.6 6.5L18 20.6L24.4 6.5"
          stroke="url(#rp-w-accent)"
          strokeWidth="1.05"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.82"
        />
        <circle cx="18" cy="6.2" r="1.2" fill="#cfe4ff" opacity="0.9" />
      </svg>
      <span className="logo-wordmark">{wordmark}</span>
    </span>
  );
}
