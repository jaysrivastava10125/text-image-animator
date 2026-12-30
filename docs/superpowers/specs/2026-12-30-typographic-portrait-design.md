# Typographic Portrait Animation Web App — Design

## Intent & Why
Build a fast, private, client-side web app inspired by the 60-language `"I love you"` typographic portrait animation. A user uploads any photo and optionally an audio file right on the website, watches the full 15.5-second uninterrupted animation play from start to finish, and then receives a download popup to save the recorded video (with the uploaded audio mixed in).

## Goals
- Right on the landing page, provide clear **Image Upload** (required) and **Audio Upload** (optional) controls with previews and drag-and-drop support.
- Render the full ~15.5s cinematic animation smoothly at 60 FPS:
  1. Warm glowing opening `"I love you"` centered on deep espresso-black (`#0a0604`), zooming out rapidly with radial/zoom blur as ~14,442 packed phrases across 60 languages appear row-by-row.
  2. Smooth morph (`~3.75s–4.5s`) blending the uploaded photo's luminance and subtle warm/sepia color grade (preserving natural warm/rosy lip/accent hues) pixel-by-pixel across the individual letters, plus soft bloom and edge vignette.
  3. Subtle poetic phase captions (*"one love, every language"* → *"until it became you"*).
  4. Cinematic damped camera pans (`~7.5s–15.5s`) across automatically detected focal spots (salient eyes/face highlight, warm/lip mid-lower region, brightest detail/sparkle region), with velocity-based horizontal directional motion blur during fast pans.
  5. Moving circular reticle cursor, local radial spotlight glow boost, and frosted pill tooltips displaying the exact language name of the phrase directly underneath (`Icelandic`, `Filipino`, `Persian`, `Marathi`, etc.).
- **No stop, pause, skip, or cancel controls** anywhere while the animation is playing.
- **No download control visible** during upload or playback. Only after the full 15.5s animation completes does a **Download Popup** appear with **Download Video**, **Replay**, and **New Photo** actions.
- Mix the uploaded audio directly into the recorded video stream (smoothly faded out at the end; looped gently if shorter than 15.5s). Prefer `video/mp4` when natively supported by `MediaRecorder`, falling back cleanly to `video/webm`.
- Zero backend: all image/audio processing and video recording stay 100% in the browser.

## Non-Goals
- No user accounts, cloud storage, or shareable backend URLs.
- No `giftee.in` watermark or fake `for-her.ts` code overlay.
- No heavy ~30 MB `ffmpeg.wasm` re-encoding bundle (native `MediaRecorder` avoids long post-render waits).

## Anti-Goals (Failure Conditions)
- Showing any stop/pause button or early download button while playback is running.
- Dropping frames or rendering blurry text when deeply zoomed into a phrase.
- Hardcoding portrait coordinates that zoom onto empty background for non-matching photos.
- Displaying a mismatched language name in the tooltip pill that doesn't match the phrase under the cursor.

## Constraints
- Single-page static app in `d:\new idea` with zero build step (`index.html`, `styles.css`, `languages.js`, `app.js`).
- Works in modern Chromium/Firefox/Safari browsers; no CORS taint because files come from local `<input type="file">`.
- `requestAnimationFrame` drives both the live WebGL preview and the `canvas.captureStream(30)` (or 60) recording track; composite canvas (WebGL + 2D overlay layer for crisp captions, reticle, pill tooltips) ensures the **downloaded video matches what the user sees on screen**.

## Approaches Considered
1. **Plain HTML/CSS/JS + Offscreen Canvas Text Atlas + WebGL Shader + Web Audio + MediaRecorder (Chosen)**
   - Zero build step, instant load, 100% private client-side execution, GPU-accelerated per-pixel masking, warm grading, bloom, radial zoom blur, and directional pan blur at 60 FPS. Native `MediaRecorder` records directly with zero post-wait (MP4 if supported, else WebM).
2. **Vite + React/TypeScript + Canvas 2D + MediaRecorder**
   - Adds `node_modules` and build overhead with slower software blur/bloom.
3. **Approach 1 + FFmpeg.wasm**
   - Guarantees `.mp4` across older browsers but adds ~25–30 MB WASM download and slow post-animation encoding wait.

**Selected:** Approach 1 — best speed, visual fidelity, efficiency, and simplicity.

## Architecture Calls
- **Dual-layer rendering → Single recorded composite:**
  - `glCanvas` (offscreen WebGL, 1080×1920 vertical 9:16 internal resolution — wait, crisp 720×1280 or 1080×1920 scalable option: use 720×1280 for rock-solid smooth encoding across laptops, or 1080×1920? Let's use **1080×1920** for the display aspect? Actually WebGL + 2D composite at **720×1280** is 2.25× faster for real-time `MediaRecorder` VP9/H.264 CPU encode while still crisp HD vertical! Even better: detect DPR/performance or default cleanly to **720×1280** or **900×1600** — let's use **720×1280** as the internal video encode size and display cleanly scaled to viewport height so recording never stutters or drops frames).
  - `textAtlasCanvas` (offscreen high-res 2D canvas, e.g., **2048×3640** or tiled **2048×2048** / **2048×3640** single atlas well under every GPU's `MAX_TEXTURE_SIZE` of 4096+, holding ~14,442 packed phrases? Wait: let's measure exact density carefully so phrases are crisp when zoomed 5–8×!). Actually we can verify `gl.getParameter(gl.MAX_TEXTURE_SIZE)` and use `min(4096, maxSize)` height (e.g. **2048×3640** or **2304×4096**) with mipmaps (`LINEAR_MIPMAP_LINEAR` + anisotropic filtering if available)! That gives razor-sharp text zoomed out (no shimmer) AND crisp letters zoomed in!
  - `outCanvas` (visible 2D composite canvas at recording resolution, e.g. `720×1280` or `1080×1920` — wait, let's verify WebGL `drawImage(glCanvas)` speed at `720×1280` vs `1080×1920` in headless/real browser if possible, defaulting to `720×1280` with `preserveDrawingBuffer: false` copied synchronously inside the same `rAF` frame!). Copying `glCanvas` onto `outCanvas` and drawing crisp captions, reticle ring, vignette/sparkle accents, and frosted pill tooltips directly onto `outCanvas` guarantees that **every overlay appears inside the downloaded video**.
- **60 real `"I love you"` translations** in `languages.js` across Latin, Devanagari, Bengali, Gujarati, Telugu, Tamil, Kannada, Malayalam, Punjabi, Arabic, Persian, Urdu, Hebrew, Armenian, Greek, Cyrillic, Chinese, Japanese, Korean, Thai, Georgian, etc., using clean system font fallback stacks so every script renders cleanly with zero broken boxes.
- **Deterministic focal-point detection (`detectFocalPoints`)** analyzes the center-cropped uploaded photo on a small `96×170` grid to pick 3 distinct, well-spaced salient targets:
  1. Upper-face / high-contrast detail (eyes/brows region: upper-middle band, high edge energy + brightness contrast)
  2. Warm/mid-lower feature (smile/lips region: middle-lower band, boosted by warmth/red-saturation + local contrast)
  3. Brightest specular/side highlight (pearl/jewelry/rim-light region: outer/lower-mid peak luminance far from points 1 & 2)
- **Audio handling:** `<audio>` element or Web Audio `AudioBufferSourceNode` decoded once via `AudioContext.decodeAudioData()` (safer for looping, exact fade-out gain envelope at `14.5s–15.5s`, clean capture into `MediaStreamDestination`, and zero autoplay lag since `Start Animation` is a user gesture!). Play both to speakers (`ctx.destination`) AND to `dest` (`MediaStreamDestination`) so the user hears it AND it's embedded in the saved video.
- **Strict UX flow:**
  - `upload` screen: drag-and-drop photo zone + optional audio drop zone + audio preview/duration pill + photo thumbnail + `Start Animation` button (disabled until an image is chosen). Note that downloading happens after the animation completes.
  - `playing` screen: full-viewport dark stage displaying the 9:16 animation canvas with **no stop/pause/cancel button** and **no download button**.
  - `done` state: keeps the completed portrait glowing gently behind a clean frosted modal popup displaying video preview/size/format, **Download Video** primary button, **Replay** button, and **Upload New Photo** button.
  - Handle edge cases cleanly: corrupt/non-image file error, invalid audio file error, `MediaRecorder` unavailable fallback notice, Safari/Firefox mime-type selection (`video/mp4;codecs=avc1.42E01E,mp4a.40.2` → `video/mp4` → `video/webm;codecs=vp9,opus` → `video/webm;codecs=vp8,opus` → `video/webm`).

## Left to Builder
- Exact easing curves, glow radii, warm color-grade matrices, typography spacing, and exact CSS styling for the dark romantic editorial UI.
- Exact `detectFocalPoints` weighting parameters so both portraits and general photos yield pleasing pans.
- Exact `15.5s` timeline pacing matching the reference video (opening glow `0–0.6s`, pull-out `0.6–3.7s`, morph `3.7–4.5s`, portrait hold `4.5–7.2s`, focal pan 1 `7.2–9.4s`, pan 2 `9.4–11.8s`, pan 3 `11.8–14.5s`, final settle/glow `14.5–15.5s`).
