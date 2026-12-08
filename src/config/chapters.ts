import type { ChapterConfig, InstanceTuple } from '../types/migration';

export const CHAPTER_CONFIGS: readonly ChapterConfig[] = [
  {
    id: 'hero',
    navKey: 'hero',
    cameraZOffset: 14,
    brownian: false,
    vignette: 0.18,
    initZTranslate: 2.0,
    focalLength: 74,
    camPath: [
      [0, -8.5, 4.0],
      [0.35, -7.8, 2.2],
      [0.6, -7.0, 0.4],
    ],
    tgtPath: [
      [0.4, -4.9, -16.0],
      [0.6, -4.3, -18.0],
      [0.75, -3.7, -20.0],
    ],
  },
  {
    id: 'projects',
    navKey: 'projects',
    cameraZOffset: 9.5,
    brownian: false,
    vignette: 0.28,
    initZTranslate: 0,
    focalLength: 68,
    // Keep Moon framed calmly in upper-right distance while project cards take center focus
    camPath: [
      [-1.8, -5.2, -23.5],
      [-1.1, -4.9, -22.8],
      [-0.4, -5.1, -22.2],
    ],
    tgtPath: [
      [-1.2, -5.3, -17.8],
      [-0.95, -5.2, -17.8],
      [-0.75, -5.35, -17.8],
    ],
  },
  {
    id: 'about',
    navKey: 'about',
    cameraZOffset: 38,
    brownian: true,
    vignette: 0.34,
    initZTranslate: 0,
    focalLength: 76,
    camPath: [
      [-1.2, 13.5, -24.0],
      [0.8, 9.2, -21.5],
      [2.2, 6.4, -18.5],
    ],
    tgtPath: [
      [0.0, 5.2, 18.0],
      [0.6, 3.6, 22.0],
      [1.2, 2.2, 26.0],
    ],
  },
  {
    id: 'contact',
    navKey: 'contact',
    cameraZOffset: 10,
    brownian: true,
    vignette: 0.42,
    initZTranslate: 0,
    focalLength: 76,
    camPath: [
      [0.0, -6.2, 4.8],
      [0.8, -6.0, 3.2],
      [1.6, -5.85, 2.0],
    ],
    tgtPath: [
      [0.0, -5.1, -12.0],
      [-0.2, -4.9, -13.5],
      [-0.35, -4.7, -15.0],
    ],
  },
];

// Restraint: only 3 high-altitude distant snowy owls as subtle signature silhouette in Contact horizon
export const OWL_INSTANCES: readonly InstanceTuple[] = [
  [-2.6, -3.4, -10.8, 0, -0.866, 0, 0.5, 0.088],
  [2.9, -2.9, -12.6, 0, -0.866, 0, 0.5, 0.082],
  [-0.5, -2.5, -15.2, 0, -0.866, 0, 0.5, 0.076],
];

// Restraint: 5 sparse distant snow geese gliding calmly above the horizon
export const GOOSE_S4_INSTANCES: readonly InstanceTuple[] = [
  [-4.4, -3.2, -11.4, 0, 0.5, 0, 0.866, 1.35],
  [-3.2, -2.95, -12.1, 0, 0.5, 0, 0.866, 1.28],
  [3.6, -3.5, -13.0, 0, 0.5, 0, 0.866, 1.32],
  [4.8, -3.15, -13.8, 0, 0.5, 0, 0.866, 1.24],
  [0.9, -2.6, -15.6, 0, 0.5, 0, 0.866, 1.18],
];

export const BUNTING_INSTANCES: readonly InstanceTuple[] = [];
