# Typographic Portrait Animation Web App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a zero-dependency client-side web app where users upload a photo and optional audio, watch the full uninterrupted 15.5s 60-language `"I love you"` typographic portrait animation, and receive a Download Video popup only after playback finishes.

**Architecture:** Plain HTML/CSS/ES-modules static web app (`index.html`, `styles.css`, `languages.js`, `vision.js`, `renderer.js`, `app.js`). An offscreen high-resolution 2D canvas builds a mipmapped WebGL texture of packed `"I love you"` phrases in 60 languages while recording bounding boxes for tooltip hit-testing; a WebGL fragment shader multiplies the text wall against the warm-graded uploaded photo with subtle rosy lip/accent retention, bloom, vignette, radial zoom-out blur, and velocity-based horizontal pan blur; a 2D composite output canvas combines the WebGL frame with crisp poetic captions, reticle ring, and frosted language tooltip pills so `MediaRecorder` captures the exact visual output mixed with Web Audio playback.

**Tech Stack:** HTML5, CSS3, Vanilla ES Modules (no build step), Canvas 2D, WebGL 1 with GLSL shaders, Web Audio API, `MediaRecorder` API.

**Spec:** `docs/superpowers/specs/2026-12-30-typographic-portrait-design.md`

## Global Constraints
- Zero backend, zero build step, zero npm runtime dependencies.
- All image/audio processing and video recording occur 100% locally in the browser.
- Strictly **no stop, pause, skip, or cancel controls** during playback.
- Strictly **no download button visible** until the full 15.5s animation completes.
- Must use 60 real `"I love you"` translations and match every floating tooltip pill to the actual phrase underneath the reticle.
- Must auto-detect focal points on any uploaded image (no hardcoded coordinates for one photo).
- Prefer `video/mp4` when natively supported by `MediaRecorder`, falling back cleanly to `video/webm`.
- No `giftee.in` watermark and no fake `for-her.ts` code overlay.

## Review Focus
1. **Non-portrait / landscape / extreme aspect-ratio image uploaded:** center-crop (`cover`) must cleanly fill the 9:16 canvas without stretching or leaving black gaps, and `detectFocalPoints` must still return 3 finite in-bounds points separated cleanly.
2. **Dark or uniform solid-color image uploaded:** `detectFocalPoints` must not produce `NaN`, duplicate overlapping points, or divide by zero.
3. **Audio shorter or longer than 15.5s (or omitted entirely):** shorter audio loops gently and fades out smoothly over `14.5s–15.5s`; longer audio trims cleanly with fade-out; missing audio still plays and records a valid video without error.
4. **Corrupt / unsupported image or audio file selected:** display a clear inline error message without breaking the upload screen or enabling Start erroneously.
5. **Browser lacks `video/mp4` `MediaRecorder` support (or `MediaRecorder` unavailable entirely):** cleanly fall back to `video/webm` (`vp9,opus` → `vp8,opus` → `webm`), or still play the full animation and display a clear save-unavailable note in the completion modal if `MediaRecorder` is missing.

---

### Task 1: 60-Language Dataset & Saliency Focal-Point / Timeline Utilities
**Files:**
- Create: `d:/new idea/languages.js`
- Create: `d:/new idea/vision.js`
- Create: `d:/new idea/test/unit.mjs`

**Interfaces:**
- Produces in `languages.js`: `LANGUAGES: Array<{ lang: string, text: string }>` (exactly 60 distinct languages with authentic `"I love you"` strings).
- Produces in `vision.js`:
  - `DURATION_MS = 15500`
  - `computeCoverRect(srcW, srcH, dstW, dstH) -> { sx, sy, sw, sh }`
  - `detectFocalPoints(rgba, width, height) -> Array<{ x: number, y: number, label: string }>` (3 normalized `[0.12..0.88]` targets, well-spaced, handles solid/dark/blank images safely)
  - `sampleTimeline(tSec, focalPoints) -> { camX, camY, zoom, reveal, wordDensity, panBlur, zoomBlur, reticleX, reticleY, reticleAlpha, tooltipAlpha, caption, captionAlpha, glowBoost, blushHint }`
  - `pickRecorderMimeType(isTypeSupported) -> string`
  - `findPhraseAt(boxes, worldX, worldY) -> { x, y, w, h, lang, text } | null`

- [ ] Step 1: Implement `languages.js` with 60 real translations.
- [ ] Step 2: Implement `vision.js` with deterministic cover-crop math, image saliency focal-point detection, smooth cinematic 15.5s timeline sampler with velocity-derived horizontal blur and radial zoom-out blur, MIME picker, and bounding-box hit-testing.
- [ ] Step 3: Write `test/unit.mjs` covering all 5 Review Focus behaviors (60 unique languages, extreme aspect ratios, solid black/uniform images, short/long/zero audio schedule, MIME fallback order, exact phrase hit-testing, and timeline endpoints).
- [ ] Step 4: Run `node test/unit.mjs` and confirm all tests pass.

### Task 2: High-Resolution Text Atlas & WebGL Shader Renderer
**Files:**
- Create: `d:/new idea/renderer.js`

**Interfaces:**
- Consumes: `LANGUAGES` from `languages.js`, `computeCoverRect`, `detectFocalPoints`, `sampleTimeline`, `findPhraseAt` from `vision.js`.
- Produces: `class PortraitRenderer`:
  - `constructor(outCanvas, { width = 720, height = 1280 })`
  - `async prepare(imageFile) -> { width, height, phraseCount, focalPoints }`
  - `renderFrame(tSec)` — renders the WebGL shader frame (per-pixel sepia/gold + subtle warm lip/accent tint, bloom halo, vignette, radial zoom blur, velocity-based horizontal pan blur, cursor radial spotlight glow, text mipmaps) onto `outCanvas`, then draws crisp phase captions, hollow reticle ring, and frosted pill tooltip reading the exact phrase directly beneath the reticle.
  - `dispose()`

- [ ] Step 1: Build offscreen high-resolution `textAtlasCanvas` (up to `2048×3640`, clamped safely to `gl.MAX_TEXTURE_SIZE`), tightly packed row-by-row with horizontal brick/word-wrap layout across all 60 languages using clean multi-script serif/sans fallbacks, centered glowing `"I love you"` anchor tile, recording exact normalized bounding boxes for `findPhraseAt`.
- [ ] Step 2: Build WebGL shader pipeline: dual textures (`uTextAtlas` with mipmaps/linear filtering, `uPhoto` cover-cropped to 9:16), multi-tap radial zoom blur during pull-out, multi-tap directional horizontal motion blur scaled by pan velocity, warm espresso→amber→cream color grading preserving rosy warmth in saturated warm skin/lip regions, multi-sample soft bloom around bright highlights and cursor spotlight, and smooth top/bottom/edge vignette.
- [ ] Step 3: Composite WebGL output synchronously onto `outCanvas` (2D context), then draw crisp anti-aliased captions (*"one love, every language"*, *"until it became you"*), subtle cursor reticle ring, and frosted pill tooltip showing the exact hit-tested language directly above the reticle.

### Task 3: Website UI, Audio Mixing, Recording & End Popup
**Files:**
- Create: `d:/new idea/index.html`
- Create: `d:/new idea/styles.css`
- Create: `d:/new idea/app.js`

**Interfaces:**
- Consumes: `PortraitRenderer`, `DURATION_MS`, `pickRecorderMimeType`.
- Implements 3 strict states:
  1. `upload`: Dark warm-gold glassmorphic landing page with **Image Upload** (required, drag-and-drop + preview thumbnail + clear button), **Audio Upload** (optional, drag-and-drop + duration/format readout + quick preview play toggle before starting + clear button), inline validation errors for corrupt/invalid files, and **Start Animation** primary CTA.
  2. `playing`: Full-viewport dark stage displaying the 9:16 animation canvas only — **no stop/pause/cancel button**, **no download button**, **no progress scrubber**. Mixes decoded audio via Web Audio API to both speakers and `MediaStreamDestination` (looping gently if shorter than 15.5s, fading out smoothly over `14.5s–15.5s`), records `outCanvas.captureStream(30)` + audio track with `MediaRecorder`.
  3. `done`: Keeps the completed glowing portrait gently behind a frosted **Download Popup** showing format (`MP4`/`WebM`), file size, duration (`15.5s`), primary **Download Video** button, **Replay**, and **New Photo**.

- [ ] Step 1: Write semantic `index.html` and polished dark romantic editorial `styles.css` (warm espresso `#080503`, gold/cream accents, mobile-responsive 9:16 stage, zero clutter).
- [ ] Step 2: Implement `app.js` state machine, file validation, Web Audio decoding/looping/fade-out, `MediaRecorder` lifecycle, exact 15.5s `rAF` playback loop, graceful fallbacks, and clean object URL/resource disposal.

### Task 4: Automated & Live Browser Verification
- [ ] Step 1: Run `node test/unit.mjs` to verify core logic passes.
- [ ] Step 2: Generate a realistic sample portrait PNG + short synthetic WAV audio file in scratch directory, serve `d:\new idea` locally, and verify end-to-end in the browser subagent:
  - Upload page shows image & audio controls, no download button.
  - Uploading both enables Start Animation and shows previews.
  - Playing screen shows **no stop/pause button** and **no download button**.
  - Visually inspect frames during intro zoom-out, photo reveal, and focal pans/tooltips.
  - Wait for full 15.5s completion and confirm the **Download Video** popup appears with a non-empty recorded video blob.
- [ ] Step 3: Clean up any temporary test artifacts outside the project if created, and deliver a concise summary with clickable file links and how to run it.
