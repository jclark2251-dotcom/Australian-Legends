# Australian Legends — Blender asset studio

Blender is a free, open-source 3D creation suite. This folder is the starting point for producing original game-ready character, creature and environment assets for Australian Legends.

## What this setup provides

- A repeatable Blender scene setup for the project's asset work.
- Separate collections for characters, creatures, environment and lighting.
- A neutral studio floor, camera and soft three-point lighting.
- Consistent metric units and glTF-friendly scene settings.
- A helper to export one selected collection as a `.glb` file for the Three.js game.

This is an asset-production starting point, not a finished character model. We will create or source original/licensed rigged models and animations, then export them as GLB files.

## Install Blender

1. Download Blender free from https://www.blender.org/download/.
2. Install and open Blender.
3. In Blender, choose the **Scripting** workspace.
4. Open `setup_scene.py` from this folder and click **Run Script**.
5. Switch to the Layout workspace and save the scene as `AustralianLegends_AssetStudio.blend`.

## Exporting a game asset

1. Put the finished asset and its mesh/armature objects inside one of the asset collections.
2. In Blender's Scripting workspace, run this in the Python Console (change the collection and output path):

```python
export_collection_glb("AL_Creatures", "//../public/models/wattlekit.glb")
```

3. Keep the exported GLB in the matching folder under `public/models/`.
4. The game can then load it through Three.js GLTFLoader.

## Asset rules

- Use original designs or assets with licences that permit the intended use.
- Apply transforms before export (Ctrl+A → Rotation & Scale) and keep the character facing Blender's forward direction (-Y).
- Use metres, sensible real-world scale, and packed or embedded textures.
- Keep mobile assets efficient: prefer optimised meshes, 1K/2K textures where appropriate, and compressed GLB delivery.
- Export animation clips with the armature when the model is rigged.
