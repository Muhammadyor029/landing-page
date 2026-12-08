import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { NavTarget } from '../types/migration';
import { getPrefersReducedMotion } from '../utils/device';

gsap.registerPlugin(ScrollTrigger);

const SECTION_INDEX: Record<NavTarget, number> = {
  hero: 0,
  projects: 1,
  about: 2,
  contact: 3,
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

function isInteractiveArrowWidget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      '[role="menu"], [role="listbox"], [role="tablist"], [role="slider"]'
    )
  );
}

function isActivatableControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY') return true;
  return Boolean(target.closest('button, a, [role="button"], [role="tab"]'));
}

export function useSmoothScroll(
  sectionsRef: React.RefObject<(HTMLElement | null)[]>
) {
  const lenisRef = useRef<Lenis | null>(null);
  const keyCooldownRef = useRef<number>(0);

  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    const reducedMotion = getPrefersReducedMotion();
    const lenis = new Lenis({
      duration: reducedMotion ? 0.15 : 1.35,
      easing: (t) => 1 - Math.pow(1 - t, 3),
      smoothWheel: !reducedMotion,
    });
    lenis.on('scroll', ScrollTrigger.update);
    lenisRef.current = lenis;

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    // Accessible smooth downward/upward keyboard navigation without interrupting inputs or widgets
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat) return;
      if (document.body.dataset.modalOpen === 'true') return;
      if (isEditableTarget(e.target)) return;

      const isDownArrow = e.key === 'ArrowDown';
      const isUpArrow = e.key === 'ArrowUp';
      const isSKey = e.key === 's' || e.key === 'S';
      const isSpace = e.key === ' ' || e.code === 'Space';

      if ((isDownArrow || isUpArrow) && isInteractiveArrowWidget(e.target)) {
        return;
      }
      if (isSpace && isActivatableControl(e.target)) {
        return;
      }

      if (!isDownArrow && !isUpArrow && !isSKey && !isSpace) {
        return;
      }

      const now = performance.now();
      if (now - keyCooldownRef.current < 420) {
        e.preventDefault();
        return;
      }
      keyCooldownRef.current = now;

      e.preventDefault();

      const direction = isUpArrow || (isSpace && e.shiftKey) ? -1 : 1;
      const step = Math.round(window.innerHeight * 0.72) * direction;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const currentY = window.scrollY || 0;
      const targetY = Math.max(0, Math.min(maxScroll, currentY + step));
      const useInstant = getPrefersReducedMotion();

      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, {
          duration: useInstant ? 0.05 : 0.9,
        });
      } else {
        window.scrollTo({
          top: targetY,
          behavior: useInstant ? 'auto' : 'smooth',
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToNav = useCallback(
    (target: NavTarget) => {
      const idx = SECTION_INDEX[target];
      const sectionEl = sectionsRef.current?.[idx];
      const y = idx === 0 ? 0 : sectionEl ? sectionEl.offsetTop : 0;
      const reducedMotion = getPrefersReducedMotion();

      if (lenisRef.current) {
        lenisRef.current.scrollTo(y, { duration: reducedMotion ? 0.1 : 1.5 });
      } else {
        window.scrollTo({ top: y, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [sectionsRef]
  );

  return { scrollToNav };
}
