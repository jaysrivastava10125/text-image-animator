/**
 * Pure math utilities for the zoomable multilingual portrait viewer,
 * image mood analysis, audio segment matching, and beat-synced animation.
 */

export const ANIM_DURATION_MS = 15500;
export const ANIM_DURATION_SEC = ANIM_DURATION_MS / 1000;

const DEFAULT_FOCALS = Object.freeze([
  { x: 0.50, y: 0.36, label: "eyes" },
  { x: 0.50, y: 0.52, label: "smile" },
  { x: 0.34, y: 0.60, label: "detail" },
]);

const DEFAULT_PROFILE = Object.freeze({
  brightness: 0.45,
  contrast: 0.25,
  warmth: 0.12,
  saturation: 0.35,
  energyTarget: 0.55,
  mood: "intimate",
  moodLabel: "Intimate",
});

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  if (e0 === e1) return x < e0 ? 0 : 1;
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutExpo(t) {
  const x = clamp(t, 0, 1);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

function easeInOutQuint(t) {
  const x = clamp(t, 0, 1);
  return x < 0.5
    ? 16 * x * x * x * x * x
    : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * Compute natural-aspect-preserving output dimensions for the high-res generated PNG.
 */
export function computePortraitSize(srcW, srcH, maxSide = 3840) {
  const w = Math.max(1, Number(srcW) || 1);
  const h = Math.max(1, Number(srcH) || 1);
  const targetMax = Math.max(512, Math.min(4096, Number(maxSide) || 3840));
  const scale = targetMax / Math.max(w, h);
  return {
    width: Math.max(320, Math.round(w * scale)),
    height: Math.max(320, Math.round(h * scale)),
  };
}

/**
 * Keep a zoomed/panned image safely bounded inside the viewport so it never drifts off-screen.
 */
export function clampPan(panX, panY, zoom, viewW, viewH) {
  if (zoom <= 1.0001) return { x: 0, y: 0 };
  const maxX = Math.max(0, viewW * (zoom - 1) * 0.5);
  const maxY = Math.max(0, viewH * (zoom - 1) * 0.5);
  return {
    x: clamp(panX, -maxX, maxX),
    y: clamp(panY, -maxY, maxY),
  };
}

/**
 * Compute new (zoom, panX, panY) keeping the world point under cursor (cx, cy) anchored.
 */
export function zoomAtPoint(currentZoom, panX, panY, nextZoom, cx, cy, viewW, viewH) {
  const clampedNext = clamp(nextZoom, 1, 14);
  const ratio = clampedNext / Math.max(0.0001, currentZoom);
  const rawX = cx - (cx - panX) * ratio;
  const rawY = cy - (cy - panY) * ratio;
  const bounded = clampPan(rawX, rawY, clampedNext, viewW, viewH);
  return {
    zoom: clampedNext,
    panX: bounded.x,
    panY: bounded.y,
  };
}

/**
 * Exact O(1)-row-bucket lookup for the phrase under normalized image coords (normX, normY).
 */
export function lookupHoveredPhrase(rowBuckets, rowCount, normX, normY, maxGap = 0.008) {
  if (!rowBuckets || rowCount <= 0) return null;
  if (!Number.isFinite(normX) || !Number.isFinite(normY)) return null;
  if (normX < 0 || normX > 1 || normY < 0 || normY > 1) return null;

  const rowIdx = clamp(Math.floor(normY * rowCount), 0, rowBuckets.length - 1);

  for (const dr of [0, -1, 1]) {
    const r = rowIdx + dr;
    if (r < 0 || r >= rowBuckets.length) continue;
    const row = rowBuckets[r];
    for (let i = 0; i < row.length; i++) {
      const b = row[i];
      if (
        normX >= b.x &&
        normX <= b.x + b.w &&
        normY >= b.y &&
        normY <= b.y + b.h
      ) {
        return b;
      }
    }
  }

  let nearest = null;
  let bestD2 = maxGap * maxGap;
  for (const dr of [-1, 0, 1]) {
    const r = rowIdx + dr;
    if (r < 0 || r >= rowBuckets.length) continue;
    const row = rowBuckets[r];
    for (let i = 0; i < row.length; i++) {
      const b = row[i];
      const cx = clamp(normX, b.x, b.x + b.w);
      const cy = clamp(normY, b.y, b.y + b.h);
      const dx = normX - cx;
      const dy = normY - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        nearest = b;
      }
    }
  }
  return nearest;
}

/**
 * Automatically detect 3 well-spaced salient focal points on any uploaded image.
 */
export function detectFocalPoints(rgba, width, height) {
  if (!rgba || width < 4 || height < 4 || rgba.length < width * height * 4) {
    return DEFAULT_FOCALS.map((p) => ({ ...p }));
  }

  const count = width * height;
  const luma = new Float32Array(count);
  const warmth = new Float32Array(count);
  let sumLuma = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const r = rgba[o] / 255;
    const g = rgba[o + 1] / 255;
    const b = rgba[o + 2] / 255;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    luma[i] = l;
    sumLuma += l;
    warmth[i] = clamp(r - Math.max(g, b) * 0.92, 0, 1);
  }
  const meanLuma = sumLuma / count;

  const edge = new Float32Array(count);
  let maxEdge = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const e = Math.abs(luma[i + 1] - luma[i - 1]) + Math.abs(luma[i + width] - luma[i - width]);
      edge[i] = e;
      if (e > maxEdge) maxEdge = e;
    }
  }

  if (maxEdge < 0.015) {
    return DEFAULT_FOCALS.map((p) => ({ ...p }));
  }

  const pickBest = (minX, maxX, minY, maxY, avoid, minDist, scoreFn) => {
    let bestScore = -1;
    let bestX = (minX + maxX) * 0.5;
    let bestY = (minY + maxY) * 0.5;

    const x0 = Math.max(2, Math.floor(minX * width));
    const x1 = Math.min(width - 3, Math.ceil(maxX * width));
    const y0 = Math.max(2, Math.floor(minY * height));
    const y1 = Math.min(height - 3, Math.ceil(maxY * height));

    for (let y = y0; y <= y1; y += 2) {
      const ny = y / (height - 1);
      for (let x = x0; x <= x1; x += 2) {
        const nx = x / (width - 1);
        let tooClose = false;
        for (const p of avoid) {
          const dx = nx - p.x;
          const dy = ny - p.y;
          if (dx * dx + dy * dy < minDist * minDist) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        let lSum = 0;
        let eSum = 0;
        let wSum = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            const idx = (y + oy) * width + (x + ox);
            lSum += luma[idx];
            eSum += edge[idx];
            wSum += warmth[idx];
          }
        }
        const lAvg = lSum / 9;
        const eAvg = (eSum / 9) / maxEdge;
        const wAvg = wSum / 9;
        const contrast = Math.min(1, Math.abs(lAvg - meanLuma) * 2.2);
        const score = scoreFn(lAvg, eAvg, wAvg, contrast, nx, ny);
        if (Number.isFinite(score) && score > bestScore) {
          bestScore = score;
          bestX = nx;
          bestY = ny;
        }
      }
    }
    return { x: clamp(bestX, 0.16, 0.84), y: clamp(bestY, 0.18, 0.80), score: bestScore };
  };

  const p0 = pickBest(0.20, 0.80, 0.18, 0.56, [], 0, (l, e, _w, c) => 0.45 * e + 0.35 * l + 0.20 * c);
  const p1 = pickBest(0.22, 0.78, 0.40, 0.78, [p0], 0.14, (l, e, w, c, nx) => {
    const centerPref = 1 - Math.abs(nx - 0.5) * 0.7;
    return 0.42 * w + 0.28 * l + 0.20 * e + 0.10 * centerPref;
  });
  const p2 = pickBest(0.16, 0.84, 0.20, 0.80, [p0, p1], 0.18, (l, e, _w, c) => 0.58 * l + 0.28 * e + 0.14 * c);

  return [
    { x: p0.x, y: p0.y, label: "focus" },
    { x: p1.x, y: p1.y, label: "warmth" },
    { x: p2.x, y: p2.y, label: "light" },
  ];
}

/**
 * Analyze the uploaded image's visual mood & energy target so both song selection
 * and camera choreography adapt naturally to the specific photo.
 */
export function analyzeImageProfile(rgba, width, height) {
  if (!rgba || width < 2 || height < 2 || rgba.length < width * height * 4) {
    return { ...DEFAULT_PROFILE };
  }

  const count = width * height;
  let sumL = 0;
  let sumL2 = 0;
  let sumWarm = 0;
  let sumSat = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;

  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const r = rgba[o] / 255;
    const g = rgba[o + 1] / 255;
    const b = rgba[o + 2] / 255;
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0.01 ? (maxC - minC) / maxC : 0;
    sumL += l;
    sumL2 += l * l;
    sumWarm += r - b;
    sumSat += sat;
    sumR += r;
    sumG += g;
    sumB += b;
  }

  const brightness = sumL / count;
  const variance = Math.max(0, sumL2 / count - brightness * brightness);
  const contrast = clamp(Math.sqrt(variance) * 2.2, 0, 1);
  const warmth = clamp(sumWarm / count, -1, 1);
  const saturation = clamp(sumSat / count, 0, 1);
  const avgR = sumR / count;
  const avgG = sumG / count;
  const avgB = sumB / count;

  let dominantHue = "amber";
  if (saturation < 0.14) {
    dominantHue = "mono";
  } else if (avgB > avgR * 1.12 && avgB >= avgG * 0.96) {
    dominantHue = "ocean";
  } else if (avgG > avgR * 1.06 && avgG > avgB * 1.06) {
    dominantHue = "emerald";
  } else if (avgR > avgG * 1.24 && avgB > avgG * 0.95) {
    dominantHue = "rose";
  } else if (avgB > avgG * 1.15 && avgR > avgG * 1.05) {
    dominantHue = "violet";
  } else if (avgR > avgB * 1.25 && avgG > avgB * 1.05) {
    dominantHue = "golden";
  }

  let mood = "intimate";
  let moodLabel = "Intimate";
  let energyTarget = 0.62;

  if (saturation >= 0.42 && brightness >= 0.42) {
    mood = "vibrant";
    moodLabel = "Vibrant";
    energyTarget = 0.86;
  } else if (contrast >= 0.52 || (brightness <= 0.34 && contrast >= 0.36)) {
    mood = "dramatic";
    moodLabel = "Dramatic";
    energyTarget = 0.80;
  } else if (contrast <= 0.34 && (warmth <= 0.04 || brightness >= 0.58)) {
    mood = "serene";
    moodLabel = "Serene";
    energyTarget = 0.38;
  } else {
    mood = "intimate";
    moodLabel = "Intimate";
    energyTarget = clamp(0.48 + saturation * 0.25 + contrast * 0.18, 0.42, 0.72);
  }

  return {
    brightness,
    contrast,
    warmth,
    saturation,
    dominantHue,
    energyTarget,
    mood,
    moodLabel,
  };
}

const THEME_BANKS = Object.freeze({
  dramatic: Object.freeze({
    names: ["Midnight Glow", "Velvet Shadow", "After Dark", "Unspoken Fire", "Quiet Storm"],
    heroes: [
      "Quiet shadows, bright soul",
      "Written in midnight gold",
      "Made of light and mystery",
      "Every glance speaks volumes",
      "Stillness holds a storm",
      "Strength in every silence",
      "Even darkness learns to glow",
    ],
    pulls: [
      "every shadow tells a story",
      "carved from quiet contrast",
      "where darkness learns to glow",
      "echoes held in silence",
    ],
    reveals: [
      "until the frame came alive",
      "until the light found you",
      "written in every contour",
      "until silence found a face",
    ],
  }),
  vibrant: Object.freeze({
    names: ["Sunlit Joy", "Radiant Pulse", "Golden Spark", "Electric Bloom", "Vivid Horizon"],
    heroes: [
      "Unmistakably alive",
      "Colors the wind remembers",
      "Born for the bright hours",
      "Joy painted in motion",
      "Chase every sunlit sky",
      "Brighter than a single frame",
      "Light that refuses to fade",
    ],
    pulls: [
      "every spark, every shade",
      "woven from pure daylight",
      "alive in every syllable",
      "rising with the rhythm",
    ],
    reveals: [
      "until color became memory",
      "until every word smiled back",
      "brighter than a single frame",
      "until joy filled the canvas",
    ],
  }),
  serene: Object.freeze({
    names: ["Soft Horizon", "Still Water", "Quiet Dawn", "Silver Calm", "Open Sky"],
    heroes: [
      "Still water mirrors grace",
      "Breathing in the quiet blue",
      "Calm beyond the noise",
      "Gentle hours stay longest",
      "Peace lives in the pause",
      "Softness wins the day",
      "Tomorrow holds new light",
    ],
    pulls: [
      "whispered across quiet lines",
      "drifting into calm focus",
      "soft light, steady breath",
      "gentle echoes taking shape",
    ],
    reveals: [
      "until stillness looked like home",
      "until calm filled the frame",
      "held softly in the hush",
      "peace written line by line",
    ],
  }),
  intimate: Object.freeze({
    names: ["Golden Hour", "Warm Memory", "Tender Light", "Soft Ember", "Heartline"],
    heroes: [
      "Warmth worth keeping",
      "Time slows for this light",
      "A memory wrapped in gold",
      "Some moments glow forever",
      "Here, the quiet feels warm",
      "Kindness lingers past dusk",
      "Forever starts quietly",
    ],
    pulls: [
      "every thought, gently kept",
      "gathered from warm echoes",
      "one feeling, many voices",
      "memory woven line by line",
    ],
    reveals: [
      "until memory came into focus",
      "until the warmth took shape",
      "glowing beneath every line",
      "until it became yours",
    ],
  }),
});

const HUE_HERO_BONUS = Object.freeze({
  rose: ["Rose-tinted grace", "Soft blush against the dusk"],
  ocean: ["Depth like quiet tides", "Calm as open sea"],
  emerald: ["Wild roots, steady calm", "Where green silence breathes"],
  golden: ["Spun in amber light", "Held in golden hour"],
  violet: ["Twilight caught mid-breath", "Dreams draped in dusk"],
  mono: ["Timeless beyond color", "Pure light, pure story"],
  amber: ["Embers shaped like memory"],
});

/**
 * Analyze the image profile + seed to synthesize a fresh, custom opening theme,
 * hero line, and phase captions for each video—never hardcoding "I love you"!
 */
export function buildImageTheme(imageProfile = DEFAULT_PROFILE, seed = Date.now(), customLineSet = null) {
  if (customLineSet?.isCustom) {
    return {
      themeName: "Custom Quote",
      heroLine: customLineSet.english,
      pullCaption: "your words taking shape",
      revealCaption: "woven just for this moment",
      badgeLabel: "✦ Custom quote",
      colorHint: imageProfile?.dominantHue || "amber",
    };
  }

  if (customLineSet?.isSingleQuote && customLineSet.english) {
    return {
      themeName: customLineSet.topic || "Poetic Theme",
      heroLine: customLineSet.english,
      pullCaption: `one thought on ${(customLineSet.topic || "life").toLowerCase()}`,
      revealCaption: "until the words became an image",
      badgeLabel: `✦ ${customLineSet.topic || "Poetic Theme"}`,
      colorHint: imageProfile?.dominantHue || "amber",
    };
  }

  const mood = imageProfile?.mood || "intimate";
  const hue = imageProfile?.dominantHue || "amber";
  const bank = THEME_BANKS[mood] || THEME_BANKS.intimate;
  const hueExtras = HUE_HERO_BONUS[hue] || [];
  const heroes = [...bank.heroes, ...hueExtras];

  let s = (Number(seed) >>> 0) || 1;
  const nextRand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pick = (arr) => arr[Math.floor(nextRand() * arr.length) % arr.length];

  const themeName = pick(bank.names);
  const heroLine = pick(heroes);
  const pullCaption = pick(bank.pulls);
  const revealCaption = pick(bank.reveals);

  return {
    themeName,
    heroLine,
    pullCaption,
    revealCaption,
    badgeLabel: `✦ ${themeName}`,
    colorHint: hue,
  };
}

/**
 * Analyze mono audio samples and pick the exact `durationSec` segment that best matches
 * the image's mood profile, plus detected beat peaks and a normalized energy curve.
 */
export function selectBestAudioSegment(
  monoSamples,
  sampleRate,
  imageProfile = DEFAULT_PROFILE,
  durationSec = ANIM_DURATION_SEC
) {
  const safeRate = Math.max(1000, Number(sampleRate) || 44100);
  const totalLen = monoSamples ? monoSamples.length : 0;
  const totalSec = totalLen / safeRate;
  const segSec = Math.max(1, Number(durationSec) || ANIM_DURATION_SEC);

  if (totalLen === 0 || totalSec <= 0.5) {
    return {
      startSec: 0,
      endSec: Math.min(segSec, Math.max(0, totalSec)),
      reason: "short-or-empty",
      energyCurve: new Float32Array(16).fill(0.5),
      beatTimes: [],
      score: 0,
    };
  }

  const hopSec = 0.10;
  const hop = Math.max(1, Math.round(safeRate * hopSec));
  const frameCount = Math.max(1, Math.floor(totalLen / hop));
  const rms = new Float32Array(frameCount);
  const zcr = new Float32Array(frameCount);

  let maxRms = 0;
  for (let f = 0; f < frameCount; f++) {
    const start = f * hop;
    const end = Math.min(totalLen, start + hop);
    let sq = 0;
    let crossings = 0;
    let prev = monoSamples[start] || 0;
    for (let i = start; i < end; i++) {
      const s = monoSamples[i];
      sq += s * s;
      if ((s >= 0 && prev < 0) || (s < 0 && prev >= 0)) crossings++;
      prev = s;
    }
    const len = Math.max(1, end - start);
    const e = Math.sqrt(sq / len);
    rms[f] = e;
    zcr[f] = crossings / len;
    if (e > maxRms) maxRms = e;
  }

  // Handle pure silence gracefully without NaN.
  if (maxRms < 1e-5) {
    return {
      startSec: 0,
      endSec: Math.min(segSec, totalSec),
      reason: "silent",
      energyCurve: new Float32Array(Math.max(4, Math.round(segSec / hopSec))).fill(0.2),
      beatTimes: [],
      score: 0,
    };
  }

  const normE = new Float32Array(frameCount);
  const flux = new Float32Array(frameCount);
  for (let f = 0; f < frameCount; f++) {
    normE[f] = rms[f] / maxRms;
    flux[f] = f > 0 ? Math.max(0, normE[f] - normE[f - 1]) : 0;
  }

  const winFrames = Math.max(1, Math.round(segSec / hopSec));
  const mood = imageProfile?.mood || "intimate";
  const targetE = clamp(imageProfile?.energyTarget ?? 0.58, 0.2, 0.95);

  let bestStartFrame = 0;
  let bestScore = -Infinity;

  if (frameCount > winFrames) {
    const maxStart = frameCount - winFrames;
    for (let s = 0; s <= maxStart; s++) {
      let sumE = 0;
      let sumE2 = 0;
      let sumFlux = 0;
      let sumZcr = 0;
      let firstHalf = 0;
      let secondHalf = 0;
      const half = Math.floor(winFrames / 2);

      for (let k = 0; k < winFrames; k++) {
        const e = normE[s + k];
        sumE += e;
        sumE2 += e * e;
        sumFlux += flux[s + k];
        sumZcr += zcr[s + k];
        if (k < half) firstHalf += e;
        else secondHalf += e;
      }

      const meanE = sumE / winFrames;
      const stdE = Math.sqrt(Math.max(0, sumE2 / winFrames - meanE * meanE));
      const meanFlux = sumFlux / winFrames;
      const meanZcr = sumZcr / winFrames;
      const swell = (secondHalf / Math.max(1, winFrames - half)) - (firstHalf / Math.max(1, half));

      // Strongly penalize dead/quiet intros and trailing silence.
      const quietPenalty = meanE < 0.14 ? -2.0 : 0;
      const energyFit = 1 - Math.abs(meanE - targetE);

      let score = energyFit;
      if (mood === "dramatic") {
        // Powerful emotional climax / chorus with rising build and dynamic punch.
        score = 0.52 * meanE + 0.34 * stdE + 0.28 * meanFlux + 0.22 * clamp(swell + 0.2, 0, 0.6);
      } else if (mood === "vibrant") {
        // Brightest, most upbeat sustained section with crisp rhythm.
        score = 0.58 * meanE + 0.30 * meanFlux + 0.24 * Math.min(1, meanZcr * 5.0);
      } else if (mood === "serene") {
        // Smooth, warm, steady melodic passage (avoid harsh loud drops/spikes).
        const warmthScore = 1 - Math.min(1, meanZcr * 4.5);
        score = 0.45 * energyFit + 0.38 * (1 - Math.min(1, stdE * 2.5)) + 0.26 * (1 - Math.min(1, meanFlux * 3.0)) + 0.18 * warmthScore;
      } else {
        // Intimate: expressive mid-high warmth with a gentle emotional swell.
        const warmthScore = 1 - Math.min(1, meanZcr * 3.8);
        score = 0.46 * energyFit + 0.24 * clamp(swell + 0.15, 0, 0.5) + 0.20 * warmthScore + 0.16 * stdE;
      }

      score += quietPenalty;
      if (score > bestScore) {
        bestScore = score;
        bestStartFrame = s;
      }
    }

    // Snap window start subtly onto a strong nearby beat onset so animation opens on the music.
    const snapMin = Math.max(0, bestStartFrame - 5);
    const snapMax = Math.min(frameCount - winFrames, bestStartFrame + 5);
    let snapBest = bestStartFrame;
    let bestOnset = flux[bestStartFrame];
    for (let f = snapMin; f <= snapMax; f++) {
      if (flux[f] > bestOnset * 1.18 && normE[f] > 0.2) {
        bestOnset = flux[f];
        snapBest = f;
      }
    }
    bestStartFrame = snapBest;
  }

  const startSec = bestStartFrame * hopSec;
  const endSec = Math.min(totalSec, startSec + segSec);

  // Extract normalized energy curve & beat peaks inside the selected segment.
  const segLen = Math.min(winFrames, frameCount - bestStartFrame);
  const energyCurve = new Float32Array(Math.max(1, segLen));
  let segFluxSum = 0;
  let segFluxSq = 0;
  for (let k = 0; k < segLen; k++) {
    const e = normE[bestStartFrame + k];
    const fl = flux[bestStartFrame + k];
    energyCurve[k] = e;
    segFluxSum += fl;
    segFluxSq += fl * fl;
  }
  const fluxMean = segFluxSum / Math.max(1, segLen);
  const fluxStd = Math.sqrt(Math.max(0, segFluxSq / Math.max(1, segLen) - fluxMean * fluxMean));
  const beatThresh = Math.max(0.045, fluxMean + fluxStd * 0.75);

  const beatTimes = [];
  let lastBeat = -1;
  for (let k = 1; k < segLen - 1; k++) {
    const fl = flux[bestStartFrame + k];
    const t = k * hopSec;
    if (
      fl >= beatThresh &&
      fl >= flux[bestStartFrame + k - 1] &&
      fl > flux[bestStartFrame + k + 1] &&
      t - lastBeat >= 0.42
    ) {
      beatTimes.push(t);
      lastBeat = t;
    }
  }

  const reasonMap = {
    dramatic: "Matched peak emotional climax",
    vibrant: "Matched highest upbeat energy",
    serene: "Matched calmest melodic passage",
    intimate: "Matched warm expressive swell",
  };

  return {
    startSec,
    endSec,
    reason: reasonMap[mood] || "Matched image mood",
    energyCurve,
    beatTimes,
    score: Number.isFinite(bestScore) ? bestScore : 0,
  };
}

function nearestBeatInWindow(beatTimes, target, minT, maxT) {
  if (!beatTimes || beatTimes.length === 0) return target;
  let best = target;
  let bestDist = Infinity;
  for (let i = 0; i < beatTimes.length; i++) {
    const b = beatTimes[i];
    if (b < minT || b > maxT) continue;
    const d = Math.abs(b - target);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

function sampleEnergyCurve(energyCurve, tSec, durationSec = ANIM_DURATION_SEC) {
  if (!energyCurve || energyCurve.length === 0) return 0.5;
  const norm = clamp(tSec / Math.max(0.1, durationSec), 0, 1);
  const f = norm * (energyCurve.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(energyCurve.length - 1, i0 + 1);
  return lerp(energyCurve[i0], energyCurve[i1], f - i0);
}

/**
 * Compute smooth per-particle gather progress (0 = scattered, 1 = locked on face).
 */
export function computeGatherProgress(tSec, delay = 0, gatherSpan = 2.6) {
  const local = clamp((tSec - delay) / Math.max(0.2, gatherSpan), 0, 1);
  return easeInOutQuint(local);
}

/**
 * Sample deterministic particle gather metadata for randomized opening swirl -> formed portrait.
 * Returns normalized portraitFade (0 -> 1 as particles land) and particleFade (1 -> 0).
 */
export function sampleGatherEnvelope(tSec) {
  const t = clamp(tSec, 0, ANIM_DURATION_SEC);
  const portraitAlpha = smoothstep(2.40, 3.85, t);
  const particleAlpha = 1 - smoothstep(3.15, 4.05, t);
  return { portraitAlpha, particleAlpha, isGathering: t < 4.05 };
}

/**
 * Sample the exact 15.5s choreography of the reference video:
 * - 0.00..0.60s: Hero glowing centered phrase tightly zoomed in
 * - 0.60..3.75s: Sweeping exponential camera pull-out with radial zoom blur as words radiate outward
 * - 3.65..4.42s: Smooth uniform-word-wall -> portrait luminance morph
 * - 4.42..7.15s: Full portrait admiration hold ("until it became you")
 * - 7.15..14.20s: 3 beat-snapped focal dives with horizontal directional blur -> crisp glowing circle + language pill
 * - 14.20..15.50s: Graceful pull-back to the complete radiant portrait
 */
export function sampleSyncedAnimTimeline(
  tSec,
  focalPoints = DEFAULT_FOCALS,
  imageProfile = DEFAULT_PROFILE,
  audioSegment = null
) {
  const t = clamp(tSec, 0, ANIM_DURATION_SEC);
  const p0 = focalPoints[0] || DEFAULT_FOCALS[0];
  const p1 = focalPoints[1] || DEFAULT_FOCALS[1];
  const p2 = focalPoints[2] || DEFAULT_FOCALS[2];

  const mood = imageProfile?.mood || "intimate";
  const beats = audioSegment?.beatTimes || [];
  const energy = sampleEnergyCurve(audioSegment?.energyCurve, t);

  // Snap major phase dives onto real musical beats when available.
  const tDive1 = nearestBeatInWindow(beats, 7.15, 6.6, 7.6);
  const tHold1 = tDive1 + 0.92;
  const tPan2 = nearestBeatInWindow(beats, 9.35, Math.max(tHold1 + 0.6, 8.9), 9.8);
  const tHold2 = tPan2 + 0.90;
  const tPan3 = nearestBeatInWindow(beats, 11.75, Math.max(tHold2 + 0.6, 11.2), 12.2);
  const tHold3 = tPan3 + 0.88;
  const tOutro = nearestBeatInWindow(beats, 14.15, Math.max(tHold3 + 0.5, 13.7), 14.5);

  const closeZoom = mood === "vibrant" ? 4.35 : mood === "dramatic" ? 4.25 : mood === "serene" ? 3.70 : 4.05;

  const evalPose = (tt) => {
    const tc = clamp(tt, 0, ANIM_DURATION_SEC);
    if (tc < 0.60) {
      const k = easeInOutCubic(tc / 0.60);
      return { x: 0.5, y: 0.5, zoom: lerp(7.2, 5.0, k) };
    }
    if (tc < 3.80) {
      const k = easeOutExpo((tc - 0.60) / 3.20);
      return { x: 0.5, y: 0.5, zoom: lerp(5.0, 1.0, k) };
    }
    if (tc < tDive1) {
      const k = easeInOutCubic((tc - 3.80) / Math.max(0.4, tDive1 - 3.80));
      return { x: 0.5, y: 0.5, zoom: lerp(1.0, 1.12, k) };
    }
    if (tc < tHold1) {
      const k = easeInOutQuint((tc - tDive1) / Math.max(0.3, tHold1 - tDive1));
      return { x: lerp(0.5, p0.x, k), y: lerp(0.5, p0.y, k), zoom: lerp(1.12, closeZoom, k) };
    }
    if (tc < tPan2) {
      const k = (tc - tHold1) / Math.max(0.3, tPan2 - tHold1);
      return {
        x: p0.x + lerp(-0.008, 0.008, k),
        y: p0.y + lerp(0.003, -0.003, k),
        zoom: lerp(closeZoom, closeZoom + 0.16, easeInOutCubic(k)),
      };
    }
    if (tc < tHold2) {
      const k = easeInOutQuint((tc - tPan2) / Math.max(0.3, tHold2 - tPan2));
      return { x: lerp(p0.x + 0.008, p1.x, k), y: lerp(p0.y - 0.003, p1.y, k), zoom: lerp(closeZoom + 0.16, closeZoom * 0.94, k) };
    }
    if (tc < tPan3) {
      const k = (tc - tHold2) / Math.max(0.3, tPan3 - tHold2);
      return {
        x: p1.x + lerp(-0.007, 0.007, k),
        y: p1.y,
        zoom: lerp(closeZoom * 0.94, closeZoom, easeInOutCubic(k)),
      };
    }
    if (tc < tHold3) {
      const k = easeInOutQuint((tc - tPan3) / Math.max(0.3, tHold3 - tPan3));
      return { x: lerp(p1.x + 0.007, p2.x, k), y: lerp(p1.y, p2.y, k), zoom: lerp(closeZoom, closeZoom * 0.98, k) };
    }
    if (tc < tOutro) {
      const k = (tc - tHold3) / Math.max(0.3, tOutro - tHold3);
      return {
        x: p2.x + lerp(-0.006, 0.006, k),
        y: p2.y,
        zoom: lerp(closeZoom * 0.98, closeZoom * 1.03, k),
      };
    }
    const k = easeInOutCubic((tc - tOutro) / Math.max(0.3, ANIM_DURATION_SEC - tOutro));
    return { x: lerp(p2.x + 0.006, 0.5, k), y: lerp(p2.y, 0.5, k), zoom: lerp(closeZoom * 1.03, 1.0, k) };
  };

  const pose = evalPose(t);
  const dt = 0.025;
  const prevPose = evalPose(t - dt);
  const nextPose = evalPose(t + dt);
  const vx = (nextPose.x - prevPose.x) / (2 * dt);
  const vy = (nextPose.y - prevPose.y) / (2 * dt);

  // Subtle musical beat pulse synced to detected song beats or auto soundtrack beats.
  let beatPulse = 0;
  for (let i = 0; i < beats.length; i++) {
    const dtb = t - beats[i];
    if (dtb >= 0 && dtb < 0.36) {
      const p = Math.exp(-dtb * 9.5);
      if (p > beatPulse) beatPulse = p;
    }
  }
  const pulseAmp =
    mood === "vibrant" ? 0.11 : mood === "dramatic" ? 0.10 : mood === "serene" ? 0.03 : 0.05;
  const zoom = Math.max(1.0, pose.zoom * (1 + beatPulse * pulseAmp * 0.25));

  // Reference video effects:
  const wordSpread = smoothstep(0.18, 2.25, t);
  const heroAlpha = 1 - smoothstep(1.00, 1.85, t);
  const reveal = smoothstep(3.62, 4.40, t);
  const radialBlur = smoothstep(0.60, 1.50, t) * (1 - smoothstep(2.90, 3.85, t)) * 0.85;
  const panWindow = smoothstep(7.0, 7.35, t) * (1 - smoothstep(14.5, 15.1, t));
  const panBlurX = clamp(vx * 0.85, -1.0, 1.0) * panWindow;
  const panBlurY = clamp(vy * 0.35, -0.5, 0.5) * panWindow;

  const hold1 = smoothstep(tHold1 - 0.05, tHold1 + 0.22, t) * (1 - smoothstep(tPan2 - 0.18, tPan2 + 0.05, t));
  const hold2 = smoothstep(tHold2 - 0.05, tHold2 + 0.22, t) * (1 - smoothstep(tPan3 - 0.18, tPan3 + 0.05, t));
  const hold3 = smoothstep(tHold3 - 0.05, tHold3 + 0.22, t) * (1 - smoothstep(tOutro - 0.18, tOutro + 0.05, t));
  const tooltipAlpha = clamp(Math.max(hold1, hold2, hold3), 0, 1);
  const reticleAlpha = smoothstep(tDive1 + 0.35, tHold1, t) * (1 - smoothstep(tOutro - 0.10, tOutro + 0.35, t));

  // Reference-video two-phase captions:
  // "one <topic>, every language" (pull-out) -> "until it became you" (portrait morph)
  let captionPhase = "";
  let captionAlpha = 0;
  if (t >= 1.05 && t <= 3.75) {
    captionPhase = "pull";
    captionAlpha = smoothstep(1.05, 1.55, t) * (1 - smoothstep(3.15, 3.72, t));
  } else if (t >= 4.45 && t <= 7.05) {
    captionPhase = "reveal";
    captionAlpha = smoothstep(4.50, 5.10, t) * (1 - smoothstep(6.40, 6.98, t));
  }

  const holdBucket = t < (tPan2 - 0.1) ? 0 : t < (tPan3 - 0.1) ? 1 : 2;

  return {
    t,
    camX: pose.x,
    camY: pose.y,
    zoom,
    wordSpread,
    heroAlpha,
    reveal,
    radialBlur,
    panBlurX,
    panBlurY,
    beatPulse,
    energy,
    tooltipAlpha,
    reticleAlpha,
    captionPhase,
    captionAlpha,
    holdBucket,
  };
}

/**
 * Backward-compatible wrapper using default mood profile & no audio segment.
 */
export function sampleAnimTimeline(tSec, focalPoints = DEFAULT_FOCALS) {
  return sampleSyncedAnimTimeline(tSec, focalPoints, DEFAULT_PROFILE, null);
}

/**
 * Choose best supported MediaRecorder MIME type, preferring MP4 when natively supported.
 */
export function pickRecorderMimeType(isTypeSupported) {
  if (typeof isTypeSupported !== "function") return "";
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    try {
      if (isTypeSupported(type)) return type;
    } catch {
      // Ignore unsupported codec strings.
    }
  }
  return "";
}
