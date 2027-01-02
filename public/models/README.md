# Game model assets

Place optimised, original GLB 2.0 assets in `creatures/`, `characters/` or `environment/`. Keep the manifest in this folder up to date.

**Do not use Meshy for this project.** The preferred hosted model-generation trial is [Tencent Hunyuan3D Studio](https://3d.hunyuan.tencent.com/), but only proceed beyond a one-model test if the current account can export a real GLB and the terms permit game distribution. [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) is the open-source fallback, though local use needs a capable NVIDIA GPU. [Mesh2Motion](https://mesh2motion.org/) is for rigging/animation after a mesh exists; it is not a model generator.

No preview, generation task ID or inaccessible cloud model counts as an imported asset. Every model must pass the export, licence, visual-quality, animation and mobile-performance checks in [the asset pipeline guide](../../docs/3d-asset-pipeline.md) before it is added to this folder and enabled in the manifest.

The runtime keeps the existing procedural creature visible if a GLB is absent or fails to load.

## Asset attribution

- **Sandshrew** (`creatures/sandshrew.glb`) by nguyenlouis32, sourced from [Sketchfab: Sandshrew](https://sketchfab.com/3d-models/sandshrew-33e7712a060a4d398cc7753f0aff3024), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Credit is retained here for redistribution.
