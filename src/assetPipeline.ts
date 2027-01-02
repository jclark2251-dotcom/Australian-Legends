import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

type CreatureEntity = { name: string; group: THREE.Group };
type CreatureAssetEntry = {
  src: string;
  scale?: number;
  heightMeters?: number;
  heightVariation?: number;
  yOffset?: number;
  groundToFloor?: boolean;
  animationProfile?: 'quadruped' | 'biped' | 'static';
  animations?: Record<string, string>;
};
type CreatureManifest = {
  version: number;
  models?: { creatures?: Record<string, CreatureAssetEntry> };
};
type RigPart = {
  bone: THREE.Bone;
  base: THREE.Quaternion;
  role: 'thigh' | 'leg' | 'foot' | 'arm' | 'forearm' | 'hand' | 'tail' | 'spine' | 'head';
  side: number;
  segment: number;
};
type CreatureAnimationState = {
  mixer: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  current: string | null;
  model: THREE.Group;
  rig: RigPart[];
  elapsed: number;
  baseY: number;
  baseRotation: THREE.Euler;
  profile: 'quadruped' | 'biped' | 'static';
};

const loader = new GLTFLoader();
loader.setCrossOrigin('anonymous');
const assetCache = new Map<string, Promise<GLTF>>();

function getCdnFallback(src: string) {
  try {
    const url = new URL(src);
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.hostname !== 'raw.githubusercontent.com' || parts.length !== 7 ||
      parts[0] !== 'Pokemon-3D-api' || parts[1] !== 'assets' ||
      !/^[a-f0-9]{40}$/.test(parts[2])) return null;
    return `https://cdn.jsdelivr.net/gh/Pokemon-3D-api/assets@${parts[2]}/${parts.slice(3).join('/')}`;
  } catch { return null; }
}

async function loadCreatureGltf(src: string) {
  try {
    return await loader.loadAsync(src);
  } catch (primaryError) {
    const fallbackSrc = getCdnFallback(src);
    if (!fallbackSrc) throw primaryError;
    console.warn('Primary Pokémon model source failed; trying CDN fallback.', src, primaryError);
    try {
      return await loader.loadAsync(fallbackSrc);
    } catch (fallbackError) {
      throw new Error(`Model failed from both GitHub and CDN. GitHub: ${String(primaryError)}. CDN: ${String(fallbackError)}`);
    }
  }
}
const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

function configureModel(model: THREE.Group, entry: CreatureAssetEntry) {
  const scale = Number.isFinite(entry.scale) && (entry.scale ?? 0) > 0 ? entry.scale! : 1;
  model.scale.setScalar(scale);
  model.position.y = Number.isFinite(entry.yOffset) ? entry.yOffset! : 0;
  // Match the imported mesh's measured height to its Pokédex height.
  // GLB exporters use inconsistent unit scales, so never assume the file is in metres.
  if (Number.isFinite(entry.heightMeters) && (entry.heightMeters ?? 0) > 0) {
    const bounds = new THREE.Box3().setFromObject(model);
    const dimensions = bounds.getSize(new THREE.Vector3());
    if (!bounds.isEmpty() && Number.isFinite(dimensions.y) && dimensions.y > 0.0001) {
      const variation = THREE.MathUtils.clamp(entry.heightVariation ?? 0, 0, 0.12);
      const individualSize = 1 + (Math.random() * 2 - 1) * variation;
      model.scale.multiplyScalar((entry.heightMeters! * individualSize) / dimensions.y);
    }
  }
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

function buildRig(model: THREE.Group): RigPart[] {
  const rig: RigPart[] = [];
  model.traverse(object => {
    if (!(object instanceof THREE.Bone)) return;
    const name = normalise(object.name);
    let role: RigPart['role'] | null = null;
    if (/^(l|r)?thigh/.test(name)) role = 'thigh';
    else if (/^(l|r)?(leg|shin)/.test(name)) role = 'leg';
    else if (/^(l|r)?(foot|toe)/.test(name)) role = 'foot';
    else if (/^(l|r)?(upperarm|arm)/.test(name)) role = 'arm';
    else if (/^(l|r)?(forearm|lowerarm)/.test(name)) role = 'forearm';
    else if (/^(l|r)?(hand|finger)/.test(name)) role = 'hand';
    else if (/^tail[0-9]*/.test(name)) role = 'tail';
    else if (/^spine[0-9]*/.test(name) || name === 'waist') role = 'spine';
    else if (name.startsWith('head')) role = 'head';
    if (!role) return;
    const side = name.startsWith('l') ? 1 : name.startsWith('r') ? -1 : 0;
    const segmentMatch = name.match(/(?:tail|spine)([0-9]+)/);
    rig.push({
      bone: object as THREE.Bone,
      base: object.quaternion.clone(),
      role,
      side,
      segment: segmentMatch ? Number(segmentMatch[1]) : 1
    });
  });
  return rig;
}

function isAllowedAssetSource(src: string) {
  if (src.startsWith('/models/')) return src.toLowerCase().endsWith('.glb') && !src.includes('..');
  try {
    const url = new URL(src);
    return url.protocol === 'https:' && url.hostname === 'raw.githubusercontent.com' &&
      /^\/Pokemon-3D-api\/assets\/[a-f0-9]{40}\/models\/opt\/regular\/\d+\.glb$/.test(url.pathname) &&
      !url.search && !url.hash;
  } catch { return false; }
}

/** Upgrade species from local assets or pinned models in the selected upstream repository. */
export async function loadCreatureAssets(entities: CreatureEntity[], isActive: () => boolean) {
  const response = await fetch('/models/manifest.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Model manifest request failed: ${response.status}`);
  const manifest = await response.json() as CreatureManifest;
  const entries = manifest.models?.creatures ?? {};
  await Promise.all(entities.map(async entity => {
    const entry = entries[entity.name];
    if (!entry?.src || !isAllowedAssetSource(entry.src)) return;
    try {
      let request = assetCache.get(entry.src);
      if (!request) {
        request = loadCreatureGltf(entry.src);
        assetCache.set(entry.src, request);
        void request.catch(() => { if (assetCache.get(entry.src) === request) assetCache.delete(entry.src); });
      }
      const gltf = await request;
      if (!isActive()) return;
      const model = configureModel(SkeletonUtils.clone(gltf.scene) as THREE.Group, entry);
      const fallback = entity.group.children.slice();
      fallback.forEach(child => { child.visible = false; });
      entity.group.add(model);
      entity.group.userData.assetFallback = fallback;
      entity.group.userData.assetAnimations = entry.animations ?? {};
      const mixer = new THREE.AnimationMixer(model);
      const actions: Record<string, THREE.AnimationAction> = {};
      gltf.animations.forEach(clip => { actions[normalise(clip.name)] = mixer.clipAction(clip); });
      const state: CreatureAnimationState = {
        mixer,
        actions,
        current: null,
        model,
        rig: buildRig(model),
        elapsed: 0,
        baseY: model.position.y,
        baseRotation: model.rotation.clone(),
        profile: entry.animationProfile ?? 'static'
      };
      entity.group.userData.assetAnimation = state;
      const configuredIdle = entry.animations?.idle ? normalise(entry.animations.idle) : '';
      const idleName = Object.keys(actions).find(name => name.includes('idle') || name.includes('rest'));
      const idle = actions[configuredIdle] ?? (idleName ? actions[idleName] : undefined) ?? Object.values(actions)[0];
      if (idle) {
        idle.reset().fadeIn(0.2).play();
        state.current = Object.keys(actions).find(key => actions[key] === idle) ?? null;
      }
      if (state.rig.length) {
        console.info(`Loaded ${entity.name} with ${state.rig.length} procedural rig joints.`);
      } else if (!gltf.animations.length) {
        console.info(`Loaded ${entity.name} without a skeleton or animation clips; using static movement until rigged.`);
      }
    } catch (error) {
      console.warn(`Unable to load ${entity.name} GLB; keeping procedural model.`, error);
    }
  }));
}

/** Prefer authored clips; use named skeleton joints for a true articulated walk when clips are absent. */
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
  const dt = Math.min(delta, 0.05);
  state.mixer.update(dt);
  state.elapsed += dt;

  // Drive the imported skeleton itself. Sandslash's rig uses L/R thigh, leg,
  // foot, arm and forearm joints; the limb swing is counter-phased left/right.
  if (!keys.length && state.profile !== 'static' && state.rig.length) {
    const t = state.elapsed;
    const cycle = t * (moving ? 7.4 : 1.15);
    state.rig.forEach(part => {
      const sidePhase = part.side < 0 ? Math.PI : 0;
      let angle = 0;
      if (part.role === 'thigh') angle = moving ? Math.sin(cycle + sidePhase) * 0.42 : Math.sin(t * 1.2 + sidePhase) * 0.012;
      if (part.role === 'leg') angle = moving ? Math.max(0, -Math.sin(cycle + sidePhase + 0.45)) * 0.48 : 0;
      if (part.role === 'foot') angle = moving ? Math.sin(cycle + sidePhase + 0.9) * 0.18 : 0;
      if (part.role === 'arm') angle = moving ? -Math.sin(cycle + sidePhase) * 0.3 : Math.sin(t * 1.1 + sidePhase) * 0.012;
      if (part.role === 'forearm') angle = moving ? Math.max(0, Math.sin(cycle + sidePhase + 0.4)) * 0.18 : 0;
      if (part.role === 'hand') angle = moving ? -Math.sin(cycle + sidePhase + 0.7) * 0.08 : 0;
      if (part.role === 'tail') angle = moving
        ? Math.sin(cycle * 0.48 - part.segment * 0.65) * (0.11 / Math.max(1, part.segment * 0.7))
        : Math.sin(t * 1.5 - part.segment * 0.55) * 0.025;
      if (part.role === 'spine') angle = moving ? Math.sin(cycle * 2) * 0.008 : 0;
      if (part.role === 'head') angle = moving ? -Math.sin(cycle * 2) * 0.012 : 0;
      const axis = part.role === 'tail' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const offset = new THREE.Quaternion().setFromAxisAngle(axis, angle);
      part.bone.quaternion.copy(part.base).multiply(offset);
    });
    state.model.position.y = state.baseY;
    state.model.rotation.copy(state.baseRotation);
    return;
  }

  // Do not fake a walk by bouncing unrigged models. They stay grounded until proper joints/clips exist.
  state.model.position.y = state.baseY;
  state.model.rotation.copy(state.baseRotation);
}
