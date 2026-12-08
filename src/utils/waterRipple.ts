import { getPrefersReducedMotion } from './device';

export interface RippleDispatchPayload {
  x: number;
  y: number;
  strength?: number;
}

type RippleListener = (payload: RippleDispatchPayload) => void;

const listeners = new Set<RippleListener>();

export function subscribeWaterRipples(listener: RippleListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Extracts reliable viewport coordinates for both pointer clicks and keyboard activation
 * (when clientX/clientY are 0 on Enter/Space, centers at the element's bounding box).
 */
export function resolveInteractionPoint(
  event: Pick<MouseEvent | React.MouseEvent, 'clientX' | 'clientY'> | undefined,
  targetEl?: HTMLElement | null
): { x: number; y: number } {
  if (
    event &&
    typeof event.clientX === 'number' &&
    typeof event.clientY === 'number' &&
    (event.clientX !== 0 || event.clientY !== 0)
  ) {
    return { x: event.clientX, y: event.clientY };
  }
  if (targetEl) {
    const rect = targetEl.getBoundingClientRect();
    return {
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
    };
  }
  if (typeof window !== 'undefined') {
    return {
      x: window.innerWidth * 0.5,
      y: window.innerHeight * 0.5,
    };
  }
  return { x: 0, y: 0 };
}

/**
 * Dispatches a synchronized liquid water ripple across the WebGL refraction shader
 * and optional lightweight specular overlay. Respects prefers-reduced-motion.
 */
export function emitWaterRipple(
  x: number,
  y: number,
  strength = 1.0
): void {
  if (getPrefersReducedMotion()) return;
  for (const listener of listeners) {
    listener({ x, y, strength });
  }
}

export function triggerElementWaterRipple(
  event: React.MouseEvent<HTMLElement> | undefined,
  strength = 1.0
): void {
  if (getPrefersReducedMotion()) return;
  const target = event?.currentTarget ?? null;
  const pt = resolveInteractionPoint(event, target);
  emitWaterRipple(pt.x, pt.y, strength);
}
