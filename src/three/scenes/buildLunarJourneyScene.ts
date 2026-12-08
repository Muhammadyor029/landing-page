import * as THREE from 'three';
import type { LoadedAssets, PerformanceProfile } from '../../types/migration';
import { proceduralCloudGLSL } from '../shaders/common';

interface CosmicParticleUniforms {
  [uniform: string]: THREE.IUniform;
  uTime: { value: number };
  uPixelRatio: { value: number };
  uViewportHeight: { value: number };
}

export const MOON_SCENE_PARAMS = {
  // Mineral surface & relief
  reliefScale: 0.042,
  normalStrength: 3.6,
  microCraterStrength: 0.44,
  mineralBoost: 3.85,
  titaniumBlueWeight: 0.45,
  amberIronWeight: 0.35,
  violetRoseWeight: 0.34,
  limbGlowStrength: 0.25,

  // Rim & atmospheric halo
  rimIntensity: 0.36,
  haloIntensity: 0.26,
  haloPulseAmp: 0.025,
  haloPulseSpeed: 0.65,
  duskHorizonStrength: 0.14,

  // Mood transition & rotation physics
  defaultMoodHex: '#4f86d9',
  moodLerpSpeed: 3.2,
  baseSpinSpeed: 1e-4 * Math.PI * 2,
  scrollSpinMultiplier: 2400,
  scrollSpinMaxBoost: 9.0,
  dragDamping: 0.92,
} as const;

export interface LunarJourneyController {
  scene: THREE.Scene;
  setMoodAccent: (hex: string) => void;
  setViewport: (dpr: number, height: number) => void;
  update: (
    elapsed: number,
    dtMs: number,
    journeyU: number,
    deltaJourneyU: number,
    cam: THREE.PerspectiveCamera,
    aspect: number,
    pointerX: number,
    pointerY: number,
    moonDragVel: number,
    brownianTime: number
  ) => number;
  dispose: () => void;
}

const _targetVec = new THREE.Vector3();
const _moonDir = new THREE.Vector3();
const _targetMood = new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex);

/**
 * Multi-spectrum distant cosmic starfield spanning multiple spherical depths.
 */
function createCosmicStarfield(
  count: number,
  dpr: number,
  height: number,
  reducedMotion: boolean
): {
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
  geo: THREE.BufferGeometry;
  uniforms: CosmicParticleUniforms;
} {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rands = new Float32Array(count);

  const palette = [
    new THREE.Color('#f4f7ff'), // icy silver-white
    new THREE.Color('#a4cbff'), // sapphire blue star
    new THREE.Color('#c8b6ff'), // soft violet nebula star
    new THREE.Color('#e4ecff'), // pale cool white
    new THREE.Color('#f5dfc1'), // rare warm distant star
  ];

  for (let i = 0; i < count; i++) {
    const r = THREE.MathUtils.lerp(420, 820, Math.pow(Math.random(), 0.72));
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const colPick = Math.random();
    const c =
      colPick < 0.48
        ? palette[0]
        : colPick < 0.72
          ? palette[1]
          : colPick < 0.88
            ? palette[2]
            : colPick < 0.96
              ? palette[3]
              : palette[4];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    // Emphasize tiny pinpoints with rare crisp brighter beacon stars
    const sizeCurve = Math.pow(Math.random(), 2.2);
    sizes[i] = THREE.MathUtils.lerp(0.55, 2.2, sizeCurve);
    rands[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rands, 1));

  const uniforms: CosmicParticleUniforms & { uMotionScale: { value: number } } = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uViewportHeight: { value: height },
    uMotionScale: { value: reducedMotion ? 0.12 : 1.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aRand;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uViewportHeight;
      uniform float uMotionScale;
      varying float vAlpha;
      varying vec3 vColor;

      void main() {
        vColor = aColor;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(-mvPos.z, 1.0);
        float px = aSize * uPixelRatio * (uViewportHeight / 900.0) * (150.0 / dist);
        gl_PointSize = clamp(px * 4.2, 1.0, 5.4 * uPixelRatio);

        float twinkle = 0.56 + 0.44 * sin(uTime * (0.9 + aRand * 1.4) * uMotionScale + aRand * 42.0);
        vAlpha = mix(0.28, 0.88, twinkle) * smoothstep(820.0, 410.0, dist);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vColor;

      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 6.5);
        float aura = exp(-r * r * 2.0) * 0.25;
        float a = (core + aura) * vAlpha;
        if (a <= 0.004) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -22;
  return { points, mat, geo, uniforms };
}

/**
 * Mid-depth luminous cosmic bokeh & nebula scatter points drifting around the Moon.
 */
function createMidCosmicBokeh(
  count: number,
  dpr: number,
  height: number,
  reducedMotion: boolean
): {
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
  geo: THREE.BufferGeometry;
  uniforms: CosmicParticleUniforms & { uMood: { value: THREE.Color }; uMotionScale: { value: number } };
} {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = THREE.MathUtils.lerp(28, 155, Math.random());

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = -24 + radius * Math.sin(phi) * Math.sin(theta) * 0.85;

    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = THREE.MathUtils.lerp(1.2, 4.8, Math.pow(Math.random(), 1.6));
    seeds[i * 3 + 2] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uViewportHeight: { value: height },
    uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
    uMotionScale: { value: reducedMotion ? 0.1 : 1.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uViewportHeight;
      uniform float uMotionScale;
      varying float vAlpha;
      varying vec3 vSeed;
      varying float vSoftness;

      void main() {
        vSeed = aSeed;
        float t = uTime * uMotionScale * (0.04 + aSeed.x * 0.05);
        vec3 pos = position;
        // Subtle slow orbital drift around cosmic space
        float cs = cos(t);
        float sn = sin(t);
        pos.xz = mat2(cs, -sn, sn, cs) * (pos.xz - vec2(0.0, -24.0)) + vec2(0.0, -24.0);
        pos.y += sin(uTime * 0.24 * uMotionScale + aSeed.z * 20.0) * 0.85;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(-mvPos.z, 1.0);

        // Depth-of-field bokeh size scaling
        float dofSpread = 1.0 + smoothstep(26.0, 6.0, dist) * 1.4;
        float px = aSeed.y * dofSpread * uPixelRatio * (uViewportHeight / 900.0) * (36.0 / dist);
        gl_PointSize = clamp(px * 2.2, 1.5, 18.0 * uPixelRatio);

        vSoftness = mix(0.45, 0.92, smoothstep(32.0, 8.0, dist));
        float nearCutoff = smoothstep(2.5, 7.5, dist);
        float farCutoff = 1.0 - smoothstep(140.0, 210.0, dist);
        vAlpha = nearCutoff * farCutoff * (0.14 + 0.24 * (0.5 + 0.5 * sin(uTime * 0.7 + aSeed.z * 31.0)));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMood;
      varying float vAlpha;
      varying vec3 vSeed;
      varying float vSoftness;

      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;

        // Soft optical bokeh circle with gentle core
        float lensDisc = 1.0 - smoothstep(1.0 - vSoftness, 1.0, r);
        float core = exp(-r * r * mix(4.2, 1.6, vSoftness));
        float a = (lensDisc * 0.42 + core * 0.58) * vAlpha;
        if (a <= 0.002) discard;

        vec3 blueScatter = vec3(0.42, 0.66, 1.0);
        vec3 violetScatter = vec3(0.64, 0.52, 0.98);
        vec3 sliverWhite = vec3(0.84, 0.90, 1.0);
        vec3 col = mix(blueScatter, violetScatter, smoothstep(0.25, 0.85, vSeed.x));
        col = mix(col, sliverWhite, smoothstep(0.75, 0.98, vSeed.z) * 0.55);
        col = mix(col, uMood, 0.28);

        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = -15;
  return { points, mat, geo, uniforms };
}

/**
 * Near-camera ultra-fine cosmic dust motes responding smoothly to pointer parallax.
 */
function createNearCosmicDust(
  count: number,
  dpr: number,
  height: number,
  reducedMotion: boolean
): {
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
  geo: THREE.BufferGeometry;
  uniforms: CosmicParticleUniforms & { uParallax: { value: THREE.Vector2 }; uMotionScale: { value: number } };
} {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = THREE.MathUtils.lerp(-18, 18, Math.random());
    positions[i * 3 + 1] = THREE.MathUtils.lerp(-10, 10, Math.random());
    positions[i * 3 + 2] = THREE.MathUtils.lerp(-22, 3.5, Math.random());

    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = THREE.MathUtils.lerp(0.6, 2.2, Math.pow(Math.random(), 1.5));
    seeds[i * 3 + 2] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: dpr },
    uViewportHeight: { value: height },
    uParallax: { value: new THREE.Vector2(0, 0) },
    uMotionScale: { value: reducedMotion ? 0.08 : 1.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uViewportHeight;
      uniform vec2 uParallax;
      uniform float uMotionScale;
      varying float vAlpha;
      varying float vSeed;
      varying float vBlur;

      void main() {
        vSeed = aSeed.x;
        float t = uTime * uMotionScale;
        vec3 p = position;
        p.x += sin(t * (0.14 + aSeed.x * 0.12) + aSeed.z * 12.0) * 1.1;
        p.y += cos(t * (0.11 + aSeed.z * 0.10) + aSeed.x * 16.0) * 0.85;
        p.z += sin(t * 0.09 + aSeed.y * 9.0) * 0.7;

        // Parallax shifts foreground dust slightly more than deep cosmos
        float depthWeight = mix(0.25, 1.35, aSeed.z);
        p.xy -= uParallax * depthWeight * 0.55;

        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPos;
        float dist = max(-mvPos.z, 0.5);

        float bokeh = 1.0 + smoothstep(7.0, 1.5, dist) * 1.9;
        float px = aSeed.y * bokeh * uPixelRatio * (uViewportHeight / 900.0) * (14.0 / dist);
        gl_PointSize = clamp(px * 1.6, 1.0, 14.0 * uPixelRatio);

        vBlur = smoothstep(8.0, 1.8, dist);
        float nearFade = smoothstep(1.1, 3.2, dist);
        float farFade = 1.0 - smoothstep(18.0, 26.0, dist);
        vAlpha = nearFade * farFade * (0.16 + 0.24 * aSeed.z);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying float vSeed;
      varying float vBlur;

      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = length(d) * 2.0;
        if (r > 1.0) discard;

        float softDisc = 1.0 - smoothstep(0.15, 1.0, r);
        float crispCore = exp(-r * r * mix(6.5, 2.0, vBlur));
        float a = mix(crispCore, softDisc, vBlur * 0.65) * vAlpha;
        if (a <= 0.002) discard;

        vec3 iceCol = vec3(0.76, 0.86, 1.0);
        vec3 violetCol = vec3(0.72, 0.68, 0.98);
        vec3 col = mix(iceCol, violetCol, smoothstep(0.35, 0.9, vSeed));
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 2;
  return { points, mat, geo, uniforms };
}

/**
 * Subtle curved/drifting cosmic particle trails gliding quietly at varied depths.
 */
function createCosmicParticleTrails(
  count: number,
  reducedMotion: boolean
): {
  mesh: THREE.InstancedMesh;
  mat: THREE.ShaderMaterial;
  geo: THREE.BufferGeometry;
} {
  const baseGeo = new THREE.PlaneGeometry(0.022, 0.95);
  const offsets = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const rad = THREE.MathUtils.lerp(18, 95, Math.random());
    offsets[i * 3] = Math.cos(theta) * rad * 0.75;
    offsets[i * 3 + 1] = THREE.MathUtils.lerp(-14, 16, Math.random());
    offsets[i * 3 + 2] = -24 + Math.sin(theta) * rad * 0.72;

    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = THREE.MathUtils.lerp(0.6, 1.4, Math.random());
    seeds[i * 3 + 2] = THREE.MathUtils.lerp(-0.9, 0.9, Math.random());
  }

  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.uv = baseGeo.attributes.uv;
  instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  instGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  instGeo.instanceCount = count;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMotionScale: { value: reducedMotion ? 0.08 : 1.0 },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uMotionScale;
      varying vec2 vUv;
      varying float vAlpha;
      varying float vTintSeed;

      void main() {
        vUv = uv;
        vTintSeed = aSeed.x;

        float orbitAng = uTime * uMotionScale * 0.035 * aSeed.y + aSeed.x * 6.2831;
        float ca = cos(orbitAng);
        float sa = sin(orbitAng);

        vec3 basePos = aOffset;
        vec2 rel = basePos.xz - vec2(2.2, -24.0);
        basePos.xz = vec2(rel.x * ca - rel.y * sa, rel.x * sa + rel.y * ca) + vec2(2.2, -24.0);
        basePos.y += sin(uTime * uMotionScale * 0.25 + aSeed.z * 8.0) * 0.9;

        // Rotate filament smoothly perpendicular to orbital velocity direction
        float tilt = aSeed.z * 1.15;
        float ct = cos(tilt);
        float st = sin(tilt);
        vec2 local = vec2(position.x, position.y * mix(0.6, 1.5, aSeed.x));
        vec2 rotLocal = vec2(local.x * ct - local.y * st, local.x * st + local.y * ct);

        vec4 mvCenter = modelViewMatrix * vec4(basePos, 1.0);
        mvCenter.xy += rotLocal;

        float dist = max(-mvCenter.z, 1.0);
        float nearFade = smoothstep(5.0, 14.0, dist);
        float farFade = 1.0 - smoothstep(85.0, 135.0, dist);
        float pulse = 0.45 + 0.55 * sin(uTime * uMotionScale * 0.6 + aSeed.x * 18.0);
        vAlpha = nearFade * farFade * pulse * 0.22;

        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMood;
      varying vec2 vUv;
      varying float vAlpha;
      varying float vTintSeed;

      void main() {
        if (vAlpha <= 0.002) discard;
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float across = exp(-xDist * xDist * 5.8);
        // Tapered luminous head-to-tail wisp
        float along = smoothstep(0.0, 0.72, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
        float a = across * along * vAlpha;
        if (a <= 0.002) discard;

        vec3 blueWisp = vec3(0.48, 0.72, 1.0);
        vec3 violetWisp = vec3(0.72, 0.58, 0.98);
        vec3 col = mix(blueWisp, violetWisp, smoothstep(0.25, 0.85, vTintSeed));
        col = mix(col, uMood, 0.22);
        gl_FragColor = vec4(col * a, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  baseGeo.dispose();

  const mesh = new THREE.Mesh(instGeo, mat) as unknown as THREE.InstancedMesh;
  mesh.frustumCulled = false;
  mesh.renderOrder = -12;
  return { mesh, mat, geo: instGeo };
}

/**
 * Multi-depth fine atmospheric rain catching soft moonlight and subtle wind drift.
 */
function createDistantRainStreaks(
  count: number,
  profile: PerformanceProfile
): {
  mesh: THREE.InstancedMesh;
  mat: THREE.ShaderMaterial;
  geo: THREE.BufferGeometry;
} {
  const baseGeo = new THREE.PlaneGeometry(0.011, 0.62);
  const offsets = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    offsets[i * 3] = THREE.MathUtils.lerp(-22, 22, Math.random());
    offsets[i * 3 + 1] = THREE.MathUtils.lerp(-12, 11, Math.random());
    offsets[i * 3 + 2] = THREE.MathUtils.lerp(-22, 4.2, Math.random());

    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = THREE.MathUtils.lerp(0.72, 1.38, Math.random());
    seeds[i * 3 + 2] = THREE.MathUtils.lerp(0.42, 1.12, Math.random());
  }

  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.uv = baseGeo.attributes.uv;
  instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
  instGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3));
  instGeo.instanceCount = count;

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFadeOut: { value: 1.0 },
      uMotionScale: { value: profile.reducedMotion ? 0.06 : 1.0 },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
      uMoonDir: { value: new THREE.Vector3(0.18, 0.14, -0.97).normalize() },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aOffset;
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uFadeOut;
      uniform float uMotionScale;
      uniform vec3 uMoonDir;
      varying vec2 vUv;
      varying float vDepthAlpha;
      varying float vStreakSeed;
      varying float vMoonCatch;

      void main() {
        vUv = uv;
        vStreakSeed = aSeed.x;

        float fallSpan = 23.0;
        float speed = 13.8 * aSeed.y * uMotionScale;
        float fallT = mod(aSeed.x * fallSpan + uTime * speed, fallSpan);
        // Subtle wind angle variation per rain streak
        float windSlope = mix(0.085, 0.135, aSeed.z);

        vec3 basePos = aOffset;
        basePos.y = 11.0 - fallT;
        basePos.x -= fallT * windSlope;

        vec3 local = position;
        local.x *= mix(0.68, 1.12, aSeed.z);
        local.y *= mix(0.68, 1.36, aSeed.z);
        local.x -= local.y * windSlope;

        vec4 mvCenter = modelViewMatrix * vec4(basePos, 1.0);
        mvCenter.xy += local.xy;

        float dist = -mvCenter.z;
        float nearFade = smoothstep(1.4, 4.2, dist);
        float farFade = 1.0 - smoothstep(17.5, 28.0, dist);
        vDepthAlpha = nearFade * farFade * (0.28 + 0.46 * aSeed.z) * uFadeOut;

        vec3 worldRay = normalize((modelMatrix * vec4(basePos, 1.0)).xyz);
        vMoonCatch = pow(max(dot(worldRay, normalize(uMoonDir)), 0.0), 4.0);

        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uMood;
      varying vec2 vUv;
      varying float vDepthAlpha;
      varying float vStreakSeed;
      varying float vMoonCatch;

      void main() {
        if (vDepthAlpha <= 0.002) discard;
        float xDist = abs(vUv.x - 0.5) * 2.0;
        float across = exp(-xDist * xDist * 5.4);
        float along = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float alpha = across * along * vDepthAlpha * (0.31 + vMoonCatch * 0.22);
        if (alpha <= 0.002) discard;

        vec3 coolBlue = vec3(0.58, 0.76, 0.98);
        vec3 mutedViolet = vec3(0.74, 0.72, 0.96);
        vec3 dewCyan = vec3(0.56, 0.82, 0.82);

        vec3 baseDrop = mix(coolBlue, mutedViolet, step(0.62, vStreakSeed));
        baseDrop = mix(baseDrop, dewCyan, smoothstep(0.82, 0.98, vStreakSeed) * 0.45);
        baseDrop = mix(baseDrop, mix(vec3(0.88, 0.93, 1.0), uMood, 0.3), vMoonCatch * 0.45);

        gl_FragColor = vec4(baseDrop * alpha, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });

  baseGeo.dispose();

  const mesh = new THREE.Mesh(instGeo, mat) as unknown as THREE.InstancedMesh;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return { mesh, mat, geo: instGeo };
}

function createCloudStratumMesh(options: {
  width: number;
  height: number;
  seedOffset: number;
  densityLow: number;
  densityHigh: number;
  opacity: number;
  speedX: number;
  speedY: number;
  rimTint: THREE.ColorRepresentation;
  bodyDark: THREE.ColorRepresentation;
  bodyMid: THREE.ColorRepresentation;
}): {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
} {
  const geo = new THREE.PlaneGeometry(options.width, options.height, 1, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: options.seedOffset },
      uDensityRange: {
        value: new THREE.Vector2(options.densityLow, options.densityHigh),
      },
      uOpacity: { value: options.opacity },
      uVisibility: { value: 1.0 },
      uSpeed: { value: new THREE.Vector2(options.speedX, options.speedY) },
      uRimTint: { value: new THREE.Color(options.rimTint) },
      uBodyDark: { value: new THREE.Color(options.bodyDark) },
      uBodyMid: { value: new THREE.Color(options.bodyMid) },
      uLightDir: { value: new THREE.Vector2(-0.4, 0.4) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform vec2 uDensityRange;
      uniform float uOpacity;
      uniform float uVisibility;
      uniform vec2 uSpeed;
      uniform vec3 uRimTint;
      uniform vec3 uBodyDark;
      uniform vec3 uBodyMid;
      uniform vec2 uLightDir;
      varying vec2 vUv;
      ${proceduralCloudGLSL}

      void main() {
        if (uVisibility <= 0.004) discard;
        vec2 edge = abs(vUv - 0.5) * 2.0;
        float vignette = (1.0 - smoothstep(0.48, 1.0, edge.x)) * (1.0 - smoothstep(0.40, 1.0, edge.y));
        if (vignette <= 0.002) discard;

        vec3 p = vec3(vUv.x * 4.0 + uSeed, vUv.y * 2.2 - uSeed * 0.6, 0.0)
               + vec3(uTime * uSpeed.x, uTime * uSpeed.y, uTime * 0.003);
        float warp = fbm3(p * 0.72);
        float d = fbm3(p + vec3(warp * 0.92, -warp * 0.52, warp * 0.4));

        float dLit = fbm3(p + vec3(uLightDir.x * 0.16, uLightDir.y * 0.16, 0.0) + vec3(warp * 0.92, -warp * 0.52, 0.0));
        float rim = clamp((d - dLit) * 3.8, 0.0, 1.0);

        float cloudAlpha = smoothstep(uDensityRange.x, uDensityRange.y, d) * vignette * uOpacity * uVisibility;
        if (cloudAlpha <= 0.003) discard;

        vec3 col = mix(uBodyDark, uBodyMid, smoothstep(0.32, 0.85, d));
        col += uRimTint * (rim * 0.56);

        gl_FragColor = vec4(col, cloudAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function buildLunarJourneyScene(
  assets: LoadedAssets,
  profile: PerformanceProfile,
  dpr: number,
  height: number
): LunarJourneyController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#02040a');
  scene.fog = new THREE.FogExp2('#040814', 0.0085);

  // 1. Deep Midnight Cosmic Sky Dome (darker lower half, subtle blue/lavender/dew-green upper horizon scatter)
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.18, 0.14, -0.97).normalize() },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
      uJourneyU: { value: 0 },
      uParallax: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMoonDir;
      uniform vec3 uMood;
      uniform float uJourneyU;
      uniform vec2 uParallax;
      varying vec3 vDir;
      ${proceduralCloudGLSL}

      void main() {
        vec3 d = normalize(vDir);
        vec3 mDir = normalize(uMoonDir);
        float moonCos = max(dot(d, mDir), 0.0);

        // Deep midnight-black lower shadows; atmospheric twilight navy overhead
        vec3 deepVoid = vec3(0.004, 0.007, 0.018);
        vec3 midnightNavy = vec3(0.015, 0.026, 0.064);
        vec3 cosmicUpper = vec3(0.010, 0.016, 0.042);

        float upperMask = smoothstep(-0.18, 0.35, d.y);
        vec3 col = mix(deepVoid, midnightNavy, upperMask * 0.85);
        col = mix(col, cosmicUpper, smoothstep(0.32, 0.88, d.y));

        // Subtle horizon atmospheric scatter: icy blue + muted lavender + delicate dew green
        float bandCenter = mix(-0.08, -0.16, uJourneyU);
        float horizonBand = exp(-pow((d.y - bandCenter) * 7.5, 2.0));
        vec3 icyCobalt = vec3(0.09, 0.24, 0.56);
        vec3 mutedLavender = vec3(0.18, 0.16, 0.36);
        vec3 dewGreen = vec3(0.09, 0.24, 0.22);

        col += icyCobalt * horizonBand * (0.20 + 0.35 * pow(moonCos, 2.0));
        col += mutedLavender * horizonBand * smoothstep(-0.3, 0.5, -d.x) * 0.20;
        col += dewGreen * horizonBand * smoothstep(0.05, 0.8, d.x) * 0.16;

        // Multi-scale lunar atmospheric glow surrounding the Moon
        float wideScatter = pow(moonCos, 4.0) * 0.085;
        float midScatter = pow(moonCos, 14.0) * 0.115;
        float tightCorona = pow(moonCos, 44.0) * 0.095;
        vec3 haloTint = mix(vec3(0.62, 0.74, 0.96), uMood, 0.42);
        col += haloTint * (wideScatter + midScatter) + vec3(0.88, 0.90, 0.98) * tightCorona;

        // High drifting nocturnal cirrus bands (quietly dark, catching lunar rim)
        vec3 p1 = d * 3.0 + vec3(uTime * 0.0075 + uParallax.x * 0.025, uTime * 0.0018, -uTime * 0.005);
        float w1 = fbm3(p1 * 0.65);
        float cirrus = fbm3(p1 + vec3(w1 * 0.72, -w1 * 0.34, w1 * 0.5));
        float cirrusMask = smoothstep(0.46, 0.80, cirrus) * smoothstep(-0.20, 0.45, d.y);
        float cirrusLitMask = 0.16 + 0.84 * pow(moonCos, 3.0);
        vec3 cirrusCol = mix(vec3(0.020, 0.030, 0.064), mix(vec3(0.28, 0.36, 0.56), uMood, 0.25), cirrusLitMask);
        col = mix(col, cirrusCol, cirrusMask * 0.42 * mix(1.0, 0.60, uJourneyU));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 48), skyMat);
  skyDome.renderOrder = -30;
  scene.add(skyDome);

  // 2. Multi-Depth Cosmic Particle Universe
  const starCount = Math.max(
    900,
    Math.round((profile.isSoftwareGl ? 1300 : 2250) * profile.particleMultiplier)
  );
  const stars = createCosmicStarfield(starCount, dpr, height, profile.reducedMotion);
  scene.add(stars.points);

  const midBokehCount = Math.max(
    140,
    Math.round((profile.isSoftwareGl ? 180 : 340) * profile.particleMultiplier)
  );
  const midBokeh = createMidCosmicBokeh(
    midBokehCount,
    dpr,
    height,
    profile.reducedMotion
  );
  scene.add(midBokeh.points);

  const nearDustCount = Math.max(
    100,
    Math.round((profile.isSoftwareGl ? 130 : 260) * profile.particleMultiplier)
  );
  const nearDust = createNearCosmicDust(
    nearDustCount,
    dpr,
    height,
    profile.reducedMotion
  );
  scene.add(nearDust.points);

  const trailCount = Math.max(
    28,
    Math.round((profile.isSoftwareGl ? 36 : 75) * profile.particleMultiplier)
  );
  const cosmicTrails = createCosmicParticleTrails(trailCount, profile.reducedMotion);
  scene.add(cosmicTrails.mesh);

  // 3. THE MAIN WORLD OBJECT — Monumental Mineral Moon positioned in upper-right cosmic sky
  const moonBasePos = new THREE.Vector3(3.1, 1.15, -24.0);
  const moonGroup = new THREE.Group();
  moonGroup.position.copy(moonBasePos);
  moonGroup.quaternion.set(-0.14, 0.12, 0, 0.983);
  scene.add(moonGroup);

  const moonRadius = 4.35;
  const moonMeshMat = new THREE.ShaderMaterial({
    uniforms: {
      uMoonTex: { value: assets.moonTex },
      uLightDir: { value: new THREE.Vector3(-0.56, 0.42, -0.71).normalize() },
      uTwilightCol: { value: new THREE.Color('#091022') },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
      uReliefScale: { value: MOON_SCENE_PARAMS.reliefScale },
      uNormalStrength: { value: MOON_SCENE_PARAMS.normalStrength },
      uMicroCraterStrength: { value: MOON_SCENE_PARAMS.microCraterStrength },
      uMineralBoost: { value: MOON_SCENE_PARAMS.mineralBoost },
      uTitaniumWeight: { value: MOON_SCENE_PARAMS.titaniumBlueWeight },
      uAmberWeight: { value: MOON_SCENE_PARAMS.amberIronWeight },
      uVioletRoseWeight: { value: MOON_SCENE_PARAMS.violetRoseWeight },
      uLimbGlowStrength: { value: MOON_SCENE_PARAMS.limbGlowStrength },
    },
    vertexShader: /* glsl */ `
      uniform sampler2D uMoonTex;
      uniform float uReliefScale;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;

      void main() {
        vUv = uv;
        vObjPos = position;
        float relief = dot(texture2D(uMoonTex, uv).rgb, vec3(0.299, 0.587, 0.114));
        vec3 displaced = position + normal * ((relief - 0.45) * uReliefScale);
        vec4 wp = modelMatrix * vec4(displaced, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMoonTex;
      uniform vec3 uLightDir;
      uniform vec3 uTwilightCol;
      uniform vec3 uMood;
      uniform float uNormalStrength;
      uniform float uMicroCraterStrength;
      uniform float uMineralBoost;
      uniform float uTitaniumWeight;
      uniform float uAmberWeight;
      uniform float uVioletRoseWeight;
      uniform float uLimbGlowStrength;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      ${proceduralCloudGLSL}

      float sampleLum(vec2 uvCoord) {
        return dot(texture2D(uMoonTex, uvCoord).rgb, vec3(0.299, 0.587, 0.114));
      }

      void main() {
        vec3 raw = texture2D(uMoonTex, vUv).rgb;
        float lum = dot(raw, vec3(0.299, 0.587, 0.114));

        // 8-neighbor Sobel crater normal gradient
        float epsU = 1.0 / 2048.0;
        float epsV = 1.0 / 1024.0;
        float hL  = sampleLum(vUv + vec2(-epsU, 0.0));
        float hR  = sampleLum(vUv + vec2( epsU, 0.0));
        float hD  = sampleLum(vUv + vec2(0.0, -epsV));
        float hU  = sampleLum(vUv + vec2(0.0,  epsV));
        float hTL = sampleLum(vUv + vec2(-epsU,  epsV));
        float hTR = sampleLum(vUv + vec2( epsU,  epsV));
        float hBL = sampleLum(vUv + vec2(-epsU, -epsV));
        float hBR = sampleLum(vUv + vec2( epsU, -epsV));

        float sobelX = (hTL + 2.0 * hL + hBL) - (hTR + 2.0 * hR + hBR);
        float sobelY = (hBL + 2.0 * hD + hBR) - (hTL + 2.0 * hU + hTR);

        vec3 objNorm = normalize(vObjPos);
        float microFineA = fbm3(objNorm * 14.5);
        float microFineB = fbm3(objNorm * 14.5 + vec3(0.055, 0.038, -0.045));
        float microPitsA = noise3(objNorm * 38.0);
        float microPitsB = noise3(objNorm * 38.0 + vec3(-0.032, 0.041, 0.029));
        float microSlope = ((microFineA - microFineB) * 0.72 + (microPitsA - microPitsB) * 0.28) * uMicroCraterStrength;

        vec3 N = normalize(vWorldNormal);
        vec3 upRef = abs(N.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = normalize(cross(N, T));
        vec3 bumpN = normalize(
          N + T * (sobelX * (uNormalStrength * 0.34) + microSlope)
            + B * (sobelY * (uNormalStrength * 0.34) - microSlope * 0.72)
        );

        vec3 L = normalize(uLightDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotl = dot(bumpN, L);
        float geomNdotL = dot(N, L);
        float cosView = clamp(dot(N, V), 0.0, 1.0);

        float terminator = smoothstep(-0.06, 0.18, geomNdotL);
        float sunDiff = clamp(ndotl * 0.92 + 0.06, 0.0, 1.0) * terminator;
        float terminatorBand = exp(-pow((geomNdotL - 0.05) * 6.5, 2.0));
        float grazingHighlight = max(ndotl - geomNdotL, 0.0) * 1.55 * terminatorBand;

        // Mineral composition reconstruction
        vec3 chroma = raw - vec3(lum);
        vec3 enhancedRaw = clamp(vec3(lum) + chroma * uMineralBoost, 0.0, 1.0);

        float mareMask = 1.0 - smoothstep(0.31, 0.61, lum);
        float highlandMask = smoothstep(0.56, 0.88, lum);
        float mineralFieldA = fbm3(objNorm * 2.1 + vec3(1.2, 0.6, 2.8));
        float mineralFieldB = fbm3(objNorm * 2.9 + vec3(4.1, -2.3, 0.9));

        float blueSignal = smoothstep(-0.008, 0.024, (raw.b - raw.r) + (mineralFieldA - 0.5) * 0.030);
        float tiBlueMask = mareMask * blueSignal * uTitaniumWeight;

        float warmSignal = smoothstep(-0.004, 0.032, (raw.r - raw.b) + (mineralFieldB - 0.5) * 0.026);
        float feAmberMask = mix(0.28, 1.0, mareMask) * (1.0 - highlandMask * 0.75) * warmSignal * uAmberWeight;

        float transitionalBand = smoothstep(0.28, 0.48, lum) * (1.0 - smoothstep(0.52, 0.74, lum));
        float violetRoseMask = transitionalBand * smoothstep(0.35, 0.75, mineralFieldA * 0.6 + mineralFieldB * 0.4) * uVioletRoseWeight;

        vec3 silverHighland = enhancedRaw * vec3(0.99, 0.98, 1.02);
        vec3 slateBase = mix(enhancedRaw * vec3(0.84, 0.86, 0.94), vec3(0.20, 0.22, 0.30), 0.16);
        vec3 titaniumBlue = vec3(0.36, 0.52, 0.76) * (0.45 + 0.82 * lum);
        vec3 amberOchre = vec3(0.78, 0.62, 0.44) * (0.42 + 0.78 * lum);
        vec3 violetRose = vec3(0.62, 0.48, 0.72) * (0.44 + 0.78 * lum);

        vec3 albedo = mix(silverHighland, slateBase, mareMask * 0.88);
        albedo = mix(albedo, titaniumBlue, clamp(tiBlueMask, 0.0, 0.64));
        albedo = mix(albedo, amberOchre, clamp(feAmberMask, 0.0, 0.52));
        albedo = mix(albedo, violetRose, clamp(violetRoseMask, 0.0, 0.48));

        float diffuseEnergy = sunDiff * 0.84 + grazingHighlight * 0.82;
        float shadowMix = 1.0 - sunDiff * 0.86;
        vec3 earthshine = mix(uTwilightCol, uMood * 0.25 + vec3(0.06, 0.08, 0.15), 0.34) * (0.52 + 0.36 * lum);
        vec3 litCol = albedo * diffuseEnergy + earthshine * shadowMix;

        float centerProtect = 1.0 - smoothstep(0.0, 0.52, cosView);
        float limb = pow(1.0 - cosView, 3.5) * centerProtect;
        vec3 limbCol = mix(vec3(0.64, 0.74, 0.96), mix(vec3(0.90, 0.90, 0.98), uMood, 0.26), sunDiff);
        litCol += limbCol * limb * uLimbGlowStrength * (0.30 + 0.90 * sunDiff);

        gl_FragColor = vec4(litCol, 1.0);
      }
    `,
    transparent: false,
    depthWrite: true,
    fog: false,
  });

  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(moonRadius, 192, 128),
    moonMeshMat
  );
  moonGroup.add(moonMesh);

  // Grazing lunar rim shell
  const moonRimMat = new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(-0.56, 0.42, -0.71).normalize() },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
      uRimIntensity: { value: MOON_SCENE_PARAMS.rimIntensity },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uMood;
      uniform float uRimIntensity;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying vec3 vWorldNormal;
      void main() {
        float cosT = clamp(dot(normalize(vNormalV), normalize(vViewPos)), 0.0, 1.0);
        float limb = pow(1.0 - cosT, 3.4);
        float sunSide = smoothstep(-0.32, 0.65, dot(normalize(vWorldNormal), normalize(uLightDir)));
        vec3 nightRim = mix(vec3(0.46, 0.48, 0.76), uMood, 0.44);
        vec3 dayRim = vec3(0.88, 0.91, 0.99);
        vec3 col = mix(nightRim, dayRim, sunSide) * limb * (0.16 + 0.84 * sunSide) * uRimIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const moonRim = new THREE.Mesh(
    new THREE.SphereGeometry(moonRadius * 1.038, 72, 54),
    moonRimMat
  );
  moonGroup.add(moonRim);

  // Soft billboarded atmospheric corona around the Moon
  const moonGlowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMood: { value: new THREE.Color(MOON_SCENE_PARAMS.defaultMoodHex) },
      uHaloIntensity: { value: MOON_SCENE_PARAMS.haloIntensity },
      uPulseAmp: { value: MOON_SCENE_PARAMS.haloPulseAmp },
      uPulseSpeed: { value: MOON_SCENE_PARAMS.haloPulseSpeed },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uMood;
      uniform float uHaloIntensity;
      uniform float uPulseAmp;
      uniform float uPulseSpeed;
      varying vec2 vUv;

      void main() {
        float r = length(vUv - 0.5) * 2.0;
        if (r >= 0.99) discard;

        float pulse = 1.0 + uPulseAmp * sin(uTime * uPulseSpeed);
        float innerCorona = exp(-r * r * 5.0) * 0.46;
        float midAura = exp(-r * r * 2.0) * 0.26;
        float outerVeil = exp(-r * r * 0.92) * 0.12;
        float edgeMask = 1.0 - smoothstep(0.58, 0.96, r);
        float g = (innerCorona + midAura + outerVeil) * edgeMask * pulse;

        vec3 coreTint = vec3(0.84, 0.88, 0.98);
        vec3 midTint = mix(vec3(0.52, 0.62, 0.88), uMood, 0.48);
        vec3 col = mix(midTint, coreTint, smoothstep(0.78, 0.20, r)) * g * uHaloIntensity;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const moonGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(moonRadius * 4.4, moonRadius * 4.4),
    moonGlowMat
  );
  moonGlow.position.copy(moonGroup.position);
  moonGlow.renderOrder = -2;
  scene.add(moonGlow);

  // 4. Multi-depth Dark Atmospheric Clouds partially surrounding the Moon & parting as camera approaches
  const backClouds = createCloudStratumMesh({
    width: 72,
    height: 26,
    seedOffset: 1.9,
    densityLow: 0.42,
    densityHigh: 0.80,
    opacity: 0.78,
    speedX: 0.009,
    speedY: -0.0015,
    rimTint: '#6fa2ec',
    bodyDark: '#040710',
    bodyMid: '#101a32',
  });
  backClouds.mesh.position.set(1.5, -1.5, -31.0);
  backClouds.mesh.renderOrder = -10;
  scene.add(backClouds.mesh);

  const midCloudLeft = createCloudStratumMesh({
    width: 34,
    height: 16,
    seedOffset: 4.8,
    densityLow: 0.44,
    densityHigh: 0.82,
    opacity: 0.64,
    speedX: 0.014,
    speedY: 0.002,
    rimTint: '#9b92e4',
    bodyDark: '#050914',
    bodyMid: '#141f3c',
  });
  midCloudLeft.mesh.position.set(-4.5, -0.4, -14.8);
  midCloudLeft.mesh.renderOrder = 1;
  scene.add(midCloudLeft.mesh);

  const midCloudRight = createCloudStratumMesh({
    width: 34,
    height: 15,
    seedOffset: 8.6,
    densityLow: 0.46,
    densityHigh: 0.84,
    opacity: 0.56,
    speedX: -0.012,
    speedY: 0.001,
    rimTint: '#6ca898',
    bodyDark: '#050a16',
    bodyMid: '#13223e',
  });
  midCloudRight.mesh.position.set(7.8, -1.6, -15.4);
  midCloudRight.mesh.renderOrder = 1;
  scene.add(midCloudRight.mesh);

  // 5. Atmospheric Multi-Depth Rain Streaks (fades gracefully past storm deck)
  const rainCount = Math.max(
    140,
    Math.round((profile.isSoftwareGl ? 190 : 410) * profile.particleMultiplier)
  );
  const rain = createDistantRainStreaks(rainCount, profile);
  scene.add(rain.mesh);

  // 6. Continuous Camera & Target Journey Paths from Hero (u=0) -> Approach -> Projects (u=1)
  const journeyCamCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.4, -2.2, 5.2), // u=0.0: Hero initial wide atmospheric view
      new THREE.Vector3(-0.3, -1.0, -2.6), // u=0.25: Beginning scroll — approaching clouds & Moon
      new THREE.Vector3(0.7, 0.25, -10.2), // u=0.50: Dramatic lunar approach — clouds part, Moon monumental
      new THREE.Vector3(1.15, 0.35, -11.3), // u=0.75: Projects backdrop — glowing Mineral Moon behind glass panels
      new THREE.Vector3(0.85, 0.2, -10.7), // u=1.0: End of Projects — ready to transition into About
    ],
    false,
    'centripetal'
  );

  const journeyTgtCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.7, -0.2, -24.0),
      new THREE.Vector3(1.5, 0.5, -24.0),
      new THREE.Vector3(2.15, 0.9, -24.0),
      new THREE.Vector3(2.25, 0.85, -24.0),
      new THREE.Vector3(2.0, 0.7, -24.0),
    ],
    false,
    'centripetal'
  );

  let moonSpin = 0;

  function setMoodAccent(hex: string): void {
    _targetMood.set(hex);
  }

  function setViewport(nextDpr: number, nextHeight: number): void {
    stars.uniforms.uPixelRatio.value = nextDpr;
    stars.uniforms.uViewportHeight.value = nextHeight;
    midBokeh.uniforms.uPixelRatio.value = nextDpr;
    midBokeh.uniforms.uViewportHeight.value = nextHeight;
    nearDust.uniforms.uPixelRatio.value = nextDpr;
    nearDust.uniforms.uViewportHeight.value = nextHeight;
  }

  function update(
    elapsed: number,
    dtMs: number,
    journeyU: number,
    deltaJourneyU: number,
    cam: THREE.PerspectiveCamera,
    aspect: number,
    pointerX: number,
    pointerY: number,
    moonDragVel: number,
    brownianTime: number
  ): number {
    const u = THREE.MathUtils.clamp(journeyU, 0, 1);

    // Continuous smooth focal length progression
    const focalLength = THREE.MathUtils.lerp(66, 76, THREE.MathUtils.smoothstep(u, 0.08, 0.65));
    cam.fov = (2 * Math.atan(50 / Math.max(aspect, 1) / focalLength) * 180) / Math.PI;
    cam.aspect = aspect;
    cam.updateProjectionMatrix();

    journeyCamCurve.getPointAt(u, cam.position);
    journeyTgtCurve.getPointAt(u, _targetVec);

    if (!profile.isTouch && !profile.reducedMotion) {
      cam.position.x += pointerX * 0.28 + Math.sin(brownianTime * 0.28) * 0.04;
      cam.position.y += pointerY * 0.18 + Math.sin(brownianTime * 0.34 + 1.4) * 0.04;
    }
    cam.lookAt(_targetVec);

    // Sky dome, deep starfield & near cosmic dust follow camera cleanly with layered parallax
    skyDome.position.copy(cam.position);
    stars.points.position.copy(cam.position);
    stars.points.rotation.y = elapsed * 0.0012 + pointerX * 0.014;
    stars.points.rotation.x = pointerY * 0.008;
    stars.uniforms.uTime.value = elapsed;

    midBokeh.points.rotation.y = elapsed * 0.0032 + pointerX * 0.022;
    midBokeh.points.rotation.x = pointerY * 0.012;
    midBokeh.uniforms.uTime.value = elapsed;

    nearDust.points.position.set(cam.position.x, cam.position.y, cam.position.z - 2.0);
    nearDust.uniforms.uParallax.value.set(pointerX, pointerY);
    nearDust.uniforms.uTime.value = elapsed;

    cosmicTrails.mat.uniforms.uTime.value = elapsed;

    skyMat.uniforms.uTime.value = elapsed;
    skyMat.uniforms.uJourneyU.value = u;
    skyMat.uniforms.uParallax.value.set(pointerX, pointerY);

    // Moon scale, rightward scroll glide & rotation — preserves Hero u=0 position and exact Moon visuals
    const moonApproachScale = THREE.MathUtils.lerp(
      1.04,
      1.48,
      THREE.MathUtils.smoothstep(u, 0.04, 0.56)
    );
    const aspectClamp = THREE.MathUtils.clamp(aspect, 0.60, 1.0);
    const moonRightGlide = THREE.MathUtils.smoothstep(u, 0.14, 0.96);
    moonGroup.position.set(
      moonBasePos.x + moonRightGlide * 3.15 * aspectClamp - pointerX * 0.16,
      moonBasePos.y + moonRightGlide * 0.55 - pointerY * 0.10,
      moonBasePos.z
    );
    moonGroup.scale.setScalar(moonApproachScale);

    moonGlow.position.copy(moonGroup.position);
    moonGlow.scale.setScalar(moonApproachScale);
    moonGlow.quaternion.copy(cam.quaternion);

    _moonDir.subVectors(moonGroup.position, cam.position).normalize();
    skyMat.uniforms.uMoonDir.value.copy(_moonDir);
    rain.mat.uniforms.uMoonDir.value.copy(_moonDir);
    moonGlowMat.uniforms.uTime.value = elapsed;

    // Smooth mood tint interpolation across cosmic cosmos + Moon
    const lerpK = 1 - Math.exp(-MOON_SCENE_PARAMS.moodLerpSpeed * (dtMs / 1000));
    skyMat.uniforms.uMood.value.lerp(_targetMood, lerpK);
    moonMeshMat.uniforms.uMood.value.lerp(_targetMood, lerpK);
    moonRimMat.uniforms.uMood.value.lerp(_targetMood, lerpK);
    moonGlowMat.uniforms.uMood.value.lerp(_targetMood, lerpK);
    midBokeh.uniforms.uMood.value.lerp(_targetMood, lerpK);
    cosmicTrails.mat.uniforms.uMood.value.lerp(_targetMood, lerpK);
    rain.mat.uniforms.uMood.value.lerp(_targetMood, lerpK);

    // Scroll + ambient rotation + drag momentum
    const frameScale = dtMs / 16;
    const scrollBoost = Math.min(
      1 + Math.abs(deltaJourneyU) * MOON_SCENE_PARAMS.scrollSpinMultiplier,
      MOON_SCENE_PARAMS.scrollSpinMaxBoost
    );
    moonSpin +=
      MOON_SCENE_PARAMS.baseSpinSpeed * scrollBoost * frameScale + moonDragVel;
    const nextVel =
      moonDragVel * Math.pow(MOON_SCENE_PARAMS.dragDamping, frameScale);
    moonMesh.rotation.y = moonSpin + u * 0.36;

    // Clouds drift and part gently outward as camera approaches Moon
    const cloudPart = THREE.MathUtils.smoothstep(u, 0.18, 0.56);
    backClouds.mat.uniforms.uTime.value = elapsed;
    backClouds.mat.uniforms.uVisibility.value = THREE.MathUtils.lerp(1.0, 0.42, cloudPart);
    backClouds.mesh.position.x = 1.5 - pointerX * 0.25;

    midCloudLeft.mat.uniforms.uTime.value = elapsed;
    midCloudLeft.mat.uniforms.uVisibility.value = 1.0 - cloudPart * 0.82;
    midCloudLeft.mesh.position.set(
      -4.5 - cloudPart * 11.5 - pointerX * 0.42,
      -0.4 + cloudPart * 1.4,
      -14.8 + cloudPart * 2.5
    );

    midCloudRight.mat.uniforms.uTime.value = elapsed;
    midCloudRight.mat.uniforms.uVisibility.value = 1.0 - cloudPart * 0.82;
    midCloudRight.mesh.position.set(
      7.8 + cloudPart * 11.5 - pointerX * 0.42,
      -1.6 - cloudPart * 1.2,
      -15.4 + cloudPart * 2.5
    );

    // Multi-depth rain streaks fade cleanly as camera climbs above clouds
    const rainVis = 1.0 - THREE.MathUtils.smoothstep(u, 0.18, 0.50);
    rain.mat.uniforms.uTime.value = elapsed;
    rain.mat.uniforms.uFadeOut.value = rainVis;
    rain.mesh.visible = rainVis > 0.01;

    return nextVel;
  }

  function dispose(): void {
    stars.geo.dispose();
    stars.mat.dispose();
    midBokeh.geo.dispose();
    midBokeh.mat.dispose();
    nearDust.geo.dispose();
    nearDust.mat.dispose();
    cosmicTrails.geo.dispose();
    cosmicTrails.mat.dispose();
    rain.geo.dispose();
    rain.mat.dispose();
    backClouds.mesh.geometry.dispose();
    backClouds.mat.dispose();
    midCloudLeft.mesh.geometry.dispose();
    midCloudLeft.mat.dispose();
    midCloudRight.mesh.geometry.dispose();
    midCloudRight.mat.dispose();
  }

  return { scene, setMoodAccent, setViewport, update, dispose };
}
