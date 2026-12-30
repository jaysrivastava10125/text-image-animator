import assert from "node:assert/strict";
import {
  POETIC_LINE_SETS,
  THOUSAND_POETIC_LINES,
  THOUSAND_PLUS_LOVE_SET,
  createTopicPicker,
  createRandomQuotePicker,
  buildCustomLineSet,
  isRtlLang,
} from "../poetry.js";
import { SOUNDTRACK_PRESETS, pickSoundtrackPreset } from "../soundtrack.js";
import {
  ANIM_DURATION_MS,
  ANIM_DURATION_SEC,
  computePortraitSize,
  clampPan,
  zoomAtPoint,
  lookupHoveredPhrase,
  detectFocalPoints,
  analyzeImageProfile,
  buildImageTheme,
  selectBestAudioSegment,
  computeGatherProgress,
  sampleGatherEnvelope,
  sampleSyncedAnimTimeline,
  sampleAnimTimeline,
  pickRecorderMimeType,
} from "../viewer.js";

// 1. Diverse poetry topics (not just love!), each with >=24 unique verified language translations.
assert.ok(POETIC_LINE_SETS.length >= 10);
const topics = new Set(POETIC_LINE_SETS.map((s) => s.topic));
assert.equal(topics.size, POETIC_LINE_SETS.length, "All topics must be unique");
assert.ok(topics.has("Hope") && topics.has("Night Sky") && topics.has("Peace") && topics.has("Nature"));
assert.equal(POETIC_LINE_SETS[0].translations.length, 60);

for (const set of POETIC_LINE_SETS) {
  assert.ok(set.id && set.topic && set.english.trim().length > 0);
  assert.ok(set.translations.length >= 24, `Set ${set.id} should have >=24 languages`);
  const langs = new Set();
  for (const t of set.translations) {
    assert.ok(t.lang.trim().length > 0);
    assert.ok(t.text.trim().length > 0);
    assert.ok(!langs.has(t.lang), `Duplicate language ${t.lang} in ${set.id}`);
    langs.add(t.lang);
  }
}
assert.equal(isRtlLang("Arabic"), true);
assert.equal(isRtlLang("Persian"), true);
assert.equal(isRtlLang("Japanese"), false);

// 2. Random topic picker never repeats the same topic back-to-back.
{
  let s = 12345;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const picker = createTopicPicker(rng);
  let prevId = picker.current().id;
  const seen = new Set([prevId]);
  for (let i = 0; i < 40; i++) {
    const next = picker.pickRandom();
    assert.notEqual(next.id, prevId, "Random topic should not repeat consecutively");
    prevId = next.id;
    seen.add(next.id);
  }
  assert.ok(seen.size >= 8, `Expected broad topic variety, got ${seen.size}`);
}

// 3. Natural aspect-preserving 4K sizing.
{
  assert.deepEqual(computePortraitSize(4000, 2000, 3840), { width: 3840, height: 1920 });
  assert.deepEqual(computePortraitSize(1200, 1600, 3840), { width: 2880, height: 3840 });
  assert.deepEqual(computePortraitSize(800, 800, 3840), { width: 3840, height: 3840 });
}

// 4. Pan clamping & cursor-anchored zoom.
{
  assert.deepEqual(clampPan(150, -90, 1, 600, 800), { x: 0, y: 0 });
  assert.deepEqual(clampPan(999, -999, 2, 600, 800), { x: 300, y: -400 });
  const z = zoomAtPoint(1, 0, 0, 3, 100, -50, 600, 800);
  assert.equal(z.zoom, 3);
  assert.equal(z.panX, -200);
  assert.equal(z.panY, 100);
}

// 5. O(1) row-bucket hover lookup returns exact language under cursor and null outside bounds.
{
  const rowCount = 4;
  const buckets = [
    [
      { x: 0.0, y: 0.0, w: 0.45, h: 0.25, lang: "Spanish", text: "El mañana trae nueva luz" },
      { x: 0.47, y: 0.0, w: 0.50, h: 0.25, lang: "Japanese", text: "明日は新しい光を運ぶ" },
    ],
    [
      { x: 0.0, y: 0.25, w: 0.50, h: 0.25, lang: "Persian", text: "فردا نوری تازه دارد" },
      { x: 0.52, y: 0.25, w: 0.45, h: 0.25, lang: "Hindi", text: "कल नई रोशनी लाएगा" },
    ],
    [],
    [],
  ];
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 0.2, 0.1)?.lang, "Spanish");
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 0.7, 0.12)?.lang, "Japanese");
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 0.25, 0.35)?.lang, "Persian");
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 0.65, 0.35)?.lang, "Hindi");
  assert.equal(lookupHoveredPhrase(buckets, rowCount, -0.05, 0.1), null);
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 1.2, 0.1), null);
  assert.equal(lookupHoveredPhrase(buckets, rowCount, 0.5, 0.9), null);
}

// 6. Focal-point detection, animation timeline, and MIME selection for Animate feature.
{
  assert.equal(ANIM_DURATION_MS, 15500);
  assert.equal(ANIM_DURATION_SEC, 15.5);

  const flat = new Uint8ClampedArray(64 * 80 * 4);
  const flatPts = detectFocalPoints(flat, 64, 80);
  assert.equal(flatPts.length, 3);
  for (const p of flatPts) {
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
  }

  const start = sampleAnimTimeline(0, flatPts);
  assert.ok(start.zoom > 6);
  assert.equal(start.reveal, 0);
  assert.ok(start.heroAlpha > 0.9);
  const pull = sampleAnimTimeline(2.2, flatPts);
  assert.ok(pull.radialBlur > 0.4, "Radial blur active during pull-out");
  assert.equal(pull.captionPhase, "pull");
  const mid = sampleAnimTimeline(5.2, flatPts);
  assert.equal(mid.reveal, 1);
  assert.equal(mid.captionPhase, "reveal");
  const pan = sampleAnimTimeline(9.6, flatPts);
  assert.ok(Math.abs(pan.panBlurX) + Math.abs(pan.panBlurY) > 0.01 || pan.reticleAlpha >= 0);
  const hold = sampleAnimTimeline(8.4, flatPts);
  assert.ok(hold.tooltipAlpha > 0.9 && hold.reticleAlpha > 0.9);
  const end = sampleAnimTimeline(ANIM_DURATION_SEC, flatPts);
  assert.ok(Math.abs(end.zoom - 1.0) < 0.01);
  assert.equal(end.tooltipAlpha, 0);

  // Built-in Hindi-inspired auto banger presets exist for every image mood.
  assert.equal(Object.keys(SOUNDTRACK_PRESETS).length, 4);
  assert.equal(pickSoundtrackPreset("dramatic").name, "Mohabbat Drop (Hindi)");
  assert.equal(pickSoundtrackPreset("vibrant").name, "Dhadkan Drop (Hindi)");
  assert.equal(pickSoundtrackPreset("serene").name, "Chandni Drop (Hindi)");
  assert.equal(pickSoundtrackPreset("intimate").name, "Ishq Drop (Hindi)");

  assert.equal(pickRecorderMimeType((m) => m === "video/mp4"), "video/mp4");
  assert.equal(pickRecorderMimeType((m) => m === "video/webm"), "video/webm");
  assert.equal(pickRecorderMimeType(() => false), "");
}

// 7. Image mood profiling & smart song segment selection.
{
  const makeSolid = (r, g, b, w = 20, h = 20) => {
    const arr = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      arr[i * 4] = r;
      arr[i * 4 + 1] = g;
      arr[i * 4 + 2] = b;
      arr[i * 4 + 3] = 255;
    }
    return arr;
  };

  // Bright saturated image -> vibrant mood
  const vibrantProf = analyzeImageProfile(makeSolid(245, 130, 30), 20, 20);
  assert.equal(vibrantProf.mood, "vibrant");

  // Soft pale cool image -> serene mood
  const sereneProf = analyzeImageProfile(makeSolid(175, 195, 220), 20, 20);
  assert.equal(sereneProf.mood, "serene");
  assert.equal(sereneProf.dominantHue, "ocean");

  // Image-driven theme generator creates varied custom non-"I love you" themes per seed & respects custom quotes.
  const t1 = buildImageTheme(sereneProf, 111, { isLibrary: true });
  const t2 = buildImageTheme(vibrantProf, 222, { isLibrary: true });
  const t3 = buildImageTheme(sereneProf, 99999, { isLibrary: true });
  assert.ok(t1.heroLine.length > 5 && t1.heroLine.toLowerCase() !== "i love you");
  assert.ok(t2.heroLine.length > 5 && t2.heroLine.toLowerCase() !== "i love you");
  assert.ok(t1.themeName !== t2.themeName || t1.heroLine !== t2.heroLine);
  assert.ok(t1.pullCaption.length > 5 && t1.revealCaption.length > 5 && t3.themeName.length > 3);

  const customTheme = buildImageTheme(sereneProf, 123, { isCustom: true, english: "Stay wild" });
  assert.equal(customTheme.heroLine, "Stay wild");
  assert.equal(customTheme.themeName, "Custom Quote");

  // Build synthetic 45s song: quiet 0-15s, smooth mellow 15-30s, loud punchy chorus 30-45s
  const sr = 1000;
  const samples = new Float32Array(sr * 45);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sr;
    if (t < 15) {
      samples[i] = 0.04 * Math.sin(2 * Math.PI * 100 * t); // quiet intro
    } else if (t < 30) {
      samples[i] = 0.35 * Math.sin(2 * Math.PI * 120 * t); // smooth serene middle
    } else {
      const beat = (t % 0.5 < 0.12) ? 1.0 : 0.65;
      samples[i] = 0.90 * beat * Math.sin(2 * Math.PI * 260 * t); // energetic chorus
    }
  }

  const vibrantSeg = selectBestAudioSegment(samples, sr, vibrantProf, 14.5);
  assert.ok(vibrantSeg.startSec >= 27, `Vibrant mood should pick chorus (~30s), got ${vibrantSeg.startSec}`);
  assert.ok(vibrantSeg.beatTimes.length > 0, "Should detect beats in chorus");

  const sereneSeg = selectBestAudioSegment(samples, sr, sereneProf, 14.5);
  assert.ok(sereneSeg.startSec >= 13 && sereneSeg.startSec <= 20, `Serene mood should pick smooth verse (~15s), got ${sereneSeg.startSec}`);

  // Silence should safely produce 0s start with no NaN
  const silentSeg = selectBestAudioSegment(new Float32Array(sr * 30), sr, vibrantProf, 14.5);
  assert.equal(silentSeg.startSec, 0);
  assert.equal(silentSeg.reason, "silent");

  // Beat-synced timeline produces finite zoom + pulse values
  const frame = sampleSyncedAnimTimeline(vibrantSeg.beatTimes[0], undefined, vibrantProf, vibrantSeg);
  assert.ok(Number.isFinite(frame.zoom) && frame.zoom >= 1);
  assert.ok(frame.beatPulse > 0.5);
}

// 8. Custom text helper: empty -> null, exact known line -> full multilingual set, custom -> single-entry set.
{
  assert.equal(buildCustomLineSet("   "), null);
  const loveMatch = buildCustomLineSet("  i love you ");
  assert.equal(loveMatch?.id, "love");
  assert.equal(loveMatch?.translations.length, 60);

  const custom = buildCustomLineSet("  Happy   Birthday Maya  ");
  assert.equal(custom?.id, "custom");
  assert.equal(custom?.isCustom, true);
  assert.equal(custom?.english, "Happy Birthday Maya");
  assert.equal(custom?.translations.length, 1);
  assert.equal(custom?.translations[0].lang, "Custom Quote");
}

// 9. Backend 1,000-line pool includes "I love you", and random quote picker chooses one at a time without repeats.
{
  assert.equal(THOUSAND_POETIC_LINES.length, 1000, `Expected 1000 poetic lines, got ${THOUSAND_POETIC_LINES.length}`);
  const uniqueTexts = new Set(THOUSAND_POETIC_LINES.map((x) => x.text.toLowerCase()));
  assert.equal(uniqueTexts.size, 1000, "All 1,000 poetic lines must be unique");
  assert.ok(uniqueTexts.has("i love you"), 'Library must explicitly include "I love you"');

  assert.equal(THOUSAND_PLUS_LOVE_SET.translations.length, 1059, "1000 lines + 59 non-English 'I love you' translations");
  assert.ok(THOUSAND_PLUS_LOVE_SET.translations.some((x) => x.lang === "Icelandic" && x.text === "Ég elska þig"));
  assert.ok(THOUSAND_PLUS_LOVE_SET.translations.some((x) => x.lang === "Hindi" && x.text === "मुझे तुमसे प्यार है"));
  assert.ok(THOUSAND_PLUS_LOVE_SET.translations.some((x) => x.lang === "English" && x.text === "I love you"));

  let s = 777;
  const rng = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const picker = createRandomQuotePicker(rng);
  let prev = picker.current().english;
  for (let i = 0; i < 30; i++) {
    const next = picker.pickRandom();
    assert.ok(next.english.length > 0 && next.translations.length >= 1);
    assert.notEqual(next.english, prev, "Random quote should not repeat back-to-back");
    prev = next.english;
  }
}

console.log("ALL UNIT TESTS PASSED");
