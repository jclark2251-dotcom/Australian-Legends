# Australian Legends — free 3D asset pipeline

This project uses a **free, exportable, no-credit asset workflow**. We are moving away from credit-limited cloud generators as a production dependency. Every asset must be importable into Three.js as a GLB, work on mobile, and have a clear licence.

## Selected free toolchain

| Tool | Role | Cost / licence | Use in this project |
|---|---|---|---|
| [Mesh2Motion](https://mesh2motion.org/) | Browser-based rigging, animation library and GLB/FBX export | Free, open source; CC0 assets/animations | First choice for rigging and animating original creatures and the explorer |
| [Blender](https://www.blender.org/) | Modelling, sculpting, retopology, UVs, materials, rigging, animation and GLB export | Free and open source; no credits or export quota | Main authoring tool when desktop access is available |
| [Quaternius](https://quaternius.com/) | Game-ready characters, creatures, nature and animation-ready models | Free packs; check each pack's CC0 or Quaternius Asset License | Source for compatible base rigs, animation clips and selected non-creature assets |
| [Kenney](https://kenney.nl/) | Consistent game-ready props, foliage and environment kits | CC0 | Environment props and selected player accessories |
| [Poly Haven](https://polyhaven.com/) and [ambientCG](https://ambientcg.com/) | Realistic PBR materials, ground surfaces, rocks, foliage textures and HDRIs | CC0 | Improve the realism of the Australian environments and lighting |
| [Three.js](https://threejs.org/) | Runtime GLB loading, animation, materials, lighting and effects | Open source; already used by the game | Production runtime |
| [Spline](https://spline.design/) | Optional environment/visual prototyping | Free tier limits may apply | Reference/prototyping only, not a production dependency |

**Mesh2Motion is the preferred animation alternative to Meshy/Monipix.** It runs in a browser, has no subscription, advertises more than 170 animations, supports GLB/GLTF/DAE/FBX input, and can export multiple animation clips bundled into a GLB. Its available rig families include birds, dragons, spiders, kaiju, foxes, horses, fish, snakes and humans. That makes it more relevant to our creature roster than a humanoid-only animation tool. See [Mesh2Motion](https://mesh2motion.org/).

[Mixamo](https://www.mixamo.com/) is a useful free fallback for the humanoid explorer only. It requires an Adobe account, exports FBX and is not the animation solution for quadruped or winged Pokémon-like creatures.

## Important distinction: assets versus Pokémon

Generic free packs will not give us a coherent, recognisable Australian creature roster. We will **not** replace our Pokémon-like species with unrelated stock monsters. The intended workflow is:

1. Keep each creature's original silhouette, anatomy, colours and signature features.
2. Build or refine original creature meshes. Use a compatible free base mesh only as a starting point, not as a final species design.
3. Rig each creature according to its anatomy: quadruped, biped, bird, fish or other suitable skeleton.
4. Create species-appropriate clips such as `Idle`, `Walk`, `Run`, `Turn`, `Attack`, `Hit`, `Flinch`, `Sleep` and `Faint`.
5. Export the model and clips together as a GLB and integrate it through the game's GLTF loader.
6. Retain the existing procedural model as a safe fallback until the GLB passes visual, animation and mobile-performance checks.

Mesh2Motion can rig and animate a supplied mesh; it does not magically turn a rough placeholder into a polished character. The quality of the source model and the suitability of the skeleton still matter. For genuinely distinctive creatures, original modelling and deliberate species-specific animation remain necessary.

## Asset hand-off

1. Create or refine an original asset in Blender or another permitted modeller.
2. Inspect silhouette, topology, normals, UVs, materials, scale and skeleton.
3. For animated creatures, export the armature and named actions with the mesh.
4. Export as **GLB (glTF 2.0)** with materials and textures embedded.
5. Put creature assets in `public/models/creatures/`, environment props in `public/models/environment/`, and player assets in `public/models/characters/`.
6. Add the asset path, scale, animation names, source and licence to `public/models/manifest.json`.
7. The runtime `src/assetPipeline.ts` loader reads that manifest, loads matching creature GLBs with Three.js `GLTFLoader`, applies scale/ground offset and shadow settings, and cross-fades between available Idle/Walk/Run clips. The procedural creature stays as a fallback if an asset is missing or fails to load.
8. Run `npm run validate:assets` and `npm run build`. GitHub Actions validates manifest paths and metadata, checks GLB files and builds the app on every push and pull request.

## Game-ready targets

These are project targets, not hard export requirements:

- Prefer 5,000–20,000 triangles for ordinary creatures; reserve higher budgets for hero assets.
- Prefer 1K textures for ordinary mobile creatures; use 2K only when detail justifies the memory cost.
- Apply transforms and correct normals before export.
- Keep a consistent forward direction, ground origin and scale.
- Use a small number of materials and avoid unnecessary transparent surfaces.
- Use baked/real-time hybrid lighting and selective shadows rather than expensive effects on every mobile device.
- Test on an iPhone-sized viewport and a desktop browser before replacing a procedural fallback.

## Licensing and originality

Prefer CC0 assets where practical. Quaternius packs may use either CC0 or the Quaternius Asset License, so check the exact pack. Kenney, Poly Haven, ambientCG and Mesh2Motion advertise CC0 licensing for their assets/materials. Record the source and licence for every imported file in the manifest or an adjacent attribution file. Do not assume that a free download is automatically unrestricted.

Create original Australian Legends creature designs. Do not import proprietary Pokémon/Nintendo models, extracted game assets, or unlicensed fan models. Avoid assets marked non-commercial or editorial-only.

## Current status

The game currently uses procedural Three.js creature models and terrain. A Wattlekit concept/model/rig was generated in connected cloud tools, but Meshy export is blocked by the account's download allowance; it has **not** been added to the game. The Spline Tropical North scene is a separate prototype and is not yet part of the shipped game.

The creature runtime now supports manifest-driven animated GLB upgrades with automatic procedural fallback. No third-party GLB has been bundled yet: the production roster remains original and the next content task is to create or select a properly licensed source mesh, rig it, export its animation clips, then test it on mobile before enabling it in the manifest. The explorer still uses its procedural rig until a suitable original humanoid GLB is available.
