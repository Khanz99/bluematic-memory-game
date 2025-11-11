# BlueMatic Memory Game — HTML5 Display Unit

**Sizes:** 300x250 (primary), 300x600, 320x480  
**Author:** Khanyisile Mashibini  
**Tooling target:** h5validator (https://h5validator.appspot.com/adwords/asset)

---

## Overview

This is a lightweight, brand‑agnostic HTML5 memory game optimized for display placements. It flips tiles to match pairs, tracks attempts and time, and shows a polished end state with replay and a single clear CTA. It uses **vanilla JS/CSS** with no external libraries and is engineered to be easily wrapped in **Google Web Designer (GWD)** for ad‑ops workflows.

- Smooth CSS transform flips (60fps on mid‑range devices in testing)
- Keyboard accessible: arrow keys to move focus, Enter/Space to flip
- Preloader (resolves immediately as assets are inline)
- Analytics hooks via `window.dispatchEvent(new CustomEvent(...))`
- One primary exit (CTA) using industry‑standard `clickTag`
- Backup PNGs for each size
- Shared codebase across sizes

---

## File structure

```
/
├─ index_300x250.html
├─ index_300x600.html
├─ index_320x480.html
├─ css/
│  └─ styles.css
├─ js/
│  └─ game.js
├─ backup/
│  ├─ backup_300x250.png
│  ├─ backup_300x600.png
│  └─ backup_320x480.png
└─ assets/
```

---

## How to preview

Option A — double‑click any `index_*.html` (no server needed).  
Option B — run a quick local server:

```bash
# Python 3
cd BlueMatic_MemoryGame_Khanyisile
python -m http.server 8080
# visit http://localhost:8080/index_300x250.html
```

---

## Clickthrough / Exit

This build supports a single exit via a CTA button. Set the clickthrough using the standard **clickTag** variable. For example:

```html
<script>window.clickTag = "https://example.com";</script>
```

The CTA button dispatches `bm_exit_click` and opens `clickTag` in a new tab.

### Using Google Web Designer’s Exit

If you require GWD’s Exit event specifically:
1. Open GWD and create a new ad with the desired fixed size (e.g., 300x250).
2. Import the files from this package into the project.
3. Place a **Tap Area** component on top of the **CTA button**.
4. In Events, add **Tap Area → Touch/Click → Exit ad**, and set the exit URL as a binding (ad ops can override at runtime).
5. Remove the `window.clickTag` script if you prefer GWD exit exclusively.

> Note: The core creative is pure HTML/CSS/JS by design. If you need a native GWD authoring file (`.gwd`), I can supply one by recreating the layout with GWD components and wiring the Exit event natively; the runtime JS here remains the same.

---

## Analytics hooks (QA)

Custom events are dispatched from `js/game.js`:

- `bm_game_start` — when the first tile is flipped
- `bm_pair_match` with `{ pairsFound, attempts }`
- `bm_game_complete` with `{ attempts, timeMs }`
- `bm_exit_click` — when the CTA is clicked

Hook in QA with:

```js
window.addEventListener('bm_game_start', e => console.log('start', e.detail));
window.addEventListener('bm_pair_match', e => console.log('match', e.detail));
window.addEventListener('bm_game_complete', e => console.log('complete', e.detail));
window.addEventListener('bm_exit_click', e => console.log('exit', e.detail));
```

---

## Performance notes

- No external libraries; initial payload well under **200 KB**.
- Vector graphics for tiles to avoid heavy images; backups are PNGs.
- GPU‑accelerated transforms for flips; minimal layout thrash.
- Shared code and styles across sizes; only grid and tile size vary.

---

## Accessibility

- Tiles are tabbable buttons with visible focus.
- Arrow keys navigate the grid; Enter/Space flips a tile.
- Live regions provide feedback on matches and errors.
- Color contrast and typography tuned for legibility.

---

## Known limitations

- Exit is implemented via `clickTag`. If strict GWD Exit is required, follow the “Using GWD’s Exit” steps above to wire the **Tap Area** Exit event.
- No sound (stretch goal). No persistent high score (stretch goal).
- Not obfuscated/minified for review clarity.

---

## Preview links

Open locally (see “How to preview”). If you prefer hosted previews, any static server works.

---

## Asset sources / licenses

- All shapes/graphics are generated markup (SVG/CSS). No third‑party images used.
- Backup PNGs are generated programmatically for this submission.