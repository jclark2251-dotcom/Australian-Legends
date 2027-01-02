import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

type CreatureEntity = { name: string; group: THREE.Group };
type CreatureAssetEntry = {
  src: string;
  scale?: number;
  yOffset?: number;
  groundToFloor?: boolean;
  animations?: Record<string, string>;
};
type CreatureManifest = {
  version: number;
  models?: { creatures?: Record<string, CreatureAssetEntry> };
};
type CreatureAnimationState = {
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  current: string | null;
};

const loader = new GLTFLoader();
const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function configureModel(gltf: GLTF, entry: CreatureAssetEntry) {
  const model = gltf.scene;
  const scale = Number.isFinite(entry.scale) && (entry.scale ?? 0) > 0 ? entry.scale! : 1;
  model.scale.setScalar(scale);
  model.position.y = Number.isFinite(entry.yOffset) ? entry.yOffset! : 0;
  if (entry.groundToFloor) {
    const bounds = new THREE.Box3().setFromObject(model);
    if (!bounds.isEmpty() && Number.isFinite(bounds.min.y)) model.position.y -= bounds.min.y;
  }
  model.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
        material.roughness = Math.max(material.roughness ?? 0.7, 0.48);
        material.envMapIntensity = Math.min(material.envMapIntensity ?? 1, 1);
      }
    });
  });
  return model;
}

/** Upgrade only species with a valid manifest entry. Failed or absent assets leave the procedural fallback untouched. */
export async function loadCreatureAssets(entities: CreatureEntity[], isActive: () => boolean) {
  const response = await fetch('/models/manifest.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Model manifest request failed: ${response.status}`);
  const manifest = await response.json() as CreatureManifest;
  const entries = manifest.models?.creatures ?? {};
  await Promise.all(entities.map(async entity => {
    const entry = entries[entity.name];
    if (!entry?.src || !entry.src.startsWith('/models/')) return;
    try {
      const gltf = await loader.loadAsync(entry.src);
      if (!isActive()) return;
      const model = configureModel(gltf, entry);
      const fallback = entity.group.children.slice();
      fallback.forEach(child => { child.visible = false; });
      entity.group.add(model);
      entity.group.userData.assetFallback = fallback;
      entity.group.userData.assetAnimations = entry.animations ?? {};
      const mixer = new THREE.AnimationMixer(model);
      const actions: Record<string, THREE.AnimationAction> = {};
      gltf.animations.forEach(clip => {
        const key = normalise(clip.name);
        actions[key] = mixer.clipAction(clip);
      });
      const state: CreatureAnimationState = { mixer, actions, current: null };
      entity.group.userData.assetAnimation = state;
      const idleName = Object.keys(actions).find(name => name.includes('idle') || name.includes('rest'));
      const configuredIdle = entry.animations?.idle ? normalise(entry.animations.idle) : '';
      const idle = actions[configuredIdle] ?? (idleName ? actions[idleName] : undefined) ?? Object.values(actions)[0];
      if (idle) {
        idle.reset().fadeIn(0.2).play();
        state.current = Object.keys(actions).find(key => actions[key] === idle) ?? null;
      }
    } catch (error) {
      console.warn(`Unable to load ${entity.name} GLB; keeping procedural model.`, error);
    }
  }));
}

/** Drive imported animation clips when available; procedural motion remains active as a fallback. */
export function updateCreatureAssetAnimation(group: THREE.Group, moving: boolean, delta: number) {
  const state = group.userData.assetAnimation as CreatureAnimationState | undefined;
  if (!state) return;
  const keys = Object.keys(state.actions);
  const configured = group.userData.assetAnimations as Record<string, string> | undefined;
  const preferred = moving
    ? (configured?.run ? normalise(configured.run) : '')
    : (configured?.idle ? normalise(configured.idle) : '');
  const desired = state.actions[preferred]
    ? preferred
    : moving
      ? keys.find(key => key.includes('run')) ?? keys.find(key => key.includes('walk'))
      : keys.find(key => key.includes('idle') || key.includes('rest')) ?? keys.find(key => key.includes('stand'));
  if (desired && desired !== state.current) {
    const next = state.actions[desired];
    const previous = state.current ? state.actions[state.current] : undefined;
    next.reset().fadeIn(0.22).play();
    previous?.fadeOut(0.22);
    state.current = desired;
  }
  state.mixer.update(Math.min(delta, 0.05));
}
