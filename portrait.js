import { createSeededRng, isRtlLang } from "./poetry.js";
import { computePortraitSize, detectFocalPoints, analyzeImageProfile } from "./viewer.js";

export const FONT_STACK =
  `"Segoe UI", "Noto Sans", "Nirmala UI", "Microsoft YaHei", ` +
  `"Malgun Gothic", "Yu Gothic", Arial, sans-serif`;

function makeScaledCopy(srcCanvas, maxDim = 1920) {
  const { width, height } = computePortraitSize(srcCanvas.width, srcCanvas.height, maxDim);
  const copy = document.createElement("canvas");
  copy.width = width;
  copy.height = height;
  const ctx = copy.getContext("2d", { alpha: false });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(srcCanvas, 0, 0, width, height);
  return copy;
}

/**
 * Build an unsharp-masked, high-contrast photo layer tuned for small and backlit faces.
 */
function buildSharpenedPhoto(img, width, height, colorMode) {
  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = width;
  baseCanvas.height = height;
  const ctx = baseCanvas.getContext("2d", { alpha: false });
  ctx.drawImage(img, 0, 0, width, height);

  const blurW = Math.max(48, Math.round(width / 5));
  const blurH = Math.max(48, Math.round(height / 5));
  const blurSmall = document.createElement("canvas");
  blurSmall.width = blurW;
  blurSmall.height = blurH;
  const bsCtx = blurSmall.getContext("2d", { alpha: false });
  bsCtx.imageSmoothingEnabled = true;
  bsCtx.drawImage(baseCanvas, 0, 0, blurW, blurH);

  const blurFull = document.createElement("canvas");
  blurFull.width = width;
  blurFull.height = height;
  const bfCtx = blurFull.getContext("2d", { alpha: false });
  bfCtx.imageSmoothingEnabled = true;
  bfCtx.drawImage(blurSmall, 0, 0, width, height);

  const srcData = ctx.getImageData(0, 0, width, height);
  const blurData = bfCtx.getImageData(0, 0, width, height);
  const px = srcData.data;
  const bx = blurData.data;

  blurSmall.width = 0;
  blurSmall.height = 0;
  blurFull.width = 0;
  blurFull.height = 0;

  const hist = new Uint32Array(256);
  const stride = Math.max(1, Math.floor((width * height) / 48000));
  let sampled = 0;
  for (let i = 0; i < px.length; i += 4 * stride) {
    const l = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    hist[l < 0 ? 0 : l > 255 ? 255 : l]++;
    sampled++;
  }
  let acc = 0;
  let pLow = 8;
  let pHigh = 235;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= sampled * 0.06) {
      pLow = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += hist[i];
    if (acc >= sampled * 0.045) {
      pHigh = i;
      break;
    }
  }
  const low = Math.max(0, Math.min(0.35, (pLow / 255) * 0.92));
  const high = Math.max(low + 0.24, Math.min(0.98, pHigh / 255));
  const invSpan = 1 / (high - low);
  const sharpAmt = 1.15;

  const underlayCanvas = document.createElement("canvas");
  underlayCanvas.width = width;
  underlayCanvas.height = height;
  const uCtx = underlayCanvas.getContext("2d", { alpha: false });
  const underlayData = uCtx.createImageData(width, height);
  const ux = underlayData.data;

  for (let i = 0; i < px.length; i += 4) {
    const r0 = px[i] / 255;
    const g0 = px[i + 1] / 255;
    const b0 = px[i + 2] / 255;

    const rSharp = Math.max(0, Math.min(1, r0 + sharpAmt * (r0 - bx[i] / 255)));
    const gSharp = Math.max(0, Math.min(1, g0 + sharpAmt * (g0 - bx[i + 1] / 255)));
    const bSharp = Math.max(0, Math.min(1, b0 + sharpAmt * (b0 - bx[i + 2] / 255)));

    const rawL = 0.299 * rSharp + 0.587 * gSharp + 0.114 * bSharp;
    let nL = (rawL - low) * invSpan;
    if (nL < 0) nL = 0;
    else if (nL > 1) nL = 1;

    const lifted = Math.pow(nL, 0.88);
    const sL = lifted * lifted * (3 - 2 * lifted);
    const cL = Math.max(0, Math.min(1, sL * 0.65 + nL * 0.35));

    let tr, tg, tb;
    let ur, ug, ub;

    if (colorMode === "color") {
      const gain = rawL > 0.008 ? cL / rawL : 0;
      const cr = Math.max(0, Math.min(1, rSharp * gain));
      const cg = Math.max(0, Math.min(1, gSharp * gain));
      const cb = Math.max(0, Math.min(1, bSharp * gain));
      const avg = 0.299 * cr + 0.587 * cg + 0.114 * cb;
      const sat = 1.18;
      ur = Math.max(0, Math.min(1, avg + (cr - avg) * sat));
      ug = Math.max(0, Math.min(1, avg + (cg - avg) * sat));
      ub = Math.max(0, Math.min(1, avg + (cb - avg) * sat));

      const f = 0.032;
      tr = Math.min(1, f + (1 - f) * ur * 1.12);
      tg = Math.min(1, f * 0.96 + (1 - f * 0.96) * ug * 1.12);
      tb = Math.min(1, f * 0.92 + (1 - f * 0.92) * ub * 1.12);
    } else if (colorMode === "sepia") {
      if (cL < 0.45) {
        const k = cL / 0.45;
        ur = 0.008 + (0.72 - 0.008) * k;
        ug = 0.005 + (0.48 - 0.005) * k;
        ub = 0.003 + (0.29 - 0.003) * k;
      } else {
        const k = (cL - 0.45) / 0.55;
        ur = 0.72 + (1.0 - 0.72) * k;
        ug = 0.48 + (0.96 - 0.48) * k;
        ub = 0.29 + (0.87 - 0.29) * k;
      }
      tr = Math.min(1, ur * 1.10 + 0.022 * (1 - cL));
      tg = Math.min(1, ug * 1.08 + 0.015 * (1 - cL));
      tb = Math.min(1, ub * 1.05 + 0.010 * (1 - cL));
    } else {
      if (cL < 0.16) {
        const k = cL / 0.16;
        ur = 0.004 + (0.09 - 0.004) * k;
        ug = 0.003 + (0.07 - 0.003) * k;
        ub = 0.002 + (0.055 - 0.002) * k;
      } else if (cL < 0.52) {
        const k = (cL - 0.16) / 0.36;
        ur = 0.09 + (0.78 - 0.09) * k;
        ug = 0.07 + (0.68 - 0.07) * k;
        ub = 0.055 + (0.56 - 0.055) * k;
      } else {
        const k = (cL - 0.52) / 0.48;
        ur = 0.78 + (1.0 - 0.78) * k;
        ug = 0.68 + (0.97 - 0.68) * k;
        ub = 0.56 + (0.91 - 0.56) * k;
      }

      const red = rSharp - Math.max(gSharp, bSharp) * 0.96;
      if (red > 0.08 && nL > 0.20 && nL < 0.80) {
        const rk = Math.min(1, (red - 0.08) / 0.24) * 0.32;
        ur = ur + (0.95 - ur) * rk;
        ug = ug + (0.58 - ug) * rk;
        ub = ub + (0.52 - ub) * rk;
      }

      const boost = cL > 0.18 ? 1.14 : 0.72;
      tr = Math.min(1, ur * boost + 0.020 * (1 - cL));
      tg = Math.min(1, ug * boost + 0.016 * (1 - cL));
      tb = Math.min(1, ub * boost + 0.012 * (1 - cL));
    }

    px[i] = Math.round(tr * 255);
    px[i + 1] = Math.round(tg * 255);
    px[i + 2] = Math.round(tb * 255);

    ux[i] = Math.round(ur * 255);
    ux[i + 1] = Math.round(ug * 255);
    ux[i + 2] = Math.round(ub * 255);
    ux[i + 3] = 255;
  }

  ctx.putImageData(srcData, 0, 0);
  uCtx.putImageData(underlayData, 0, 0);

  return { gradedCanvas: baseCanvas, underlayCanvas };
}

/**
 * Build both:
 * 1) A razor-sharp 4K pre-baked canvas (for 1x overview and lossless PNG export).
 * 2) Lightweight graded/underlay color layers + exact normalized phrase boxes so the
 *    live viewer and Animate mode render TRUE NATIVE VECTOR `fillText` when zoomed in!
 */
export async function buildMultilingualPortrait(
  imageSource,
  { lineSet, colorMode = "ivory", seed = Date.now(), maxSide = 3840 } = {}
) {
  if (!lineSet || !Array.isArray(lineSet.translations) || lineSet.translations.length === 0) {
    throw new Error("Missing poetic line translations.");
  }

  const img =
    imageSource instanceof HTMLImageElement
      ? imageSource
      : await loadImageFromFile(imageSource);

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (!natW || !natH) {
    throw new Error("Could not read valid image dimensions.");
  }

  const { width, height } = computePortraitSize(natW, natH, maxSide);
  const { gradedCanvas, underlayCanvas } = buildSharpenedPhoto(img, width, height, colorMode);

  // Analyze original image mood & detect 3 focal spots for music- & mood-synced Animate sweeps.
  const sampleW = 96;
  const sampleH = Math.max(48, Math.round(96 * (height / width)));
  const sCanvas = document.createElement("canvas");
  sCanvas.width = sampleW;
  sCanvas.height = sampleH;
  const sCtx = sCanvas.getContext("2d", { alpha: false });
  sCtx.drawImage(img, 0, 0, sampleW, sampleH);
  const imageProfile = analyzeImageProfile(
    sCtx.getImageData(0, 0, sampleW, sampleH).data,
    sampleW,
    sampleH
  );
  sCtx.drawImage(underlayCanvas, 0, 0, sampleW, sampleH);
  const focalPoints = detectFocalPoints(
    sCtx.getImageData(0, 0, sampleW, sampleH).data,
    sampleW,
    sampleH
  );
  sCanvas.width = 0;
  sCanvas.height = 0;

  const textCanvas = document.createElement("canvas");
  textCanvas.width = width;
  textCanvas.height = height;
  const tCtx = textCanvas.getContext("2d", { alpha: false });
  tCtx.fillStyle = "#000000";
  tCtx.fillRect(0, 0, width, height);

  const fontPx = Math.max(10, Math.round(Math.min(width, height) / 260));
  const lineH = fontPx + 1;
  const gapX = Math.max(4, Math.round(fontPx * 0.42));

  tCtx.font = `600 ${fontPx}px ${FONT_STACK}`;
  tCtx.textBaseline = "top";
  tCtx.textAlign = "left";

  const entries = lineSet.translations.map((entry) => {
    const rtl = isRtlLang(entry.lang);
    tCtx.direction = rtl ? "rtl" : "ltr";
    const w = Math.max(fontPx * 2, tCtx.measureText(entry.text).width);
    return { lang: entry.lang, text: entry.text, w, rtl };
  });

  const rng = createSeededRng(seed);
  const rows = Math.ceil(height / lineH);
  const rowBuckets = [];
  let totalPlaced = 0;
  let lastIdx = -1;

  for (let row = 0; row < rows; row++) {
    const yPx = row * lineH;
    const bucket = [];
    let xPx = -Math.floor(rng() * 52);

    while (xPx < width + 8) {
      let idx = Math.floor(rng() * entries.length);
      if (idx === lastIdx && entries.length > 1) {
        idx = (idx + 1 + Math.floor(rng() * Math.min(7, entries.length - 1))) % entries.length;
      }
      lastIdx = idx;

      const e = entries[idx];
      tCtx.fillStyle = "#ffffff";

      if (e.rtl) {
        tCtx.direction = "rtl";
        tCtx.textAlign = "right";
        tCtx.fillText(e.text, xPx + e.w, yPx);
        tCtx.textAlign = "left";
      } else {
        tCtx.direction = "ltr";
        tCtx.fillText(e.text, xPx, yPx);
      }

      bucket.push({
        x: xPx / width,
        y: yPx / height,
        w: e.w / width,
        h: lineH / height,
        lang: e.lang,
        text: e.text,
        rtl: e.rtl,
      });

      totalPlaced++;
      xPx += e.w + gapX;
    }

    rowBuckets.push(bucket);
  }

  // Multiply sharp white text mask by high-contrast photo layer for 4K PNG export.
  tCtx.globalCompositeOperation = "multiply";
  tCtx.drawImage(gradedCanvas, 0, 0, width, height);
  tCtx.globalCompositeOperation = "source-over";

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = width;
  finalCanvas.height = height;
  const fCtx = finalCanvas.getContext("2d", { alpha: false });

  fCtx.fillStyle = "#030201";
  fCtx.fillRect(0, 0, width, height);

  fCtx.globalAlpha = 0.28;
  fCtx.drawImage(underlayCanvas, 0, 0, width, height);

  fCtx.globalAlpha = 1.0;
  fCtx.globalCompositeOperation = "screen";
  fCtx.drawImage(textCanvas, 0, 0, width, height);
  fCtx.globalCompositeOperation = "source-over";

  const cx = width * 0.5;
  const cy = height * 0.5;
  const rInner = Math.max(width, height) * 0.52;
  const rOuter = Math.hypot(cx, cy) * 1.18;
  const vig = fCtx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
  vig.addColorStop(0, "rgba(3, 2, 1, 0)");
  vig.addColorStop(0.84, "rgba(3, 2, 1, 0.10)");
  vig.addColorStop(1, "rgba(3, 2, 1, 0.36)");
  fCtx.fillStyle = vig;
  fCtx.fillRect(0, 0, width, height);

  // Store lightweight <=1920px shading layers so zoomed live vector rendering stays blazing fast.
  const gradedSmall = makeScaledCopy(gradedCanvas, 1920);
  const underlaySmall = makeScaledCopy(underlayCanvas, 1920);

  textCanvas.width = 0;
  textCanvas.height = 0;
  gradedCanvas.width = 0;
  gradedCanvas.height = 0;
  underlayCanvas.width = 0;
  underlayCanvas.height = 0;

  return {
    canvas: finalCanvas,
    gradedLayer: gradedSmall,
    underlayLayer: underlaySmall,
    baseFontPx: fontPx,
    focalPoints,
    imageProfile,
    width,
    height,
    phraseCount: totalPlaced,
    languageCount: lineSet.translations.length,
    lineSet,
    colorMode,
    rowBuckets,
    rowCount: rows,
  };
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      URL.revokeObjectURL(url);
      resolve(el);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode the selected image file."));
    };
    el.src = url;
  });
}
