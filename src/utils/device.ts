import type { DeviceTier, PerformanceProfile } from '../types/migration';

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function getDeviceTier(width = window.innerWidth): DeviceTier {
  if (width < 744) return 'phone';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function buildPerformanceProfile(): PerformanceProfile {
  const tier = getDeviceTier();
  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const isSoftwareGl = detectSoftwareWebGL();
  const reducedMotion = getPrefersReducedMotion();

  const maxDpr = isSoftwareGl
    ? 1
    : tier === 'phone'
      ? Math.min(window.devicePixelRatio || 1, 1.5)
      : Math.min(window.devicePixelRatio || 1, 2);

  return {
    tier,
    isTouch,
    isSoftwareGl,
    reducedMotion,
    maxDpr,
    msaaSamples: isSoftwareGl ? 0 : tier === 'phone' ? 0 : 4,
    enableBloom: !isSoftwareGl,
    enableFluid: !isSoftwareGl && !isTouch && !reducedMotion,
    birdMultiplier: tier === 'phone' ? 0.5 : tier === 'tablet' ? 0.72 : 1,
    particleMultiplier: tier === 'phone' ? 0.45 : tier === 'tablet' ? 0.7 : 1,
  };
}
