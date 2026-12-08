import * as THREE from 'three';
import type { LoadedAssets, PerformanceProfile } from '../../types/migration';
import { createOriginalMoonRig } from '../moon/createOriginalMoon';
import {
  createSoftParticles,
  proceduralCloudGLSL,
  type FlapUniforms,
  type SoftParticleUniforms,
} from '../shaders/common';

export interface FrozenDawnSceneController {
  scene: THREE.Scene;
  update: (elapsed: number, camPath: number, cam: THREE.Camera) => void;
  dispose: () => void;
}

const _sunDir3 = new THREE.Vector3();

const domeColGLSL = /* glsl */ `
  uniform sampler2D uDawn;
  uniform float uSun;
  vec3 domeCol(vec3 dir, float sunK, float timeVal) {
    float el = asin(clamp(dir.y, -1.0, 1.0));
    float az = atan(dir.x, dir.z);
    float v = clamp((el - radians(-6.0)) / (radians(28.0) - radians(-6.0)), 0.0, 1.0);
    float u = 0.5 + az / 2.3;
    u = abs(fract(u * 0.5) * 2.0 - 1.0);
    u = 0.15 + u * 0.7;
    vec3 rawDawn = texture2D(uDawn, vec2(u, mix(0.6, 0.95, v))).rgb;
    float dawnLum = dot(rawDawn, vec3(0.299, 0.587, 0.114));

    vec3 shadowSky = vec3(0.042, 0.056, 0.115);
    vec3 warmHorizon = vec3(0.32, 0.35, 0.54);
    vec3 skyTone = mix(shadowSky, warmHorizon, smoothstep(0.18, 0.88, dawnLum));
    vec3 img = skyTone * (0.34 + 0.66 * dawnLum);
    img = mix(img, vec3(0.038, 0.052, 0.105), smoothstep(radians(18.0), radians(50.0), el));

    // Calm high cosmic twilight stratus clouds
    vec3 cCoord = vec3(dir.xz / (abs(dir.y) + 0.24) * 0.60, timeVal * 0.008);
    float cloudN = fbm3(cCoord + vec3(timeVal * 0.011, 0.0, 0.0));
    float stratus = smoothstep(0.48, 0.82, cloudN) * smoothstep(0.0, 0.26, dir.y) * (1.0 - smoothstep(0.32, 0.68, dir.y));
    vec3 sunDir = normalize(vec3(0.0, mix(-0.02, 0.05, uSun), 1.0));
    float s = max(dot(dir, sunDir), 0.0);
    vec3 cloudLit = mix(vec3(0.08, 0.10, 0.19), vec3(0.46, 0.49, 0.66), pow(s, 3.5) * 0.68 + 0.18);
    img = mix(img, cloudLit, stratus * 0.40);

    // Subtle moonlight silver + restrained champagne horizon band
    float mistBand = exp(-abs(dir.y - 0.01) * 12.0);
    img += vec3(0.24, 0.26, 0.34) * mistBand * 0.18;

    // Restrained twilight horizon glow
    vec3 sunGlow = vec3(0.87, 0.78, 0.66) * (pow(s, 640.0) * 0.34 * sunK)
                 + vec3(0.56, 0.58, 0.78) * (pow(s, 42.0) * 0.16)
                 + vec3(0.38, 0.39, 0.52) * (pow(s, 7.0) * 0.09);
    img += sunGlow * mix(0.65, 1.0, uSun);
    return img * mix(0.84, 0.96, uSun);
  }
`;

function createRidgeRing(
  rInner: number,
  rOuter: number,
  radialSegments: number,
  baseHeight: number,
  amp1: number,
  amp2: number,
  phase: number
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rInner, rOuter, 40, radialSegments, 1, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    if (vy > 0) {
      const ridge1 = Math.sin(ang * 5.0 + phase) * amp1;
      const ridge2 = Math.cos(ang * 11.0 - phase * 1.3) * amp2;
      const ridge3 = Math.sin(ang * 23.0 + phase * 0.7) * (amp2 * 0.48);
      const ridge4 = Math.cos(ang * 41.0 + 0.5) * (amp2 * 0.22);
      const peak = baseHeight + ridge1 + ridge2 + ridge3 + ridge4;
      pos.setY(i, Math.max(1.5, peak));
    } else {
      pos.setY(i, -2.5);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createCrystallineIceShardGeometry(): THREE.BufferGeometry {
  const sides = 6;
  const height = 1.0;
  const geo = new THREE.ConeGeometry(0.45, height, sides, 3, false);
  geo.translate(0, height * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp(y / height, 0, 1);
    const facetWarp = 1.0 + 0.18 * Math.sin(Math.atan2(z, x) * 3.0 + 0.6);
    const taper = Math.pow(1.0 - t, 0.72);
    pos.setX(i, x * facetWarp * (0.42 + 0.78 * taper));
    pos.setZ(i, z * facetWarp * (0.36 + 0.72 * taper) * 0.85);
    pos.setY(i, y + (t > 0.85 ? 0.08 : 0));
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildFrozenDawnScene(
  assets: LoadedAssets,
  profile: PerformanceProfile,
  dpr: number,
  height: number,
  _flapUniformsList: FlapUniforms[],
  particleUniformsList: SoftParticleUniforms[]
): FrozenDawnSceneController {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d1a');

  scene.add(new THREE.HemisphereLight(0xd5ddf4, 0x161b2d, 1.4));
  const s3Dir = new THREE.DirectionalLight(0xc4ccf0, 1.08);
  s3Dir.position.set(0, 0.35, 1);
  scene.add(s3Dir);
  const s3Fill = new THREE.DirectionalLight(0xd6c2a2, 0.42);
  s3Fill.position.set(-0.6, 0.8, -0.8);
  scene.add(s3Fill);

  const s3SkyMat = new THREE.ShaderMaterial({
    uniforms: {
      uDawn: { value: assets.dawnTex },
      uSun: { value: 0 },
      uTime: { value: 0 },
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
      varying vec3 vDir;
      ${proceduralCloudGLSL}
      ${domeColGLSL}
      void main() {
        gl_FragColor = vec4(domeCol(normalize(vDir), 1.0, uTime), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const s3SkyDome = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 48, 32),
    s3SkyMat
  );
  scene.add(s3SkyDome);

  // Subtle stars high above the glacial horizon
  const s3Stars = createSoftParticles(
    {
      count: Math.round(620 * profile.particleMultiplier),
      sphericalRadius: [850, 1150],
      sizeRange: [1.1, 2.2],
      opacity: 0.28,
      soft: 0.72,
      twinkle: 0.6,
      color: 0xe4e2f5,
    },
    dpr,
    height,
    particleUniformsList
  );
  s3Stars.mat.fog = false;
  scene.add(s3Stars.points);

  // Dark slate glacial lake sheet with violet-silver reflection and subtle sage fracture veins
  const s3LakeMat = new THREE.ShaderMaterial({
    uniforms: {
      uSky: { value: assets.skyTex },
      uDawn: { value: assets.dawnTex },
      uSun: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSky;
      uniform float uTime;
      varying vec3 vWorldPos;
      ${proceduralCloudGLSL}
      ${domeColGLSL}

      float ridgeFracture(vec2 p, float seed) {
        float warp = fbm3(vec3(p * 0.55, seed));
        float n = fbm3(vec3(p + vec2(warp * 1.15, -warp * 0.85), seed + 3.7));
        float ridge = 1.0 - abs(n - 0.5) * 2.0;
        return pow(clamp(ridge, 0.0, 1.0), 18.0);
      }

      void main() {
        vec3 toCam = cameraPosition - vWorldPos;
        float dist = length(toCam);
        vec3 V = toCam / max(dist, 0.0001);
        vec2 wp = vWorldPos.xz;

        float distFade = 1.0 - smoothstep(140.0, 560.0, dist);
        float nearFade = 1.0 - smoothstep(45.0, 200.0, dist);

        vec2 snowUv = vec2(wp.x * 0.011, wp.y * 0.029);
        float sastrugiBase = fbm3(vec3(snowUv, 1.2));
        float snowDetail = fbm3(vec3(wp.x * 0.055, wp.y * 0.125, 4.4));
        float snowCover = smoothstep(0.36, 0.72, sastrugiBase * 0.74 + snowDetail * 0.26) * (0.55 + 0.45 * distFade);

        float fMajor = ridgeFracture(wp * 0.022, 0.8);
        float fMinor = ridgeFracture(wp * 0.068, 5.2);
        float openLead = smoothstep(0.62, 0.88, fbm3(vec3(wp * 0.009 + vec2(0.4, 0.0), 2.3)));
        float fractureVein = clamp(fMajor * 0.9 + fMinor * 0.48, 0.0, 1.0) * (1.0 - snowCover * 0.65);

        float gradEps = 0.35;
        float nX = fbm3(vec3((wp + vec2(gradEps, 0.0)) * vec2(0.018, 0.044), 1.2));
        float nZ = fbm3(vec3((wp + vec2(0.0, gradEps)) * vec2(0.018, 0.044), 1.2));
        vec3 microN = normalize(vec3(
          (sastrugiBase - nX) * 0.65 * nearFade,
          1.0,
          (sastrugiBase - nZ) * 0.90 * nearFade
        ));

        vec3 R = reflect(-V, microN);
        R.y = abs(R.y) * 0.92 + 0.02;
        vec3 skyRefl = domeCol(normalize(R), 0.7, uTime);

        vec3 blackIce = vec3(0.036, 0.048, 0.095);
        vec3 twilightSnow = vec3(0.19, 0.21, 0.31);
        vec3 iceVein = vec3(0.46, 0.52, 0.68); // Subtle silver-indigo ice mineral fracture vein

        vec3 surfaceCol = mix(blackIce, twilightSnow, snowCover * 0.65);
        surfaceCol = mix(surfaceCol, iceVein, fractureVein * 0.44 * nearFade);

        float fresnel = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.6);
        float mirrorMask = mix(0.20, 0.78, (1.0 - snowCover) * (0.45 + 0.55 * openLead));
        vec3 col = mix(surfaceCol, skyRefl, fresnel * mirrorMask * 0.75);

        vec3 fogDir = normalize(vec3(-V.x, max(-V.y, 0.015), -V.z));
        vec3 horizFog = domeCol(fogDir, 0.0, uTime);
        float fogAmt = smoothstep(140.0, 720.0, dist);
        col = mix(col, horizFog, fogAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
    fog: false,
  });

  const s3Lake = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), s3LakeMat);
  s3Lake.rotation.x = -Math.PI / 2;
  s3Lake.position.y = 0;
  scene.add(s3Lake);

  // Two clean concentric distant glacial ridge rings
  const ridgeMat = new THREE.ShaderMaterial({
    uniforms: {
      uDawn: { value: assets.dawnTex },
      uSun: { value: 0 },
      uTime: { value: 0 },
      uFogBlend: { value: 0.78 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vElev = wp.y;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFogBlend;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      ${proceduralCloudGLSL}
      ${domeColGLSL}
      void main() {
        vec3 V = normalize(vWorldPos - cameraPosition);
        vec3 horizonFog = domeCol(normalize(vec3(V.x, max(V.y, 0.015), V.z)), 0.0, uTime);
        vec3 sunDir = normalize(vec3(0.0, mix(-0.02, 0.05, uSun), 1.0));
        float snowLine = smoothstep(5.0, 19.0, vElev) * smoothstep(0.15, 0.75, vWorldNormal.y + 0.35);
        float rimLit = pow(clamp(1.0 - abs(dot(vWorldNormal, -V)), 0.0, 1.0), 2.4) * max(dot(-V, sunDir), 0.0);
        vec3 glacialRock = mix(vec3(0.09, 0.085, 0.14), vec3(0.32, 0.30, 0.42), snowLine);
        glacialRock += vec3(0.58, 0.54, 0.74) * rimLit * 0.20;
        vec3 col = mix(glacialRock, horizonFog, uFogBlend);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    fog: false,
  });

  const ridgeNearMat = ridgeMat;
  const ridgeFarMat = ridgeMat.clone();
  ridgeFarMat.uniforms = {
    uDawn: { value: assets.dawnTex },
    uSun: { value: 0 },
    uTime: { value: 0 },
    uFogBlend: { value: 0.9 },
  };

  const horizonRidgesNear = new THREE.Mesh(
    createRidgeRing(640, 725, 192, 11.5, 5.8, 3.4, 0.4),
    ridgeNearMat
  );
  scene.add(horizonRidgesNear);

  const horizonRidgesFar = new THREE.Mesh(
    createRidgeRing(880, 990, 192, 22.0, 11.0, 6.2, 2.1),
    ridgeFarMat
  );
  scene.add(horizonRidgesFar);

  const shardGeo = createCrystallineIceShardGeometry();
  const shardMat = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vLocalY;
      void main() {
        vLocalY = clamp(position.y, 0.0, 1.0);
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSun;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying float vLocalY;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(vec3(0.0, mix(-0.02, 0.05, uSun), 1.0));
        float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 2.4);
        float sunWrap = max(dot(N, L), 0.0) * 0.65 + max(dot(-N, L), 0.0) * 0.32;
        vec3 baseIce = mix(vec3(0.18, 0.17, 0.25), vec3(0.46, 0.49, 0.58), vLocalY * 0.65 + fresnel * 0.35);
        vec3 dawnCatch = vec3(0.64, 0.68, 0.74) * sunWrap * mix(0.20, 0.42, uSun);
        float dist = length(cameraPosition - vWorldPos);
        float distFade = 1.0 - smoothstep(110.0, 210.0, dist);
        float aboveIce = smoothstep(-0.2, 0.5, cameraPosition.y);
        float alpha = (0.42 + 0.32 * fresnel) * distFade * aboveIce;
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(baseIce + dawnCatch, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });

  const shardCount = profile.tier === 'phone' ? 20 : 36;
  const iceShards = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < shardCount; i++) {
    const clusterAng = ((i % 7) / 7) * Math.PI * 2 + 0.35;
    const ang = clusterAng + (Math.random() - 0.5) * 0.28;
    const r = THREE.MathUtils.lerp(28, 86, Math.random());
    dummy.position.set(Math.cos(ang) * r, -0.06, -20 + Math.sin(ang) * r);
    dummy.rotation.set(
      (Math.random() - 0.5) * 0.36,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.36
    );
    const sx = THREE.MathUtils.lerp(0.65, 1.4, Math.random());
    const sy = THREE.MathUtils.lerp(0.3, 0.8, Math.random());
    dummy.scale.set(sx, sy, sx * THREE.MathUtils.lerp(0.75, 1.15, Math.random()));
    dummy.updateMatrix();
    iceShards.setMatrixAt(i, dummy.matrix);
  }
  iceShards.instanceMatrix.needsUpdate = true;
  scene.add(iceShards);

  // Subtle restrained atmospheric snow motes
  const s3Snow = createSoftParticles(
    {
      count: Math.round(520 * profile.particleMultiplier),
      xRange: [-55, 55],
      yRange: [0.5, 45],
      zRange: [-40, 70],
      sizeRange: [0.03, 0.085],
      opacity: 0.16,
      soft: 0.72,
      fall: 0.85,
      wrap: 35,
      color: 0xe0ddf0,
    },
    dpr,
    height,
    particleUniformsList
  );
  scene.add(s3Snow.points);

  const s3SunMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: 0 },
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
      uniform float uSun;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p) * 2.0;
        if (r >= 0.98) discard;
        float corona = exp(-pow((r - 0.38) * 6.0, 2.0)) * 0.07;
        float g = (smoothstep(0.60, 0.0, r) * 0.14 + corona) * mix(0.55, 1.0, uSun);
        vec3 col = mix(vec3(0.46, 0.54, 0.78), vec3(0.86, 0.78, 0.66), smoothstep(0.75, 0.08, r)) * g * 0.34;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });

  const s3Sun = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), s3SunMat);
  s3Sun.renderOrder = -5;
  scene.add(s3Sun);

  // Exact original Mineral Moon positioned on the right side of the twilight sky
  const s3MoonRig = createOriginalMoonRig({
    moonTex: assets.moonTex,
    radius: 44,
    widthSegments: profile.tier === 'phone' ? 72 : 112,
    heightSegments: profile.tier === 'phone' ? 54 : 84,
    lightDir: new THREE.Vector3(0.56, 0.42, 0.71).normalize(),
    twilightCol: '#091022',
    renderOrderBase: -6,
  });
  scene.add(s3MoonRig.group);
  scene.add(s3MoonRig.glowMesh);

  function update(elapsed: number, camPath: number, cam: THREE.Camera): void {
    const uSun = THREE.MathUtils.smoothstep(camPath, 0, 0.8);
    s3SkyMat.uniforms.uSun.value = uSun;
    s3SkyMat.uniforms.uTime.value = elapsed;
    s3LakeMat.uniforms.uSun.value = uSun;
    s3LakeMat.uniforms.uTime.value = elapsed;
    ridgeNearMat.uniforms.uSun.value = uSun;
    ridgeNearMat.uniforms.uTime.value = elapsed;
    ridgeFarMat.uniforms.uSun.value = uSun;
    ridgeFarMat.uniforms.uTime.value = elapsed;
    shardMat.uniforms.uSun.value = uSun;
    s3SunMat.uniforms.uSun.value = uSun;
    s3SunMat.uniforms.uTime.value = elapsed;

    s3SkyDome.position.copy(cam.position);
    s3Stars.points.position.copy(cam.position);
    horizonRidgesNear.position.set(cam.position.x, 0, cam.position.z);
    horizonRidgesFar.position.set(cam.position.x, 0, cam.position.z);

    // Camera looks toward +Z, so -X is screen RIGHT; gradually glide slightly further right on scroll
    const aspect = (cam as THREE.PerspectiveCamera).aspect || 1.6;
    const aspectClamp = THREE.MathUtils.clamp(aspect, 0.62, 1.0);
    const rightShift = THREE.MathUtils.lerp(285, 345, THREE.MathUtils.smoothstep(camPath, 0, 1)) * aspectClamp;
    s3MoonRig.group.position.set(
      cam.position.x - rightShift,
      cam.position.y + THREE.MathUtils.lerp(180, 200, THREE.MathUtils.smoothstep(camPath, 0, 1)),
      cam.position.z + 920
    );
    s3MoonRig.mesh.rotation.y = elapsed * 0.008;
    s3MoonRig.glowMesh.position.copy(s3MoonRig.group.position);
    s3MoonRig.glowMesh.quaternion.copy(cam.quaternion);
    s3MoonRig.glowMat.uniforms.uTime.value = elapsed;

    _sunDir3
      .set(0, THREE.MathUtils.lerp(-0.01, 0.05, uSun), 1)
      .normalize();
    s3Sun.position.copy(cam.position).addScaledVector(_sunDir3, 1400);
    s3Sun.quaternion.copy(cam.quaternion);
  }

  function dispose(): void {
    s3MoonRig.dispose();
  }

  return { scene, update, dispose };
}
