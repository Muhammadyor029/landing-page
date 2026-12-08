import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { LoadedAssets, LoadedBirdAsset } from '../types/migration';

export const ASSET_URLS = {
  sky: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_095523_42e38021-e282-4bb1-9303-f7ee82c85b4a.png&w=1536&q=85',
  moon: '/assets/moon_lroc_color_2k.jpg',
  dawn: 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_095524_28275d06-1b89-4b33-b2a0-6b9ffaf2b33b.png&w=1080&q=85',
  crystal:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_095527_80891eb5-dcaa-4e09-8837-1085b8aca7af.png&w=1024&q=85',
  gooseVortex:
    'https://cdn.jsdelivr.net/gh/MahumSamar/sky-creatures-models@v1/goose-vortex.glb',
  gooseLow:
    'https://cdn.jsdelivr.net/gh/MahumSamar/sky-creatures-models@v1/goose-low.glb',
  bunting:
    'https://cdn.jsdelivr.net/gh/MahumSamar/sky-creatures-models@v1/bunting.glb',
  owl: 'https://cdn.jsdelivr.net/gh/MahumSamar/sky-creatures-models@v1/owl.glb',
} as const;

function createProceduralFallbackTexture(
  kind: 'sky' | 'moon' | 'dawn' | 'crystal',
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (kind === 'crystal') {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 256, 256);
      for (let q = 0; q < 4; q++) {
        const cx = (q % 2) * 128 + 64;
        const cy = Math.floor(q / 2) * 128 + 64;
        ctx.strokeStyle = 'rgba(238,239,242,0.85)';
        ctx.lineWidth = 2;
        for (let arm = 0; arm < 6; arm++) {
          const ang = (arm / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
          ctx.stroke();
        }
      }
    } else if (kind === 'dawn') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#2c2539');
      grad.addColorStop(0.65, '#6e525d');
      grad.addColorStop(1, '#e6b894');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    } else if (kind === 'moon') {
      ctx.fillStyle = '#a89fb6';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(42,35,62,0.35)' : 'rgba(235,228,220,0.22)';
        ctx.beginPath();
        ctx.arc((i * 73) % 256, (i * 41) % 256, 10 + (i % 24), 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
      grad.addColorStop(0, '#dcd8d4');
      grad.addColorStop(0.55, '#595560');
      grad.addColorStop(1, '#1d1b22');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createFallbackBirdGeometry(): THREE.BufferGeometry {
  // Wingtip axis is Z (-0.5..+0.5) and forward flight axis is +X so vertex flap shader works identically
  const vertices = new Float32Array([
    // Left wing
    0.16, 0.0, 0.02,
    -0.06, 0.02, -0.5,
    -0.22, 0.0, -0.02,
    // Right wing
    0.16, 0.0, -0.02,
    -0.22, 0.0, 0.02,
    -0.06, 0.02, 0.5,
    // Central body silhouette
    0.34, 0.01, 0.0,
    -0.28, -0.02, -0.05,
    -0.28, -0.02, 0.05,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.computeVertexNormals();
  return geo;
}

function prepareBirdGLB(
  gltf: GLTF,
  isOwl: boolean,
  maxAniso: number
): LoadedBirdAsset {
  gltf.scene.updateMatrixWorld(true);
  let targetMesh: THREE.Mesh | null = null;
  gltf.scene.traverse((obj) => {
    if (!targetMesh && (obj as THREE.Mesh).isMesh) {
      targetMesh = obj as THREE.Mesh;
    }
  });
  if (!targetMesh) {
    return {
      geometry: createFallbackBirdGeometry(),
      map: null,
    };
  }

  const mesh = targetMesh as THREE.Mesh;
  const geo = mesh.geometry.clone();
  const attrNames = Object.keys(geo.attributes);
  for (const name of attrNames) {
    const attr = geo.attributes[name];
    if (
      (attr as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ||
      !(attr.array instanceof Float32Array)
    ) {
      const count = attr.count;
      const itemSize = attr.itemSize;
      const arr = new Float32Array(count * itemSize);
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < itemSize; c++) {
          arr[i * itemSize + c] = attr.getComponent(i, c);
        }
      }
      geo.setAttribute(name, new THREE.BufferAttribute(arr, itemSize));
    }
  }

  geo.applyMatrix4(mesh.matrixWorld);

  if (isOwl) {
    geo.rotateX(Math.PI / 2);
    geo.rotateY(Math.PI / 2);
  }

  geo.computeBoundingBox();
  const box = geo.boundingBox;
  if (box) {
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    geo.translate(-center.x, -center.y, -center.z);
    const scale = 1 / (size.z || 1);
    geo.scale(scale, scale, scale);
  }
  geo.computeVertexNormals();

  const stdMat = Array.isArray(mesh.material)
    ? (mesh.material[0] as THREE.MeshStandardMaterial | undefined)
    : (mesh.material as THREE.MeshStandardMaterial | undefined);
  const map = stdMat && stdMat.map ? stdMat.map : null;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = maxAniso;
    map.needsUpdate = true;
  }
  return { geometry: geo, map };
}

export async function loadAllAssets(
  maxAniso: number,
  onProgress: (percent: number) => void,
  signal?: AbortSignal
): Promise<LoadedAssets> {
  const textureLoader = new THREE.TextureLoader();
  textureLoader.setCrossOrigin('anonymous');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setCrossOrigin('anonymous');
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  let loadedCount = 0;
  const totalAssets = 8;

  const markLoaded = () => {
    if (signal?.aborted) return;
    loadedCount++;
    const pct = Math.min(92, (loadedCount / totalAssets) * 92);
    onProgress(pct);
  };

  const withTimeout = <T>(
    promise: Promise<T>,
    timeoutMs: number,
    fallback: () => T
  ): Promise<T> => {
    return new Promise((resolve) => {
      let settled = false;
      const timer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          markLoaded();
          resolve(fallback());
        }
      }, timeoutMs);

      promise
        .then((res) => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timer);
            resolve(res);
          }
        })
        .catch(() => {
          if (!settled) {
            settled = true;
            window.clearTimeout(timer);
            markLoaded();
            resolve(fallback());
          }
        });
    });
  };

  const loadTex = (
    url: string,
    kind: 'sky' | 'moon' | 'dawn' | 'crystal',
    configure?: (tex: THREE.Texture) => void
  ): Promise<THREE.Texture> => {
    return withTimeout(
      new Promise<THREE.Texture>((resolve) => {
        textureLoader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = maxAniso;
            configure?.(tex);
            markLoaded();
            resolve(tex);
          },
          undefined,
          () => {
            const fb = createProceduralFallbackTexture(kind, maxAniso);
            configure?.(fb);
            markLoaded();
            resolve(fb);
          }
        );
      }),
      8500,
      () => {
        const fb = createProceduralFallbackTexture(kind, maxAniso);
        configure?.(fb);
        return fb;
      }
    );
  };

  const loadModel = (url: string, isOwl: boolean): Promise<LoadedBirdAsset> => {
    return withTimeout(
      new Promise<LoadedBirdAsset>((resolve) => {
        gltfLoader.load(
          url,
          (gltf) => {
            const prepared = prepareBirdGLB(gltf, isOwl, maxAniso);
            markLoaded();
            resolve(prepared);
          },
          undefined,
          () => {
            markLoaded();
            resolve({ geometry: createFallbackBirdGeometry(), map: null });
          }
        );
      }),
      9500,
      () => ({ geometry: createFallbackBirdGeometry(), map: null })
    );
  };

  const [
    skyTex,
    moonTex,
    dawnTex,
    crystalTex,
    gooseVortexModel,
    gooseLowModel,
    buntingModel,
    owlModel,
  ] = await Promise.all([
    loadTex(ASSET_URLS.sky, 'sky', (t) => {
      t.wrapS = THREE.MirroredRepeatWrapping;
      t.wrapT = THREE.MirroredRepeatWrapping;
    }),
    loadTex(ASSET_URLS.moon, 'moon'),
    loadTex(ASSET_URLS.dawn, 'dawn', (t) => {
      t.wrapS = THREE.MirroredRepeatWrapping;
    }),
    loadTex(ASSET_URLS.crystal, 'crystal'),
    loadModel(ASSET_URLS.gooseVortex, false),
    loadModel(ASSET_URLS.gooseLow, false),
    loadModel(ASSET_URLS.bunting, false),
    loadModel(ASSET_URLS.owl, true),
  ]);

  return {
    skyTex,
    moonTex,
    dawnTex,
    crystalTex,
    gooseVortexModel,
    gooseLowModel,
    buntingModel,
    owlModel,
  };
}
