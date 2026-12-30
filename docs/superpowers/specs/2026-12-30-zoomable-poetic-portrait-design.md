# Zoomable Poetic Portrait Generator — Design

## Pivot Summary
Replaces the 15.5s recorded video flow with an interactive, high-resolution **zoomable typographic portrait image**. Uploading a photo instantly generates a crisp portrait (up to 3072px on the long edge, preserving the photo's natural aspect ratio) baked with real, readable **love poetic lines** (and an optional toggle to weave in the 60-language `"I love you"` translations).

## Core Requirements
- Upload any photo directly on the website (no audio required—removed since output is an image, not a video).
- Instantly generate a high-resolution warm sepia/amber/cream portrait whose pixels are formed from freshly generated poetic love lines, retaining subtle rosy lip/accent warmth and readable lifted shadow lettering.
- **Zoom to reveal text**: mouse-wheel zoom toward cursor, mobile pinch-to-zoom, drag-to-pan, double-click/tap zoom, and `+ / − / Reset` controls.
- **Fresh love poetic line every time**: every time the user zooms in (or clicks `New Line` / `Regenerate`), generate a new, natural, non-repeating poetic love line displayed in a frosted glass caption overlay.
- **Save PNG**: download the full-resolution generated portrait PNG so zooming in inside any photo viewer also reveals the crisp poetic text.
- **Regenerate**: rebuild the portrait with a brand-new shuffled arrangement of poetic lines and a fresh featured line.
- **100% client-side, zero dependencies, zero build step.**
