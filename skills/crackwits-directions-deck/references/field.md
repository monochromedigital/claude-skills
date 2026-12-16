# The background field

Each deck has one quiet, monochrome background that animates as the slides advance. It gives a Crackwits-branded deck something of the client's world without borrowing the client's identity. The rail and counter label each slide in the same metaphor (`data-marker`), and the field animates to that slide's `data-level`.

## Pick one

| Script | Picture | Suits | `data-level` | `data-marker` example |
|---|---|---|---|---|
| `js/field-pixels.js` | An LED pixel grid that pulls back from sub-pixels to a fine dot screen | Screens, displays, lighting, technology | Pixel pitch in px: about 260 on the cover, falling to about 7 at the end | "10 cm" → "The skyline" (viewing distance) |
| `js/field-terrain.js` | Topographic contour lines that tighten as the camera climbs | Automotive and off-road, outdoor, travel, real estate, land | Zoom: 1 on the cover, rising evenly to about 3.1 on the last slide | "0 m" → "The summit" (altitude) |

For terrain, keep the top level near 3. Higher zooms pack the lines so tightly that they compete with the comparison table.

Delete the script the deck doesn't use, and point the `{{FIELD_SCRIPT}}` tag at the one it does.

## When neither fits, write a new field

When the client's world suggests a better picture (ripples for a water brand, growth rings for a wood brand, a star map for a hospitality brand), write `js/field-<name>.js` to the same interface. Start from `field-terrain.js` and keep its shape:

- Draw on `<canvas id="field">`, full screen, behind everything.
- Expose `window.Field = { set(level, theme) }`. `deck.js` calls it on every slide change with the slide's `data-level` and `data-theme` (`dark` or `paper`).
- Ease toward the new level over about a second, and redraw only while something is moving (`requestAnimationFrame` until settled). Don't run a constant loop.
- Monochrome only: light lines on dark slides (`#f7f7f5` at about 6% alpha), dark lines on paper slides at a lighter touch. The direction screenshots carry the colour.
- Fade toward the left edge, where the copy sits.
- Brighten softly under the mouse cursor.
- Respect `prefers-reduced-motion` by jumping straight to the target.

Then write the markers so each slide reads as a step along that metaphor, from the cover to "The [end point]" on Next steps.
