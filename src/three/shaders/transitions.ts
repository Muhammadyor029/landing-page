import * as THREE from 'three';

export function createCosmicVeilTransitionMaterial(
  fromTex: THREE.Texture,
  toTex: THREE.Texture,
  aspect: number,
  rtW: number,
  rtH: number,
  blurScale: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrom: { value: fromTex },
      uTo: { value: toTex },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: aspect },
      uTexelSize: {
        value: new THREE.Vector2(1 / Math.max(1, rtW), 1 / Math.max(1, rtH)),
      },
      uBlurScale: { value: blurScale },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrom;
      uniform sampler2D uTo;
      uniform float uProgress;
      uniform float uTime;
      uniform float uAspect;
      uniform vec2 uTexelSize;
      uniform float uBlurScale;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbmVeil(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.82, -0.57, 0.57, 0.82);
        for (int i = 0; i < 4; i++) {
          v += a * noise2(p);
          p = rot * p * 2.05 + vec2(3.7, 1.9);
          a *= 0.5;
        }
        return v;
      }

      vec3 sampleFrosted(sampler2D tex, vec2 uv, float radiusPx) {
        if (radiusPx <= 0.05) {
          return texture2D(tex, clamp(uv, 0.0, 1.0)).rgb;
        }
        vec2 r = uTexelSize * radiusPx;
        vec3 acc = texture2D(tex, clamp(uv, 0.0, 1.0)).rgb * 0.22;
        acc += texture2D(tex, clamp(uv + vec2( r.x,  0.0), 0.0, 1.0)).rgb * 0.11;
        acc += texture2D(tex, clamp(uv + vec2(-r.x,  0.0), 0.0, 1.0)).rgb * 0.11;
        acc += texture2D(tex, clamp(uv + vec2( 0.0,  r.y), 0.0, 1.0)).rgb * 0.11;
        acc += texture2D(tex, clamp(uv + vec2( 0.0, -r.y), 0.0, 1.0)).rgb * 0.11;
        acc += texture2D(tex, clamp(uv + vec2( r.x * 1.45,  r.y * 1.45), 0.0, 1.0)).rgb * 0.085;
        acc += texture2D(tex, clamp(uv + vec2(-r.x * 1.45,  r.y * 1.45), 0.0, 1.0)).rgb * 0.085;
        acc += texture2D(tex, clamp(uv + vec2( r.x * 1.45, -r.y * 1.45), 0.0, 1.0)).rgb * 0.085;
        acc += texture2D(tex, clamp(uv + vec2(-r.x * 1.45, -r.y * 1.45), 0.0, 1.0)).rgb * 0.085;
        return acc;
      }

      void main() {
        float p = clamp(uProgress, 0.0, 1.0);
        // Smooth organic bell curve peaking in mid-crossing and clearing cleanly at ends
        float veilBell = pow(sin(p * 3.14159265), 0.85);

        vec2 aspectUv = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5);
        vec2 flow = vec2(uTime * 0.032, -uTime * 0.022) + vec2(0.0, -p * 0.42);

        float warp = fbmVeil(aspectUv * 1.65 + flow * 0.65);
        float mistA = fbmVeil(aspectUv * 2.55 + vec2(warp * 0.65, -warp * 0.45) + flow);
        float mistB = fbmVeil(aspectUv * 4.40 - flow * 0.55 + vec2(2.4, 5.1));

        // Spatial gradient of the veil produces curved silk optical refraction
        float eps = 0.012;
        float mDx = fbmVeil((aspectUv + vec2(eps, 0.0)) * 2.55 + vec2(warp * 0.65, -warp * 0.45) + flow) - mistA;
        float mDy = fbmVeil((aspectUv + vec2(0.0, eps)) * 2.55 + vec2(warp * 0.65, -warp * 0.45) + flow) - mistA;
        vec2 refractVec = vec2(mDx, mDy) * (0.42 * veilBell * uBlurScale);

        // Hero subtly softens and recedes behind the veil; Projects emerges through frosted depth
        vec2 fromUv = (vUv - 0.5) * mix(1.0, 0.965, p) + 0.5 + refractVec * 1.15;
        vec2 toUv = (vUv - 0.5) * mix(1.035, 1.0, p) + 0.5 - refractVec * 0.85;

        float blurFrom = (10.5 * smoothstep(0.02, 0.65, p) + 6.5 * mistA) * veilBell * uBlurScale;
        float blurTo = (11.5 * (1.0 - smoothstep(0.35, 0.98, p)) + 5.5 * mistB) * veilBell * uBlurScale;

        // Subtle chromatic optical dispersion along curved glass folds
        vec2 disp = refractVec * 0.38;
        vec3 fromCenter = sampleFrosted(uFrom, fromUv, blurFrom);
        vec3 fromDisp = vec3(
          sampleFrosted(uFrom, fromUv + disp, blurFrom).r,
          fromCenter.g,
          sampleFrosted(uFrom, fromUv - disp, blurFrom).b
        );
        vec3 fromCol = mix(fromCenter, fromDisp, veilBell * 0.65);

        vec3 toCenter = sampleFrosted(uTo, toUv, blurTo);
        vec3 toDisp = vec3(
          sampleFrosted(uTo, toUv - disp, blurTo).r,
          toCenter.g,
          sampleFrosted(uTo, toUv + disp, blurTo).b
        );
        vec3 toCol = mix(toCenter, toDisp, veilBell * 0.65);

        // Soft organic cross-emergence shaped by drifting silk density
        float revealField = p + (mistA - 0.5) * 0.22 * veilBell + (0.5 - vUv.y) * 0.08 * veilBell;
        float revealMask = smoothstep(0.16, 0.86, revealField);
        vec3 sceneBlend = mix(fromCol, toCol, revealMask);

        // Translucent frosted cosmic mist & light scattering through veil folds
        float silkDensity = smoothstep(0.24, 0.84, mistA * 0.65 + mistB * 0.35);
        float foldRim = clamp(length(vec2(mDx, mDy)) * 18.0, 0.0, 1.0);
        float sceneLum = dot(sceneBlend, vec3(0.299, 0.587, 0.114));

        vec3 frostedIndigo = vec3(0.05, 0.08, 0.18);
        vec3 silkLavender = vec3(0.24, 0.38, 0.64);
        vec3 champagneEdge = vec3(0.66, 0.84, 1.0);

        vec3 veilColor = mix(frostedIndigo, silkLavender, silkDensity * 0.78);
        veilColor = mix(veilColor, champagneEdge, foldRim * 0.40);
        veilColor += sceneBlend * 0.58 + vec3(0.32, 0.54, 0.84) * smoothstep(0.15, 0.75, sceneLum) * 0.22;

        float veilOpacity = veilBell * (0.16 + 0.32 * silkDensity + 0.12 * foldRim);
        vec3 finalRgb = mix(sceneBlend, veilColor, clamp(veilOpacity, 0.0, 0.56));

        gl_FragColor = vec4(finalRgb, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}

export function createCircleRevealMaterial(
  fromTex: THREE.Texture,
  toTex: THREE.Texture,
  aspect: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrom: { value: fromTex },
      uTo: { value: toTex },
      uProgress: { value: 0 },
      uAspect: { value: aspect },
      uRevealSmoothness: { value: 0.4 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrom;
      uniform sampler2D uTo;
      uniform float uProgress;
      uniform float uAspect;
      uniform float uRevealSmoothness;
      varying vec2 vUv;
      void main() {
        vec2 d = vUv - vec2(0.5, 0.5);
        d.x *= uAspect;
        float dist = length(d);
        float maxR = length(vec2(0.5, 0.5)) * max(uAspect, 1.0) + 0.4;
        float radius = mix(-0.4, maxR, uProgress);
        vec4 fromCol = texture2D(uFrom, vUv);
        vec4 toCol = texture2D(uTo, vUv);
        float lum = dot(fromCol.rgb, vec3(0.299, 0.587, 0.114));
        float soft = uRevealSmoothness - (1.0 - clamp(lum, 0.0, 1.0)) * 0.3;
        float mask = 1.0 - smoothstep(radius - soft, radius + soft, dist);
        gl_FragColor = mix(fromCol, toCol, mask);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}

export function createTiltedWipeMaterial(
  fromTex: THREE.Texture,
  toTex: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrom: { value: fromTex },
      uTo: { value: toTex },
      uProgress: { value: 0 },
      uAngle: { value: 0.23 },
      uLineAnimationDuration: { value: 0.98 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrom;
      uniform sampler2D uTo;
      uniform float uProgress;
      uniform float uAngle;
      uniform float uLineAnimationDuration;
      varying vec2 vUv;
      void main() {
        vec2 mirrorUV = vec2(-(1.0 - vUv.x), vUv.y);
        float t = clamp(uProgress, 0.0, uLineAnimationDuration) / uLineAnimationDuration;
        float angle = mix(uAngle, 0.0, t);
        float c = cos(angle);
        float s = sin(angle);
        mat2 rot = mat2(c, -s, s, c);
        vec2 coords = rot * mirrorUV;
        float mask = 1.0 - smoothstep(-0.001, 0.001, coords.y - uProgress);
        vec4 fromCol = texture2D(uFrom, vUv);
        vec4 toCol = texture2D(uTo, vUv);
        gl_FragColor = mix(fromCol, toCol, mask);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}

export function createMagnifierTransitionMaterial(
  fromTex: THREE.Texture,
  toTex: THREE.Texture,
  aspect: number,
  reducedMotion: boolean
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uFrom: { value: fromTex },
      uTo: { value: toTex },
      uProgress: { value: 0 },
      uOrigin: { value: new THREE.Vector2(0.25, 0.2) },
      uAspect: { value: aspect },
      uTime: { value: 0 },
      uRevealSmoothness: { value: 0.048 },
      uDistortionToAmount: { value: reducedMotion ? 0.12 : 0.42 },
      uDistortionExponent: { value: 2.0 },
      uBeginUndistort: { value: 0.38 },
      uNoiseScale: { value: 8.5 },
      uNoiseStrength: { value: reducedMotion ? 0.0 : 0.045 },
      uNoiseSpeed: { value: 1.05 },
      uZoomMaxScale: { value: 2.0 },
      uZoomMinScale: { value: 0.64 },
      uZoomRadiusEndPoint: { value: 0.46 },
      uRippleAmplitude: { value: reducedMotion ? 0.0 : 0.003 },
      uRippleSpeed: { value: 4.5 },
      uRippleFrequency: { value: 16.0 },
      uRipplePadding: { value: 0.02 },
      uRippleSmoothness: { value: 0.1 },
      uStartUnripple: { value: 0.7 },
      uRippleStart: { value: 0.2 },
      uRippleShakeEnd: { value: 0.5 },
      uRippleShakeAmount: { value: reducedMotion ? 0.0 : 2.2 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFrom;
      uniform sampler2D uTo;
      uniform float uProgress;
      uniform vec2 uOrigin;
      uniform float uAspect;
      uniform float uTime;
      uniform float uRevealSmoothness;
      uniform float uDistortionToAmount;
      uniform float uDistortionExponent;
      uniform float uBeginUndistort;
      uniform float uNoiseScale;
      uniform float uNoiseStrength;
      uniform float uNoiseSpeed;
      uniform float uZoomMaxScale;
      uniform float uZoomMinScale;
      uniform float uZoomRadiusEndPoint;
      uniform float uRippleAmplitude;
      uniform float uRippleSpeed;
      uniform float uRippleFrequency;
      uniform float uRipplePadding;
      uniform float uRippleSmoothness;
      uniform float uStartUnripple;
      uniform float uRippleStart;
      uniform float uRippleShakeEnd;
      uniform float uRippleShakeAmount;
      varying vec2 vUv;

      void main() {
        vec2 dVec = vUv - uOrigin;
        dVec.x *= uAspect;
        float dist = length(dVec);

        float d0 = length(vec2(-uOrigin.x * uAspect, -uOrigin.y));
        float d1 = length(vec2((1.0 - uOrigin.x) * uAspect, -uOrigin.y));
        float d2 = length(vec2(-uOrigin.x * uAspect, 1.0 - uOrigin.y));
        float d3 = length(vec2((1.0 - uOrigin.x) * uAspect, 1.0 - uOrigin.y));
        float furthest = max(max(d0, d1), max(d2, d3)) + uRevealSmoothness * 2.0;

        float r = mix(0.0, furthest, uProgress);
        float mask = smoothstep(r - uRevealSmoothness * 2.0, r - uRevealSmoothness, dist);

        float fromScale = mix(1.0, 1.0 / uZoomMaxScale, uProgress);
        vec2 fromUv = uOrigin + (vUv - uOrigin) * fromScale;
        vec4 fromCol = texture2D(uFrom, clamp(fromUv, 0.0, 1.0));

        float tUndist = clamp((uProgress - uBeginUndistort) / (1.0 - uBeginUndistort), 0.0, 1.0);
        float pinchAmt = mix(uDistortionToAmount, 0.0, tUndist);
        float n = sin(vUv.x * uNoiseScale + uTime * uNoiseSpeed) * sin(vUv.y * uNoiseScale - uTime * uNoiseSpeed) * uNoiseStrength * (1.0 - tUndist);

        float normR = clamp(dist / max(r, 0.0001), 0.0, 1.0);
        float zoom = mix(mix(uZoomMinScale, 1.0, uProgress), 1.0, smoothstep(0.0, uZoomRadiusEndPoint, normR));
        float pinch = 1.0 - pinchAmt * pow(1.0 - normR, uDistortionExponent) + n * 0.08;

        float ampIn = smoothstep(0.0, uRippleStart, uProgress);
        float ampOut = 1.0 - smoothstep(uStartUnripple, 1.0, uProgress);
        float amp = uRippleAmplitude * ampIn * ampOut;
        float shake = mix(uRippleShakeAmount, 0.0, clamp(uProgress / uRippleShakeEnd, 0.0, 1.0));
        float ripple = cos(dist * uRippleFrequency - uTime * uRippleSpeed + shake) * amp;
        vec2 dir = dist > 0.0001 ? dVec / dist : vec2(0.0);

        vec2 toUv = uOrigin + (vUv - uOrigin) * zoom * pinch + dir * ripple;
        vec4 toCol = texture2D(uTo, clamp(toUv, 0.0, 1.0));

        float lensRim = smoothstep(r - uRevealSmoothness * 2.1, r - uRevealSmoothness * 0.85, dist)
                      * (1.0 - smoothstep(r - uRevealSmoothness * 0.85, r + 0.004, dist));
        float rimFade = smoothstep(0.02, 0.12, uProgress) * (1.0 - smoothstep(0.68, 0.96, uProgress));
        vec4 blended = mix(fromCol, toCol, 1.0 - mask);
        blended.rgb += vec3(0.76, 0.83, 0.94) * lensRim * rimFade * 0.15;

        gl_FragColor = blended;
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}

export function createFluidMaterials(
  simW: number,
  simH: number,
  aspect: number
) {
  const texel = new THREE.Vector2(1 / simW, 1 / simH);

  const splatMat = new THREE.ShaderMaterial({
    uniforms: {
      tTarget: { value: null },
      uPoint: { value: new THREE.Vector2(0.5, 0.5) },
      uForce: { value: new THREE.Vector2(0, 0) },
      uRadius: { value: 0.049 },
      uAspect: { value: aspect },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tTarget;
      uniform vec2 uPoint;
      uniform vec2 uForce;
      uniform float uRadius;
      uniform float uAspect;
      varying vec2 vUv;
      void main() {
        vec2 base = texture2D(tTarget, vUv).xy;
        vec2 d = vUv - uPoint;
        d.x *= uAspect;
        float splat = exp(-dot(d, d) / (uRadius * uRadius));
        gl_FragColor = vec4(base + splat * uForce, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const advectMat = new THREE.ShaderMaterial({
    uniforms: {
      tVelocity: { value: null },
      uTexelSize: { value: texel.clone() },
      uDt: { value: 0.016 },
      uDissipation: { value: 0.969 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tVelocity;
      uniform vec2 uTexelSize;
      uniform float uDt;
      uniform float uDissipation;
      varying vec2 vUv;
      void main() {
        vec2 vel = texture2D(tVelocity, vUv).xy;
        vec2 coord = vUv - vel * uTexelSize * uDt * 12.0;
        vec2 res = texture2D(tVelocity, clamp(coord, 0.0, 1.0)).xy * uDissipation;
        gl_FragColor = vec4(res, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const divMat = new THREE.ShaderMaterial({
    uniforms: {
      tVelocity: { value: null },
      uTexelSize: { value: texel.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tVelocity;
      uniform vec2 uTexelSize;
      varying vec2 vUv;
      void main() {
        float L = texture2D(tVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
        float R = texture2D(tVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
        float T = texture2D(tVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
        float B = texture2D(tVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
        float div = 0.5 * ((R - L) + (T - B));
        gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const pressureMat = new THREE.ShaderMaterial({
    uniforms: {
      tPressure: { value: null },
      tDivergence: { value: null },
      uTexelSize: { value: texel.clone() },
      uDecay: { value: 0.991 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tPressure;
      uniform sampler2D tDivergence;
      uniform vec2 uTexelSize;
      uniform float uDecay;
      varying vec2 vUv;
      void main() {
        float L = texture2D(tPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
        float R = texture2D(tPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
        float T = texture2D(tPressure, vUv + vec2(0.0, uTexelSize.y)).x;
        float B = texture2D(tPressure, vUv - vec2(0.0, uTexelSize.y)).x;
        float div = texture2D(tDivergence, vUv).x;
        float p = (L + R + B + T - div) * 0.25 * uDecay;
        gl_FragColor = vec4(p, 0.0, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const gradSubMat = new THREE.ShaderMaterial({
    uniforms: {
      tPressure: { value: null },
      tVelocity: { value: null },
      uTexelSize: { value: texel.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tPressure;
      uniform sampler2D tVelocity;
      uniform vec2 uTexelSize;
      varying vec2 vUv;
      void main() {
        float L = texture2D(tPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
        float R = texture2D(tPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
        float T = texture2D(tPressure, vUv + vec2(0.0, uTexelSize.y)).x;
        float B = texture2D(tPressure, vUv - vec2(0.0, uTexelSize.y)).x;
        vec2 v = texture2D(tVelocity, vUv).xy;
        v -= 0.5 * vec2(R - L, T - B);
        gl_FragColor = vec4(v, 0.0, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  return { splatMat, advectMat, divMat, pressureMat, gradSubMat };
}

export function createBloomMaterials(rtW: number, rtH: number) {
  const bloomBrightMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uTexelSize: {
        value: new THREE.Vector2(1 / Math.max(1, rtW), 1 / Math.max(1, rtH)),
      },
      uThreshold: { value: 0.84 },
      uKnee: { value: 0.30 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uTexelSize;
      uniform float uThreshold;
      uniform float uKnee;
      varying vec2 vUv;

      vec3 sampleBox(vec2 uv) {
        vec4 o = uTexelSize.xyxy * vec4(-1.0, -1.0, 1.0, 1.0);
        vec3 c = texture2D(tDiffuse, uv + o.xy).rgb
               + texture2D(tDiffuse, uv + o.zy).rgb
               + texture2D(tDiffuse, uv + o.xw).rgb
               + texture2D(tDiffuse, uv + o.zw).rgb;
        return min(c * 0.25, vec3(3.5));
      }

      void main() {
        vec3 c = sampleBox(vUv);
        float br = max(c.r, max(c.g, c.b));
        float rq = clamp(br - (uThreshold - uKnee), 0.0, 2.0 * uKnee);
        rq = (rq * rq) / max(4.0 * uKnee, 0.0001);
        float weight = max(rq, br - uThreshold) / max(br, 0.0001);
        gl_FragColor = vec4(c * weight, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const bloomDownMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uTexelSize;
      varying vec2 vUv;

      void main() {
        vec2 t = uTexelSize;
        vec3 c = vec3(0.0);
        c += texture2D(tDiffuse, vUv + vec2(-t.x, -t.y)).rgb * 0.125;
        c += texture2D(tDiffuse, vUv + vec2( t.x, -t.y)).rgb * 0.125;
        c += texture2D(tDiffuse, vUv + vec2(-t.x,  t.y)).rgb * 0.125;
        c += texture2D(tDiffuse, vUv + vec2( t.x,  t.y)).rgb * 0.125;
        c += texture2D(tDiffuse, vUv + vec2(-2.0 * t.x, 0.0)).rgb * 0.0625;
        c += texture2D(tDiffuse, vUv + vec2( 2.0 * t.x, 0.0)).rgb * 0.0625;
        c += texture2D(tDiffuse, vUv + vec2(0.0, -2.0 * t.y)).rgb * 0.0625;
        c += texture2D(tDiffuse, vUv + vec2(0.0,  2.0 * t.y)).rgb * 0.0625;
        c += texture2D(tDiffuse, vUv + vec2(-2.0 * t.x, -2.0 * t.y)).rgb * 0.03125;
        c += texture2D(tDiffuse, vUv + vec2( 2.0 * t.x, -2.0 * t.y)).rgb * 0.03125;
        c += texture2D(tDiffuse, vUv + vec2(-2.0 * t.x,  2.0 * t.y)).rgb * 0.03125;
        c += texture2D(tDiffuse, vUv + vec2( 2.0 * t.x,  2.0 * t.y)).rgb * 0.03125;
        c += texture2D(tDiffuse, vUv).rgb * 0.125;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const bloomUpMat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null },
      tBase: { value: null },
      uTexelSize: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      uBlend: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tBase;
      uniform vec2 uTexelSize;
      uniform float uBlend;
      varying vec2 vUv;

      void main() {
        vec2 t = uTexelSize * 1.4;
        vec3 c = vec3(0.0);
        c += texture2D(tDiffuse, vUv + vec2(-t.x, -t.y)).rgb * (1.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2( 0.0, -t.y)).rgb * (2.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2( t.x, -t.y)).rgb * (1.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2(-t.x,  0.0)).rgb * (2.0 / 16.0);
        c += texture2D(tDiffuse, vUv).rgb * (4.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2( t.x,  0.0)).rgb * (2.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2(-t.x,  t.y)).rgb * (1.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2( 0.0,  t.y)).rgb * (2.0 / 16.0);
        c += texture2D(tDiffuse, vUv + vec2( t.x,  t.y)).rgb * (1.0 / 16.0);
        vec3 base = texture2D(tBase, vUv).rgb;
        gl_FragColor = vec4(base + c * uBlend, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  return { bloomBrightMat, bloomDownMat, bloomUpMat };
}

export function createFinalGradeMaterial(
  initialInputTex: THREE.Texture,
  initialBloomTex: THREE.Texture,
  initialVelTex: THREE.Texture,
  rtW: number,
  rtH: number,
  enableBloom: boolean,
  aspect: number,
  rainGlassMax: number,
  motionScale = 1.0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      tInput: { value: initialInputTex },
      tBloom: { value: initialBloomTex },
      tVelocity: { value: initialVelTex },
      uTexelSize: {
        value: new THREE.Vector2(1 / Math.max(1, rtW), 1 / Math.max(1, rtH)),
      },
      uVignette: { value: 0 },
      uGrainSeed: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: aspect },
      uRainGlassStrength: { value: rainGlassMax },
      uBloomStrength: { value: enableBloom ? 0.13 : 0.0 },
      uNavHoverUv: { value: new THREE.Vector2(0.5, 0.95) },
      uNavHoverStrength: { value: 0 },
      uMotionScale: { value: motionScale },
      uRipples: {
        value: [
          new THREE.Vector4(0.5, 0.5, -100, 0),
          new THREE.Vector4(0.5, 0.5, -100, 0),
          new THREE.Vector4(0.5, 0.5, -100, 0),
          new THREE.Vector4(0.5, 0.5, -100, 0),
        ],
      },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tInput;
      uniform sampler2D tBloom;
      uniform sampler2D tVelocity;
      uniform vec2 uTexelSize;
      uniform float uVignette;
      uniform float uGrainSeed;
      uniform float uTime;
      uniform float uAspect;
      uniform float uRainGlassStrength;
      uniform float uBloomStrength;
      uniform vec2 uNavHoverUv;
      uniform float uNavHoverStrength;
      uniform float uMotionScale;
      uniform vec4 uRipples[4];
      varying vec2 vUv;

      vec3 hash32(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yxz + 33.33);
        return fract((p3.xxy + p3.yzz) * p3.zyx);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash32(i).x;
        float b = hash32(i + vec2(1.0, 0.0)).x;
        float c = hash32(i + vec2(0.0, 1.0)).x;
        float d = hash32(i + vec2(1.0, 1.0)).x;
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      // Static realistic micro/small droplet layer with subtle organic irregularity
      vec3 staticWindowBeads(vec2 uvAspect, float gridScale, float occupancy, float radMin, float radMax, float seedShift) {
        vec2 st = uvAspect * gridScale;
        vec2 id = floor(st);
        vec2 gv = fract(st) - 0.5;
        vec3 n = hash32(id + seedShift);
        if (n.z > occupancy) return vec3(0.0);

        vec2 pos = (n.xy - 0.5) * 0.56;
        vec2 dVec = gv - pos;
        dVec.y *= mix(0.88, 1.06, step(0.0, dVec.y));
        float ang = atan(dVec.y, dVec.x);
        float irreg = 1.0 + 0.14 * sin(ang * 2.0 + n.x * 9.0) + 0.08 * cos(ang * 3.0 - n.y * 11.0);
        float rad = mix(radMin, radMax, fract(n.x * 7.3 + n.y * 3.1)) * irreg;
        float dist = length(dVec);
        float mask = 1.0 - smoothstep(rad * 0.78, rad, dist);
        if (mask <= 0.001) return vec3(0.0);

        vec2 nrm = (dVec / max(rad, 0.001)) * mask;
        return vec3(nrm, mask);
      }

      // Sparse medium/rare droplet layer: mostly clinging, a few slowly creeping downward
      vec3 sparseWindowDrops(vec2 uvAspect, float gridScale, float occupancy, float radMin, float radMax, float t, float seedShift) {
        vec2 st = uvAspect * gridScale;
        vec2 id = floor(st);
        vec2 gv = fract(st) - 0.5;
        vec3 n = hash32(id + seedShift);
        if (n.z > occupancy) return vec3(0.0);

        float isSliding = step(0.55, fract(n.z * 19.7));
        float speed = (0.045 + 0.055 * n.x) * isSliding;
        float phase = t * speed + n.y * 8.0;
        float slideY = fract(phase * 0.16);
        float y = isSliding > 0.5
          ? (0.36 - slideY * 0.72)
          : (n.y - 0.5) * 0.54;
        float wiggle = isSliding > 0.5
          ? sin(uvAspect.y * 22.0 + n.x * 15.0) * 0.045
          : 0.0;
        float x = (n.x - 0.5) * 0.54 + wiggle;

        vec2 dVec = gv - vec2(x, y);
        dVec.y *= mix(0.76, 1.08, step(0.0, dVec.y));
        float ang = atan(dVec.y, dVec.x);
        float irreg = 1.0 + 0.11 * sin(ang * 2.0 + n.y * 7.0);
        float rad = mix(radMin, radMax, fract(n.y * 11.3)) * irreg;

        vec2 mergeVec = gv - vec2(x + 0.02 * (n.x - 0.5), y - rad * 1.45);
        float mergeRad = rad * 0.42;
        float mergeMask = isSliding * smoothstep(0.35, 0.85, sin(phase * 3.14159)) * (1.0 - smoothstep(mergeRad * 0.7, mergeRad, length(mergeVec)));

        float dist = length(dVec);
        float mask = 1.0 - smoothstep(rad * 0.78, rad, dist);
        float totalMask = clamp(mask + mergeMask * 0.7, 0.0, 1.0);
        if (totalMask <= 0.001) return vec3(0.0);

        vec2 nrm = (dVec / max(rad, 0.001)) * mask + (mergeVec / max(mergeRad, 0.001)) * mergeMask * 0.65;
        return vec3(nrm, totalMask);
      }

      vec3 filmicNeutral(vec3 x) {
        float lum = max(dot(x, vec3(0.299, 0.587, 0.114)), 0.0001);
        float mapped = (lum * (2.35 * lum + 0.04)) / (lum * (2.35 * lum + 0.45) + 0.055);
        vec3 scaled = x * (mapped / lum);
        return mix(x, scaled, 0.56);
      }

      void main() {
        vec2 vel = texture2D(tVelocity, vUv).xy;
        float vLen = length(vel);
        vec2 uvFluid = clamp(vUv - (vLen > 0.0001 ? (vel / vLen) : vec2(0.0)) * min(vLen, 1.0) * 0.02, 0.0, 1.0);
        float highlight = min(vLen, 1.0) * 0.032;

        // =========================================================================
        // PHYSICAL WATER RIPPLES & SUBTLE HOVER SURFACE DISTURBANCE
        // Concentric damped capillary wave trains, subtle refraction & cosmic tints
        // =========================================================================
        vec2 rippleDisp = vec2(0.0);
        float rippleSpec = 0.0;
        vec3 rippleLightCol = vec3(0.0);

        vec3 paleChampagne = vec3(0.95, 0.90, 0.77);
        vec3 paleLavender  = vec3(0.76, 0.71, 0.92);
        vec3 icyBlue       = vec3(0.68, 0.85, 0.98);
        vec3 softSage      = vec3(0.62, 0.76, 0.70);

        // Subtle calm surface disturbance when hovering navigation / interactive links
        if (uNavHoverStrength > 0.002 && uMotionScale > 0.2) {
          vec2 hDelta = vec2((vUv.x - uNavHoverUv.x) * uAspect, vUv.y - uNavHoverUv.y);
          float hDist = length(hDelta);
          if (hDist < 0.24) {
            float org = valueNoise(hDelta * 18.0 + uTime * 0.45);
            float hEnv = exp(-(hDist * hDist) / 0.0042) * uNavHoverStrength;
            float hWave = sin(hDist * 48.0 - uTime * 2.8 + org * 2.1);
            vec2 hDir = hDist > 0.0005 ? hDelta / hDist : vec2(0.0);
            rippleDisp += hDir * (hWave * 0.0018 * hEnv);
            float hCrest = max(0.0, hWave) * hEnv * 0.024;
            vec3 hCol = mix(paleChampagne, icyBlue, 0.45 + 0.35 * sin(hDist * 20.0));
            rippleSpec += hCrest;
            rippleLightCol += hCol * hCrest;
          }
        }

        // Expanding concentric water droplet ripples on click / keyboard focus-trigger
        if (uMotionScale > 0.2) {
          for (int i = 0; i < 4; i++) {
            vec4 rp = uRipples[i];
            float age = uTime - rp.z;
            if (age > 0.0 && age < 1.55 && rp.w > 0.01) {
              vec2 delta = vec2((vUv.x - rp.x) * uAspect, vUv.y - rp.y);
              float dist = length(delta);
              if (dist < 0.46) {
                float orgWarp = (valueNoise(delta * 26.0 + age * 1.4) - 0.5) * 0.0038;
                float r = dist + orgWarp;

                // Natural capillary-gravity wave speed deceleration
                float front = 0.26 * pow(age, 0.82) + 0.03 * age;
                float bandW = 0.014 + age * 0.018;

                // Primary expanding ring + 2 trailing sub-ripples
                float env1 = exp(-pow((r - front) / bandW, 2.0));
                float env2 = exp(-pow((r - front * 0.72) / (bandW * 0.92), 2.0)) * 0.62;
                float env3 = exp(-pow((r - front * 0.46) / (bandW * 0.85), 2.0)) * 0.32;

                float phase1 = (r - front) * 115.0 - age * 4.5;
                float phase2 = (r - front * 0.72) * 145.0 - age * 5.2;
                float phase3 = (r - front * 0.46) * 170.0 - age * 5.8;

                float waveHeight = env1 * sin(phase1) + env2 * sin(phase2) + env3 * sin(phase3);
                float slope = env1 * cos(phase1) + env2 * cos(phase2) * 0.85 + env3 * cos(phase3) * 0.65;

                // Natural energy attenuation over time and radial distance
                float energy = exp(-age * 2.15) * smoothstep(0.0, 0.035, age) * exp(-dist * 7.2) * rp.w;
                vec2 rDir = dist > 0.0005 ? delta / dist : vec2(0.0);

                rippleDisp += rDir * (slope * 0.0145 * energy);

                // Grazing angle specular catchlight + multi-tone cosmic water reflection
                float crest = max(0.0, waveHeight * 0.55 + slope * 0.45) * energy;
                float angle = atan(delta.y, delta.x);
                float reflPhase = fract(angle * 0.15915 + age * 0.28 + r * 2.2);
                vec3 crestTint = reflPhase < 0.33
                  ? mix(paleChampagne, icyBlue, reflPhase / 0.33)
                  : reflPhase < 0.66
                    ? mix(icyBlue, paleLavender, (reflPhase - 0.33) / 0.33)
                    : mix(paleLavender, mix(softSage, paleChampagne, 0.5), (reflPhase - 0.66) / 0.34);

                rippleSpec += crest * 0.115;
                rippleLightCol += crestTint * (crest * 0.115);
              }
            }
          }
        }

        // Realistic rain on glass (natural clinging & creeping beads)
        vec2 glassNormal = vec2(0.0);
        float glassMask = 0.0;
        if (uRainGlassStrength > 0.01) {
          vec2 uvA = vec2((uvFluid.x - 0.5) * uAspect, uvFluid.y - 0.5);
          vec3 dTiny  = staticWindowBeads(uvA, 58.0, 0.38, 0.052, 0.102, 3.1);
          vec3 dSmall = staticWindowBeads(uvA + vec2(0.17, 0.41), 30.0, 0.24, 0.058, 0.108, 19.7);
          vec3 dMed   = sparseWindowDrops(uvA + vec2(0.43, 0.13), 16.0, 0.14, 0.050, 0.090, uTime, 41.3);
          vec3 dRare  = sparseWindowDrops(uvA + vec2(0.79, 0.61), 9.5, 0.068, 0.050, 0.084, uTime * 0.85, 83.9);

          glassNormal = (dTiny.xy * 0.44 + dSmall.xy * 0.68 + dMed.xy * 0.94 + dRare.xy * 1.12) * uRainGlassStrength;
          glassMask = clamp((dTiny.z * 0.38 + dSmall.z * 0.58 + dMed.z * 0.80 + dRare.z * 0.96) * uRainGlassStrength, 0.0, 1.0);
        }

        // Combined physical optical bending (water drops + concentric click ripples)
        vec2 uvRefract = clamp(uvFluid - glassNormal * 0.011 + rippleDisp, 0.0, 1.0);

        // 5-tap radial chromatic aberration + subtle wave-crest dispersion
        vec2 d = uvRefract - 0.5;
        float r2 = dot(d, d);
        vec2 waveDisp = rippleDisp * 0.22;
        vec3 caCol = vec3(0.0);
        vec3 caNorm = vec3(0.0);
        for (int k = 0; k < 5; k++) {
          float t = float(k) / 4.0;
          vec2 uvTap = clamp(0.5 + d * (1.0 + (-0.032 * 1.46) * r2 * t) + waveDisp * (t - 0.5), 0.0, 1.0);
          vec3 w = vec3(1.0 - t, max(1.0 - abs(t - 0.5) * 2.0, 0.0), t);
          caCol += texture2D(tInput, uvTap).rgb * w;
          caNorm += w;
        }
        vec3 centerCol = caCol / max(caNorm, vec3(0.0001));

        // Micro-sharpening unsharp mask
        vec3 nU = texture2D(tInput, clamp(uvRefract + vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 nD = texture2D(tInput, clamp(uvRefract - vec2(0.0, uTexelSize.y), 0.0, 1.0)).rgb;
        vec3 nR = texture2D(tInput, clamp(uvRefract + vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 nL = texture2D(tInput, clamp(uvRefract - vec2(uTexelSize.x, 0.0), 0.0, 1.0)).rgb;
        vec3 blurAvg = (nU + nD + nR + nL) * 0.25;
        vec3 detail = clamp(centerCol - blurAvg, vec3(-0.07), vec3(0.07));
        vec3 col = max(centerCol + detail * 0.24, vec3(0.0));

        if (uBloomStrength > 0.001) {
          vec3 bloom = texture2D(tBloom, uvRefract).rgb;
          col += bloom * uBloomStrength;
        }

        // Physical water drop optics
        if (glassMask > 0.005) {
          vec3 dropN = normalize(vec3(glassNormal, 0.55));
          float nLen = clamp(length(glassNormal), 0.0, 1.0);
          float spec = pow(max(dot(dropN, normalize(vec3(0.42, 0.62, 0.66))), 0.0), 36.0);
          float rimDarken = smoothstep(0.52, 0.96, nLen) * 0.22 * glassMask;
          col *= (1.0 - rimDarken);
          vec3 catchlightCol = vec3(0.74, 0.86, 1.0);
          col += catchlightCol * spec * 0.14 * glassMask;
        }

        // Delicate specular water-wave light glints
        col += rippleLightCol;
        col += highlight;

        // Subtle cosmic-indigo / moonlight-champagne split-tone
        float gradeLum = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
        vec3 shadowTone = col * vec3(0.94, 0.96, 1.05);
        vec3 highTone = col * vec3(1.02, 1.00, 0.97);
        col = mix(col, mix(shadowTone, highTone, smoothstep(0.22, 0.85, gradeLum)), 0.30);

        col = filmicNeutral(max(col, vec3(0.0)));
        col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

        float vigMask = smoothstep(0.86, 0.22, length(vUv - 0.5) * 1.14);
        col = mix(vec3(0.0118, 0.0196, 0.0431), col, mix(1.0, vigMask, uVignette));

        vec2 pSeed = gl_FragCoord.xy + vec2(uGrainSeed * 17.3, uGrainSeed * 31.7);
        float finN = fract(sin(dot(pSeed, vec2(12.9898, 78.233))) * 43758.5453);
        col += (finN - 0.5) * 0.017;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}
