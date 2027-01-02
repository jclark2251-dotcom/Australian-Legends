import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('public/models');
const errors = [];
const checked = [];
const referencedAssets = new Set();
const skippedAssets = [];
const manifestPath = path.join(root, 'manifest.json');

async function validateManifest() {
  let manifest;
  try {
    manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  } catch (error) {
    errors.push(`public/models/manifest.json: ${error.message}`);
    return;
  }
  if (manifest.version !== 1) errors.push('public/models/manifest.json: expected manifest version 1');
  for (const category of ['creatures', 'characters', 'environment']) {
    const entries = manifest.models?.[category];
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
      errors.push(`public/models/manifest.json: models.${category} must be an object`);
      continue;
    }
    for (const [name, entry] of Object.entries(entries)) {
      if (!entry || typeof entry.src !== 'string') {
        errors.push(`public/models/manifest.json: ${category}.${name}.src must be a string`);
        continue;
      }
      const isLocal = entry.src.startsWith('/models/') && entry.src.toLowerCase().endsWith('.glb') && !entry.src.includes('..');
      let isPinnedPokemonAsset = false;
      try {
        const url = new URL(entry.src);
        const parts = url.pathname.split('/');
        isPinnedPokemonAsset = url.protocol === 'https:' && url.hostname === 'raw.githubusercontent.com' &&
          parts.length === 8 && parts[1] === 'Pokemon-3D-api' && parts[2] === 'assets' &&
          /^[a-f0-9]{40}$/.test(parts[3]) && parts[4] === 'models' && parts[5] === 'opt' &&
          parts[6] === 'regular' && /^\\d+\\.glb$/.test(parts[7]) && !url.search && !url.hash;
      } catch {}
      if (!isLocal && !isPinnedPokemonAsset) {
        errors.push(`public/models/manifest.json: ${category}.${name} must reference a local model or pinned Pokemon-3D-api regular model URL`);
        continue;
      }
      if (entry.scale !== undefined && (!Number.isFinite(entry.scale) || entry.scale <= 0)) errors.push(`public/models/manifest.json: ${category}.${name}.scale must be a positive number`);
      if (entry.animations !== undefined && (typeof entry.animations !== 'object' || Array.isArray(entry.animations))) errors.push(`public/models/manifest.json: ${category}.${name}.animations must be an object`);
      for (const [state, clip] of Object.entries(entry.animations ?? {})) if (typeof clip !== 'string' || !clip.trim()) errors.push(`public/models/manifest.json: ${category}.${name}.animations.${state} must be a non-empty clip name`);
      if (isLocal) {
        const assetPath = path.resolve('public', entry.src.slice(1));
        try { await stat(assetPath); referencedAssets.add(assetPath); } catch { errors.push(`public/models/manifest.json: ${category}.${name} asset not found at ${entry.src}`); }
      }
    }
  }
}


async function walk(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) await walk(fullPath);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.glb')) {
      if (referencedAssets.has(path.resolve(fullPath))) await validateGlb(fullPath);
      else skippedAssets.push(path.relative(process.cwd(), fullPath).replaceAll(path.sep, '/'));
    }
  }
}

async function validateGlb(file) {
  const relative = path.relative(process.cwd(), file).replaceAll(path.sep, '/');
  const info = await stat(file);
  if (info.size < 20) {
    errors.push(`${relative}: file is too small to be a valid GLB`);
    return;
  }
  const data = await readFile(file);
  const magic = data.toString('ascii', 0, 4);
  const version = data.readUInt32LE(4);
  const declaredLength = data.readUInt32LE(8);
  if (magic !== 'glTF') errors.push(`${relative}: missing GLB magic header`);
  if (version !== 2) errors.push(`${relative}: expected glTF 2.0 binary (version 2), got ${version}`);
  if (declaredLength !== data.length) errors.push(`${relative}: header length ${declaredLength} does not match file length ${data.length}`);
  if (magic !== 'glTF' || version !== 2 || declaredLength !== data.length) return;

  const jsonLength = data.readUInt32LE(12);
  const jsonType = data.toString('ascii', 16, 20);
  if (jsonType !== 'JSON' || jsonLength < 2 || 20 + jsonLength > data.length) {
    errors.push(`${relative}: invalid or missing JSON chunk`);
    return;
  }
  try {
    const document = JSON.parse(data.toString('utf8', 20, 20 + jsonLength).trim());
    if (!document.asset?.version?.startsWith('2.')) errors.push(`${relative}: asset.version must be glTF 2.x`);
    if (!Array.isArray(document.scenes) || document.scenes.length === 0) errors.push(`${relative}: no scene defined`);
    if (!Array.isArray(document.nodes) || document.nodes.length === 0) errors.push(`${relative}: no nodes defined`);
    if (!Array.isArray(document.meshes) || document.meshes.length === 0) errors.push(`${relative}: no meshes defined`);
    checked.push({ file: relative, bytes: data.length, meshes: document.meshes?.length ?? 0, animations: document.animations?.length ?? 0 });
  } catch {
    errors.push(`${relative}: JSON chunk could not be parsed`);
  }
}

await validateManifest();
await walk(root);
if (errors.length) {
  console.error('GLB asset validation failed:');
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(checked.length ? `Validated ${checked.length} GLB asset(s):` : 'No GLB assets added yet; asset directory is ready.');
  for (const item of checked) console.log(` - ${item.file}: ${item.meshes} mesh(es), ${item.animations} animation clip(s), ${item.bytes} bytes`);
  for (const file of skippedAssets) console.log(` - Skipped unregistered asset pending QA: ${file}`);
}
