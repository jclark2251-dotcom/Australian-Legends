# Australian Legends — free 3D asset pipeline

This project uses a **local-first, no-credit asset workflow**. Cloud AI generators are optional experiments only; they are not a dependency for finishing the game.

## Tools and cost model

| Tool | Role | Ongoing cost / limits |
|---|---|---|
| [Blender](https://www.blender.org/) | Modelling, sculpting, retopology, UVs, materials, rigging, animation, GLB export | Free and open source; no credits or export quota |
| [Modly](https://www.modly3d.com/) | Local image-to-3D and text-to-3D generation | Project describes it as free, open source and unlimited; runs on the user's own computer/GPU, so generation speed and supported models depend on hardware |
| [Three.js](https://threejs.org/) | Runtime models, procedural geometry, materials, animation and effects | Open-source library already used by the game; no generation credits |
| [Spline](https://spline.design/) | Optional environment/visual prototyping | Existing connected workspace; do not make it a required production dependency |
| [Meshy](https://www.meshy.ai/) / [Monipix](https://monipix.ai/) | Optional cloud generation/animation tests | Credit and export allowances apply; never assume a free allowance is available |

**Important:** “Unlimited” for Modly means local processing rather than a hosted service. It is not something ChatGPT can install or run on an iPhone. A Windows, macOS or Linux computer is needed, and actual model-generation performance depends on the selected model and GPU/VRAM. Blender remains useful even if local AI generation is too slow or unsupported.

Vorpal 3D Workshop is another free/open-source local workflow, but its model-building step relies on an AI agent or local model that the user supplies. It is therefore not selected as the default: the AI backend may introduce separate usage costs.

## Asset hand-off

1. Create or refine an original creature/environment asset in Modly or Blender.
2. Open the result in Blender and inspect the silhouette, topology, normals, UVs, materials and scale.
3. For animated creatures, use a real armature and export the action clips with the mesh.
4. Export as **GLB (glTF 2.0)** with materials and textures embedded.
5. Put creature assets in `public/models/creatures/`, environment props in `public/models/environment/`, and player assets in `public/models/characters/`.
6. Add the asset path and metadata to `public/models/manifest.json`.
7. Run `npm run validate:assets` and `npm run build`. GitHub Actions runs both checks on every push and pull request.

## Game-ready targets

These are project targets, not hard export requirements:

- Prefer 5,000–20,000 triangles for ordinary creatures; reserve higher budgets for hero assets.
- Prefer 1K textures for ordinary mobile creatures; use 2K only when detail justifies the memory cost.
- Apply transforms and correct normals before export.
- Keep a consistent forward direction and ground origin.
- Use simple, named animation clips such as `Idle`, `Walk`, `Run`, `Attack`, `Hit` and `Faint`.
- Use a small number of materials and avoid unnecessary transparent surfaces.
- Test on a mobile browser before replacing a procedural fallback.

## Licensing and originality

Create original Australian Legends creature designs. Do not import proprietary Pokémon/Nintendo models, extracted game assets, or unlicensed fan models. Check the licence for every downloaded model, texture, sound or animation and keep attribution/ licence notes alongside the asset when required.

## Current status

The game currently has procedural Three.js creature models and terrain. A Wattlekit concept/model/rig was generated in connected cloud tools, but its GLB export is currently blocked by the account's download allowance. It has **not** been added to the game. The Spline Tropical North scene is a separate prototype and is not yet part of the shipped game.
