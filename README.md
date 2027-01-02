# Australian Legends

A mobile-first, browser-based 3D creature-collecting adventure set in a stylised Australian wilderness.

## Current prototype
- Three.js third-person exploration across the Red Centre and Tropical North.
- Original placeholder creatures and species-specific procedural models.
- Keyboard and mobile touch movement, jumping, sprinting and climbing.
- Regional encounter tables, capture, Pokédex, party management and real-time battles.
- Responsive interface designed for mobile browsers.

## Run locally
```bash
npm install
npm run dev
```

## Build and validate assets
```bash
npm run validate:assets
npm run build
```

The asset validator checks every GLB in `public/models/` for a valid glTF 2.0 binary header and basic scene/mesh structure. GitHub Actions runs this validation before each build.

## Free 3D asset workflow
See [docs/3d-asset-pipeline.md](docs/3d-asset-pipeline.md) for the local-first pipeline using Blender (free, no credits) and Modly (local AI generation with no hosted credit quota, hardware-dependent). Cloud AI tools are optional and must never be a required dependency.

## Project direction
The planned game includes exploration across distinct Australian biomes, original creature designs, discovery and capture, a Pokédex, party management, and real-time action battles. Mobile touch controls and performance are core requirements.

All current creature art is procedural placeholder geometry. The project is not affiliated with Nintendo, Game Freak or The Pokémon Company.
