# Asset licence audit — Australian Legends

Updated: 2027-01-02

## Policy

Use original game designs and third-party assets only where the asset's own licence clearly permits the intended use. The default acceptance standard is **CC0 1.0** or an equally clear licence that permits modification, use in a game, and redistribution of the asset as part of the game.

A free download is not automatically free of copyright restrictions. A licence attached by an uploader does not necessarily cover third-party characters or other intellectual property they do not own. Do not use ripped game assets, official Pokémon/Nintendo assets, or fan models depicting protected Pokémon characters merely because they are labelled free or Creative Commons.

The repository is public, so assets committed here are accessible to others. Treat every imported model as part of a publicly accessible game distribution, not as a private local file.

## Strong candidate source: Gobkit free animal packs

Source: https://gobkit.itch.io/
Free model manifest: https://gobkit.com/api/free
Licence stated by the publisher: CC0 1.0 (public domain dedication).

The publisher's free pack pages and machine-readable manifest state that these GLBs are CC0, including personal and commercial use, and list rigging and animation metadata. Verify the exact model record and retain a copy of the licence/manifest evidence when importing each asset.

### Australian wildlife candidates

| Model | Direct source | Publisher-reported animation | Status |
|---|---|---|---|
| Platypus | https://gobkit.com/freebies/animal/Platypus.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Dingo | https://gobkit.com/freebies/animal007/Dingo.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Koala | https://gobkit.com/freebies/animal007/Koala.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Tasmanian Devil | https://gobkit.com/freebies/animal007/TasmanianDevil.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Quail | https://gobkit.com/freebies/animal007/Quail.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Scorpion | https://gobkit.com/freebies/animal007/Scorpion.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |
| Seagull | https://gobkit.com/freebies/animal007/Seagull.glb | idle, attack, dead, walk | Candidate; not yet downloaded or QA-tested |

The pack pages report low-poly GLBs with baked named clips at 24 FPS. These are useful starting points for an original Australian wildlife/creature-collection game, but the actual downloaded files still need inspection for appearance, scale, animation quality, mobile performance and embedded metadata.

Other Gobkit CC0 packs contain additional animals and fantasy creatures. Search the live manifest rather than constructing asset URLs or assuming every model is rigged.

### Additional source: Mint 3D Creature Creator

Source: https://mint.gg/3d-creature-creator

The publisher offers nine original rigged GLB creatures under CC0, with Idle, Walk, Run and Jump clips (and Fly for some models). It also provides a browser creature creator that can export original customised GLBs without requiring a desktop application. Use this for distinctly fictional creature designs rather than copying Pokémon silhouettes or signature designs.

## Runtime integration requirements

- Download and self-host approved GLBs in `public/models/`; do not hotlink production game assets to a third-party CDN.
- Preserve the original licence statement and source URL in this audit and in the model manifest/attribution record.
- Inspect each GLB's header, embedded scene, mesh count, skeleton, animation clip names, dimensions and texture sizes before enabling it.
- Gobkit warns that its skinned GLBs require skeleton-aware cloning when duplicating an already-loaded scene in Three.js. If the runtime is changed to load one shared GLB and clone it for multiple wild encounters, use `SkeletonUtils.clone()`, not a plain `.clone()`.
- Gobkit supplies separate named clips. Do not slice a single clip by frame ranges. Match clip names case-insensitively and play the actual named `idle`, `walk`, `attack` and `dead` clips.
- Keep the existing procedural fallback until the new model is tested in the game.
- Confirm the model's forward direction and ground origin; the publisher reports +Z forward and feet at Y=0 for the relevant animal pack.
- Test on an iPhone-sized viewport before replacing any fallback.

## Existing asset review

The currently registered GLBs named Cyndaquil, Sandshrew and Sandslash depict Pokémon characters. The Sandshrew uploader's CC-BY licence does not establish rights to license the underlying Pokémon character. The same concern applies to fan-made Pokémon models generally. These should be treated as **not approved for a copyright-conscious release**, even if they are not sold.

The Wattlekit model is an original concept but its source, model-generation terms and ownership should be retained and checked before treating it as a fully cleared production asset.

Do not delete the current files until approved replacement assets and the related original-creature game data are ready. The existing manifest and procedural fallbacks keep the current game functional during the migration.

## Important scope beyond 3D models

Replacing 3D models alone does not make a Pokémon-themed game copyright-safe. The current game also contains Pokémon species names, character designs, franchise terminology, official species data, move names and other franchise-derived content. A more defensible original project needs an original title/identity, original creature names and designs, original lore and UI terminology, and a review of game data and visual presentation. Generic genre mechanics such as exploration, collecting creatures, turn/action battles, levelling and evolution-like progression can be implemented with original expression, but this document is not legal advice and cannot guarantee a legal outcome.

## Approval gate

No candidate is production-approved until its exact source, licence, binary file, model quality, animation clips and mobile performance have all been checked. This audit records candidates, not completed imports.


## User-selected personal prototype exception (2027-01-02)

The project owner has chosen to use selected regular-form GLB models from https://github.com/Pokemon-3D-api/assets for a personal, non-commercial prototype. The game references immutable commit a363e1b8e30102bdb8ec295f27644b867366aa8e via raw.githubusercontent.com rather than copying model binaries into this repository.

This is a technical integration choice, **not a copyright licence or legal clearance**. The upstream README explicitly says the 3D assets are property of Nintendo/Creatures Inc./GAME FREAK inc.; its MIT licence covers the repository software and documentation, not the underlying Pokémon models. Public GitHub source and a publicly reachable Cloudflare web app can make the models accessible to others even if the owner does not intend to distribute them. Do not claim this arrangement is private or legally cleared. Obtain permission or replace the models before any public release or sharing.

The runtime only allows pinned regular-form URLs from this exact repository and commit. It caches each downloaded GLB and uses skeleton-aware clones for separate encounter instances. Local Wattlekit remains unchanged.
