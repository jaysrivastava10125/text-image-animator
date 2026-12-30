import {
  createRandomQuotePicker,
  buildCustomLineSet,
  THOUSAND_PLUS_LOVE_SET,
} from "./poetry.js";
import { buildMultilingualPortrait, FONT_STACK } from "./portrait.js";
import { buildAutoSoundtrack } from "./soundtrack.js";
import {
  ANIM_DURATION_MS,
  ANIM_DURATION_SEC,
  clamp,
  clampPan,
  zoomAtPoint,
  lookupHoveredPhrase,
  buildImageTheme,
  sampleSyncedAnimTimeline,
  selectBestAudioSegment,
  pickRecorderMimeType,
} from "./viewer.js";

const el = {
  uploadView: document.getElementById("uploadView"),
  viewerView: document.getElementById("viewerView"),
  imageDropZone: document.getElementById("imageDropZone"),
  imageInput: document.getElementById("imageInput"),
  imageEmptyState: document.getElementById("imageEmptyState"),
  imagePreviewState: document.getElementById("imagePreviewState"),
  imageThumb: document.getElementById("imageThumb"),
  imageName: document.getElementById("imageName"),
  imageDims: document.getElementById("imageDims"),
  clearImageBtn: document.getElementById("clearImageBtn"),
  colorChips: Array.from(document.querySelectorAll(".mode-chip")),
  customTextInput: document.getElementById("customTextInput"),
  clearCustomTextBtn: document.getElementById("clearCustomTextBtn"),
  audioInput: document.getElementById("audioInput"),
  audioPickBtn: document.getElementById("audioPickBtn"),
  audioStatus: document.getElementById("audioStatus"),
  clearAudioBtn: document.getElementById("clearAudioBtn"),
  errorBanner: document.getElementById("errorBanner"),
  generateBtn: document.getElementById("generateBtn"),
  uploadAnimateBtn: document.getElementById("uploadAnimateBtn"),
  viewport: document.getElementById("viewport"),
  portraitCanvas: document.getElementById("portraitCanvas"),
  hoverGlow: document.getElementById("hoverGlow"),
  hoverRing: document.getElementById("hoverRing"),
  hoverBox: document.getElementById("hoverBox"),
  hoverTooltip: document.getElementById("hoverTooltip"),
  hoverLang: document.getElementById("hoverLang"),
  zoomHint: document.getElementById("zoomHint"),
  poemCard: document.getElementById("poemCard"),
  meaningBadge: document.getElementById("meaningBadge"),
  zoomBadge: document.getElementById("zoomBadge"),
  poemText: document.getElementById("poemText"),
  hoveredPhraseMeta: document.getElementById("hoveredPhraseMeta"),
  toolbar: document.getElementById("toolbar"),
  zoomOutBtn: document.getElementById("zoomOutBtn"),
  resetZoomBtn: document.getElementById("resetZoomBtn"),
  zoomInBtn: document.getElementById("zoomInBtn"),
  animateBtn: document.getElementById("animateBtn"),
  colorToggleBtn: document.getElementById("colorToggleBtn"),
  newLineBtn: document.getElementById("newLineBtn"),
  customQuoteBtn: document.getElementById("customQuoteBtn"),
  regenerateBtn: document.getElementById("regenerateBtn"),
  saveBtn: document.getElementById("saveBtn"),
  newPhotoBtn: document.getElementById("newPhotoBtn"),
  quoteModal: document.getElementById("quoteModal"),
  modalQuoteInput: document.getElementById("modalQuoteInput"),
  applyQuoteBtn: document.getElementById("applyQuoteBtn"),
  randomQuoteModalBtn: document.getElementById("randomQuoteModalBtn"),
  cancelQuoteBtn: document.getElementById("cancelQuoteBtn"),
  animModal: document.getElementById("animModal"),
  videoDetails: document.getElementById("videoDetails"),
  recorderNotice: document.getElementById("recorderNotice"),
  downloadVideoBtn: document.getElementById("downloadVideoBtn"),
  replayAnimBtn: document.getElementById("replayAnimBtn"),
  backToZoomBtn: document.getElementById("backToZoomBtn"),
};

const dispCtx = el.portraitCanvas.getContext("2d", { alpha: false });
const sliceCanvas = document.createElement("canvas");
const sliceCtx = sliceCanvas.getContext("2d", { alpha: false });
const motionCanvas = document.createElement("canvas");
const motionCtx = motionCanvas.getContext("2d", { alpha: false });
const quotePicker = createRandomQuotePicker();

const COLOR_MODES = ["ivory", "sepia", "color"];
const COLOR_LABELS = {
  ivory: "Ivory Gold",
  sepia: "Warm Sepia",
  color: "True Color",
};

let selectedFile = null;
let thumbUrl = null;
let selectedAudioFile = null;
let audioBuffer = null;
let audioCtx = null;

let generatedCanvas = null;
let gradedLayer = null;
let underlayLayer = null;
let baseFontPx = 12;
let focalPoints = [];
let imageProfile = null;
let activeTheme = null;
let lastAudioSegment = null;
let generatedW = 0;
let generatedH = 0;
let rowBuckets = [];
let rowCount = 0;
let activeLineSet = THOUSAND_PLUS_LOVE_SET;
let useMixedDefault = true;
let colorMode = "ivory"; // "ivory" | "sepia" | "color"

let viewW = 0;
let viewH = 0;
let fitW = 0;
let fitH = 0;
let dpr = 1;

let zoom = 1;
let panX = 0;
let panY = 0;
let seedCounter = Date.now();
let lastPointerX = null;
let lastPointerY = null;
let paintRafId = null;

let isAnimating = false;
let animRafId = null;
let recordedBlobUrl = null;
let recordedExt = "webm";

// Drag & pinch state
const activePointers = new Map();
let dragStartX = 0;
let dragStartY = 0;
let dragStartPanX = 0;
let dragStartPanY = 0;
let pinchStartDist = 0;
let pinchStartZoom = 1;
let lastTapTime = 0;
let isDragging = false;

function setError(message) {
  if (!message) {
    el.errorBanner.textContent = "";
    el.errorBanner.classList.add("hidden");
    return;
  }
  el.errorBanner.textContent = message;
  el.errorBanner.classList.remove("hidden");
}

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) throw new Error("Web Audio API is unavailable in this browser.");
    audioCtx = new AudioCtx();
  }
  return audioCtx;
}

function formatDuration(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function clearRecordedVideo() {
  if (recordedBlobUrl) {
    URL.revokeObjectURL(recordedBlobUrl);
    recordedBlobUrl = null;
  }
}

function showView(name) {
  el.uploadView.classList.toggle("hidden", name !== "upload");
  el.viewerView.classList.toggle("hidden", name !== "viewer");
  if (name !== "viewer") hideHover();
}

function hideHover() {
  el.hoverGlow.classList.add("hidden");
  el.hoverRing.classList.add("hidden");
  el.hoverTooltip.classList.add("hidden");
  el.hoverBox.classList.add("hidden");
  el.hoveredPhraseMeta.classList.add("hidden");
}

function getCenterY(z = zoom) {
  if (isAnimating) return viewH * 0.5;
  const lift = Math.max(0, 1 - (z - 1) / 0.5);
  return viewH * (0.5 - 0.05 * lift);
}

function getDrawRect(camX = null, camY = null, z = zoom) {
  const w = fitW * z;
  const h = fitH * z;
  if (camX !== null && camY !== null) {
    return {
      x: viewW * 0.5 - camX * w,
      y: viewH * 0.5 - camY * h,
      w,
      h,
    };
  }
  return {
    x: viewW * 0.5 + panX - w * 0.5,
    y: getCenterY(z) + panY - h * 0.5,
    w,
    h,
  };
}

/**
 * Draw razor-sharp live vector text for the visible viewport region, multiplied by the
 * sharpened high-contrast photo layer. Keeps letters crisp as print ink at ANY zoom level!
 */
function renderRectToDisplay(r, activeZoom) {
  dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dispCtx.fillStyle = "#030201";
  dispCtx.fillRect(0, 0, viewW, viewH);

  const vx0 = Math.max(0, r.x);
  const vy0 = Math.max(0, r.y);
  const vx1 = Math.min(viewW, r.x + r.w);
  const vy1 = Math.min(viewH, r.y + r.h);
  if (vx1 <= vx0 || vy1 <= vy0) return;

  const dw = vx1 - vx0;
  const dh = vy1 - vy0;

  // Use true live vector text rendering whenever zoomed in (activeZoom >= 1.35)!
  const useLiveVector = activeZoom >= 1.35 && gradedLayer && underlayLayer && rowBuckets.length > 0;
  if (!useLiveVector) {
    const sx = ((vx0 - r.x) / r.w) * generatedW;
    const sy = ((vy0 - r.y) / r.h) * generatedH;
    const sw = (dw / r.w) * generatedW;
    const sh = (dh / r.h) * generatedH;
    dispCtx.imageSmoothingEnabled = true;
    dispCtx.imageSmoothingQuality = "high";
    dispCtx.drawImage(generatedCanvas, sx, sy, sw, sh, vx0, vy0, dw, dh);
    return;
  }

  // Ensure offscreen slice matches Retina/HiDPI display canvas 1:1.
  const targetSW = el.portraitCanvas.width;
  const targetSH = el.portraitCanvas.height;
  if (sliceCanvas.width !== targetSW || sliceCanvas.height !== targetSH) {
    sliceCanvas.width = targetSW;
    sliceCanvas.height = targetSH;
  }

  sliceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sliceCtx.fillStyle = "#000000";
  sliceCtx.fillRect(0, 0, viewW, viewH);

  // STRICT clip to the visible portrait rect so border letters NEVER bleed outside un-multiplied as white!
  sliceCtx.save();
  sliceCtx.beginPath();
  sliceCtx.rect(vx0, vy0, dw, dh);
  sliceCtx.clip();

  const liveFontPx = baseFontPx * (r.w / generatedW);
  sliceCtx.font = `600 ${liveFontPx.toFixed(2)}px ${FONT_STACK}`;
  sliceCtx.textBaseline = "top";
  sliceCtx.fillStyle = "#ffffff";

  // Draw ONLY rows & phrases intersecting the visible viewport for silky 60 FPS performance.
  const row0 = Math.max(0, Math.floor(((vy0 - r.y) / r.h) * rowCount) - 1);
  const row1 = Math.min(rowBuckets.length - 1, Math.ceil(((vy1 - r.y) / r.h) * rowCount) + 1);

  for (let row = row0; row <= row1; row++) {
    const bucket = rowBuckets[row];
    for (let i = 0; i < bucket.length; i++) {
      const b = bucket[i];
      const bx = r.x + b.x * r.w;
      const bw = b.w * r.w;
      if (bx + bw < vx0 || bx > vx1) continue;
      const by = r.y + b.y * r.h;

      if (b.rtl) {
        sliceCtx.direction = "rtl";
        sliceCtx.textAlign = "right";
        sliceCtx.fillText(b.text, bx + bw, by);
      } else {
        sliceCtx.direction = "ltr";
        sliceCtx.textAlign = "left";
        sliceCtx.fillText(b.text, bx, by);
      }
    }
  }
  sliceCtx.textAlign = "left";
  sliceCtx.direction = "ltr";

  // Multiply using the FULL exact portrait rect inside the clip—zero sub-pixel seam or white border leak!
  sliceCtx.globalCompositeOperation = "multiply";
  sliceCtx.imageSmoothingEnabled = true;
  sliceCtx.imageSmoothingQuality = "high";
  sliceCtx.drawImage(gradedLayer, 0, 0, gradedLayer.width, gradedLayer.height, r.x, r.y, r.w, r.h);
  sliceCtx.globalCompositeOperation = "source-over";
  sliceCtx.restore();

  // Subtle un-lifted photo depth + razor-sharp vector text strictly clipped to the portrait rect.
  dispCtx.save();
  dispCtx.beginPath();
  dispCtx.rect(vx0, vy0, dw, dh);
  dispCtx.clip();

  dispCtx.globalAlpha = 0.28;
  dispCtx.imageSmoothingEnabled = true;
  dispCtx.imageSmoothingQuality = "high";
  dispCtx.drawImage(underlayLayer, 0, 0, underlayLayer.width, underlayLayer.height, r.x, r.y, r.w, r.h);

  dispCtx.globalAlpha = 1.0;
  dispCtx.globalCompositeOperation = "screen";
  dispCtx.drawImage(sliceCanvas, 0, 0, viewW, viewH);
  dispCtx.globalCompositeOperation = "source-over";

  // Exact matching radial vignette so zoom=1x (pre-baked) and zoom>=1.35x (live vector) share identical borders!
  const vcx = r.x + r.w * 0.5;
  const vcy = r.y + r.h * 0.5;
  const rInner = Math.max(r.w, r.h) * 0.52;
  const rOuter = Math.hypot(r.w * 0.5, r.h * 0.5) * 1.18;
  const vig = dispCtx.createRadialGradient(vcx, vcy, rInner, vcx, vcy, rOuter);
  vig.addColorStop(0, "rgba(3, 2, 1, 0)");
  vig.addColorStop(0.84, "rgba(3, 2, 1, 0.10)");
  vig.addColorStop(1, "rgba(3, 2, 1, 0.36)");
  dispCtx.fillStyle = vig;
  dispCtx.fillRect(vx0, vy0, dw, dh);

  dispCtx.restore();
}

function paintViewport() {
  paintRafId = null;
  if (!generatedCanvas || viewW <= 0 || viewH <= 0 || isAnimating) return;

  const r = getDrawRect();
  renderRectToDisplay(r, zoom);
  el.zoomBadge.textContent = `${Math.round(zoom * 100)}%`;

  if (lastPointerX !== null && lastPointerY !== null) {
    updateHoverAt(lastPointerX, lastPointerY);
  }
}

function schedulePaint() {
  if (!isAnimating && paintRafId === null) {
    paintRafId = requestAnimationFrame(paintViewport);
  }
}

function drawRoundRectPath(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}

function mixAudioBufferToMono(buffer) {
  const len = buffer.length;
  const channels = buffer.numberOfChannels;
  if (channels <= 1) return buffer.getChannelData(0);
  const mono = new Float32Array(len);
  for (let c = 0; c < channels; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) mono[i] += ch[i];
  }
  const inv = 1 / channels;
  for (let i = 0; i < len; i++) mono[i] *= inv;
  return mono;
}

/**
 * Render the exact Video-92126.mp4 animation frame:
 * - While reveal < 1: uniform warm champagne wall of multilingual words expanding from center,
 *   morphing smoothly into the high-contrast photo-masked portrait!
 * - Radial zoom-out edge streaks during pull-out (0.6..3.8s)
 * - Horizontal velocity-based directional streaks during focal whip-pans (7.1..14.2s)
 * - Crisp live vector text during every close-up hold!
 */
function renderVideoAnimFrame(st, r) {
  const targetSW = el.portraitCanvas.width;
  const targetSH = el.portraitCanvas.height;
  if (sliceCanvas.width !== targetSW || sliceCanvas.height !== targetSH) {
    sliceCanvas.width = targetSW;
    sliceCanvas.height = targetSH;
  }
  if (motionCanvas.width !== targetSW || motionCanvas.height !== targetSH) {
    motionCanvas.width = targetSW;
    motionCanvas.height = targetSH;
  }

  const vx0 = Math.max(0, r.x);
  const vy0 = Math.max(0, r.y);
  const vx1 = Math.min(viewW, r.x + r.w);
  const vy1 = Math.min(viewH, r.y + r.h);

  // 1) Pure deep espresso base.
  dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dispCtx.fillStyle = "#060302";
  dispCtx.fillRect(0, 0, viewW, viewH);

  if (vx1 <= vx0 || vy1 <= vy0) return;
  const dw = vx1 - vx0;
  const dh = vy1 - vy0;

  // 2) Draw the photo-masked live vector / 4K portrait cleanly when reveal > 0.01.
  if (st.reveal > 0.01) {
    renderRectToDisplay(r, st.zoom);
  }

  // 3) Draw the uniform glowing warm champagne text wall while opening pull-out / morph runs (reveal < 0.99).
  if (st.reveal < 0.99) {
    sliceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sliceCtx.fillStyle = "#060302";
    sliceCtx.fillRect(0, 0, viewW, viewH);

    sliceCtx.save();
    sliceCtx.beginPath();
    sliceCtx.rect(vx0, vy0, dw, dh);
    sliceCtx.clip();

    const liveFontPx = clamp(baseFontPx * (r.w / generatedW), 6, 92);
    sliceCtx.font = `600 ${liveFontPx.toFixed(2)}px ${FONT_STACK}`;
    sliceCtx.textBaseline = "top";

    const row0 = Math.max(0, Math.floor(((vy0 - r.y) / r.h) * rowCount) - 1);
    const row1 = Math.min(rowBuckets.length - 1, Math.ceil(((vy1 - r.y) / r.h) * rowCount) + 1);
    const spreadRad = st.wordSpread * 1.48;

    for (let row = row0; row <= row1; row++) {
      const bucket = rowBuckets[row];
      for (let i = 0; i < bucket.length; i++) {
        const b = bucket[i];
        const bx = r.x + b.x * r.w;
        const bw = b.w * r.w;
        if (bx + bw < vx0 || bx > vx1) continue;
        const by = r.y + b.y * r.h;

        // Surrounding phrases wake up radially outward from the center hero phrase.
        const dist = Math.hypot(b.x + b.w * 0.5 - 0.5, (b.y + b.h * 0.5 - 0.5) * 1.35);
        const vis = st.wordSpread >= 0.92 ? 1 : clamp((spreadRad - dist) / 0.42, 0.08, 1);
        const centerWarmth = Math.exp(-dist * 1.4);
        const cr = Math.round(145 + 110 * centerWarmth);
        const cg = Math.round(92 + 124 * centerWarmth);
        const cb = Math.round(48 + 132 * centerWarmth);
        sliceCtx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(vis * 0.95).toFixed(3)})`;

        if (b.rtl) {
          sliceCtx.direction = "rtl";
          sliceCtx.textAlign = "right";
          sliceCtx.fillText(b.text, bx + bw, by);
        } else {
          sliceCtx.direction = "ltr";
          sliceCtx.textAlign = "left";
          sliceCtx.fillText(b.text, bx, by);
        }
      }
    }
    sliceCtx.textAlign = "left";
    sliceCtx.direction = "ltr";
    sliceCtx.restore();

    // Cross-fade smoothly from uniform wall -> revealed photo-masked portrait!
    dispCtx.save();
    dispCtx.beginPath();
    dispCtx.rect(vx0, vy0, dw, dh);
    dispCtx.clip();
    dispCtx.globalAlpha = 1 - st.reveal;
    dispCtx.drawImage(sliceCanvas, 0, 0, viewW, viewH);
    dispCtx.restore();
  }

  // 4) Cinematic radial zoom-out blur streaks during pull-out (matches Video-92126.mp4 00:01.5-00:03.5)!
  if (st.radialBlur > 0.04) {
    motionCtx.setTransform(1, 0, 0, 1, 0, 0);
    motionCtx.drawImage(el.portraitCanvas, 0, 0);

    dispCtx.save();
    dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dispCtx.beginPath();
    dispCtx.rect(vx0, vy0, dw, dh);
    dispCtx.clip();
    for (let s = 1; s <= 4; s++) {
      const sc = 1 + st.radialBlur * 0.032 * s;
      const alpha = (0.20 - s * 0.032) * st.radialBlur;
      dispCtx.globalAlpha = alpha;
      const sw = viewW * sc;
      const sh = viewH * sc;
      dispCtx.drawImage(motionCanvas, (viewW - sw) * 0.5, (viewH - sh) * 0.5, sw, sh);
    }
    dispCtx.restore();
  }

  // 5) Silky velocity-based horizontal motion-blur streaks during focal whip-pans (00:09 & 00:12-00:13)!
  const panStrength = Math.hypot(st.panBlurX, st.panBlurY);
  if (panStrength > 0.06) {
    motionCtx.setTransform(1, 0, 0, 1, 0, 0);
    motionCtx.drawImage(el.portraitCanvas, 0, 0);

    dispCtx.save();
    dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dispCtx.beginPath();
    dispCtx.rect(vx0, vy0, dw, dh);
    dispCtx.clip();
    const ox = st.panBlurX * 38;
    const oy = st.panBlurY * 14;
    for (let s = 1; s <= 4; s++) {
      const frac = s / 4;
      const alpha = (0.24 - s * 0.04) * Math.min(1, panStrength * 1.4);
      dispCtx.globalAlpha = alpha;
      dispCtx.drawImage(motionCanvas, ox * frac, oy * frac, viewW, viewH);
      dispCtx.drawImage(motionCanvas, -ox * frac, -oy * frac, viewW, viewH);
    }
    dispCtx.restore();
  }

  // 6) Crisp glowing vector hero phrase customized to the image theme (auto-fits width cleanly!).
  if (st.heroAlpha > 0.01) {
    const heroText = activeTheme?.heroLine || activeLineSet.english;
    dispCtx.save();
    dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const heroScale = clamp(st.zoom / 6.0, 0.30, 1.15);
    dispCtx.translate(viewW * 0.5, viewH * 0.5);
    dispCtx.scale(heroScale, heroScale);
    dispCtx.globalAlpha = st.heroAlpha;

    let heroSize = clamp(Math.round(Math.min(viewW, viewH) * 0.088), 30, 78);
    dispCtx.font = `700 ${heroSize}px "Georgia", "Palatino Linotype", serif`;
    const maxLineW = viewW * 0.88;
    const measuredW = dispCtx.measureText(heroText).width;
    if (measuredW > maxLineW && measuredW > 0) {
      heroSize = Math.max(20, Math.floor(heroSize * (maxLineW / measuredW)));
      dispCtx.font = `700 ${heroSize}px "Georgia", "Palatino Linotype", serif`;
    }
    dispCtx.textAlign = "center";
    dispCtx.textBaseline = "middle";

    dispCtx.shadowColor = "rgba(255, 174, 88, 0.92)";
    dispCtx.shadowBlur = 42;
    dispCtx.fillStyle = "#ffe8c6";
    dispCtx.fillText(heroText, 0, 0);

    dispCtx.shadowColor = "rgba(255, 228, 186, 0.85)";
    dispCtx.shadowBlur = 16;
    dispCtx.fillStyle = "#fff8ee";
    dispCtx.fillText(heroText, 0, 0);
    dispCtx.restore();
  }
}

function drawAnimOverlay(state, r, latchedPhrase, audioSegment) {
  dispCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Top subtle framing scrim.
  const topGrad = dispCtx.createLinearGradient(0, 0, 0, 128);
  topGrad.addColorStop(0, "rgba(4, 2, 1, 0.82)");
  topGrad.addColorStop(1, "rgba(4, 2, 1, 0)");
  dispCtx.fillStyle = topGrad;
  dispCtx.fillRect(0, 0, viewW, 128);

  // Two-phase italic serif captions matching Video-92126.mp4!
  if (state.captionAlpha > 0.01) {
    dispCtx.save();
    dispCtx.globalAlpha = state.captionAlpha;
    dispCtx.textAlign = "center";
    dispCtx.textBaseline = "middle";
    dispCtx.shadowColor = "rgba(0, 0, 0, 0.88)";
    dispCtx.shadowBlur = 16;

    const musicTag = audioSegment?.isAuto
      ? `AUTO: ${audioSegment.preset.name.toUpperCase()}`
      : audioSegment
        ? `SONG ${formatDuration(audioSegment.startSec)}–${formatDuration(audioSegment.endSec)}`
        : (imageProfile?.moodLabel || "CINEMATIC").toUpperCase();

    const themeTag = (activeTheme?.themeName || imageProfile?.moodLabel || "CINEMATIC").toUpperCase();
    dispCtx.font = `600 11.5px ${FONT_STACK}`;
    dispCtx.fillStyle = "#f2be83";
    dispCtx.fillText(
      `${themeTag}  ·  ${musicTag}`,
      viewW * 0.5,
      36
    );

    const mainCaption =
      state.captionPhase === "pull"
        ? activeTheme?.pullCaption || "every word, every shade"
        : activeTheme?.revealCaption || "until the frame came alive";

    dispCtx.font = `italic 400 ${clamp(viewW * 0.036, 22, 36)}px "Georgia", "Palatino Linotype", serif`;
    dispCtx.fillStyle = "#fff5e6";
    dispCtx.fillText(mainCaption, viewW * 0.5, 74);
    dispCtx.restore();
  }

  // Hollow circular cursor reticle + lush glowing circular spotlight + frosted language pill tooltip.
  if (state.reticleAlpha > 0.01) {
    const rx = r.x + state.camX * r.w;
    const ry = r.y + state.camY * r.h;
    const haloRadius = 92 + state.beatPulse * 26 + state.energy * 18;

    dispCtx.save();
    dispCtx.globalAlpha = state.reticleAlpha;

    // Warm screen-blended circular spotlight lighting up the text right underneath.
    dispCtx.globalCompositeOperation = "screen";
    const spot = dispCtx.createRadialGradient(rx, ry, 4, rx, ry, haloRadius);
    spot.addColorStop(0, `rgba(255, 224, 174, ${(0.34 + state.beatPulse * 0.16).toFixed(3)})`);
    spot.addColorStop(0.45, `rgba(240, 176, 98, ${(0.14 + state.beatPulse * 0.08).toFixed(3)})`);
    spot.addColorStop(1, "rgba(240, 176, 98, 0)");
    dispCtx.fillStyle = spot;
    dispCtx.beginPath();
    dispCtx.arc(rx, ry, haloRadius, 0, Math.PI * 2);
    dispCtx.fill();
    dispCtx.globalCompositeOperation = "source-over";

    dispCtx.beginPath();
    dispCtx.arc(rx, ry, 18 + state.beatPulse * 3.0, 0, Math.PI * 2);
    dispCtx.strokeStyle = "rgba(255, 246, 232, 0.94)";
    dispCtx.lineWidth = 2;
    dispCtx.shadowColor = "rgba(255, 210, 152, 0.85)";
    dispCtx.shadowBlur = 14 + state.beatPulse * 10;
    dispCtx.stroke();
    dispCtx.restore();

    if (state.tooltipAlpha > 0.01 && latchedPhrase) {
      dispCtx.save();
      dispCtx.globalAlpha = state.tooltipAlpha;
      dispCtx.font = `italic 400 18px "Georgia", "Palatino Linotype", serif`;
      const textW = dispCtx.measureText(latchedPhrase.lang).width;
      const pillW = textW + 36;
      const pillH = 38;
      const px = clamp(rx - pillW * 0.5, 16, viewW - pillW - 16);
      const py = Math.max(18, ry - pillH - 28);

      drawRoundRectPath(dispCtx, px, py, pillW, pillH, pillH * 0.5);
      dispCtx.fillStyle = "rgba(16, 10, 7, 0.82)";
      dispCtx.shadowColor = "rgba(0, 0, 0, 0.65)";
      dispCtx.shadowBlur = 16;
      dispCtx.fill();

      dispCtx.shadowBlur = 0;
      dispCtx.strokeStyle = "rgba(255, 232, 200, 0.62)";
      dispCtx.lineWidth = 1.25;
      dispCtx.stroke();

      dispCtx.fillStyle = "#fff5e6";
      dispCtx.textAlign = "center";
      dispCtx.textBaseline = "middle";
      dispCtx.fillText(latchedPhrase.lang, px + pillW * 0.5, py + pillH * 0.5 + 1);
      dispCtx.restore();
    }
  }
}

/**
 * Plays the full uninterrupted 14.5s cinematic animation using live vector typography.
 * NO stop/pause/cancel button and NO download button appear until playback finishes!
 */
async function startCinematicAnimation() {
  if (!generatedCanvas || isAnimating) return;
  isAnimating = true;
  clearRecordedVideo();
  hideHover();

  // Hide all interactive chrome so only the uninterrupted animation is visible.
  el.toolbar.classList.add("hidden");
  el.poemCard.classList.add("hidden");
  el.zoomHint.classList.add("hidden");
  el.animModal.classList.add("hidden");

  // Fit portrait generously inside full viewport during animation.
  const animFitScale = Math.min((viewW - 24) / generatedW, (viewH - 24) / generatedH);
  const savedFitW = fitW;
  const savedFitH = fitH;
  fitW = generatedW * animFitScale;
  fitH = generatedH * animFitScale;

  // Generate a brand-new custom theme & opening hero line tailored to THIS image for EVERY video!
  seedCounter = (seedCounter + 104729) >>> 0;
  activeTheme = buildImageTheme(imageProfile, seedCounter, activeLineSet);
  showMeaningCard(activeLineSet, activeLineSet.translations.length);

  // Select best song segment if user uploaded audio; otherwise automatically synthesize
  // a mood-matched stereo ambient soundtrack right in the browser!
  let activeAudioBuffer = audioBuffer;
  let audioSegment = null;
  if (audioBuffer) {
    const mono = mixAudioBufferToMono(audioBuffer);
    audioSegment = selectBestAudioSegment(
      mono,
      audioBuffer.sampleRate,
      imageProfile,
      ANIM_DURATION_SEC
    );
  } else {
    try {
      const auto = await buildAutoSoundtrack(imageProfile, ANIM_DURATION_SEC);
      activeAudioBuffer = auto.buffer;
      audioSegment = auto;
    } catch {
      activeAudioBuffer = null;
      audioSegment = null;
    }
  }
  lastAudioSegment = audioSegment;

  // Paint frame 0 cleanly (glowing centered hero phrase) before recording starts!
  const initState = sampleSyncedAnimTimeline(0, focalPoints, imageProfile, audioSegment);
  const initRect = getDrawRect(initState.camX, initState.camY, initState.zoom);
  renderVideoAnimFrame(initState, initRect);

  // Web Audio playback + capture mix (works identically for uploaded or auto-picked music!).
  let audioSource = null;
  let audioDest = null;
  let audioGain = null;
  if (activeAudioBuffer) {
    const ctx = ensureAudioContext();
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Proceed silently if autoplay was blocked.
      }
    }
    audioSource = ctx.createBufferSource();
    audioSource.buffer = activeAudioBuffer;
    audioSource.loop = !audioSegment?.isAuto;

    audioGain = ctx.createGain();
    audioDest = ctx.createMediaStreamDestination();
    audioSource.connect(audioGain);
    audioGain.connect(ctx.destination);
    audioGain.connect(audioDest);
  }

  let recorder = null;
  const chunks = [];
  let mimeType = "";
  let recorderAvailable = false;
  let recordStopPromise = Promise.resolve();

  const canCapture =
    typeof el.portraitCanvas.captureStream === "function" &&
    typeof window.MediaRecorder === "function";

  if (canCapture) {
    try {
      const canvasStream = el.portraitCanvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      if (audioDest) tracks.push(...audioDest.stream.getAudioTracks());
      const combined = new MediaStream(tracks);
      mimeType = pickRecorderMimeType((t) => MediaRecorder.isTypeSupported(t));
      const opts = mimeType
        ? { mimeType, videoBitsPerSecond: 5_000_000 }
        : { videoBitsPerSecond: 5_000_000 };
      recorder = new MediaRecorder(combined, opts);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recordStopPromise = new Promise((resolve) => {
        recorder.onstop = () => resolve();
      });
      recorder.start(250);
      recorderAvailable = true;
    } catch {
      recorder = null;
      recorderAvailable = false;
    }
  }

  if (audioSource && audioGain && activeAudioBuffer) {
    const startAt = ensureAudioContext().currentTime + 0.01;
    const offsetSec = Math.max(
      0,
      Math.min(
        Math.max(0, activeAudioBuffer.duration - 0.1),
        audioSegment ? audioSegment.startSec : 0
      )
    );
    audioGain.gain.setValueAtTime(0.001, startAt);
    audioGain.gain.linearRampToValueAtTime(1.0, startAt + 0.35);
    audioGain.gain.setValueAtTime(1.0, startAt + ANIM_DURATION_SEC - 1.1);
    audioGain.gain.linearRampToValueAtTime(0.001, startAt + ANIM_DURATION_SEC);
    audioSource.start(startAt, offsetSec);
  }

  let latchedPhrase = null;
  let lastHoldBucket = -1;
  const startTs = performance.now();

  await new Promise((resolve) => {
    const step = (nowTs) => {
      const elapsedMs = nowTs - startTs;
      const tSec = Math.min(ANIM_DURATION_SEC, elapsedMs / 1000);
      const st = sampleSyncedAnimTimeline(tSec, focalPoints, imageProfile, audioSegment);
      const r = getDrawRect(st.camX, st.camY, st.zoom);

      if (st.tooltipAlpha > 0.01 && (st.holdBucket !== lastHoldBucket || !latchedPhrase)) {
        lastHoldBucket = st.holdBucket;
        latchedPhrase = lookupHoveredPhrase(rowBuckets, rowCount, st.camX, st.camY, 0.04);
      }

      renderVideoAnimFrame(st, r);
      drawAnimOverlay(st, r, latchedPhrase, audioSegment);

      if (elapsedMs >= ANIM_DURATION_MS) {
        animRafId = null;
        resolve();
        return;
      }
      animRafId = requestAnimationFrame(step);
    };
    animRafId = requestAnimationFrame(step);
  });

  if (audioSource) {
    try {
      audioSource.stop();
    } catch {
      // Already stopped.
    }
  }
  if (recorder && recorder.state !== "inactive") {
    recorder.stop();
    await recordStopPromise;
  }

  // Final radiant crisp frame behind the completion popup.
  const endState = sampleSyncedAnimTimeline(ANIM_DURATION_SEC, focalPoints, imageProfile, audioSegment);
  renderRectToDisplay(getDrawRect(endState.camX, endState.camY, endState.zoom), endState.zoom);

  fitW = savedFitW;
  fitH = savedFitH;
  isAnimating = false;

  el.recorderNotice.classList.add("hidden");
  el.downloadVideoBtn.disabled = false;

  if (recorderAvailable && chunks.length > 0) {
    const finalType = mimeType || chunks[0].type || "video/webm";
    const blob = new Blob(chunks, { type: finalType });
    recordedExt = finalType.includes("mp4") ? "mp4" : "webm";
    recordedBlobUrl = URL.createObjectURL(blob);
    const moodText = imageProfile?.moodLabel || "Cinematic";
    const audioNote = lastAudioSegment?.isAuto
      ? ` · ${moodText} · Auto music: ${lastAudioSegment.preset.name}`
      : audioBuffer && lastAudioSegment
        ? ` · ${moodText} · Song ${formatDuration(lastAudioSegment.startSec)}–${formatDuration(lastAudioSegment.endSec)}`
        : ` · ${moodText} · Silent`;
    el.videoDetails.textContent = `${recordedExt.toUpperCase()} · ${formatBytes(blob.size)} · 15.5s${audioNote}`;
  } else {
    el.videoDetails.textContent = "15.5s animation complete";
    el.downloadVideoBtn.disabled = true;
    el.recorderNotice.textContent =
      "Your browser does not support video recording export here. Use Chrome or Edge to save the clip.";
    el.recorderNotice.classList.remove("hidden");
  }

  el.animModal.classList.remove("hidden");
}

function exitAnimModalToZoom() {
  el.animModal.classList.add("hidden");
  el.toolbar.classList.remove("hidden");
  el.poemCard.classList.remove("hidden");
  el.zoomHint.classList.remove("hidden");
  updateFitSize();
}

function downloadRecordedVideo() {
  if (!recordedBlobUrl) return;
  const baseName =
    (selectedFile?.name || "portrait")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .slice(0, 40) || "portrait";
  const a = document.createElement("a");
  a.href = recordedBlobUrl;
  a.download = `${baseName}-${activeLineSet.id}-animated.${recordedExt}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function updateHoverAt(clientX, clientY) {
  if (isAnimating || !generatedCanvas || rowCount === 0 || isDragging || activePointers.size > 1) {
    hideHover();
    return;
  }
  const rect = el.portraitCanvas.getBoundingClientRect();
  const dr = getDrawRect();
  if (dr.w <= 0 || dr.h <= 0) {
    hideHover();
    return;
  }
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;
  const normX = (localX - dr.x) / dr.w;
  const normY = (localY - dr.y) / dr.h;
  const hit = lookupHoveredPhrase(rowBuckets, rowCount, normX, normY);
  if (!hit) {
    hideHover();
    return;
  }

  // Circular glowing spotlight area centered on cursor (matches the reference video!).
  el.hoverGlow.style.left = `${clientX.toFixed(1)}px`;
  el.hoverGlow.style.top = `${clientY.toFixed(1)}px`;
  el.hoverGlow.classList.remove("hidden");

  // Crisp hollow white circular reticle ring at cursor center.
  el.hoverRing.style.left = `${clientX.toFixed(1)}px`;
  el.hoverRing.style.top = `${clientY.toFixed(1)}px`;
  el.hoverRing.classList.remove("hidden");

  const bx = rect.left + dr.x + hit.x * dr.w;
  const by = rect.top + dr.y + hit.y * dr.h;
  const bw = hit.w * dr.w;
  const bh = hit.h * dr.h;
  const pad = Math.min(4, Math.max(1.5, bh * 0.14));
  el.hoverBox.style.left = `${(bx - pad).toFixed(1)}px`;
  el.hoverBox.style.top = `${(by - pad).toFixed(1)}px`;
  el.hoverBox.style.width = `${(bw + pad * 2).toFixed(1)}px`;
  el.hoverBox.style.height = `${(bh + pad * 2).toFixed(1)}px`;
  el.hoverBox.classList.remove("hidden");

  const clampedX = clamp(clientX, 82, window.innerWidth - 82);
  const nearTop = clientY < 74;
  el.hoverTooltip.style.left = `${clampedX.toFixed(1)}px`;
  el.hoverTooltip.style.top = `${(nearTop ? clientY + 56 : clientY - 26).toFixed(1)}px`;
  el.hoverLang.textContent = hit.lang;
  el.hoverTooltip.classList.remove("hidden");

  el.hoveredPhraseMeta.textContent = `${hit.text}  ·  ${hit.lang}`;
  el.hoveredPhraseMeta.classList.remove("hidden");
}

function updateFitSize() {
  const rect = el.viewport.getBoundingClientRect();
  viewW = Math.max(240, rect.width || window.innerWidth);
  viewH = Math.max(240, rect.height || window.innerHeight);
  dpr = Math.min(2, window.devicePixelRatio || 1);

  el.portraitCanvas.width = Math.round(viewW * dpr);
  el.portraitCanvas.height = Math.round(viewH * dpr);

  if (!generatedW || !generatedH) return;
  const availW = Math.max(220, viewW - 36);
  const availH = Math.max(220, viewH - 188);
  const scale = Math.min(availW / generatedW, availH / generatedH);
  fitW = generatedW * scale;
  fitH = generatedH * scale;

  const clamped = clampPan(panX, panY, zoom, fitW, fitH);
  panX = clamped.x;
  panY = clamped.y;
  paintViewport();
}

function setZoomAround(nextZoom, clientX, clientY) {
  const rect = el.portraitCanvas.getBoundingClientRect();
  const cx = clientX !== undefined ? clientX - (rect.left + viewW * 0.5) : 0;
  const cy = clientY !== undefined ? clientY - (rect.top + getCenterY(zoom)) : 0;

  const updated = zoomAtPoint(zoom, panX, panY, nextZoom, cx, cy, fitW, fitH);
  zoom = updated.zoom;
  panX = updated.panX;
  panY = updated.panY;
  schedulePaint();
}

function showMeaningCard(lineSet, languageCount) {
  if (lineSet.isCustom) {
    el.meaningBadge.textContent = "✦ Custom quote";
    el.poemText.textContent = `“${lineSet.english}”`;
  } else if (lineSet.isLibrary) {
    el.meaningBadge.textContent = activeTheme?.badgeLabel || "✦ Poetic Portrait";
    el.poemText.textContent = `“${activeTheme?.heroLine || "Warmth worth keeping"}”`;
  } else if (lineSet.isSingleQuote) {
    el.meaningBadge.textContent = `✦ ${lineSet.topic}`;
    el.poemText.textContent = `“${lineSet.english}”`;
  } else {
    el.meaningBadge.textContent = `✦ ${lineSet.topic} · ${languageCount} languages`;
    el.poemText.textContent = `“${lineSet.english}”`;
  }
  el.poemCard.classList.remove("pulse");
  void el.poemCard.offsetWidth;
  el.poemCard.classList.add("pulse");
}

function syncColorChips() {
  for (const c of el.colorChips) {
    const active = c.dataset.color === colorMode;
    c.classList.toggle("active", active);
    c.setAttribute("aria-checked", String(active));
  }
}

async function handleImageFile(file) {
  if (!file) return;
  setError("");
  if (!file.type.startsWith("image/")) {
    setError("Please select a valid image file (JPG, PNG, or WebP).");
    return;
  }

  const probeUrl = URL.createObjectURL(file);
  try {
    const dims = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => reject(new Error("Could not decode that image file."));
      img.src = probeUrl;
    });

    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    thumbUrl = probeUrl;
    selectedFile = file;

    el.imageThumb.src = thumbUrl;
    el.imageName.textContent = file.name;
    el.imageDims.textContent = `${dims.w} × ${dims.h} px`;
    el.imageEmptyState.classList.add("hidden");
    el.imagePreviewState.classList.remove("hidden");
    el.generateBtn.disabled = false;
    el.uploadAnimateBtn.disabled = false;
  } catch (err) {
    URL.revokeObjectURL(probeUrl);
    setError(err.message || "Could not read that image file.");
  }
}

async function handleAudioFile(file) {
  if (!file) return;
  setError("");
  if (!file.type.startsWith("audio/") && !/\.(mp3|wav|m4a|ogg|aac|flac|webm)$/i.test(file.name)) {
    setError("Please select a valid audio file (MP3, WAV, or M4A).");
    return;
  }
  try {
    const ctx = ensureAudioContext();
    const buf = await file.arrayBuffer();
    audioBuffer = await ctx.decodeAudioData(buf.slice(0));
    selectedAudioFile = file;
    el.audioStatus.textContent = `${file.name} (${formatDuration(audioBuffer.duration)})`;
    el.audioStatus.classList.remove("hidden");
    el.clearAudioBtn.classList.remove("hidden");
  } catch {
    setError("Could not decode that audio file. Try MP3, WAV, or M4A.");
  }
}

function clearAudio() {
  audioBuffer = null;
  selectedAudioFile = null;
  el.audioInput.value = "";
  el.audioStatus.textContent = "";
  el.audioStatus.classList.add("hidden");
  el.clearAudioBtn.classList.add("hidden");
}

function releasePortraitBuffers() {
  if (generatedCanvas) {
    generatedCanvas.width = 0;
    generatedCanvas.height = 0;
  }
  if (gradedLayer) {
    gradedLayer.width = 0;
    gradedLayer.height = 0;
  }
  if (underlayLayer) {
    underlayLayer.width = 0;
    underlayLayer.height = 0;
  }
}

async function renderPortrait({
  pickNewTopic = false,
  keepZoom = false,
  autoAnimate = false,
  ignoreCustom = false,
  triggerBtn = el.generateBtn,
} = {}) {
  if (!selectedFile) return;
  setError("");
  const origLabel = triggerBtn.textContent;
  triggerBtn.disabled = true;
  el.generateBtn.disabled = true;
  el.uploadAnimateBtn.disabled = true;
  triggerBtn.textContent = "Generating…";

  try {
    const customSet = ignoreCustom ? null : buildCustomLineSet(el.customTextInput.value);
    if (customSet) {
      activeLineSet = customSet;
      useMixedDefault = false;
    } else if (pickNewTopic) {
      activeLineSet = quotePicker.pickRandom();
      useMixedDefault = false;
    } else if (useMixedDefault) {
      activeLineSet = THOUSAND_PLUS_LOVE_SET;
    } else {
      activeLineSet = quotePicker.current();
    }
    seedCounter = (seedCounter + 7919) >>> 0;

    const result = await buildMultilingualPortrait(selectedFile, {
      lineSet: activeLineSet,
      colorMode,
      seed: seedCounter,
      maxSide: 3840,
    });

    releasePortraitBuffers();

    generatedCanvas = result.canvas;
    gradedLayer = result.gradedLayer;
    underlayLayer = result.underlayLayer;
    baseFontPx = result.baseFontPx;
    focalPoints = result.focalPoints;
    imageProfile = result.imageProfile;
    activeTheme = buildImageTheme(imageProfile, seedCounter, activeLineSet);
    generatedW = result.width;
    generatedH = result.height;
    rowBuckets = result.rowBuckets;
    rowCount = result.rowCount;

    if (!keepZoom) {
      zoom = 1;
      panX = 0;
      panY = 0;
    }

    el.animModal.classList.add("hidden");
    el.toolbar.classList.remove("hidden");
    el.poemCard.classList.remove("hidden");
    el.zoomHint.classList.remove("hidden");
    showView("viewer");

    el.colorToggleBtn.textContent = `Color: ${COLOR_LABELS[colorMode]}`;
    updateFitSize();
    showMeaningCard(result.lineSet, result.languageCount);
    if (lastPointerX !== null && lastPointerY !== null && keepZoom) {
      updateHoverAt(lastPointerX, lastPointerY);
    }
    if (autoAnimate) {
      await startCinematicAnimation();
    }
  } catch (err) {
    setError(err.message || "Could not generate the portrait.");
  } finally {
    if (triggerBtn !== el.colorToggleBtn) {
      triggerBtn.textContent = origLabel;
    } else {
      el.colorToggleBtn.textContent = `Color: ${COLOR_LABELS[colorMode]}`;
    }
    triggerBtn.disabled = false;
    el.generateBtn.disabled = !selectedFile;
    el.uploadAnimateBtn.disabled = !selectedFile;
  }
}

function saveHighResPng() {
  if (!generatedCanvas) return;
  const prevText = el.saveBtn.textContent;
  el.saveBtn.disabled = true;
  el.saveBtn.textContent = "Saving…";

  generatedCanvas.toBlob(
    (blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const baseName =
          (selectedFile?.name || "portrait")
            .replace(/\.[^.]+$/, "")
            .replace(/[^a-zA-Z0-9_-]+/g, "-")
            .slice(0, 40) || "portrait";
        const a = document.createElement("a");
        a.href = url;
        a.download = `${baseName}-${activeLineSet.id}-4k.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }
      el.saveBtn.textContent = prevText;
      el.saveBtn.disabled = false;
    },
    "image/png"
  );
}

for (const chip of el.colorChips) {
  chip.addEventListener("click", () => {
    colorMode = COLOR_MODES.includes(chip.dataset.color) ? chip.dataset.color : "ivory";
    syncColorChips();
  });
}

el.customTextInput.addEventListener("input", () => {
  el.clearCustomTextBtn.classList.toggle("hidden", !el.customTextInput.value.trim());
});
el.clearCustomTextBtn.addEventListener("click", () => {
  el.customTextInput.value = "";
  el.clearCustomTextBtn.classList.add("hidden");
  el.customTextInput.focus();
});

el.audioPickBtn.addEventListener("click", () => el.audioInput.click());
el.audioInput.addEventListener("change", () => {
  const file = el.audioInput.files && el.audioInput.files[0];
  if (file) handleAudioFile(file);
});
el.clearAudioBtn.addEventListener("click", clearAudio);

el.imageDropZone.addEventListener("click", (e) => {
  if (e.target.closest("button")) return;
  el.imageInput.click();
});
el.imageDropZone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    el.imageInput.click();
  }
});
el.imageInput.addEventListener("change", () => {
  const file = el.imageInput.files && el.imageInput.files[0];
  if (file) handleImageFile(file);
});
el.imageDropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  el.imageDropZone.classList.add("drag-over");
});
el.imageDropZone.addEventListener("dragleave", () => {
  el.imageDropZone.classList.remove("drag-over");
});
el.imageDropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  el.imageDropZone.classList.remove("drag-over");
  const file = e.dataTransfer?.files?.[0];
  if (file) handleImageFile(file);
});

el.clearImageBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  el.imageInput.click();
});

el.generateBtn.addEventListener("click", () => {
  useMixedDefault = true;
  renderPortrait({ pickNewTopic: false, keepZoom: false, triggerBtn: el.generateBtn });
});
el.uploadAnimateBtn.addEventListener("click", () => {
  useMixedDefault = true;
  renderPortrait({ pickNewTopic: false, keepZoom: false, autoAnimate: true, triggerBtn: el.uploadAnimateBtn });
});
el.animateBtn.addEventListener("click", startCinematicAnimation);
el.colorToggleBtn.addEventListener("click", () => {
  const nextIdx = (COLOR_MODES.indexOf(colorMode) + 1) % COLOR_MODES.length;
  colorMode = COLOR_MODES[nextIdx];
  syncColorChips();
  renderPortrait({ pickNewTopic: false, keepZoom: true, triggerBtn: el.colorToggleBtn });
});
el.newLineBtn.addEventListener("click", () => {
  el.customTextInput.value = "";
  el.clearCustomTextBtn.classList.add("hidden");
  renderPortrait({ pickNewTopic: true, keepZoom: true, ignoreCustom: true, triggerBtn: el.newLineBtn });
});

el.customQuoteBtn.addEventListener("click", () => {
  el.modalQuoteInput.value = el.customTextInput.value || "";
  el.quoteModal.classList.remove("hidden");
  setTimeout(() => el.modalQuoteInput.focus(), 20);
});
el.cancelQuoteBtn.addEventListener("click", () => {
  el.quoteModal.classList.add("hidden");
});
el.applyQuoteBtn.addEventListener("click", () => {
  const val = el.modalQuoteInput.value.trim();
  el.customTextInput.value = val;
  el.clearCustomTextBtn.classList.toggle("hidden", !val);
  el.quoteModal.classList.add("hidden");
  useMixedDefault = !val;
  renderPortrait({
    pickNewTopic: false,
    keepZoom: true,
    ignoreCustom: !val,
    triggerBtn: el.customQuoteBtn,
  });
});
el.modalQuoteInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    el.applyQuoteBtn.click();
  } else if (e.key === "Escape") {
    el.cancelQuoteBtn.click();
  }
});
el.randomQuoteModalBtn.addEventListener("click", () => {
  el.customTextInput.value = "";
  el.clearCustomTextBtn.classList.add("hidden");
  el.modalQuoteInput.value = "";
  el.quoteModal.classList.add("hidden");
  useMixedDefault = true;
  renderPortrait({ pickNewTopic: false, keepZoom: true, ignoreCustom: true, triggerBtn: el.customQuoteBtn });
});
el.regenerateBtn.addEventListener("click", () =>
  renderPortrait({ pickNewTopic: false, keepZoom: true, triggerBtn: el.regenerateBtn })
);
el.saveBtn.addEventListener("click", saveHighResPng);
el.newPhotoBtn.addEventListener("click", () => showView("upload"));

el.downloadVideoBtn.addEventListener("click", downloadRecordedVideo);
el.replayAnimBtn.addEventListener("click", startCinematicAnimation);
el.backToZoomBtn.addEventListener("click", exitAnimModalToZoom);

el.zoomInBtn.addEventListener("click", () => setZoomAround(zoom * 1.45));
el.zoomOutBtn.addEventListener("click", () => setZoomAround(zoom / 1.45));
el.resetZoomBtn.addEventListener("click", () => {
  zoom = 1;
  panX = 0;
  panY = 0;
  schedulePaint();
});

el.viewport.addEventListener(
  "wheel",
  (e) => {
    if (isAnimating) return;
    e.preventDefault();
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    const factor = Math.exp(-clamp(e.deltaY, -160, 160) * 0.0022);
    setZoomAround(zoom * factor, e.clientX, e.clientY);
  },
  { passive: false }
);

el.viewport.addEventListener("dblclick", (e) => {
  if (isAnimating) return;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  if (zoom < 2.2) {
    setZoomAround(4.5, e.clientX, e.clientY);
  } else {
    setZoomAround(1, e.clientX, e.clientY);
  }
});

el.viewport.addEventListener("pointerdown", (e) => {
  if (isAnimating) return;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;
  el.viewport.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartPanX = panX;
    dragStartPanY = panY;

    if (e.pointerType === "touch") {
      updateHoverAt(e.clientX, e.clientY);
      const now = performance.now();
      if (now - lastTapTime < 280) {
        if (zoom < 2.2) {
          setZoomAround(4.5, e.clientX, e.clientY);
        } else {
          setZoomAround(1, e.clientX, e.clientY);
        }
        lastTapTime = 0;
      } else {
        lastTapTime = now;
      }
    }
  } else if (activePointers.size === 2) {
    hideHover();
    const [a, b] = Array.from(activePointers.values());
    pinchStartDist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    pinchStartZoom = zoom;
  }
});

el.viewport.addEventListener("pointermove", (e) => {
  if (isAnimating) return;
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size === 1 && zoom > 1.001) {
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 4) {
        isDragging = true;
        el.viewport.classList.add("dragging");
        hideHover();
      }
      if (isDragging) {
        const clamped = clampPan(dragStartPanX + dx, dragStartPanY + dy, zoom, fitW, fitH);
        panX = clamped.x;
        panY = clamped.y;
        schedulePaint();
        return;
      }
    } else if (activePointers.size === 2) {
      const [a, b] = Array.from(activePointers.values());
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      setZoomAround(pinchStartZoom * (dist / pinchStartDist), midX, midY);
      return;
    }
  }

  el.zoomHint.classList.add("faded");
  updateHoverAt(e.clientX, e.clientY);
});

const endPointer = (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size === 0) {
    isDragging = false;
    el.viewport.classList.remove("dragging");
    if (e.pointerType !== "touch" && !isAnimating) {
      updateHoverAt(e.clientX, e.clientY);
    }
  }
};
el.viewport.addEventListener("pointerup", endPointer);
el.viewport.addEventListener("pointercancel", endPointer);
el.viewport.addEventListener("pointerleave", () => {
  lastPointerX = null;
  lastPointerY = null;
  hideHover();
});

window.addEventListener("resize", () => {
  if (!el.viewerView.classList.contains("hidden") && !isAnimating) {
    updateFitSize();
  }
});

window.addEventListener("beforeunload", () => {
  if (paintRafId !== null) cancelAnimationFrame(paintRafId);
  if (animRafId !== null) cancelAnimationFrame(animRafId);
  clearRecordedVideo();
  if (thumbUrl) URL.revokeObjectURL(thumbUrl);
  releasePortraitBuffers();
  if (audioCtx) audioCtx.close().catch(() => {});
});
