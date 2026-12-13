# Antilia — 3D reconstruction

An explorable browser model of Antilia, the 27-storey, 173 m residence of the Ambani
family on Altamount Road, Cumballa Hill, Mumbai. Built with three.js, no build step.

## What it is

- The tower: six stacked volumes with staggered cantilevers, deep stone fascia slabs,
  glass curtain wall with bronze vertical fins, jaali screens, splayed white struts
  lifting the mass off a six-level parking podium, terrace gardens, and a roof with
  three helipads, a pergola and a parapet.
- The grounds: walled plot, gate, driveway, lawns, palms, the street with lamps, and
  the surrounding Mumbai skyline.
- Interaction: orbit / zoom / pan, five camera presets, walk mode (WASD, Q/E, Shift),
  a cutaway that fades the facade and shows illustrative interiors, labels, and a
  time-of-day slider that moves the sun and lights the windows.

## Honesty note

Massing, height and facade follow published photographs and figures (Wikipedia,
Guinness World Records, Architectural Digest India, Perkins & Will). Antilia's real
plans and interiors have never been published, so everything inside is illustrative,
not a reconstruction of the actual rooms.

## Run locally

    python3 -m http.server 8000

then open http://localhost:8000.

## Files

    index.html          markup, HUD, panels
    styles.css          interface
    js/main.js          renderer, scene, UI wiring, loop
    js/building.js      the tower
    js/site.js          grounds, street, skyline
    js/interior.js      illustrative interiors
    js/sky.js           gradient sky, sun, fog, time of day
    js/controls.js      orbit + walk controls
    js/props.js         trees, planters, cars, lamps
    js/textures.js      procedural facade, paving, lattice textures
    vendor/             three.js r169 (MIT)

## License and notices

- `vendor/three.module.min.js` is three.js r169, Copyright 2010-2024 Three.js Authors,
  released under the MIT License (SPDX-License-Identifier: MIT).
- Everything else in this folder (the page, styles and the model code under `js/`) was
  written for this project and may be used and modified freely.
- No photographs, plans or drawings are included. The model was built from published
  figures and publicly reported photographs; the sources are named above.
- Unofficial reconstruction for illustration. Not affiliated with or endorsed by the
  Ambani family, Reliance Industries, Perkins & Will or Hirsch Bedner Associates.
