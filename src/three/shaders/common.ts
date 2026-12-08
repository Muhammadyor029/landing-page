import * as THREE from 'three';
import type { LoadedBirdAsset } from '../../types/migration';

export const proceduralCloudGLSL = /* glsl */ `
  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    mat3 rot = mat3(0.80, -0.60, 0.0, 0.48, 0.64, 0.60, -0.36, -0.48, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise3(p);
      p = rot * p * 2.04 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }
`;

export interface FlapUniforms {
  uTime: { value: number };
  uFlapAmp: { value: number };
  uFlapFreq: { value: number };
  uRimStrength: { value: number };
  uRimColor: { value: THREE.Color };
}

export interface BirdMaterialOptions {
  emissive?: THREE.Color;
  rimStrength?: number;
  rimColor?: THREE.ColorRepresentation;
  transparent?: boolean;
  opacity?: number;
  depthWrite?: boolean;
}

export function createBirdMaterial(
  map: THREE.Texture | null,
  flapAmp: number,
  flapFreq: number,
  flapUniformsList: FlapUniforms[],
  extraOpts: BirdMaterialOptions = {}
): THREE.MeshLambertMaterial {
  const {
    rimStrength = 0.28,
    rimColor = 0xf0efed,
    emissive,
    transparent,
    opacity,
    depthWrite,
  } = extraOpts;

  const mat = new THREE.MeshLambertMaterial({
    map: map || null,
    side: THREE.DoubleSide,
    fog: true,
    ...(emissive ? { emissive } : {}),
    ...(transparent !== undefined ? { transparent } : {}),
    ...(opacity !== undefined ? { opacity } : {}),
    ...(depthWrite !== undefined ? { depthWrite } : {}),
  });

  mat.customProgramCacheKey = () => `bird-flap-${mat.id}`;
  const u: FlapUniforms = {
    uTime: { value: 0 },
    uFlapAmp: { value: flapAmp },
    uFlapFreq: { value: flapFreq },
    uRimStrength: { value: rimStrength },
    uRimColor: { value: new THREE.Color(rimColor) },
  };
  flapUniformsList.push(u);

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = u.uTime;
    shader.uniforms.uFlapAmp = u.uFlapAmp;
    shader.uniforms.uFlapFreq = u.uFlapFreq;
    shader.uniforms.uRimStrength = u.uRimStrength;
    shader.uniforms.uRimColor = u.uRimColor;

    shader.vertexShader =
      /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uFlapAmp;
      uniform float uFlapFreq;
      varying float vWingTip;
      varying float vBodyAO;
      varying vec3 vCustomNormal;
      varying vec3 vCustomViewDir;
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      /* glsl */ `
      #include <defaultnormal_vertex>
      vCustomNormal = normalize(transformedNormal);
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
      #include <begin_vertex>
      float wTip = pow(clamp(abs(position.z) / 0.5, 0.0, 1.0), 1.38);
      vWingTip = wTip;
      vBodyAO = mix(0.76, 1.0, smoothstep(0.04, 0.34, abs(position.z) + max(position.y, 0.0) * 0.45));
      float phase = uTime * uFlapFreq * (0.85 + 0.3 * fract(aPhase * 0.37)) + aPhase - abs(position.z) * 1.15;
      float fl = sin(phase) + 0.24 * sin(2.0 * phase - 0.55);
      transformed.y += uFlapAmp * wTip * fl;
      transformed.y -= uFlapAmp * 0.14 * fl * (1.0 - wTip);
      transformed.x += uFlapAmp * 0.32 * wTip * cos(phase);
      transformed.z *= 1.0 - 0.09 * wTip * max(fl, 0.0);
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
      #include <project_vertex>
      vCustomViewDir = normalize(-mvPosition.xyz);
      `
    );

    shader.fragmentShader =
      /* glsl */ `
      varying float vWingTip;
      varying float vBodyAO;
      varying vec3 vCustomNormal;
      varying vec3 vCustomViewDir;
      uniform float uRimStrength;
      uniform vec3 uRimColor;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      /* glsl */ `
      vec3 nrm = normalize(vCustomNormal);
      vec3 vDir = normalize(vCustomViewDir);
      float rimCos = clamp(abs(dot(nrm, vDir)), 0.0, 1.0);
      float fresnelRim = pow(1.0 - rimCos, 2.5);
      float tipScatter = mix(0.28, 1.0, vWingTip);
      float skyWrap = clamp(nrm.y * 0.5 + 0.5, 0.0, 1.0);
      gl_FragColor.rgb *= mix(0.84, 1.04, vBodyAO);
      gl_FragColor.rgb += uRimColor * (fresnelRim * tipScatter * uRimStrength + skyWrap * 0.035);
      #include <fog_fragment>
      `
    );
  };

  return mat;
}

export interface InstancedBirdBundle {
  mesh: THREE.InstancedMesh;
  mat: THREE.MeshLambertMaterial;
  phases: Float32Array;
}

export function createInstancedBirds(
  model: LoadedBirdAsset,
  count: number,
  flapAmp: number,
  flapFreq: number,
  flapUniformsList: FlapUniforms[],
  extraMatOpts: BirdMaterialOptions = {}
): InstancedBirdBundle {
  const geo = model.geometry.clone();
  const phases = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    phases[i] = Math.random() * 100;
  }
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  const mat = createBirdMaterial(
    model.map,
    flapAmp,
    flapFreq,
    flapUniformsList,
    extraMatOpts
  );
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return { mesh, mat, phases };
}

export interface SoftParticleUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: { value: number };
  uSize: { value: number };
  uPixelRatio: { value: number };
  uViewportHeight: { value: number };
  uOpacity: { value: number };
  uSoft: { value: number };
  uFall: { value: number };
  uCenterX: { value: number };
  uHalfSpanX: { value: number };
  uCenterY: { value: number };
  uHalfSpan: { value: number };
  uCenterZ: { value: number };
  uHalfSpanZ: { value: number };
  uDrift: { value: THREE.Vector3 };
  uTwinkle: { value: number };
  uIsSpherical: { value: number };
  uColor: { value: THREE.Color };
}

export interface SoftParticlesConfig {
  count: number;
  xRange?: readonly [number, number];
  yRange?: readonly [number, number];
  zRange?: readonly [number, number];
  sizeRange: readonly [number, number];
  opacity: number;
  soft: number;
  fall?: number;
  wrap?: number | null;
  color?: THREE.ColorRepresentation;
  drift?: readonly [number, number, number];
  twinkle?: number;
  sphericalRadius?: readonly [number, number] | null;
}

export interface SoftParticleBundle {
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
  uniforms: SoftParticleUniforms;
}

export function createSoftParticles(
  config: SoftParticlesConfig,
  dpr: number,
  viewportHeight: number,
  particleUniformsList: SoftParticleUniforms[]
): SoftParticleBundle {
  const {
    count,
    xRange,
    yRange,
    zRange,
    sizeRange,
    opacity,
    soft,
    fall = 0,
    wrap = null,
    color = 0xf0efed,
    drift = [0, 0, 0],
    twinkle = 0,
    sphericalRadius = null,
  } = config;

  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rands = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    if (sphericalRadius) {
      const theta = Math.random() * Math.PI * 2;
      const u = Math.random() * 2 - 1;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      const rad = THREE.MathUtils.lerp(
        sphericalRadius[0],
        sphericalRadius[1],
        Math.random()
      );
      positions[i * 3] = s * Math.cos(theta) * rad;
      positions[i * 3 + 1] = u * rad;
      positions[i * 3 + 2] = s * Math.sin(theta) * rad;
    } else {
      const xr = xRange ?? [-10, 10];
      const yr = yRange ?? [-10, 10];
      const zr = zRange ?? [-10, 10];
      positions[i * 3] = THREE.MathUtils.lerp(xr[0], xr[1], Math.random());
      positions[i * 3 + 1] = THREE.MathUtils.lerp(yr[0], yr[1], Math.random());
      positions[i * 3 + 2] = THREE.MathUtils.lerp(zr[0], zr[1], Math.random());
    }
    sizes[i] = THREE.MathUtils.lerp(sizeRange[0], sizeRange[1], Math.random());
    rands[i] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rands, 1));

  const centerX = xRange ? (xRange[0] + xRange[1]) * 0.5 : 0;
  const halfSpanX = xRange ? Math.max((xRange[1] - xRange[0]) * 0.5, 0.001) : 1000;
  const centerY = yRange ? (yRange[0] + yRange[1]) * 0.5 : 0;
  const halfSpan =
    wrap !== null ? wrap : yRange ? (yRange[1] - yRange[0]) * 0.5 : 1000;
  const centerZ = zRange ? (zRange[0] + zRange[1]) * 0.5 : 0;
  const halfSpanZ = zRange ? Math.max((zRange[1] - zRange[0]) * 0.5, 0.001) : 1000;

  const isSpherical = sphericalRadius ? 1.0 : 0.0;
  const customUniforms: SoftParticleUniforms = {
    uTime: { value: 0 },
    uSize: { value: 1.0 },
    uPixelRatio: { value: dpr },
    uViewportHeight: { value: viewportHeight },
    uOpacity: { value: opacity },
    uSoft: { value: soft },
    uFall: { value: fall },
    uCenterX: { value: centerX },
    uHalfSpanX: { value: halfSpanX },
    uCenterY: { value: centerY },
    uHalfSpan: { value: halfSpan },
    uCenterZ: { value: centerZ },
    uHalfSpanZ: { value: halfSpanZ },
    uDrift: { value: new THREE.Vector3(drift[0], drift[1], drift[2]) },
    uTwinkle: { value: twinkle },
    uIsSpherical: { value: isSpherical },
    uColor: { value: new THREE.Color(color) },
  };
  particleUniformsList.push(customUniforms);

  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, customUniforms]);
  // Re-bind references so external uniform updates flow into ShaderMaterial
  (Object.keys(customUniforms) as Array<keyof SoftParticleUniforms>).forEach((k) => {
    uniforms[k] = customUniforms[k];
  });

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aRand;
      uniform float uTime;
      uniform float uSize;
      uniform float uPixelRatio;
      uniform float uViewportHeight;
      uniform float uFall;
      uniform float uCenterX;
      uniform float uHalfSpanX;
      uniform float uCenterY;
      uniform float uHalfSpan;
      uniform float uCenterZ;
      uniform float uHalfSpanZ;
      uniform vec3 uDrift;
      uniform float uTwinkle;
      uniform float uIsSpherical;
      varying float vTwinkle;
      varying float vDistFade;
      void main() {
        vec3 pos = position;
        if (uFall > 0.0) {
          float span = max(uHalfSpan * 2.0, 0.001);
          pos.y = uCenterY + mod(pos.y - uCenterY - uFall * uTime * (0.4 + 0.6 * aRand) + uHalfSpan, span) - uHalfSpan;
          pos.x += sin(uTime * 0.35 + aRand * 6.2831853) * 0.28 * uFall;
          pos.z += cos(uTime * 0.28 + aRand * 4.19) * 0.16 * uFall;
        }
        if (dot(uDrift, uDrift) > 0.0001) {
          float spX = max(uHalfSpanX * 2.0, 0.001);
          float spZ = max(uHalfSpanZ * 2.0, 0.001);
          float speedK = 0.55 + 0.9 * aRand;
          pos.x = uCenterX + mod(pos.x - uCenterX + uDrift.x * uTime * speedK + uHalfSpanX, spX) - uHalfSpanX;
          pos.z = uCenterZ + mod(pos.z - uCenterZ + uDrift.z * uTime * speedK + uHalfSpanZ, spZ) - uHalfSpanZ;
          pos.y += sin(uTime * 1.4 + aRand * 12.0) * uDrift.y;
        }
        vTwinkle = mix(1.0, 0.45 + 0.55 * sin(uTime * (1.2 + 2.4 * aRand) + aRand * 31.4), uTwinkle);
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float viewZ = -mvPosition.z;
        float rawPt = uSize * aSize * (uViewportHeight * uPixelRatio * 0.5) / max(viewZ, 0.25);
        gl_PointSize = clamp(rawPt, 1.0, mix(46.0, 5.0, uIsSpherical));
        float nearFade = mix(smoothstep(0.65, 2.4, viewZ), 1.0, uIsSpherical);
        float farFade = mix(exp(-max(viewZ, 0.0) * 0.015), 1.0, uIsSpherical);
        vDistFade = nearFade * farFade;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uSoft;
      uniform vec3 uColor;
      varying float vTwinkle;
      varying float vDistFade;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5)) * 2.0;
        if (d >= 1.0) discard;
        float gauss = exp(-d * d * mix(2.2, 4.6, uSoft));
        float edgeMask = 1.0 - smoothstep(0.62, 1.0, d);
        float alpha = gauss * edgeMask * uOpacity * vTwinkle * vDistFade;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(uColor * alpha, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, mat, uniforms: customUniforms };
}

// Module-scope reusable scratch math objects (zero GC in render loop)
const _up = new THREE.Vector3(0, 1, 0);
const _fallbackUp = new THREE.Vector3(0, 0, 1);
const _xAxis = new THREE.Vector3();
const _yAxis = new THREE.Vector3();
const _zAxis = new THREE.Vector3();
const _yBank = new THREE.Vector3();
const _zBank = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();

export function setBirdMatrix(
  mesh: THREE.InstancedMesh,
  index: number,
  pos: THREE.Vector3,
  dir: THREE.Vector3,
  scaleVal: number,
  bankAngle = 0
): void {
  _xAxis.copy(dir).normalize();
  _zAxis.crossVectors(_xAxis, _up);
  if (_zAxis.lengthSq() < 1e-6) {
    _zAxis.crossVectors(_xAxis, _fallbackUp);
  }
  _zAxis.normalize();
  _yAxis.crossVectors(_zAxis, _xAxis).normalize();
  if (bankAngle !== 0) {
    const cb = Math.cos(bankAngle);
    const sb = Math.sin(bankAngle);
    _yBank.copy(_yAxis).multiplyScalar(cb).addScaledVector(_zAxis, sb);
    _zBank.copy(_zAxis).multiplyScalar(cb).addScaledVector(_yAxis, -sb);
    _yAxis.copy(_yBank);
    _zAxis.copy(_zBank);
  }
  _mat4.makeBasis(_xAxis, _yAxis, _zAxis);
  _scale.set(scaleVal, scaleVal, scaleVal);
  _mat4.scale(_scale);
  _mat4.setPosition(pos);
  mesh.setMatrixAt(index, _mat4);
}
