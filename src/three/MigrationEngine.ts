import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CHAPTER_CONFIGS } from '../config/chapters';
import type {
  ChapterConfig,
  EngineCallbacks,
  LoadedAssets,
  PerformanceProfile,
} from '../types/migration';
import { buildPerformanceProfile } from '../utils/device';
import { loadAllAssets } from './assets';
import { buildCreatureScene } from './scenes/buildCreatureScene';
import { buildFrozenDawnScene } from './scenes/buildFrozenDawnScene';
import {
  buildLunarJourneyScene,
  type LunarJourneyController,
} from './scenes/buildLunarJourneyScene';
import type { FlapUniforms, SoftParticleUniforms } from './shaders/common';
import {
  createBloomMaterials,
  createCircleRevealMaterial,
  createFinalGradeMaterial,
  createFluidMaterials,
  createTiltedWipeMaterial,
} from './shaders/transitions';

gsap.registerPlugin(ScrollTrigger);

function createRT(
  w: number,
  h: number,
  samples = 0
): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
    stencilBuffer: false,
    samples,
  });
}

function createFluidRT(w: number, h: number): THREE.WebGLRenderTarget {
  return new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

interface SectionState {
  cfg: ChapterConfig;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  camCurve: THREE.CatmullRomCurve3;
  tgtCurve: THREE.CatmullRomCurve3;
  driver: gsap.core.Timeline;
  state: {
    scrollPosition: number;
    prevScrollPosition: number;
    cameraZTranslate: number;
  };
}

export interface EngineDomRefs {
  canvas: HTMLCanvasElement;
  hairlineProgress: HTMLElement | null;
  sections: [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
}

export class MigrationEngine {
  private readonly refs: EngineDomRefs;
  private readonly callbacks: EngineCallbacks;
  private readonly profile: PerformanceProfile;
  private readonly abortController = new AbortController();

  private renderer: THREE.WebGLRenderer | null = null;
  private lunarCtrl: LunarJourneyController | null = null;
  private rafId = 0;
  private timerId = 0;
  private disposed = false;
  private contextLost = false;
  private activeSectionIdx = 0;
  private loaderProg = { value: 0 };

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly timelines: gsap.core.Animation[] = [];
  private readonly scenes: THREE.Scene[] = [];
  private cleanupListeners: (() => void) | null = null;

  private readonly navOpticalTarget = {
    hoverX: 0.5,
    hoverY: 0.95,
    hoverStrength: 0,
  };
  private readonly navOpticalCurrent = {
    hoverX: 0.5,
    hoverY: 0.95,
    hoverStrength: 0,
  };
  private readonly pendingRipples: Array<{ u: number; v: number; strength: number }> = [];
  private rippleCursor = 0;

  constructor(refs: EngineDomRefs, callbacks: EngineCallbacks) {
    this.refs = refs;
    this.callbacks = callbacks;
    this.profile = buildPerformanceProfile();
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.lowPower =
        this.profile.isSoftwareGl || this.profile.reducedMotion ? 'true' : 'false';
    }
  }

  public setProjectMood(hex: string): void {
    this.lunarCtrl?.setMoodAccent(hex);
  }

  public triggerWaterRipple(clientX: number, clientY: number, strength = 1.0): void {
    if (this.disposed || this.profile.reducedMotion) return;
    const vw = Math.max(window.innerWidth, 1);
    const vh = Math.max(window.innerHeight, 1);
    const u = THREE.MathUtils.clamp(clientX / vw, 0, 1);
    const v = THREE.MathUtils.clamp(1 - clientY / vh, 0, 1);
    this.pendingRipples.push({
      u,
      v,
      strength: THREE.MathUtils.clamp(strength, 0.25, 1.25),
    });
  }

  public setNavOpticalState(
    next: Partial<{
      hoverX: number;
      hoverY: number;
      hoverStrength: number;
    }>
  ): void {
    if (typeof next.hoverX === 'number' && Number.isFinite(next.hoverX)) {
      this.navOpticalTarget.hoverX = THREE.MathUtils.clamp(next.hoverX, 0, 1);
    }
    if (typeof next.hoverY === 'number' && Number.isFinite(next.hoverY)) {
      this.navOpticalTarget.hoverY = THREE.MathUtils.clamp(next.hoverY, 0, 1);
    }
    if (
      typeof next.hoverStrength === 'number' &&
      Number.isFinite(next.hoverStrength)
    ) {
      this.navOpticalTarget.hoverStrength = THREE.MathUtils.clamp(
        next.hoverStrength,
        0,
        1
      );
    }
  }

  public async start(): Promise<void> {
    const { canvas } = this.refs;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let aspect = width / Math.max(height, 1);
    let dpr = this.profile.maxDpr;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      this.callbacks.onWebGLError(
        'WebGL rendering context could not be initialized on this device.'
      );
      return;
    }

    this.renderer = renderer;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    const handleContextRestored = () => {
      this.contextLost = false;
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 16);
    const msaaSamples = renderer.capabilities.isWebGL2
      ? this.profile.msaaSamples
      : 0;

    const rtSceneA = createRT(
      Math.max(1, Math.round(width * dpr)),
      Math.max(1, Math.round(height * dpr)),
      msaaSamples
    );
    const rtSceneB = createRT(
      Math.max(1, Math.round(width * dpr)),
      Math.max(1, Math.round(height * dpr)),
      msaaSamples
    );
    const rtComposite = createRT(
      Math.max(1, Math.round(width * dpr)),
      Math.max(1, Math.round(height * dpr)),
      0
    );
    this.disposables.push(rtSceneA, rtSceneB, rtComposite);

    let assets: LoadedAssets;
    try {
      assets = await loadAllAssets(
        maxAniso,
        (targetPct) => {
          if (this.disposed) return;
          gsap.to(this.loaderProg, {
            value: targetPct,
            duration: 0.3,
            ease: 'power2.out',
            onUpdate: () => this.callbacks.onLoadProgress(this.loaderProg.value),
          });
        },
        this.abortController.signal
      );
    } catch {
      this.callbacks.onWebGLError('Required 3D scene assets could not be loaded.');
      return;
    }

    if (this.disposed) {
      assets.skyTex.dispose();
      assets.moonTex.dispose();
      assets.dawnTex.dispose();
      assets.crystalTex.dispose();
      assets.gooseVortexModel.geometry.dispose();
      assets.gooseLowModel.geometry.dispose();
      assets.buntingModel.geometry.dispose();
      assets.owlModel.geometry.dispose();
      return;
    }

    this.disposables.push(
      assets.skyTex,
      assets.moonTex,
      assets.dawnTex,
      assets.crystalTex,
      assets.gooseVortexModel.geometry,
      assets.gooseLowModel.geometry,
      assets.buntingModel.geometry,
      assets.owlModel.geometry
    );
    if (assets.gooseVortexModel.map) this.disposables.push(assets.gooseVortexModel.map);
    if (assets.gooseLowModel.map) this.disposables.push(assets.gooseLowModel.map);
    if (assets.buntingModel.map) this.disposables.push(assets.buntingModel.map);
    if (assets.owlModel.map) this.disposables.push(assets.owlModel.map);

    const flapUniformsList: FlapUniforms[] = [];
    const particleUniformsList: SoftParticleUniforms[] = [];

    const lunarCtrl = buildLunarJourneyScene(
      assets,
      this.profile,
      dpr,
      height
    );
    this.lunarCtrl = lunarCtrl;
    this.disposables.push(lunarCtrl);

    const dawnCtrl = buildFrozenDawnScene(
      assets,
      this.profile,
      dpr,
      height,
      flapUniformsList,
      particleUniformsList
    );
    const creatureCtrl = buildCreatureScene(
      assets,
      this.profile,
      dpr,
      height,
      flapUniformsList,
      particleUniformsList
    );
    this.disposables.push(dawnCtrl, creatureCtrl);

    this.scenes.push(lunarCtrl.scene, dawnCtrl.scene, creatureCtrl.scene);

    // Unified continuous camera journey across Hero -> Projects (one single world!)
    const lunarCamera = new THREE.PerspectiveCamera(46, aspect, 0.1, 3000);
    const journeyState = {
      u: 0,
      prevU: 0,
      introZ: this.profile.reducedMotion ? 0 : 1.6,
    };

    const journeyTl = gsap.timeline({
      paused: true,
      scrollTrigger: {
        trigger: this.refs.sections[0],
        start: 'top top',
        endTrigger: this.refs.sections[1],
        end: 'bottom center',
        scrub: this.profile.reducedMotion ? 0.15 : 1.15,
      },
    });
    journeyTl.to(journeyState, { u: 1, ease: 'none', duration: 1 }, 0);
    this.timelines.push(journeyTl);

    // Accurate nav highlight split between Hero (0) and Projects (1) while sharing lunarCtrl
    const projectsNavTrigger = ScrollTrigger.create({
      trigger: this.refs.sections[1],
      start: 'top 54%',
      end: 'max',
    });

    // Independent chapter states for About (index 2) & Contact (index 3)
    const aboutDawnState: SectionState = (() => {
      const cfg = CHAPTER_CONFIGS[2];
      const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 3000);
      const camCurve = new THREE.CatmullRomCurve3(
        cfg.camPath.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'centripetal'
      );
      const tgtCurve = new THREE.CatmullRomCurve3(
        cfg.tgtPath.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'centripetal'
      );
      const state = {
        scrollPosition: 0,
        prevScrollPosition: 0,
        cameraZTranslate: cfg.initZTranslate,
      };
      const driver = gsap.timeline({
        paused: true,
        scrollTrigger: {
          trigger: this.refs.sections[2],
          start: 'top center',
          end: 'bottom center',
          scrub: this.profile.reducedMotion ? 0.15 : 1.15,
        },
      });
      driver.to(state, { scrollPosition: 1, ease: 'none', duration: 1 }, 0);
      this.timelines.push(driver);
      return { cfg, scene: dawnCtrl.scene, camera, camCurve, tgtCurve, driver, state };
    })();

    const contactCreatureState: SectionState = (() => {
      const cfg = CHAPTER_CONFIGS[3];
      const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 3000);
      const camCurve = new THREE.CatmullRomCurve3(
        cfg.camPath.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'centripetal'
      );
      const tgtCurve = new THREE.CatmullRomCurve3(
        cfg.tgtPath.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'centripetal'
      );
      const state = {
        scrollPosition: 0,
        prevScrollPosition: 0,
        cameraZTranslate: cfg.initZTranslate,
      };
      const driver = gsap.timeline({
        paused: true,
        scrollTrigger: {
          trigger: this.refs.sections[3],
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: this.profile.reducedMotion ? 0.15 : 1.15,
        },
      });
      driver.to(state, { scrollPosition: 1, ease: 'none', duration: 1 }, 0);
      this.timelines.push(driver);
      return { cfg, scene: creatureCtrl.scene, camera, camCurve, tgtCurve, driver, state };
    })();

    const pointer = new THREE.Vector2(0, 0);
    const smooth0 = new THREE.Vector2(0, 0);
    const smooth1 = new THREE.Vector2(0, 0);
    const _targetVec = new THREE.Vector3();
    const _euler = new THREE.Euler();
    const _q1 = new THREE.Quaternion();
    const _q2 = new THREE.Quaternion();
    let smoothScrollVel = 0;

    const updateSectionCamera = (sec: SectionState, elapsed: number) => {
      const { cfg, camera, camCurve, tgtCurve, state } = sec;
      const fovBreath = this.profile.reducedMotion
        ? 0
        : Math.min(Math.abs(smoothScrollVel) * 0.0014, 1.1);
      camera.fov =
        (2 * Math.atan(50 / Math.max(aspect, 1) / cfg.focalLength) * 180) / Math.PI +
        fovBreath;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const pU = THREE.MathUtils.clamp(state.scrollPosition, 0, 1);
      camera.position.copy(camCurve.getPointAt(pU));
      _targetVec.copy(tgtCurve.getPointAt(pU));
      camera.lookAt(_targetVec);

      camera.translateZ(state.cameraZTranslate);

      if (!this.profile.isTouch && !this.profile.reducedMotion) {
        if (cfg.brownian) {
          const t = elapsed * 0.65;
          const bx = Math.sin(t * 0.27) * 0.05;
          const by = Math.sin(t * 0.31 + 1.8) * 0.05;
          camera.translateX(bx);
          camera.translateY(by);
        }

        camera.translateZ(-cfg.cameraZOffset);
        _euler.set(smooth0.y * 0.02, -smooth0.x * 0.02, 0);
        _q1.setFromEuler(_euler);
        camera.quaternion.multiply(_q1);
        _euler.set(0, 0, (smooth0.x - smooth1.x) * -0.04);
        _q2.setFromEuler(_euler);
        camera.quaternion.multiply(_q2);
        camera.translateZ(cfg.cameraZOffset);
      }
    };

    const quadScene = new THREE.Scene();
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMatFallback = new THREE.MeshBasicMaterial();
    const quadMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(
      quadGeo,
      quadMatFallback
    );
    quadScene.add(quadMesh);
    this.disposables.push(quadGeo, quadMatFallback);

    const trans23Mat = createTiltedWipeMaterial(
      rtSceneA.texture,
      rtSceneB.texture
    );
    const trans34Mat = createCircleRevealMaterial(
      rtSceneA.texture,
      rtSceneB.texture,
      aspect
    );
    this.disposables.push(trans23Mat, trans34Mat);

    // Deterministic boundary transitions into About (index 2) and Contact (index 3)
    const makeBoundaryTransition = (
      mat: THREE.ShaderMaterial,
      targetSectionEl: HTMLElement,
      startMark = 'top 92%',
      endMark = 'top 32%'
    ) => {
      const tl = gsap.timeline({
        paused: true,
        scrollTrigger: {
          trigger: targetSectionEl,
          start: startMark,
          end: endMark,
          scrub: this.profile.reducedMotion ? 0.15 : 1.05,
        },
      });
      tl.to(mat.uniforms.uProgress, { value: 1, ease: 'none', duration: 1 }, 0);
      this.timelines.push(tl);
      return tl;
    };

    const trans23Tl = makeBoundaryTransition(trans23Mat, this.refs.sections[2]);
    const trans34Tl = makeBoundaryTransition(trans34Mat, this.refs.sections[3]);

    const transitions = [
      { fromIdx: 1, toIdx: 2, tl: trans23Tl, mat: trans23Mat },
      { fromIdx: 2, toIdx: 3, tl: trans34Tl, mat: trans34Mat },
    ];

    const getSimSize = () => {
      const short = 256;
      if (width <= height) {
        return { w: short, h: Math.round(short * (height / Math.max(width, 1))) };
      }
      return { w: Math.round(short * (width / Math.max(height, 1))), h: short };
    };

    let simSize = getSimSize();
    const velA = createFluidRT(simSize.w, simSize.h);
    const velB = createFluidRT(simSize.w, simSize.h);
    const divRT = createFluidRT(simSize.w, simSize.h);
    const pressA = createFluidRT(simSize.w, simSize.h);
    const pressB = createFluidRT(simSize.w, simSize.h);
    this.disposables.push(velA, velB, divRT, pressA, pressB);

    let vRead = velA;
    let vWrite = velB;
    let pRead = pressA;
    let pWrite = pressB;

    const fluidMats = createFluidMaterials(simSize.w, simSize.h, aspect);
    this.disposables.push(
      fluidMats.splatMat,
      fluidMats.advectMat,
      fluidMats.divMat,
      fluidMats.pressureMat,
      fluidMats.gradSubMat
    );

    const pendingSplats: Array<{ u: number; v: number; fx: number; fy: number }> = [];

    const stepFluid = (dtSec: number) => {
      if (!this.profile.enableFluid) return;

      for (const s of pendingSplats) {
        fluidMats.splatMat.uniforms.tTarget.value = vRead.texture;
        fluidMats.splatMat.uniforms.uPoint.value.set(s.u, s.v);
        fluidMats.splatMat.uniforms.uForce.value.set(s.fx, s.fy);
        quadMesh.material = fluidMats.splatMat;
        renderer.setRenderTarget(vWrite);
        renderer.render(quadScene, quadCam);
        [vRead, vWrite] = [vWrite, vRead];
      }
      pendingSplats.length = 0;

      fluidMats.advectMat.uniforms.tVelocity.value = vRead.texture;
      fluidMats.advectMat.uniforms.uDt.value = Math.min(Math.max(dtSec, 0.0001), 0.033);
      quadMesh.material = fluidMats.advectMat;
      renderer.setRenderTarget(vWrite);
      renderer.render(quadScene, quadCam);
      [vRead, vWrite] = [vWrite, vRead];

      fluidMats.divMat.uniforms.tVelocity.value = vRead.texture;
      quadMesh.material = fluidMats.divMat;
      renderer.setRenderTarget(divRT);
      renderer.render(quadScene, quadCam);

      quadMesh.material = fluidMats.pressureMat;
      fluidMats.pressureMat.uniforms.tDivergence.value = divRT.texture;
      for (let i = 0; i < 12; i++) {
        fluidMats.pressureMat.uniforms.tPressure.value = pRead.texture;
        renderer.setRenderTarget(pWrite);
        renderer.render(quadScene, quadCam);
        [pRead, pWrite] = [pWrite, pRead];
      }

      fluidMats.gradSubMat.uniforms.tPressure.value = pRead.texture;
      fluidMats.gradSubMat.uniforms.tVelocity.value = vRead.texture;
      quadMesh.material = fluidMats.gradSubMat;
      renderer.setRenderTarget(vWrite);
      renderer.render(quadScene, quadCam);
      [vRead, vWrite] = [vWrite, vRead];
    };

    const getBloomDims = (baseW: number, baseH: number) => {
      const dims: Array<{ w: number; h: number }> = [];
      let w = Math.max(16, Math.floor(baseW * 0.5));
      let h = Math.max(16, Math.floor(baseH * 0.5));
      for (let i = 0; i < 5; i++) {
        dims.push({ w, h });
        w = Math.max(8, Math.floor(w * 0.5));
        h = Math.max(8, Math.floor(h * 0.5));
      }
      return dims;
    };

    const rtWInit = Math.max(1, Math.round(width * dpr));
    const rtHInit = Math.max(1, Math.round(height * dpr));
    let bloomDims = getBloomDims(rtWInit, rtHInit);
    const bloomDownRTs = bloomDims.map((d) => createFluidRT(d.w, d.h));
    const bloomUpRTs = bloomDims.slice(0, 4).map((d) => createFluidRT(d.w, d.h));
    this.disposables.push(...bloomDownRTs, ...bloomUpRTs);

    const bloomMats = createBloomMaterials(rtWInit, rtHInit);
    this.disposables.push(
      bloomMats.bloomBrightMat,
      bloomMats.bloomDownMat,
      bloomMats.bloomUpMat
    );

    const runBloomPass = (sourceTex: THREE.Texture): THREE.Texture => {
      if (!this.profile.enableBloom) return bloomUpRTs[0].texture;

      const curW = Math.max(1, Math.round(width * dpr));
      const curH = Math.max(1, Math.round(height * dpr));
      bloomMats.bloomBrightMat.uniforms.tDiffuse.value = sourceTex;
      bloomMats.bloomBrightMat.uniforms.uTexelSize.value.set(1 / curW, 1 / curH);
      quadMesh.material = bloomMats.bloomBrightMat;
      renderer.setRenderTarget(bloomDownRTs[0]);
      renderer.render(quadScene, quadCam);

      quadMesh.material = bloomMats.bloomDownMat;
      for (let i = 1; i < bloomDownRTs.length; i++) {
        const prevD = bloomDims[i - 1];
        bloomMats.bloomDownMat.uniforms.tDiffuse.value = bloomDownRTs[i - 1].texture;
        bloomMats.bloomDownMat.uniforms.uTexelSize.value.set(1 / prevD.w, 1 / prevD.h);
        renderer.setRenderTarget(bloomDownRTs[i]);
        renderer.render(quadScene, quadCam);
      }

      quadMesh.material = bloomMats.bloomUpMat;
      let highTex = bloomDownRTs[bloomDownRTs.length - 1].texture;
      for (let i = bloomDownRTs.length - 2; i >= 0; i--) {
        const srcD = bloomDims[i + 1];
        bloomMats.bloomUpMat.uniforms.tDiffuse.value = highTex;
        bloomMats.bloomUpMat.uniforms.tBase.value = bloomDownRTs[i].texture;
        bloomMats.bloomUpMat.uniforms.uTexelSize.value.set(1 / srcD.w, 1 / srcD.h);
        bloomMats.bloomUpMat.uniforms.uBlend.value = 0.54;
        renderer.setRenderTarget(bloomUpRTs[i]);
        renderer.render(quadScene, quadCam);
        highTex = bloomUpRTs[i].texture;
      }
      return highTex;
    };

    const maxRainGlass = this.profile.reducedMotion
      ? 0.0
      : this.profile.isSoftwareGl
        ? 0.42
        : 0.85;

    const finalMat = createFinalGradeMaterial(
      rtSceneA.texture,
      bloomUpRTs[0].texture,
      vRead.texture,
      rtWInit,
      rtHInit,
      this.profile.enableBloom,
      aspect,
      maxRainGlass,
      this.profile.reducedMotion ? 0.08 : 1.0
    );
    this.disposables.push(finalMat);

    let moonDragDown = false;
    let moonPrevX = 0;
    let moonDragVel = 0;
    let prevPtrX: number | null = null;
    let prevPtrY: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      moonDragDown = true;
      moonPrevX = e.clientX;
    };
    const onPointerUp = () => {
      moonDragDown = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(width, 1)) * 2 - 1;
      pointer.y = -(e.clientY / Math.max(height, 1)) * 2 + 1;

      if (moonDragDown) {
        const dx = e.clientX - moonPrevX;
        moonDragVel += dx * 0.00035;
        moonPrevX = e.clientX;
      }

      if (this.profile.enableFluid && prevPtrX !== null && prevPtrY !== null) {
        const dx = e.clientX - prevPtrX;
        const dy = e.clientY - prevPtrY;
        pendingSplats.push({
          u: e.clientX / Math.max(width, 1),
          v: (height - e.clientY) / Math.max(height, 1),
          fx: (dx / Math.max(width, 1)) * 440,
          fy: (-dy / Math.max(height, 1)) * 440,
        });
      }
      prevPtrX = e.clientX;
      prevPtrY = e.clientY;
    };

    const onResize = () => {
      if (this.disposed) return;
      width = window.innerWidth;
      height = window.innerHeight;
      aspect = width / Math.max(height, 1);
      dpr = this.profile.isSoftwareGl
        ? 1
        : width < 744
          ? Math.min(window.devicePixelRatio || 1, 1.5)
          : Math.min(window.devicePixelRatio || 1, 2);

      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);

      const rtW = Math.max(1, Math.round(width * dpr));
      const rtH = Math.max(1, Math.round(height * dpr));
      rtSceneA.setSize(rtW, rtH);
      rtSceneB.setSize(rtW, rtH);
      rtComposite.setSize(rtW, rtH);
      finalMat.uniforms.uTexelSize.value.set(1 / rtW, 1 / rtH);
      finalMat.uniforms.uAspect.value = aspect;

      bloomDims = getBloomDims(rtW, rtH);
      for (let i = 0; i < bloomDims.length; i++) {
        bloomDownRTs[i].setSize(bloomDims[i].w, bloomDims[i].h);
        if (i < bloomUpRTs.length) {
          bloomUpRTs[i].setSize(bloomDims[i].w, bloomDims[i].h);
        }
      }

      simSize = getSimSize();
      velA.setSize(simSize.w, simSize.h);
      velB.setSize(simSize.w, simSize.h);
      divRT.setSize(simSize.w, simSize.h);
      pressA.setSize(simSize.w, simSize.h);
      pressB.setSize(simSize.w, simSize.h);

      const ts = new THREE.Vector2(1 / simSize.w, 1 / simSize.h);
      fluidMats.advectMat.uniforms.uTexelSize.value.copy(ts);
      fluidMats.divMat.uniforms.uTexelSize.value.copy(ts);
      fluidMats.pressureMat.uniforms.uTexelSize.value.copy(ts);
      fluidMats.gradSubMat.uniforms.uTexelSize.value.copy(ts);
      fluidMats.splatMat.uniforms.uAspect.value = aspect;

      trans34Mat.uniforms.uAspect.value = aspect;

      for (const pu of particleUniformsList) {
        pu.uPixelRatio.value = dpr;
        pu.uViewportHeight.value = height;
      }
      lunarCtrl.setViewport(dpr, height);

      ScrollTrigger.refresh();
    };

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('resize', onResize);

    this.cleanupListeners = () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      projectsNavTrigger.kill();
    };

    if (!this.profile.isSoftwareGl) {
      renderer.compile(lunarCtrl.scene, lunarCamera);
      renderer.compile(aboutDawnState.scene, aboutDawnState.camera);
      renderer.compile(contactCreatureState.scene, contactCreatureState.camera);
    }

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (this.disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync
              ? gl.getSyncParameter(sync, gl.SYNC_STATUS)
              : gl.SIGNALED;
            if (status === gl.UNSIGNALED) {
              this.timerId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              this.timerId = window.setTimeout(cb, 80);
            }
          };
          this.timerId = window.setTimeout(poll, 5);
          return;
        }
      } catch {
        // Fallback below
      }
      this.timerId = window.setTimeout(cb, 80);
    };

    let lastTime: number | null = null;
    let elapsed = 0;
    let prevScrollY = window.scrollY || 0;

    const renderSceneInto = (
      secIdx: number,
      rt: THREE.WebGLRenderTarget,
      dtMs: number
    ) => {
      if (secIdx <= 1) {
        const deltaU = journeyState.u - journeyState.prevU;
        journeyState.prevU = journeyState.u;
        moonDragVel = lunarCtrl.update(
          elapsed,
          dtMs,
          journeyState.u,
          deltaU,
          lunarCamera,
          aspect,
          smooth0.x,
          smooth0.y,
          moonDragVel,
          elapsed * 0.65
        );
        if (journeyState.introZ !== 0) {
          lunarCamera.translateZ(journeyState.introZ);
        }
        renderer.setRenderTarget(rt);
        renderer.render(lunarCtrl.scene, lunarCamera);
        return;
      }

      const sec = secIdx === 2 ? aboutDawnState : contactCreatureState;
      const st = sec.state;
      st.prevScrollPosition = st.scrollPosition;
      updateSectionCamera(sec, elapsed);

      if (secIdx === 2) {
        dawnCtrl.update(elapsed, st.scrollPosition, sec.camera);
      } else {
        creatureCtrl.update(elapsed, st.scrollPosition, sec.camera);
      }

      renderer.setRenderTarget(rt);
      renderer.render(sec.scene, sec.camera);
    };

    const tick = (now?: number) => {
      if (this.disposed) return;

      if (!this.profile.isSoftwareGl) {
        this.rafId = window.requestAnimationFrame(tick);
      }

      if (this.contextLost) {
        if (this.profile.isSoftwareGl) afterDraw(tick);
        return;
      }

      const tNow = typeof now === 'number' ? now : performance.now();
      if (lastTime === null) lastTime = tNow;
      const dtMs = Math.min(Math.max(0, tNow - lastTime), 50);
      lastTime = tNow;
      const dtSec = dtMs / 1000;
      elapsed += dtSec;

      const curScrollY = window.scrollY || 0;
      const instScrollVel = (curScrollY - prevScrollY) / Math.max(dtSec, 0.008);
      prevScrollY = curScrollY;
      const velDamp = 1 - Math.exp(-6.2 * dtSec);
      smoothScrollVel = THREE.MathUtils.lerp(
        smoothScrollVel,
        instScrollVel,
        velDamp
      );
      this.callbacks.onScrollVelocity(Math.abs(smoothScrollVel));

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      if (this.refs.hairlineProgress) {
        const normProg = THREE.MathUtils.clamp(curScrollY / maxScroll, 0, 1);
        this.refs.hairlineProgress.style.transform = `scaleX(${normProg.toFixed(4)})`;
      }

      const k0 = 1 - Math.exp(-2.1 * dtSec);
      const k1 = 1 - Math.exp(-1.6 * dtSec);
      smooth0.lerp(pointer, k0);
      smooth1.lerp(pointer, k1);

      for (const fu of flapUniformsList) {
        fu.uTime.value = elapsed;
      }
      for (const pu of particleUniformsList) {
        pu.uTime.value = elapsed;
      }

      let activeTrans: (typeof transitions)[number] | null = null;
      for (const tr of transitions) {
        const p = tr.tl.progress();
        if (p > 0 && p < 1) {
          activeTrans = tr;
          break;
        }
      }

      let outputTexture = rtSceneA.texture;
      let vignette = 0.2;
      const lunarVignette = THREE.MathUtils.lerp(0.18, 0.28, journeyState.u);
      const lunarRainWeight = 1.0 - THREE.MathUtils.smoothstep(journeyState.u, 0.18, 0.52);
      let rainWeight = lunarRainWeight;

      if (activeTrans) {
        renderSceneInto(activeTrans.fromIdx, rtSceneA, dtMs);
        renderSceneInto(activeTrans.toIdx, rtSceneB, dtMs);

        activeTrans.mat.uniforms.uFrom.value = rtSceneA.texture;
        activeTrans.mat.uniforms.uTo.value = rtSceneB.texture;
        if (activeTrans.mat.uniforms.uTime) {
          activeTrans.mat.uniforms.uTime.value = elapsed;
        }
        quadMesh.material = activeTrans.mat;
        renderer.setRenderTarget(rtComposite);
        renderer.render(quadScene, quadCam);

        outputTexture = rtComposite.texture;
        const p = activeTrans.tl.progress();
        const nextSec = p >= 0.5 ? activeTrans.toIdx : activeTrans.fromIdx;
        if (nextSec !== this.activeSectionIdx) {
          this.activeSectionIdx = nextSec;
          this.callbacks.onActiveSectionChange(nextSec);
        }
        const fromVig =
          activeTrans.fromIdx <= 1
            ? lunarVignette
            : activeTrans.fromIdx === 2
              ? aboutDawnState.cfg.vignette
              : contactCreatureState.cfg.vignette;
        const toVig =
          activeTrans.toIdx === 2
            ? aboutDawnState.cfg.vignette
            : contactCreatureState.cfg.vignette;
        vignette = THREE.MathUtils.lerp(fromVig, toVig, p);
        rainWeight = activeTrans.fromIdx <= 1 ? lunarRainWeight * (1 - p) : 0;
      } else {
        let currentIdx = 0;
        if (trans34Tl.progress() >= 1) currentIdx = 3;
        else if (trans23Tl.progress() >= 1) currentIdx = 2;
        else currentIdx = projectsNavTrigger.progress > 0 ? 1 : 0;

        if (currentIdx !== this.activeSectionIdx) {
          this.activeSectionIdx = currentIdx;
          this.callbacks.onActiveSectionChange(currentIdx);
        }

        renderSceneInto(currentIdx, rtSceneA, dtMs);
        outputTexture = rtSceneA.texture;
        vignette =
          currentIdx <= 1
            ? lunarVignette
            : currentIdx === 2
              ? aboutDawnState.cfg.vignette
              : contactCreatureState.cfg.vignette;
        rainWeight = currentIdx <= 1 ? lunarRainWeight : 0;
      }

      stepFluid(dtSec);
      const bloomTex = runBloomPass(outputTexture);

      const navLerp = this.profile.reducedMotion
        ? 1.0
        : 1 - Math.exp(-9.5 * dtSec);
      this.navOpticalCurrent.hoverX = THREE.MathUtils.lerp(
        this.navOpticalCurrent.hoverX,
        this.navOpticalTarget.hoverX,
        navLerp
      );
      this.navOpticalCurrent.hoverY = THREE.MathUtils.lerp(
        this.navOpticalCurrent.hoverY,
        this.navOpticalTarget.hoverY,
        navLerp
      );
      this.navOpticalCurrent.hoverStrength = THREE.MathUtils.lerp(
        this.navOpticalCurrent.hoverStrength,
        this.navOpticalTarget.hoverStrength,
        navLerp
      );

      if (this.pendingRipples.length > 0) {
        const rippleArr = finalMat.uniforms.uRipples.value as THREE.Vector4[];
        for (const r of this.pendingRipples) {
          rippleArr[this.rippleCursor].set(r.u, r.v, elapsed, r.strength);
          this.rippleCursor = (this.rippleCursor + 1) % rippleArr.length;
          if (this.profile.enableFluid) {
            pendingSplats.push({
              u: r.u,
              v: r.v,
              fx: (Math.random() - 0.5) * 18,
              fy: 24,
            });
          }
        }
        this.pendingRipples.length = 0;
      }

      finalMat.uniforms.tInput.value = outputTexture;
      finalMat.uniforms.tBloom.value = bloomTex;
      finalMat.uniforms.tVelocity.value = vRead.texture;
      finalMat.uniforms.uVignette.value = vignette;
      finalMat.uniforms.uGrainSeed.value = (elapsed * 60) % 100;
      finalMat.uniforms.uTime.value = elapsed;
      finalMat.uniforms.uRainGlassStrength.value = maxRainGlass * rainWeight;
      (finalMat.uniforms.uNavHoverUv.value as THREE.Vector2).set(
        this.navOpticalCurrent.hoverX,
        this.navOpticalCurrent.hoverY
      );
      finalMat.uniforms.uNavHoverStrength.value =
        this.navOpticalCurrent.hoverStrength;
      quadMesh.material = finalMat;
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCam);

      if (this.profile.isSoftwareGl) {
        afterDraw(() => tick());
      }
    };

    if (this.profile.isSoftwareGl) {
      this.timerId = window.setTimeout(() => tick(), 16);
    } else {
      this.rafId = window.requestAnimationFrame(tick);
    }

    const playIntro = () => {
      if (this.disposed) return;
      gsap.to(journeyState, {
        introZ: 0,
        duration: this.profile.reducedMotion ? 0.3 : 2.1,
        ease: 'expo.out',
      });
      ScrollTrigger.refresh();
    };

    gsap.to(this.loaderProg, {
      value: 100,
      duration: this.profile.reducedMotion ? 0.2 : 0.45,
      ease: 'power2.out',
      onUpdate: () => this.callbacks.onLoadProgress(this.loaderProg.value),
      onComplete: () => {
        if (this.disposed) return;
        this.callbacks.onLoadComplete();
        playIntro();
      },
    });
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.abortController.abort();

    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.timerId) window.clearTimeout(this.timerId);

    this.cleanupListeners?.();

    for (const tl of this.timelines) {
      tl.scrollTrigger?.kill();
      tl.kill();
    }
    this.timelines.length = 0;

    for (const scene of this.scenes) {
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });
    }
    this.scenes.length = 0;

    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables.length = 0;

    this.renderer?.dispose();
    this.renderer = null;
  }
}
