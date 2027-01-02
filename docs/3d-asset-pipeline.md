# Australian Legends — free-first 3D asset pipeline

The production pipeline must not depend on Meshy, paid credits, a subscription, or a generator that prevents us exporting the finished model. Every model must be downloadable as a standard GLB/glTF 2.0 asset, have a clear licence, and run well on mobile.

## Model generation options

| Tool | Role | Access and constraints | Project decision |
|---|---|---|---|
| [Tencent Hunyuan3D Studio](https://3d.hunyuan.tencent.com/) | Browser-based image-to-3D generation | Hosted service; free access, queues, export availability and account limits can change. Verify that GLB export is available before spending time generating a full roster. | **First hosted option to trial** from a phone. Start with one Wattlekit model and confirm an actual downloadable GLB. |
| [Microsoft TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | Open image-to-3D model generation with PBR material output | MIT-licensed code and model; self-hosting needs a capable NVIDIA GPU and Linux setup. Hosted demos may have queues or usage limits. | **Open-source fallback / longer-term option** if hosted Hunyuan export is blocked. Do not assume local setup is possible on the user's phone. |
| [Mesh2Motion](https://mesh2motion.org/) | Browser-based rigging and animation library with GLB/FBX export | Free/open source; supports multiple creature rig families and animation clips. Requires a suitable source mesh. | Preferred animation step after a model has been generated. It is not a model generator. |
| [Blender](https://www.blender.org/) | Modelling, sculpting, retopology, UVs, materials, rigging, animation and GLB export | Free and open source; desktop software. | Optional authoring/repair tool when desktop access is available. Never a prerequisite for phone-based progress. |
| [Quaternius](https://quaternius.com/) | Game-ready characters, creatures, nature and animation-ready models | Free packs; check the exact pack licence. | Use only for suitable generic props, rigs or source components, not as a substitute for the original creature designs. |
| [Kenney](https://kenney.nl/) | Game-ready props and environment kits | CC0. | Optional environment props. |
| [Poly Haven](https://polyhaven.com/) and [ambientCG](https://ambientcg.com/) | PBR materials, ground surfaces, rocks, foliage textures and HDRIs | CC0. | Surface and lighting resources. |
| [Three.js](https://threejs.org/) | Runtime GLB loading, animation, materials, lighting and effects | Open source; already used by the game. | Production runtime. |

**Meshy is retired from this project's asset workflow.** Do not generate further Meshy assets, spend Meshy credits, or make the project depend on Meshy exports. The previous Wattlekit Meshy model was successfully generated and rigged but could not be downloaded under the account's export allowance, so it is not a production asset.

No hosted generator should be described as unlimited or guaranteed free. Before generating a full roster, test whether the current account can export a real GLB without a paid upgrade. If export is blocked, stop and switch approach rather than generating more inaccessible models.

## Phone-first workflow

1. Create a clean, original reference image for one creature, initially Wattlekit. Use a neutral background, full body visible, clear silhouette, consistent proportions and no text or logos.
2. Use the hosted Hunyuan3D Studio in a mobile browser for a single image-to-3D test.
3. Confirm that the result can be exported as a GLB file and that the licence/terms permit use and distribution in this game. Do this before making further models.
4. If export is unavailable, do not pay or continue generating. Try a hosted TRELLIS.2 demo if one is accessible and supports export; otherwise leave model generation pending until a viable export route is available.
5. Once a GLB is available, inspect it for silhouette, anatomy, mesh integrity, textures, scale, orientation and unwanted artefacts.
6. Rig and animate it with Mesh2Motion where the skeleton family is suitable. Use species-appropriate movement rather than applying a generic humanoid animation to every creature.
7. Import the tested GLB into the repository and enable it through the manifest. Keep the procedural model as fallback until the new asset is verified in-game.

## Quality gate — no model enters the game until it passes

- **Export:** an actual local GLB file is available; a preview or hosted task ID is not enough.
- **Rights:** the generator's terms and any source-image/model licences allow the intended commercial/non-commercial game distribution. Record the source and licence.
- **Originality:** no proprietary Pokémon/Nintendo model, extracted game asset, or unlicensed fan model.
- **Appearance:** recognisable species silhouette, correct proportions, readable face and signature features; no obvious holes, fused parts, floating geometry or severe texture artefacts.
- **Materials:** embedded PBR textures/materials, correct colour space, no missing texture references.
- **Rigging:** correct skeleton family and stable deformation; feet/paws do not detach or slide excessively.
- **Animation:** named and tested Idle, Walk and Run clips where appropriate; no severe clipping or root-motion drift. Add attack/hit/faint clips when available.
- **Performance:** sensible triangle and texture budgets, compressed/optimised where needed, and tested on a mobile-sized viewport.
- **Integration:** manifest validation and production build both pass; procedural fallback remains available.

## Asset hand-off and runtime

1. Place creature assets in `public/models/creatures/`, environment props in `public/models/environment/`, and player assets in `public/models/characters/`.
2. Add the asset path, scale, ground offset, animation clip names, source and licence to `public/models/manifest.json`.
3. The runtime `src/assetPipeline.ts` loader reads the manifest, loads matching creature GLBs with Three.js `GLTFLoader`, applies scale/ground offset and shadow settings, and cross-fades between available Idle/Walk/Run clips.
4. The procedural creature remains visible as a fallback if an asset is missing or fails to load.
5. Run `npm run validate:assets` and `npm run build`. GitHub Actions validates manifest paths and metadata, checks GLB files and builds the app on every push and pull request.

## Game-ready targets

These are targets, not hard export requirements:

- Prefer 5,000–20,000 triangles for ordinary creatures; reserve higher budgets for hero assets.
- Prefer 1K textures for ordinary mobile creatures; use 2K only when detail justifies the memory cost.
- Apply transforms and correct normals before export.
- Keep a consistent forward direction, ground origin and scale.
- Use a small number of materials and avoid unnecessary transparent surfaces.
- Use baked/real-time hybrid lighting and selective shadows rather than expensive effects on every mobile device.
- Test on an iPhone-sized viewport and a desktop browser before replacing a procedural fallback.

## Animation and environment assets

Mesh2Motion can rig and animate a supplied mesh; it does not magically turn a rough placeholder into a polished character. The quality of the source model and suitability of the skeleton still matter. Its available rig families include birds, dragons, spiders, kaiju, foxes, horses, fish, snakes and humans. For genuinely distinctive creatures, original modelling and deliberate species-specific animation remain necessary.

[Mixamo](https://www.mixamo.com/) is an optional free fallback for the humanoid explorer only. It requires an Adobe account, exports FBX and is not the animation solution for quadruped or winged creatures.

## Licensing and originality

Prefer CC0 assets where practical. Quaternius packs may use either CC0 or the Quaternius Asset License, so check the exact pack. Kenney, Poly Haven and ambientCG advertise CC0 licensing for their assets/materials. Record the source and licence for every imported file in the manifest or an adjacent attribution file. Do not assume that a free download is automatically unrestricted.

Create original Australian Legends creature designs. Do not import proprietary Pokémon/Nintendo models, extracted game assets, or unlicensed fan models. Avoid assets marked non-commercial or editorial-only.

## Current status

The game currently uses procedural Three.js creature models and terrain. A Wattlekit concept/model/rig was generated in connected cloud tools, but the Meshy export was blocked by the account's download allowance; it has not been added to the game. The Spline Tropical North scene is a separate prototype and is not yet part of the shipped game.

The creature runtime supports manifest-driven animated GLB upgrades with automatic procedural fallback. No third-party GLB has been bundled yet. The next model milestone is a single exportable Wattlekit GLB, quality-checked and integrated end-to-end before scaling the workflow to the rest of the roster. The explorer still uses its procedural rig until a suitable original humanoid GLB is available.


## Copyright-conscious original asset migration

See [the asset licence audit](./asset-licence-audit.md) for the current source review and model-by-model approval status.

The current game is still Pokémon-themed. Replacing its GLBs alone is not sufficient to clear copyright concerns: species names, character designs, franchise terminology, lore, move presentation and other derived content also need an originalisation pass. Keep the game playable while migrating in controlled milestones, but do not describe the current build as copyright-cleared.

### Preferred model sources

- **Gobkit free animal packs:** publisher states CC0 1.0; several GLBs include separate named idle, attack, dead and walk clips. Particularly useful Australian wildlife candidates include platypus, dingo, koala and Tasmanian devil. Download and QA each exact model before adding it.
- **Mint 3D Creature Creator:** publisher states its nine rigged GLB starter creatures are CC0 1.0 and include Idle, Walk, Run and Jump clips. Its browser-based creator is a phone-accessible way to make original creature silhouettes.
- **Poly Haven / Kenney:** continue using CC0 sources for environment materials and generic game props, verifying the exact asset page.

### Animation integration notes

Gobkit's GLBs use separate named clips, so use the clips provided by the GLB rather than attempting to extract frame ranges from one clip. The current runtime normalises clip names and can select idle/walk/run by name; add explicit attack/death handling as part of the battle animation milestone. If multiple encounter instances are changed to share a single loaded skinned scene, clone with Three.js `SkeletonUtils.clone()` so each skeleton animates independently.


## Remote model source for the personal prototype

Selected regular-form models are referenced from immutable commit a363e1b8e30102bdb8ec295f27644b867366aa8e of [Pokemon-3D-api/assets](https://github.com/Pokemon-3D-api/assets). The game downloads those GLBs at runtime from raw.githubusercontent.com; the model binaries are not copied into this repository. The loader allowlists only pinned URLs from that repository, caches each GLB download, and uses SkeletonUtils.clone() so each encounter has an independent skeleton and animation mixer. Animation clips are detected by name if present; the upstream README does not guarantee that every model has clips. Procedural fallbacks remain available.

**Rights limitation:** upstream states that its model assets are Nintendo/Creatures Inc./GAME FREAK inc. property. The repository MIT licence does not license those models. This is a personal-prototype integration, not permission or legal clearance for public release or redistribution. Public GitHub and Cloudflare hosting can make the models accessible to others.
