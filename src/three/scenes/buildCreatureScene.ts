import * as THREE from 'three';
import { GOOSE_S4_INSTANCES, OWL_INSTANCES } from '../../config/chapters';
import type {
  InstanceTuple,
  LoadedAssets,
  LoadedBirdAsset,
  PerformanceProfile,
} from '../../types/migration';
import { createOriginalMoonRig } from '../moon/createOriginalMoon';
import {
  createInstancedBirds,
  createSoftParticles,
  proceduralCloudGLSL,
  type FlapUniforms,
  type InstancedBirdBundle,
  type SoftParticleUniforms,
} from '../shaders/common';

export interface CreatureSceneController {
  scene: THREE.Scene;
  update: (elapsed: number, camPath: number, cam: THREE.Camera) => void;
  dispose: () => void;
}

const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _rollQ = new THREE.Quaternion();
const _rollEuler = new THREE.Euler();
const _moonWorldPos = new THREE.Vector3();
const _moonDir = new THREE.Vector3();
const _turnY180 = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0),
  Math.PI
);

interface S4BirdEntry {
  pos: THREE.Vector3;
  q: THREE.Quaternion;
  heading: THREE.Vector3;
  scale: number;
  phase: number;
}

interface S4BirdGroup {
  birds: InstancedBirdBundle;
  entries: S4BirdEntry[];
  glide: number;
}

const s4SkyColGLSL = /* glsl */ `
  uniform vec3 uMoonDir;

  vec3 s4SkyCol(vec3 dir, float timeVal) {
    float y = clamp(dir.y, -0.2, 1.0);
    float absY = max(y, 0.0);

    vec3 colTop = vec3(0.022, 0.036, 0.088);
    vec3 colMid = vec3(0.038, 0.062, 0.140);
    vec3 colHor = vec3(0.068, 0.104, 0.212);

    vec3 col = mix(colHor, colMid, smoothstep(0.0, 0.24, absY));
    col = mix(col, colTop, smoothstep(0.18, 0.78, absY));

    // Soft silver-blue atmospheric scatter around the right-side Moon
    vec3 mDir = normalize(uMoonDir);
    float mAlign = max(dot(dir, mDir), 0.0);
    col += vec3(0.32, 0.44, 0.72) * pow(mAlign, 18.0) * 0.20;
    col += vec3(0.14, 0.22, 0.44) * pow(mAlign, 4.2) * 0.15;

    // Gentle high night cirrus wisps illuminated delicately by moonlight
    vec3 cCoord = vec3(dir.xz / (absY + 0.22) * 0.52, timeVal * 0.0045);
    float cloudN = fbm3(cCoord + vec3(timeVal * 0.0065, 0.0, -timeVal * 0.003));
    float stratus = smoothstep(0.49, 0.84, cloudN)
                  * smoothstep(0.02, 0.22, absY)
                  * (1.0 - smoothstep(0.38, 0.80, absY));
    vec3 cloudCol = mix(
      vec3(0.035, 0.052, 0.115),
      vec3(0.24, 0.34, 0.56),
      pow(mAlign, 4.0) * 0.75 + 0.12
    );
    col = mix(col, cloudCol, stratus * 0.36);

    // Very subtle nocturnal horizon mist glow separating sky & distant shoreline
    float horizonBand = exp(-abs(y - 0.008) * 18.0);
    col += vec3(0.12, 0.17, 0.30) * horizonBand * 0.28;

    return col;
  }
`;

function createShorelineSilhouetteGeometry(
  rInner: number,
  rOuter: number,
  radialSegments: number
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rInner, rOuter, 18, radialSegments, 1, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ang = Math.atan2(vz, vx);
    if (vy > 0) {
      const h =
        5.5 +
        Math.sin(ang * 4.0 + 0.7) * 2.4 +
        Math.cos(ang * 11.0 - 1.1) * 1.3 +
        Math.sin(ang * 25.0 + 0.3) * 0.55;
      pos.setY(i, Math.max(1.2, h));
    } else {
      pos.setY(i, -1.5);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildCreatureScene(
  assets: LoadedAssets,
  profile: PerformanceProfile,
  dpr: number,
  height: number,
  flapUniformsList: FlapUniforms[],
  particleUniformsList: SoftParticleUniforms[]
): CreatureSceneController {
  const LAKE_Y = -11.5;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060a17');
  scene.fog = new THREE.Fog('#0c1224', 12, 68);

  scene.add(new THREE.HemisphereLight(0xd9e0f5, 0x161b2e, 1.55));
  const s4Key = new THREE.DirectionalLight(0xe6ecfc, 1.12);
  s4Key.position.set(0.45, 0.85, -0.6);
  scene.add(s4Key);
  const s4Rim = new THREE.DirectionalLight(0x9fb8e8, 0.44);
  s4Rim.position.set(-0.5, 0.3, 0.85);
  scene.add(s4Rim);

  // 1. Night Sky Dome shared coherently with lake reflections
  const s4SkyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.32, 0.22, -0.92).normalize() },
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
      ${s4SkyColGLSL}
      void main() {
        gl_FragColor = vec4(s4SkyCol(normalize(vDir), uTime), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const s4SkyGeo = new THREE.SphereGeometry(1200, 40, 28);
  const s4SkyDome = new THREE.Mesh(s4SkyGeo, s4SkyMat);
  s4SkyDome.renderOrder = -20;
  scene.add(s4SkyDome);

  // 2. Small distant pinpoint stars in the nighttime sky
  const s4Stars = createSoftParticles(
    {
      count: Math.round(1100 * profile.particleMultiplier),
      sphericalRadius: [560, 820],
      sizeRange: [0.65, 1.4],
      opacity: 0.38,
      soft: 0.76,
      twinkle: 0.72,
      color: 0xe6e8fa,
    },
    dpr,
    height,
    particleUniformsList
  );
  s4Stars.mat.fog = false;
  s4Stars.points.renderOrder = -12;
  scene.add(s4Stars.points);

  // 3. Softly drifting high-altitude clouds
  const s4CloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.32, 0.22, -0.92).normalize() },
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
      varying vec3 vDir;
      ${proceduralCloudGLSL}
      void main() {
        vec3 dir = normalize(vDir);
        vec3 p = dir * 2.5 + vec3(uTime * 0.0085, uTime * 0.0022, -uTime * 0.0055);
        float warp = fbm3(p * 0.72);
        float den = fbm3(p + vec3(warp * 0.78, warp * 0.28, -warp * 0.48));
        float cloud = smoothstep(0.46, 0.84, den);
        float mGlow = pow(max(dot(dir, normalize(uMoonDir)), 0.0), 6.0);
        vec3 col = mix(vec3(0.04, 0.06, 0.14), vec3(0.26, 0.34, 0.56), cloud * (0.45 + 0.55 * mGlow));
        float alpha = smoothstep(-0.02, 0.28, dir.y) * (0.18 + 0.34 * cloud) * 0.44;
        if (alpha <= 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const s4CloudGeo = new THREE.SphereGeometry(960, 44, 28);
  const s4CloudLayer = new THREE.Mesh(s4CloudGeo, s4CloudMat);
  s4CloudLayer.renderOrder = -10;
  scene.add(s4CloudLayer);

  // 4. Distant dark shoreline bank separating lake and sky cleanly
  const shorelineMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.32, 0.22, -0.92).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vElev;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vElev = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vElev;
      ${proceduralCloudGLSL}
      ${s4SkyColGLSL}
      void main() {
        vec3 V = normalize(vWorldPos - cameraPosition);
        vec3 horizMist = s4SkyCol(normalize(vec3(V.x, max(V.y, 0.012), V.z)), uTime);
        vec3 shoreDark = vec3(0.012, 0.020, 0.045);
        float mistMask = 1.0 - smoothstep(0.0, 5.5, vElev - (${LAKE_Y.toFixed(1)}));
        vec3 col = mix(shoreDark, horizMist, clamp(0.45 + mistMask * 0.42, 0.0, 0.94));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    fog: false,
  });
  const shorelineGeo = createShorelineSilhouetteGeometry(460, 540, 160);
  const shorelineMesh = new THREE.Mesh(shorelineGeo, shorelineMat);
  shorelineMesh.position.y = LAKE_Y;
  shorelineMesh.renderOrder = -9;
  scene.add(shorelineMesh);

  // 5. Calm Deep Midnight-Blue Lake — gentle realistic waves & silver-blue moonlight reflection
  const s4LakeMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoonDir: { value: new THREE.Vector3(0.32, 0.22, -0.92).normalize() },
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
      uniform float uTime;
      varying vec3 vWorldPos;
      ${proceduralCloudGLSL}
      ${s4SkyColGLSL}

      // Multi-directional calm lake wave gradient with distance LOD anti-aliasing
      vec2 lakeWaveGrad(vec2 p, float t, float lod) {
        vec2 g = vec2(0.0);

        float p1 = dot(p, vec2(0.14, 0.31)) + t * 0.56;
        g += vec2(0.14, 0.31) * cos(p1) * 0.13;

        float p2 = dot(p, vec2(-0.19, 0.25)) - t * 0.47;
        g += vec2(-0.19, 0.25) * cos(p2) * 0.10;

        float p3 = dot(p, vec2(0.07, 0.54)) + t * 0.80;
        g += vec2(0.07, 0.54) * cos(p3) * 0.062;

        float p4 = dot(p, vec2(-0.34, 0.72)) + t * 1.12;
        g += vec2(-0.34, 0.72) * cos(p4) * 0.036 * lod;

        float p5 = dot(p, vec2(0.41, 0.90)) - t * 1.28;
        g += vec2(0.41, 0.90) * cos(p5) * 0.024 * lod;

        if (lod > 0.08) {
          float eps = 0.40;
          float n0 = noise3(vec3(p.x * 0.36, p.y * 0.60, t * 0.22));
          float nx = noise3(vec3((p.x + eps) * 0.36, p.y * 0.60, t * 0.22));
          float nz = noise3(vec3(p.x * 0.36, (p.y + eps) * 0.60, t * 0.22));
          g += vec2(nx - n0, nz - n0) * (0.24 * lod);
        }
        return g;
      }

      void main() {
        vec3 toCam = cameraPosition - vWorldPos;
        float dist = length(toCam);
        vec3 V = toCam / max(dist, 0.0001);
        vec2 wp = vWorldPos.xz;

        float waveLod = 1.0 / (1.0 + dist * 0.015);
        vec2 wg = lakeWaveGrad(wp, uTime, waveLod);
        float normalStrength = 0.115 * (0.35 + 0.65 * waveLod);
        vec3 N = normalize(vec3(-wg.x * normalStrength, 1.0, -wg.y * normalStrength));

        vec3 R = reflect(-V, N);
        R.y = max(R.y, 0.010);
        vec3 skyRefl = s4SkyCol(normalize(R), uTime);

        // Water Schlick Fresnel
        float cosV = clamp(dot(N, V), 0.0, 1.0);
        float fresnel = 0.032 + 0.968 * pow(1.0 - cosV, 4.8);

        // Deep midnight-blue water volume base
        vec3 waterDepth = vec3(0.008, 0.016, 0.042);

        // Subtle star glints across calm dark water patches
        vec2 starCell = floor(R.xz / max(R.y + 0.18, 0.18) * 32.0);
        float starRnd = fract(sin(dot(starCell, vec2(127.1, 311.7))) * 43758.5453);
        float starMask = smoothstep(0.988, 0.999, starRnd) * (0.5 + 0.5 * sin(uTime * 1.6 + starRnd * 36.0));
        vec3 starGlints = vec3(0.68, 0.80, 0.98) * starMask * (0.25 + 0.75 * fresnel) * 0.32;

        // Physically aligned silver-blue Moonlight reflection path beneath the right-side Moon
        vec3 M = normalize(uMoonDir);
        vec3 mHoriz = normalize(vec3(M.x, 0.0, M.z));
        vec3 mSide  = normalize(vec3(-mHoriz.z, 0.0, mHoriz.x));
        vec3 H = normalize(M + V);

        vec3 hProj = H - N * dot(H, N);
        float hx = dot(hProj, mSide);
        float hz = dot(hProj, mHoriz);
        float anisoSpec = exp(-(hx * hx) / (0.026 * 0.026) - (hz * hz) / (0.095 * 0.095));

        float ndoth = max(dot(N, H), 0.0);
        float crestGlint = pow(ndoth, 210.0) * 1.15;
        float softSheen  = pow(max(dot(R, M), 0.0), 18.0) * 0.22;

        vec3 moonSilverBlue = mix(vec3(0.58, 0.72, 0.95), vec3(0.88, 0.93, 1.0), smoothstep(0.22, 0.84, anisoSpec));
        vec3 moonRefl = moonSilverBlue * (anisoSpec * 0.52 + crestGlint * 0.42 + softSheen);

        vec3 col = mix(waterDepth, skyRefl, fresnel * 0.88) + starGlints + moonRefl;

        // Very subtle atmospheric lake mist near distant shoreline
        vec3 horizDir = normalize(vec3(-V.x, max(-V.y, 0.014), -V.z));
        vec3 horizMist = s4SkyCol(horizDir, uTime);
        float fogAmt = smoothstep(115.0, 520.0, dist);
        col = mix(col, horizMist, fogAmt);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.FrontSide,
    fog: false,
  });
  const s4LakeGeo = new THREE.PlaneGeometry(3400, 3400);
  const s4Lake = new THREE.Mesh(s4LakeGeo, s4LakeMat);
  s4Lake.rotation.x = -Math.PI / 2;
  s4Lake.position.y = LAKE_Y;
  s4Lake.renderOrder = -14;
  scene.add(s4Lake);

  // Subtle low-lying atmospheric mist veil floating gently above distant lake surface
  const s4LakeMistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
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
      varying vec2 vUv;
      ${proceduralCloudGLSL}
      void main() {
        float edgeX = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
        float edgeY = smoothstep(0.0, 0.30, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float n = fbm3(vec3(vUv.x * 3.4 + uTime * 0.008, vUv.y * 1.6, 5.2));
        float a = smoothstep(0.38, 0.86, n) * edgeX * edgeY * 0.16;
        if (a <= 0.005) discard;
        gl_FragColor = vec4(vec3(0.14, 0.21, 0.36), a);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const s4LakeMistGeo = new THREE.PlaneGeometry(780, 32);
  const s4LakeMist = new THREE.Mesh(s4LakeMistGeo, s4LakeMistMat);
  s4LakeMist.renderOrder = -7;
  scene.add(s4LakeMist);

  function buildS4BirdGroup(
    model: LoadedBirdAsset,
    list: readonly InstanceTuple[],
    groupScale: number,
    flapAmp: number,
    flapFreq: number,
    glide: number,
    extraTurn180: boolean,
    rimStrength = 0.42
  ): S4BirdGroup {
    const birds = createInstancedBirds(
      model,
      list.length,
      flapAmp,
      flapFreq,
      flapUniformsList,
      { emissive: new THREE.Color('#221d32'), rimStrength }
    );
    scene.add(birds.mesh);
    const entries: S4BirdEntry[] = list.map((item) => {
      const pos = new THREE.Vector3(item[0], item[1], item[2]);
      const q = new THREE.Quaternion(item[3], item[4], item[5], item[6]);
      if (extraTurn180) q.multiply(_turnY180);
      const heading = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      return {
        pos,
        q,
        heading,
        scale: item[7] * groupScale,
        phase: Math.random() * Math.PI * 2,
      };
    });
    return { birds, entries, glide };
  }

  // Sparse, graceful high-altitude signature silhouettes above the Contact horizon
  const s4Owls = buildS4BirdGroup(
    assets.owlModel,
    OWL_INSTANCES,
    5.2,
    0.036,
    1.8,
    0.14,
    true,
    0.45
  );
  const s4Geese = buildS4BirdGroup(
    assets.gooseLowModel,
    GOOSE_S4_INSTANCES,
    0.34,
    0.13,
    9.2,
    0.16,
    false,
    0.42
  );

  // Subtle ambient night air motes
  const s4Motes = createSoftParticles(
    {
      count: Math.round(420 * profile.particleMultiplier),
      xRange: [-10, 10],
      yRange: [-10, 2],
      zRange: [-18, 12],
      sizeRange: [0.01, 0.024],
      opacity: 0.13,
      soft: 0.72,
      twinkle: 0.45,
      color: 0xe0dcf2,
    },
    dpr,
    height,
    particleUniformsList
  );
  scene.add(s4Motes.points);

  // 6. Exact Original Mineral Moon positioned clearly on the RIGHT side above the midnight lake
  const s4MoonRig = createOriginalMoonRig({
    moonTex: assets.moonTex,
    radius: 30,
    widthSegments: profile.tier === 'phone' ? 72 : 112,
    heightSegments: profile.tier === 'phone' ? 54 : 84,
    lightDir: new THREE.Vector3(-0.56, 0.42, -0.71).normalize(),
    twilightCol: '#091022',
    renderOrderBase: -4,
  });
  scene.add(s4MoonRig.group);
  scene.add(s4MoonRig.glowMesh);

  function updateS4Group(group: S4BirdGroup, elapsed: number): void {
    for (let i = 0; i < group.entries.length; i++) {
      const e = group.entries[i];
      const drift = Math.sin(elapsed * 0.28 + e.phase) * group.glide;
      const bob = Math.sin(elapsed * 0.45 + e.phase * 2) * group.glide * 0.4;
      const sway = Math.sin(elapsed * 0.38 + e.phase * 1.3) * 0.035;
      _pos.copy(e.pos).addScaledVector(e.heading, drift);
      _pos.y += bob;
      _rollEuler.set(sway, 0, sway * 0.45);
      _rollQ.setFromEuler(_rollEuler);
      _quat.copy(e.q).multiply(_rollQ);
      _scale.setScalar(e.scale);
      _mat4.compose(_pos, _quat, _scale);
      group.birds.mesh.setMatrixAt(i, _mat4);
    }
    group.birds.mesh.instanceMatrix.needsUpdate = true;
  }

  function update(elapsed: number, camPath: number, cam: THREE.Camera): void {
    const u = THREE.MathUtils.clamp(camPath, 0, 1);
    const aspect = (cam as THREE.PerspectiveCamera).aspect || 1.6;
    const aspectClamp = THREE.MathUtils.clamp(aspect, 0.62, 1.0);

    s4SkyDome.position.copy(cam.position);
    s4SkyMat.uniforms.uTime.value = elapsed;

    s4Stars.points.position.copy(cam.position);
    s4CloudLayer.position.copy(cam.position);
    s4CloudMat.uniforms.uTime.value = elapsed;

    shorelineMesh.position.set(cam.position.x, LAKE_Y, cam.position.z);
    shorelineMat.uniforms.uTime.value = elapsed;

    s4Lake.position.set(cam.position.x, LAKE_Y, cam.position.z);
    s4LakeMat.uniforms.uTime.value = elapsed;

    s4LakeMist.position.set(cam.position.x, LAKE_Y + 7.5, cam.position.z - 280);
    s4LakeMist.quaternion.copy(cam.quaternion);
    s4LakeMistMat.uniforms.uTime.value = elapsed;

    // Camera looks toward -Z, so +X is screen RIGHT; settle Moon cleanly on the right above the lake
    const rightX = THREE.MathUtils.lerp(158, 186, THREE.MathUtils.smoothstep(u, 0, 1)) * aspectClamp;
    const upY = THREE.MathUtils.lerp(116, 122, THREE.MathUtils.smoothstep(u, 0, 1));
    _moonWorldPos.set(
      cam.position.x + rightX,
      cam.position.y + upY,
      cam.position.z - 540
    );
    s4MoonRig.group.position.copy(_moonWorldPos);
    s4MoonRig.mesh.rotation.y = elapsed * 0.008;
    s4MoonRig.glowMesh.position.copy(_moonWorldPos);
    s4MoonRig.glowMesh.quaternion.copy(cam.quaternion);
    s4MoonRig.glowMat.uniforms.uTime.value = elapsed;

    // Align sky scatter, cloud rim glow, and shimmering lake moonlight reflection to Moon position
    _moonDir.subVectors(_moonWorldPos, cam.position).normalize();
    (s4SkyMat.uniforms.uMoonDir.value as THREE.Vector3).copy(_moonDir);
    (s4CloudMat.uniforms.uMoonDir.value as THREE.Vector3).copy(_moonDir);
    (shorelineMat.uniforms.uMoonDir.value as THREE.Vector3).copy(_moonDir);
    (s4LakeMat.uniforms.uMoonDir.value as THREE.Vector3).copy(_moonDir);

    updateS4Group(s4Owls, elapsed);
    updateS4Group(s4Geese, elapsed);
  }

  function dispose(): void {
    s4SkyGeo.dispose();
    s4SkyMat.dispose();
    s4CloudGeo.dispose();
    s4CloudMat.dispose();
    shorelineGeo.dispose();
    shorelineMat.dispose();
    s4LakeGeo.dispose();
    s4LakeMat.dispose();
    s4LakeMistGeo.dispose();
    s4LakeMistMat.dispose();
    s4MoonRig.dispose();
  }

  return { scene, update, dispose };
}
