import type * as THREE from 'three';

export type NavTarget = 'hero' | 'projects' | 'about' | 'contact';

export type DeviceTier = 'desktop' | 'tablet' | 'phone';

export interface PerformanceProfile {
  tier: DeviceTier;
  isTouch: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  maxDpr: number;
  msaaSamples: number;
  enableBloom: boolean;
  enableFluid: boolean;
  birdMultiplier: number;
  particleMultiplier: number;
}

export interface ChapterConfig {
  id: NavTarget;
  navKey: NavTarget;
  brownian: boolean;
  vignette: number;
  cameraZOffset: number;
  initZTranslate: number;
  focalLength: number;
  camPath: ReadonlyArray<readonly [number, number, number]>;
  tgtPath: ReadonlyArray<readonly [number, number, number]>;
}

export type InstanceTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];

export interface LoadedBirdAsset {
  geometry: THREE.BufferGeometry;
  map: THREE.Texture | null;
}

export interface LoadedAssets {
  skyTex: THREE.Texture;
  moonTex: THREE.Texture;
  dawnTex: THREE.Texture;
  crystalTex: THREE.Texture;
  gooseVortexModel: LoadedBirdAsset;
  gooseLowModel: LoadedBirdAsset;
  buntingModel: LoadedBirdAsset;
  owlModel: LoadedBirdAsset;
}

export interface EngineCallbacks {
  onLoadProgress: (percent: number) => void;
  onLoadComplete: () => void;
  onActiveSectionChange: (sectionIndex: number) => void;
  onScrollVelocity: (absVelocity: number) => void;
  onWebGLError: (reason: string) => void;
}
