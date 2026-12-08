import * as THREE from 'three';
import { MOON_SCENE_PARAMS } from '../scenes/buildLunarJourneyScene';
import { proceduralCloudGLSL } from '../shaders/common';

export interface OriginalMoonOptions {
  moonTex: THREE.Texture;
  radius: number;
  widthSegments?: number;
  heightSegments?: number;
  lightDir?: THREE.Vector3;
  twilightCol?: THREE.ColorRepresentation;
  moodHex?: string;
  renderOrderBase?: number;
}

export interface OriginalMoonRig {
  group: THREE.Group;
  mesh: THREE.Mesh;
  rimMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
  meshMat: THREE.ShaderMaterial;
  rimMat: THREE.ShaderMaterial;
  glowMat: THREE.ShaderMaterial;
  dispose: () => void;
}

/**
 * Exact 1:1 reproduction of the original Hero/Projects Mineral Moon:
 * identical Sobel + micro-FBM crater normals, luminance relief displacement,
 * titanium/amber/violet mineral tinting, earthshine, Fresnel rim shell, and halo glow.
 */
export function createOriginalMoonRig(
  options: OriginalMoonOptions
): OriginalMoonRig {
  const {
    moonTex,
    radius,
    widthSegments = 128,
    heightSegments = 96,
    lightDir = new THREE.Vector3(-0.56, 0.42, -0.71).normalize(),
    twilightCol = '#091022',
    moodHex = MOON_SCENE_PARAMS.defaultMoodHex,
    renderOrderBase = -2,
  } = options;

  const group = new THREE.Group();
  group.quaternion.set(-0.14, 0.12, 0, 0.983);

  const meshMat = new THREE.ShaderMaterial({
    uniforms: {
      uMoonTex: { value: moonTex },
      uLightDir: { value: lightDir.clone().normalize() },
      uTwilightCol: { value: new THREE.Color(twilightCol) },
      uMood: { value: new THREE.Color(moodHex) },
      uReliefScale: { value: MOON_SCENE_PARAMS.reliefScale * (radius / 4.35) },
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

  const meshGeo = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const mesh = new THREE.Mesh(meshGeo, meshMat);
  mesh.renderOrder = renderOrderBase;
  group.add(mesh);

  const rimMat = new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: lightDir.clone().normalize() },
      uMood: { value: new THREE.Color(moodHex) },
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

  const rimGeo = new THREE.SphereGeometry(radius * 1.038, 72, 54);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.renderOrder = renderOrderBase;
  group.add(rimMesh);

  const glowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMood: { value: new THREE.Color(moodHex) },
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

  const glowGeo = new THREE.PlaneGeometry(radius * 4.4, radius * 4.4);
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.renderOrder = renderOrderBase - 1;

  function dispose(): void {
    meshGeo.dispose();
    meshMat.dispose();
    rimGeo.dispose();
    rimMat.dispose();
    glowGeo.dispose();
    glowMat.dispose();
  }

  return {
    group,
    mesh,
    rimMesh,
    glowMesh,
    meshMat,
    rimMat,
    glowMat,
    dispose,
  };
}
