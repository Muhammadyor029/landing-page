import { useEffect, useRef } from 'react';
import { getPrefersReducedMotion } from '../utils/device';
import { subscribeWaterRipples } from '../utils/waterRipple';

interface ActiveRipple {
  x: number;
  y: number;
  startTime: number;
  strength: number;
}

const MAX_RIPPLES = 5;
const RIPPLE_DURATION_S = 1.45;

// Soft liquid highlight palette: champagne gold, icy blue, pale lavender, muted sage green
const CREST_PALETTE = [
  '242, 230, 196', // champagne gold
  '173, 216, 255', // icy blue
  '194, 181, 235', // pale lavender
  '158, 194, 178', // soft sage green
] as const;

export function WaterRippleOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ripples: ActiveRipple[] = [];
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const drawWaveBand = (
      x: number,
      y: number,
      radius: number,
      width: number,
      rgb: string,
      alpha: number
    ) => {
      if (alpha <= 0.002 || radius <= 1) return;
      const innerR = Math.max(0, radius - width);
      const outerR = radius + width;
      const grad = ctx.createRadialGradient(x, y, innerR, x, y, outerR);
      grad.addColorStop(0, `rgba(${rgb}, 0)`);
      grad.addColorStop(0.42, `rgba(${rgb}, ${(alpha * 0.65).toFixed(4)})`);
      grad.addColorStop(0.54, `rgba(${rgb}, ${alpha.toFixed(4)})`);
      grad.addColorStop(0.68, `rgba(${rgb}, ${(alpha * 0.45).toFixed(4)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, outerR, 0, Math.PI * 2);
      ctx.fill();
    };

    const renderFrame = (nowMs: number) => {
      rafId = 0;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const now = nowMs * 0.001;

      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const age = now - r.startTime;
        if (age >= RIPPLE_DURATION_S || age < 0) {
          ripples.splice(i, 1);
          continue;
        }

        const norm = age / RIPPLE_DURATION_S;
        const fade = Math.pow(1 - norm, 1.85) * r.strength;

        // Primary gravity crest + secondary + leading capillary micro-ring
        const rPrimary = age * 215 + 14;
        const rSecondary = Math.max(0, (age - 0.085) * 168 + 8);
        const rCapillary = Math.max(0, (age - 0.17) * 130 + 4);

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Soft liquid caustic core flash right at impact
        if (age < 0.34) {
          const coreAlpha = (1 - age / 0.34) * 0.14 * r.strength;
          const coreR = 26 + age * 82;
          const coreGrad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, coreR);
          coreGrad.addColorStop(0, `rgba(${CREST_PALETTE[0]}, ${coreAlpha.toFixed(4)})`);
          coreGrad.addColorStop(0.45, `rgba(${CREST_PALETTE[1]}, ${(coreAlpha * 0.55).toFixed(4)})`);
          coreGrad.addColorStop(1, 'rgba(173, 216, 255, 0)');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(r.x, r.y, coreR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Concentric soft gaussian water-surface caustics (never solid stroke circles)
        drawWaveBand(r.x, r.y, rPrimary, 22 + age * 14, CREST_PALETTE[1], fade * 0.11);
        drawWaveBand(r.x, r.y, rPrimary - 5, 16 + age * 10, CREST_PALETTE[0], fade * 0.085);

        if (rSecondary > 4) {
          drawWaveBand(r.x, r.y, rSecondary, 18 + age * 10, CREST_PALETTE[2], fade * 0.085);
        }
        if (rCapillary > 4) {
          drawWaveBand(r.x, r.y, rCapillary, 14 + age * 8, CREST_PALETTE[3], fade * 0.065);
        }

        ctx.restore();
      }

      if (ripples.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    const unsubscribe = subscribeWaterRipples(({ x, y, strength = 1.0 }) => {
      if (getPrefersReducedMotion()) return;
      if (ripples.length >= MAX_RIPPLES) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        startTime: performance.now() * 0.001,
        strength,
      });
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="water-ripple-canvas" aria-hidden="true" />;
}
