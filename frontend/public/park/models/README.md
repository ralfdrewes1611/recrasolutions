# RECRA ParkBuilder — architectural concept models

These 17 GLB models were generated specifically for this project using the Three.js GLTFExporter. They are authored concept geometry, not scans, BIM objects or supplier-approved product models. Associating a supplier with a placed element does not make its geometry supplier-specific.

Rebuild from `/app/frontend` with:

```sh
node scripts/build-park-models.mjs
```

`manifest.json` records model bounds, file sizes and material batches. Meshes are merged by material to reduce draw calls. The runtime applies timber textures, physical materials, shadows and project-defined dimensions. Product-specific Madino assets in `/madino` retain their existing separate provenance; they are not part of this generated collection.

Models: flat-roof lodge/deck, pitched-roof chalet, sanitary unit, reception building, hot tub/deck, barrel sauna, caravan/pitch, glamping tent, deciduous tree, pine, hedge, picnic table, play structure, service pillar, lamp post, barrier and security camera.

Dimensions in the park designer are planning assumptions, not construction or installation specifications. Technical design, free spaces and accessibility must be checked with the selected supplier and relevant specialists.