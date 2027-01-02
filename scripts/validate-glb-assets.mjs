import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('public/models');
const errors = [];
const checked = [];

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
      await validateGlb(fullPath);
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

await walk(root);
if (errors.length) {
  console.error('GLB asset validation failed:');
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(checked.length ? `Validated ${checked.length} GLB asset(s):` : 'No GLB assets added yet; asset directory is ready.');
  for (const item of checked) console.log(` - ${item.file}: ${item.meshes} mesh(es), ${item.animations} animation clip(s), ${item.bytes} bytes`);
}
