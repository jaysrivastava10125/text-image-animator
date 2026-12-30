// Built-in original Bollywood / Hindi-inspired banger drop synthesizer (royalty-free).
// Combines Indian classical raag scales (Yaman, Darbari, Pahadi, Bhairavi), warm tanpura
// fifth drone, expressive bansuri/flute-style lead with gentle vibrato/meend slides,
// dholak/tabla-inspired percussion bounce, booming 808 drop at 3.75s, and master glue limiter.

export const SOUNDTRACK_PRESETS = Object.freeze({
  intimate: Object.freeze({
    id: "ishq-yaman",
    name: "Ishq Drop (Hindi)",
    bpm: 98,
    padCutoffHz: 2100,
    saHz: 261.63, // C4
    // Raag Yaman inspired chords (Sa-Ga-Pa, Ni-Re-Ga, Dha-Sa-Ga, Pa-Ni-Re)
    chords: Object.freeze([
      [130.81, 164.81, 196.00, 246.94],
      [146.83, 185.00, 220.00, 261.63],
      [110.00, 164.81, 196.00, 246.94],
      [196.00, 246.94, 293.66, 329.63],
    ]),
    bassRoots: Object.freeze([65.41, 73.42, 55.00, 49.00]),
    // Romantic Yaman phrase (Ni-Re-Ga-Ma#-Pa-Dha-Pa-Ga)
    melody: Object.freeze([493.88, 587.33, 659.25, 739.99, 783.99, 880.00, 783.99, 659.25]),
  }),
  dramatic: Object.freeze({
    id: "mohabbat-darbari",
    name: "Mohabbat Drop (Hindi)",
    bpm: 106,
    padCutoffHz: 1850,
    saHz: 220.00, // A3
    // Raag Darbari / late-night Bollywood cinema (Am - G - Fmaj7 - Em)
    chords: Object.freeze([
      [110.00, 130.81, 164.81, 220.00],
      [98.00, 146.83, 196.00, 220.00],
      [174.61, 220.00, 261.63, 329.63],
      [164.81, 196.00, 246.94, 329.63],
    ]),
    bassRoots: Object.freeze([55.00, 49.00, 43.65, 41.20]),
    melody: Object.freeze([440.00, 493.88, 523.25, 493.88, 659.25, 587.33, 523.25, 440.00]),
  }),
  serene: Object.freeze({
    id: "chandni-pahadi",
    name: "Chandni Drop (Hindi)",
    bpm: 94,
    padCutoffHz: 2350,
    saHz: 293.66, // D4
    // Raag Pahadi pentatonic warmth (D - Bm - G - A)
    chords: Object.freeze([
      [146.83, 185.00, 220.00, 293.66],
      [123.47, 185.00, 220.00, 293.66],
      [196.00, 246.94, 293.66, 369.99],
      [110.00, 164.81, 220.00, 277.18],
    ]),
    bassRoots: Object.freeze([73.42, 61.74, 49.00, 55.00]),
    melody: Object.freeze([587.33, 659.25, 739.99, 880.00, 739.99, 659.25, 587.33, 493.88]),
  }),
  vibrant: Object.freeze({
    id: "dhadkan-bhairavi",
    name: "Dhadkan Drop (Hindi)",
    bpm: 118,
    padCutoffHz: 2750,
    saHz: 261.63, // C4
    // Festive Dhol + 808 energy (C - Ab - Bb - C / Bhairavi flavor)
    chords: Object.freeze([
      [130.81, 155.56, 196.00, 261.63],
      [103.83, 155.56, 207.65, 261.63],
      [116.54, 174.61, 233.08, 293.66],
      [130.81, 196.00, 233.08, 261.63],
    ]),
    bassRoots: Object.freeze([65.41, 51.91, 58.27, 65.41]),
    melody: Object.freeze([523.25, 554.37, 622.25, 698.46, 783.99, 698.46, 622.25, 523.25]),
  }),
});

export function pickSoundtrackPreset(mood = "intimate") {
  return SOUNDTRACK_PRESETS[mood] || SOUNDTRACK_PRESETS.intimate;
}

function createNoiseBuffer(ctx, durationSec) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 420691;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = (seed / 4294967296) * 2 - 1;
  }
  return buf;
}

function createSoftClipCurve(amount = 2.4) {
  const n = 512;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

// Punchy dhol-bayan + 808 hybrid kick hit.
function triggerDholKick(ctx, dest, t, gain = 0.90) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(178, t);
  osc.frequency.exponentialRampToValueAtTime(52, t + 0.08);
  osc.frequency.exponentialRampToValueAtTime(36, t + 0.30);

  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);

  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + 0.36);

  // Warm skin attack transient
  const slap = ctx.createOscillator();
  const sg = ctx.createGain();
  slap.type = "triangle";
  slap.frequency.setValueAtTime(420, t);
  slap.frequency.exponentialRampToValueAtTime(115, t + 0.032);
  sg.gain.setValueAtTime(gain * 0.32, t);
  sg.gain.exponentialRampToValueAtTime(0.0008, t + 0.038);
  slap.connect(sg);
  sg.connect(dest);
  slap.start(t);
  slap.stop(t + 0.042);
}

// Crisp tabla dayan "Na / Tin" resonant ring + clap layer for authentic Hindi groove.
function triggerTablaSnap(ctx, dest, noiseBuf, t, gain = 0.44, pitchHz = 360) {
  const tone = ctx.createOscillator();
  const tg = ctx.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(pitchHz * 1.18, t);
  tone.frequency.exponentialRampToValueAtTime(pitchHz, t + 0.025);
  tg.gain.setValueAtTime(0.0001, t);
  tg.gain.linearRampToValueAtTime(gain * 0.65, t + 0.003);
  tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
  tone.connect(tg);
  tg.connect(dest);
  tone.start(t);
  tone.stop(t + 0.16);

  // Layered clap shimmer
  [0, 0.011].forEach((off, i) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1950;
    bp.Q.value = 1.25;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t + off);
    ng.gain.linearRampToValueAtTime(i === 1 ? gain * 0.68 : gain * 0.45, t + off + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0008, t + off + (i === 1 ? 0.15 : 0.04));
    src.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    src.start(t + off);
    src.stop(t + off + 0.17);
  });
}

// Ghost dholak tap ("Ge / Ka") for rolling Hindi swing feel.
function triggerDholakTap(ctx, dest, t, gain = 0.20, pitchHz = 185) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(pitchHz * 1.4, t);
  osc.frequency.exponentialRampToValueAtTime(pitchHz, t + 0.035);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
  osc.connect(g);
  g.connect(dest);
  osc.start(t);
  osc.stop(t + 0.12);
}

function triggerHat(ctx, dest, noiseBuf, t, gain = 0.14, open = false) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = open ? 6000 : 7800;
  const g = ctx.createGain();
  const decay = open ? 0.15 : 0.045;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0006, t + decay);
  src.connect(hp);
  hp.connect(g);
  g.connect(dest);
  src.start(t);
  src.stop(t + decay + 0.02);
}

function triggerCrash(ctx, dest, noiseBuf, t, gain = 0.34, dur = 1.9) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 3400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  src.connect(hp);
  hp.connect(g);
  g.connect(dest);
  src.start(t);
  src.stop(t + dur + 0.05);
}

// Expressive bansuri/flute-like Hindi lead note with gentle meend slide & vibrato.
function triggerBansuriLead(ctx, dest, delayBus, t, freq, prevFreq, dur, gain = 0.16) {
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc.type = "triangle";
  osc2.type = "sine";

  // Authentic meend glide from previous note
  osc.frequency.setValueAtTime(prevFreq || freq * 0.96, t);
  osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(0.065, dur * 0.25));
  osc2.frequency.setValueAtTime((prevFreq || freq * 0.96) * 2, t);
  osc2.frequency.exponentialRampToValueAtTime(freq * 2, t + Math.min(0.065, dur * 0.25));

  // Subtle breathy vibrato LFO
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = 5.4;
  lfoG.gain.setValueAtTime(0, t);
  lfoG.gain.linearRampToValueAtTime(freq * 0.012, t + dur * 0.45);
  lfo.connect(lfoG);
  lfoG.connect(osc.frequency);

  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(2800, t);
  lp.frequency.exponentialRampToValueAtTime(1600, t + dur);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.035);
  g.gain.setValueAtTime(gain * 0.85, Math.max(t + 0.04, t + dur * 0.72));
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

  const harmG = ctx.createGain();
  harmG.gain.value = 0.24;

  osc.connect(lp);
  osc2.connect(harmG);
  harmG.connect(lp);
  lp.connect(g);
  g.connect(dest);
  g.connect(delayBus);

  lfo.start(t);
  osc.start(t);
  osc2.start(t);
  lfo.stop(t + dur + 0.04);
  osc.stop(t + dur + 0.04);
  osc2.stop(t + dur + 0.04);
}

/**
 * Synthesize an original Bollywood/Hindi-inspired stereo banger drop timed precisely
 * to the 15.5s animation: tanpura + rising dholak buildup -> silence gap -> massive
 * Hindi bass + tabla + bansuri drop right as the words morph into the portrait (3.75s)!
 */
export async function buildAutoSoundtrack(imageProfile, durationSec = 15.5) {
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) {
    throw new Error("OfflineAudioContext is unavailable.");
  }

  const preset = pickSoundtrackPreset(imageProfile?.mood);
  const sampleRate = 44100;
  const totalSamples = Math.ceil(sampleRate * durationSec);
  const ctx = new OfflineCtx(2, totalSamples, sampleRate);

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -10;
  compressor.knee.value = 8;
  compressor.ratio.value = 6;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.14;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.90, 0.25);
  master.gain.setValueAtTime(0.94, Math.max(4.5, durationSec - 1.25));
  master.gain.linearRampToValueAtTime(0.001, durationSec);

  compressor.connect(master);
  master.connect(ctx.destination);

  const sidechainBus = ctx.createGain();
  sidechainBus.gain.setValueAtTime(1.0, 0);
  const chordFilter = ctx.createBiquadFilter();
  chordFilter.type = "lowpass";
  chordFilter.frequency.setValueAtTime(360, 0);
  chordFilter.frequency.exponentialRampToValueAtTime(preset.padCutoffHz, 3.60);
  chordFilter.frequency.setValueAtTime(preset.padCutoffHz * 1.25, 3.75);
  chordFilter.Q.value = 1.4;
  sidechainBus.connect(chordFilter);
  chordFilter.connect(compressor);

  const beatSec = 60 / preset.bpm;
  const delayL = ctx.createDelay(1.0);
  const delayR = ctx.createDelay(1.0);
  delayL.delayTime.value = Math.min(0.9, beatSec * 0.75);
  delayR.delayTime.value = Math.min(0.9, beatSec * 0.5);
  const fbL = ctx.createGain();
  const fbR = ctx.createGain();
  fbL.gain.value = 0.34;
  fbR.gain.value = 0.30;
  const wet = ctx.createGain();
  wet.gain.value = 0.32;
  delayL.connect(fbL);
  fbL.connect(delayR);
  delayR.connect(fbR);
  fbR.connect(delayL);
  delayL.connect(wet);
  delayR.connect(wet);
  wet.connect(compressor);

  const noiseBuf = createNoiseBuffer(ctx, 2.2);
  const bassShaper = ctx.createWaveShaper();
  bassShaper.curve = createSoftClipCurve(2.2);
  bassShaper.connect(compressor);

  const dropTime = 3.75;
  const outroTime = Math.min(durationSec - 1.2, 14.15);

  // 1) TANPURA DRONE + INTRO BANSURI HOOK + DHOLAK BUILDUP (0.0 -> 3.63s)
  const sa = preset.saHz * 0.5;
  [sa, sa * 1.5, sa * 2].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? "triangle" : "sawtooth";
    osc.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 680;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, 0);
    g.gain.linearRampToValueAtTime(i === 0 ? 0.09 : 0.036, 0.7);
    g.gain.setValueAtTime(i === 0 ? 0.08 : 0.032, outroTime);
    g.gain.exponentialRampToValueAtTime(0.0005, durationSec);
    osc.connect(lp);
    lp.connect(g);
    g.connect(sidechainBus);
    osc.start(0);
    osc.stop(durationSec);
  });

  // Opening soulful bansuri phrase over buildup.
  triggerBansuriLead(ctx, compressor, delayL, 0.35, preset.melody[0], preset.melody[0] * 0.94, 1.35, 0.14);
  triggerBansuriLead(ctx, compressor, delayL, 1.65, preset.melody[2], preset.melody[0], 1.15, 0.16);
  triggerBansuriLead(ctx, compressor, delayL, 2.75, preset.melody[4], preset.melody[2], 0.88, 0.19);

  // Rising white-noise sweep + crisp pre-drop breath at 3.63s.
  const riser = ctx.createBufferSource();
  riser.buffer = noiseBuf;
  riser.loop = true;
  const riserFilter = ctx.createBiquadFilter();
  riserFilter.type = "bandpass";
  riserFilter.Q.value = 2.4;
  riserFilter.frequency.setValueAtTime(300, 0.25);
  riserFilter.frequency.exponentialRampToValueAtTime(6200, 3.60);
  const riserGain = ctx.createGain();
  riserGain.gain.setValueAtTime(0.0001, 0.25);
  riserGain.gain.exponentialRampToValueAtTime(0.30, 3.60);
  riserGain.gain.linearRampToValueAtTime(0.0001, 3.65);
  riser.connect(riserFilter);
  riserFilter.connect(riserGain);
  riserGain.connect(compressor);
  riser.start(0.25);
  riser.stop(3.67);

  // Accelerating dholak/tabla buildup roll.
  for (let t = 1.5; t < 2.6; t += beatSec) triggerTablaSnap(ctx, compressor, noiseBuf, t, 0.18, 340);
  for (let t = 2.6; t < 3.2; t += beatSec * 0.5) triggerTablaSnap(ctx, compressor, noiseBuf, t, 0.26, 365);
  for (let t = 3.2; t < 3.60; t += beatSec * 0.25) triggerTablaSnap(ctx, compressor, noiseBuf, t, 0.34, 390);

  // 2) BOLLYWOOD DHOL + 808 + BANSURI DROP AT 3.75s!
  triggerCrash(ctx, compressor, noiseBuf, dropTime, 0.38, 2.0);
  triggerDholKick(ctx, compressor, dropTime, 1.0);

  const beatTimes = [];
  const barLen = beatSec * 4;
  let bIdx = 0;
  let prevMel = preset.melody[0];
  for (let t = dropTime; t < outroTime - 0.15; t += beatSec) {
    const bt = Number(t.toFixed(3));
    beatTimes.push(bt);

    // Dhol-808 kick + sidechain pump.
    triggerDholKick(ctx, compressor, bt, 0.90);
    sidechainBus.gain.cancelScheduledValues(bt);
    sidechainBus.gain.setValueAtTime(0.18, bt);
    sidechainBus.gain.exponentialRampToValueAtTime(1.0, Math.min(outroTime, bt + beatSec * 0.72));

    // Authentic Hindi keherva/dholak swing groove!
    if (bIdx % 2 === 1) {
      triggerTablaSnap(ctx, compressor, noiseBuf, bt, 0.46, 365);
    }
    triggerDholakTap(ctx, compressor, bt + beatSec * 0.375, 0.19, 175);
    triggerDholakTap(ctx, compressor, bt + beatSec * 0.75, 0.24, 215);

    triggerHat(ctx, compressor, noiseBuf, bt + beatSec * 0.5, 0.16, true);
    triggerHat(ctx, compressor, noiseBuf, bt + beatSec * 0.25, 0.08, false);
    triggerHat(ctx, compressor, noiseBuf, bt + beatSec * 0.75, 0.09, false);

    // Saturated 808 sub bass anchored to raag chord roots.
    const barIdx = Math.floor((bt - dropTime) / barLen) % preset.chords.length;
    const bassFreq = preset.bassRoots[barIdx];
    const bassOsc = ctx.createOscillator();
    bassOsc.type = "sawtooth";
    bassOsc.frequency.setValueAtTime(bassFreq * 2, bt);
    const bassLP = ctx.createBiquadFilter();
    bassLP.type = "lowpass";
    bassLP.frequency.value = 185;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, bt);
    bg.gain.linearRampToValueAtTime(0.30, bt + 0.012);
    bg.gain.exponentialRampToValueAtTime(0.05, Math.min(durationSec, bt + beatSec * 0.85));
    bassOsc.connect(bassLP);
    bassLP.connect(bg);
    bg.connect(bassShaper);
    bassOsc.start(bt);
    bassOsc.stop(Math.min(durationSec, bt + beatSec * 0.90));

    const subOsc = ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(bassFreq, bt);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, bt);
    sg.gain.linearRampToValueAtTime(0.42, bt + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.02, Math.min(durationSec, bt + beatSec * 0.92));
    subOsc.connect(sg);
    sg.connect(compressor);
    subOsc.start(bt);
    subOsc.stop(Math.min(durationSec, bt + beatSec * 0.95));

    // Soaring Hindi bansuri/flute melody phrase with expressive meend slide.
    const mFreq = preset.melody[bIdx % preset.melody.length];
    triggerBansuriLead(ctx, compressor, delayL, bt, mFreq, prevMel, beatSec * 0.92, 0.17);
    prevMel = mFreq;

    bIdx++;
  }

  // Wide lush Bollywood string/supersaw chords beneath the bansuri lead.
  const totalDropBars = Math.ceil((outroTime - dropTime) / barLen);
  for (let bar = 0; bar < totalDropBars; bar++) {
    const start = dropTime + bar * barLen;
    const end = Math.min(outroTime + 0.1, start + barLen);
    const notes = preset.chords[bar % preset.chords.length];
    notes.forEach((f, ni) => {
      [-11, 0, 11].forEach((det) => {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f * (ni === 0 ? 1 : 2), start);
        osc.detune.setValueAtTime(det, start);
        const g = ctx.createGain();
        const amp = ni === 0 ? 0.045 : 0.032;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(amp, start + 0.03);
        g.gain.setValueAtTime(amp * 0.92, Math.max(start + 0.05, end - 0.06));
        g.gain.linearRampToValueAtTime(0.0001, end);
        osc.connect(g);
        g.connect(sidechainBus);
        osc.start(start);
        osc.stop(end + 0.04);
      });
    });
  }

  // 3) EPIC OUTRO DHOL IMPACT & RING-OUT (14.15 -> 15.5s).
  triggerCrash(ctx, compressor, noiseBuf, outroTime, 0.36, 1.35);
  triggerDholKick(ctx, compressor, outroTime, 0.96);
  triggerBansuriLead(ctx, compressor, delayL, outroTime, preset.melody[0], prevMel, durationSec - outroTime, 0.14);

  const buffer = await ctx.startRendering();
  const energyCurve = new Float32Array(Math.ceil(durationSec * 4));
  for (let i = 0; i < energyCurve.length; i++) {
    const t = i * 0.25;
    if (t < 3.6) energyCurve[i] = 0.32 + (t / 3.6) * 0.56;
    else if (t < 3.75) energyCurve[i] = 0.15;
    else if (t < outroTime) energyCurve[i] = 0.92 + 0.08 * Math.sin((t - 3.75) * 4.5);
    else energyCurve[i] = Math.max(0.12, ((durationSec - t) / Math.max(0.2, durationSec - outroTime)) * 0.85);
  }

  return {
    buffer,
    preset,
    beatTimes,
    energyCurve,
    startSec: 0,
    endSec: durationSec,
    isAuto: true,
  };
}
