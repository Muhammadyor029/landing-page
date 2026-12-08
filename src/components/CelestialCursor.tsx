import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { getPrefersReducedMotion } from '../utils/device';

type CursorMode = 'default' | 'media' | 'link' | 'text';

/**
 * Custom celestial circular cursor with subtle inertial outer ring & trailing aura.
 * Automatically disabled on coarse/touch pointers and respects reduced-motion preferences.
 */
export function CelestialCursor() {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [visible, setVisible] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);

  const modeRef = useRef<CursorMode>('default');
  const visibleRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const fineQuery = window.matchMedia('(pointer: fine) and (hover: hover)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const active =
        fineQuery.matches && !motionQuery.matches && !getPrefersReducedMotion();
      setEnabled(active);
      document.documentElement.classList.toggle('has-celestial-cursor', active);
    };

    evaluate();
    fineQuery.addEventListener('change', evaluate);
    motionQuery.addEventListener('change', evaluate);

    return () => {
      document.documentElement.classList.remove('has-celestial-cursor');
      fineQuery.removeEventListener('change', evaluate);
      motionQuery.removeEventListener('change', evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    const dotPos = { x: target.x, y: target.y };
    const ringPos = { x: target.x, y: target.y };
    const trailPos = { x: target.x, y: target.y };
    let isPressed = false;
    let rafId = 0;

    const resolveMode = (el: EventTarget | null): CursorMode => {
      if (!(el instanceof Element)) return 'default';
      if (el.closest('input, textarea, select, [contenteditable="true"]')) {
        return 'text';
      }
      if (el.closest('[data-cursor="media"]')) {
        return 'media';
      }
      if (el.closest('a, button, [role="button"], [data-cursor="link"]')) {
        return 'link';
      }
      return 'default';
    };

    const setCursorVisible = (next: boolean) => {
      if (visibleRef.current !== next) {
        visibleRef.current = next;
        setVisible(next);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        setCursorVisible(false);
        return;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      setCursorVisible(true);

      const nextMode = resolveMode(e.target);
      if (modeRef.current !== nextMode) {
        modeRef.current = nextMode;
        setMode(nextMode);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        return;
      }
      isPressed = true;
    };

    const onPointerUp = () => {
      isPressed = false;
    };

    const onPointerLeave = () => {
      setCursorVisible(false);
    };

    const onTouchStart = () => {
      setCursorVisible(false);
    };

    let prevNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(Math.max((now - prevNow) / 1000, 0.001), 0.05);
      prevNow = now;

      // Frame-rate independent smooth exponential damping
      const kDot = 1 - Math.exp(-34 * dt);
      const kRing = 1 - Math.exp(-12.5 * dt);
      const kTrail = 1 - Math.exp(-6.8 * dt);

      dotPos.x += (target.x - dotPos.x) * kDot;
      dotPos.y += (target.y - dotPos.y) * kDot;

      ringPos.x += (target.x - ringPos.x) * kRing;
      ringPos.y += (target.y - ringPos.y) * kRing;

      trailPos.x += (target.x - trailPos.x) * kTrail;
      trailPos.y += (target.y - trailPos.y) * kTrail;

      const curMode = modeRef.current;
      const pressScale = isPressed ? 0.84 : 1;
      const dotScale =
        (curMode === 'media' ? 0.55 : curMode === 'link' ? 1.3 : 1) * pressScale;
      const ringScale =
        (curMode === 'media' ? 1.85 : curMode === 'link' ? 1.34 : 1) *
        (isPressed ? 0.9 : 1);

      const dx = target.x - trailPos.x;
      const dy = target.y - trailPos.y;
      const speed = Math.hypot(dx, dy);
      const trailStretch = Math.min(1 + speed * 0.012, 1.55);
      const trailAngle = Math.atan2(dy, dx);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${dotPos.x.toFixed(1)}px, ${dotPos.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.x.toFixed(1)}px, ${ringPos.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      }
      if (trailRef.current) {
        trailRef.current.style.transform = `translate3d(${trailPos.x.toFixed(1)}px, ${trailPos.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${trailAngle.toFixed(3)}rad) scale(${trailStretch.toFixed(3)}, ${(1 / Math.sqrt(trailStretch)).toFixed(3)})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('touchstart', onTouchStart);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  const isText = mode === 'text';

  return (
    <div
      className={`celestial-cursor is-mode-${mode}${visible && !isText ? ' is-visible' : ''}`}
      aria-hidden="true"
    >
      <div ref={trailRef} className="celestial-cursor-trail" />
      <div ref={ringRef} className="celestial-cursor-ring">
        {mode === 'media' && (
          <ArrowUpRight size={13} strokeWidth={1.6} className="celestial-cursor-arrow" />
        )}
      </div>
      <div ref={dotRef} className="celestial-cursor-dot" />
    </div>
  );
}
