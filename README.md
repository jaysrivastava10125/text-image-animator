# Poetic Portrait

A zero-dependency, client-side web application that turns any uploaded photo into a 4K interactive typographic portrait and a beat-synced `15.5s` animated video—processed entirely inside the browser with no backend, build step, or external API calls.

## Overview

Poetic Portrait weaves uploaded photography out of dense, multi-topic poetic lines and verified multilingual translations (60 languages, including LTR and RTL scripts). Users can inspect the generated image with native vector zoom, hover over any phrase to illuminate it with a circular spotlight and reveal its language or topic, customize quotes inline, export a lossless 4K PNG, or render an uninterrupted animated video scored either by the best-matched segment of an uploaded song or an automatically synthesized mood-based soundtrack.

## Features

### Typographic Rendering
- **4K Lossless Output:** Preserves the source photo's natural aspect ratio, scaling the long edge up to `3840 px` for export via `Save PNG`.
- **Crisp Live Vector Zoom (`1×`–`14×`):** Above `1.35×`, visible rows re-render directly via native `CanvasRenderingContext2D.fillText()` at `devicePixelRatio` resolution instead of scaling a cached bitmap, preventing Chromium CSS transform blur.
- **High-Contrast Photo Conditioning:** Combines a fast downscale/upscale RGB unsharp mask (`amount = 1.15`), `95th`-percentile highlight normalization (preventing tiny bright background dots from underexposing faces), and a lifted midtone S-curve.
- **Three Color Grading Modes:** `Ivory Gold` (default high-contrast obsidian-to-champagne with subtle rosy accent retention), `Warm Sepia`, and `True Color`, switchable live without resetting zoom or pan.
- **Full Script & RTL Support:** Handles Latin, Cyrillic, Greek, Indic, CJK, Korean, Thai, and RTL scripts (`Arabic`, `Persian`, `Urdu`, `Hebrew`) with explicit per-phrase `direction` and right-edge anchoring so bounding boxes stay pixel-accurate.

### Interactive Exploration
- **Circular Hover Glow & Tooltips:** A `220 px` feathered `backdrop-filter` spotlight and hollow circular reticle track the pointer, snapping a highlight outline onto the exact hovered phrase via `O(1)` row-bucket lookup and showing its language or topic pill above the cursor.
- **Smooth Controls:** Cursor-anchored wheel/trackpad zoom, touch pinch-to-zoom, drag-to-pan with viewport boundary clamping, and double-click/double-tap deep zoom.
- **Custom Quotes & Mixed Poetry:** Leave the quote field empty to weave the full mixed poetic and multilingual library into the image, click **New Quote** for a single random line, **Shuffle** to re-pack the layout, or **Custom Quote** (on the upload screen or via the inline viewer modal) to fill the portrait with your own text. Entering a phrase that matches a curated multilingual line (e.g., `"I love you"`) automatically expands it into all verified translations.

### Image-Driven Animation & Audio Export
- **`15.5s` Choreographed Sequence:**
  1. `0.00–0.60s`: Opens tightly zoomed on a glowing hero phrase tailored to the photo.
  2. `0.60–3.80s`: Exponential pull-out with radial zoom streaks as surrounding lines expand outward.
  3. `3.62–4.40s`: Smooth cross-fade morph from the uniform warm word wall into the photo-masked portrait.
  4. `4.40–7.15s`: Full portrait admiration hold.
  5. `7.15–14.15s`: Three beat-snapped focal dives across auto-detected salient points with horizontal directional motion streaks, settling into sharp live vector text with circular spotlight halos and frosted language pills.
  6. `14.15–15.50s`: Pull-back to the full portrait, followed by the completion modal.
- **Dynamic Theme Engine:** `analyzeImageProfile()` measures brightness, contrast, warmth, saturation, and dominant hue (`golden`, `rose`, `ocean`, `emerald`, `violet`, `amber`, `mono`) to classify each photo (`dramatic`, `vibrant`, `serene`, `intimate`) and generate a fresh opening theme title, hero line, and phase captions on every run.
- **Smart Song Selection:** When an audio file (`MP3`, `WAV`, `M4A`, etc.) is provided, `selectBestAudioSegment()` scans the mono mix in `100 ms` hops (RMS energy, onset flux, zero-crossing rate, rising swell) to select the `15.5s` window best matching the photo's mood, snaps the start near a beat onset, extracts beat peaks for camera pulse sync, and mixes it with fade-in/out into the recorded video.
- **Built-In Auto Soundtrack Fallback:** If no audio is uploaded, `soundtrack.js` synthesizes a stereo `44.1 kHz` soundtrack offline using Web Audio (`OfflineAudioContext`) with raag-inspired scales (*Yaman*, *Darbari*, *Pahadi*, *Bhairavi*), tanpura drone, *meend*-glided bansuri lead, tabla/dholak buildup, a `3.75s` drop synced to the portrait morph, and a master glue compressor.
- **Uninterrupted Recording Flow:** Playback runs end-to-end with no stop/pause controls visible; the **Download Video** modal (`MP4` when supported by `MediaRecorder`, otherwise `WebM`) appears only after completion, alongside **Replay** and **Back to Zoom**.

## Architecture

```mermaid
flowchart LR
    UI["index.html / styles.css"] --> APP["app.js (state, zoom, hover, recording)"]
    APP --> POETRY["poetry.js + languages.js (quote pools & 60-lang sets)"]
    APP --> PORTRAIT["portrait.js (unsharp mask, grading, 4K text atlas)"]
    APP --> VIEWER["viewer.js (crop/zoom math, mood, focal & beat analysis)"]
    APP --> AUDIO["soundtrack.js (OfflineAudioContext mood drop synth)"]
    PORTRAIT --> OUT["4K PNG Export (canvas.toBlob)"]
    APP --> REC["MP4 / WebM Video (captureStream + MediaRecorder)"]
```

| File | Responsibility |
| --- | --- |
| `index.html` | Semantic upload view, interactive zoom viewport, custom quote modal, and post-animation download modal. |
| `styles.css` | Dark espresso/warm-gold glassmorphic layout, circular `backdrop-filter` spotlight, responsive wrapping toolbar, and modal styling. |
| `app.js` | Application state machine, strict viewport-clipped live vector blitting (`sliceCanvas` / `motionCanvas`), pointer/pinch/hover handling, animation loop, and export orchestration. |
| `portrait.js` | RGB unsharp masking, exposure histogram normalization, three-mode color grading, dense multi-script text layout, RTL anchoring, and lightweight `<=1920 px` shading layers for real-time zooming. |
| `viewer.js` | Pure, unit-tested math: aspect-preserving sizing, cursor-anchored zoom, pan bounds, `O(1)` row-bucket hover lookup, focal-point saliency detection, image mood/hue profiling, `100 ms` audio window scoring, `15.5s` choreography sampler, and MIME preference selector. |
| `poetry.js` | Curated multilingual line sets, backend multi-topic poetic bank, non-repeating random pickers, and custom-quote resolution. |
| `languages.js` | 60 verified `"I love you"` translations across global scripts. |
| `soundtrack.js` | Procedural stereo Web Audio soundtrack synthesizer timed to the `3.75s` morph drop and `14.15s` outro hit. |
| `server.mjs` | Minimal built-in Node.js HTTP static server (`Cache-Control: no-store`) required for ES module loading. |
| `test/unit.mjs` | Zero-dependency Node.js assertion suite covering pure logic modules. |

## Engineering Notes

- **Why a custom static server is included:** Browsers block ES module imports (`<script type="module">`) over the `file://` protocol due to CORS. `server.mjs` uses only Node's built-in `http`, `fs`, and `path` modules.
- **Preventing border color bleed in live vector mode:** Both `sliceCanvas` and `dispCtx` are strictly clipped to the exact visible portrait rect `(vx0, vy0, dw, dh)` before rendering phrases, and `gradedLayer` is multiplied over the full portrait rect `(r.x, r.y, r.w, r.h)` inside that clip so no un-multiplied white border glyphs leak when edges enter the frame. A matching radial vignette keeps `1×` (pre-baked) and `>=1.35×` (live vector) transitions seamless.
- **Audio offset safety:** Web Audio `start()` offsets are clamped below `buffer.duration - 0.1` to prevent `RangeError` on near-boundary segments, and shorter clips loop cleanly with automated fade envelopes.

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ (tested on v22.24.0)
- A modern browser with Canvas 2D, Web Audio API, and `MediaRecorder` support (Chrome or Edge recommended for best MP4/WebM export)

### Run Locally

```bash
node server.mjs
```

Open `http://127.0.0.1:4173` in your browser. To use a custom port:

```bash
PORT=8080 node server.mjs
```

### Run Unit Tests

```bash
node test/unit.mjs
```

The suite verifies:
- Unique language counts and RTL detection across all curated multilingual sets
- Backend poetic line uniqueness, inclusion of `"I love you"`, non-repeating random pickers, and custom-quote matching
- Natural aspect-preserving 4K sizing, pan clamping, and cursor-anchored zoom math
- `O(1)` row-bucket hover lookup including out-of-bounds and gap tolerance cases
- Focal-point detection on uniform/synthetic inputs, `dominantHue` / mood profiling, and image-driven theme generation
- `100 ms` chorus vs. serene verse selection, beat detection, silence handling, and `15.5s` animation timeline invariants
- `MediaRecorder` MIME fallback order (`video/mp4` → `video/webm`)

### Syntax Check

```bash
node --check app.js && node --check portrait.js && node --check viewer.js && node --check poetry.js && node --check soundtrack.js && node --check languages.js && node --check server.mjs
```

## Browser Compatibility & Limitations

- **Video Export Format:** `MediaRecorder` prefers native `video/mp4` (H.264/AAC) when supported by the browser and falls back to `video/webm` (VP9/VP8 + Opus). No heavy WASM transcoder is bundled.
- **Multi-script Glyphs:** Rendering relies on installed OS fallback fonts (e.g., `Nirmala UI`, `Microsoft YaHei`, `Malgun Gothic`, `Yu Gothic`, `Noto Sans`, `Segoe UI`), so exact glyph appearance varies slightly across platforms.
- **Built-In Audio:** Auto-generated audio is synthesized procedurally in the browser (zero copyrighted tracks bundled). For a specific vocal song, upload its `MP3`/`WAV`/`M4A` directly on the upload screen.
- **Memory Usage:** Portrait generation temporarily allocates a `4K` canvas (`<= 3840 px` long edge) and releases intermediate buffers immediately after compositing. Lower-memory mobile devices may run smoother with smaller source photos.
- **Privacy:** Uploaded photos and audio files never leave the browser session.

## Project Docs

Additional design notes are tracked under [`docs/superpowers/`](docs/superpowers/):
- [`docs/superpowers/specs/2026-12-30-zoomable-poetic-portrait-design.md`](docs/superpowers/specs/2026-12-30-zoomable-poetic-portrait-design.md)
- [`docs/superpowers/specs/2026-12-30-typographic-portrait-design.md`](docs/superpowers/specs/2026-12-30-typographic-portrait-design.md)
- [`docs/superpowers/plans/2026-12-30-typographic-portrait.md`](docs/superpowers/plans/2026-12-30-typographic-portrait.md)
