"use client";

/**
 * Pure Web Audio synthesizer providing:
 * 1. An original, royalty-free soft Indian-indie inspired acoustic winter
 *    instrumental (gentle nylon fingerpicking, airy bansuri-style flute
 *    melody, warm fifth drone bed, and subtle holiday celesta chimes).
 * 2. Gentle UI interaction chimes (locked tap, gift placed, unwrap chord).
 */

let audioCtx: AudioContext | null = null;
let masterBus: GainNode | null = null;
let delaySend: DelayNode | null = null;
let musicLoopTimer: number | null = null;
let musicPlaying = false;
let stepIndex = 0;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextCtor) return null;
    audioCtx = new AudioContextCtor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function ensureMusicBus(): { ctx: AudioContext; bus: GainNode; delay: DelayNode } | null {
  const ctx = getCtx();
  if (!ctx) return null;

  if (!masterBus || !delaySend) {
    masterBus = ctx.createGain();
    masterBus.gain.value = 0.0001;

    // Gentle low-pass shelf so the whole track feels soft, warm, and intimate
    const warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 2800;
    warmth.Q.value = 0.4;

    // Subtle stereo-like warm echo / room reverb via feedback delay
    delaySend = ctx.createDelay(1.0);
    delaySend.delayTime.value = 0.36;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 1650;

    delaySend.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delaySend);
    delayFilter.connect(warmth);

    masterBus.connect(warmth);
    warmth.connect(ctx.destination);
  }

  return { ctx, bus: masterBus, delay: delaySend };
}

function playGuitarPluck(freq: number, startTime: number, dur = 1.9, vol = 0.09) {
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx, bus, delay } = bundle;

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, startTime);
  overtone.type = "sine";
  overtone.frequency.setValueAtTime(freq * 2, startTime);

  const overtoneGain = ctx.createGain();
  overtoneGain.gain.value = 0.16;

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1650, startTime);
  filter.frequency.exponentialRampToValueAtTime(360, startTime + dur * 0.7);
  filter.Q.value = 0.9;

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  osc.connect(filter);
  overtone.connect(overtoneGain);
  overtoneGain.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  gain.connect(delay);

  osc.start(startTime);
  overtone.start(startTime);
  osc.stop(startTime + dur + 0.08);
  overtone.stop(startTime + dur + 0.08);
}

function playBansuriNote(
  freq: number,
  startTime: number,
  dur: number,
  vol = 0.055,
  glideFrom?: number,
) {
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx, bus, delay } = bundle;

  const osc = ctx.createOscillator();
  const vib = ctx.createOscillator();
  const vibGain = ctx.createGain();
  const gain = ctx.createGain();

  osc.type = "sine";
  if (glideFrom) {
    osc.frequency.setValueAtTime(glideFrom, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.14);
  } else {
    osc.frequency.setValueAtTime(freq, startTime);
  }

  // Soft expressive Indian-flute vibrato
  vib.type = "sine";
  vib.frequency.value = 4.9;
  vibGain.gain.setValueAtTime(0, startTime);
  vibGain.gain.linearRampToValueAtTime(freq * 0.006, startTime + dur * 0.35);
  vib.connect(vibGain);
  vibGain.connect(osc.frequency);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.16);
  gain.gain.setValueAtTime(vol * 0.85, startTime + dur * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  osc.connect(gain);
  gain.connect(bus);
  gain.connect(delay);

  osc.start(startTime);
  vib.start(startTime);
  osc.stop(startTime + dur + 0.1);
  vib.stop(startTime + dur + 0.1);
}

function playCelestaBell(freq: number, startTime: number, dur = 2.0, vol = 0.032) {
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx, bus, delay } = bundle;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  osc.connect(gain);
  gain.connect(bus);
  gain.connect(delay);

  osc.start(startTime);
  osc.stop(startTime + dur + 0.08);
}

function playDronePad(freq: number, startTime: number, dur = 3.6, vol = 0.025) {
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx, bus } = bundle;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(vol, startTime + 0.9);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  osc.connect(gain);
  gain.connect(bus);
  osc.start(startTime);
  osc.stop(startTime + dur + 0.12);
}

// D major acoustic progression (Dmaj7 -> Bm7 -> Gmaj7 -> Aadd9)
const CHORDS: number[][] = [
  [146.83, 220.0, 277.18, 369.99], // D3, A3, C#4, F#4
  [123.47, 185.0, 293.66, 220.0], // B2, F#3, D4, A3
  [98.0, 146.83, 246.94, 369.99], // G2, D3, B3, F#4
  [110.0, 164.81, 246.94, 329.63], // A2, E3, B3, E4
];

// Gentle lyrical bansuri-inspired phrase across 4 bars (16 eighth-note slots per bar -> 32 steps total)
const FLUTE_PHRASE: Record<number, { freq: number; dur: number; glide?: number }> = {
  2: { freq: 587.33, dur: 1.5, glide: 554.37 }, // D5
  5: { freq: 659.25, dur: 1.1 }, // E5
  7: { freq: 739.99, dur: 2.0, glide: 659.25 }, // F#5
  12: { freq: 554.37, dur: 1.8 }, // C#5
  16: { freq: 493.88, dur: 1.5, glide: 554.37 }, // B4
  20: { freq: 587.33, dur: 1.3 }, // D5
  23: { freq: 659.25, dur: 2.1, glide: 587.33 }, // E5
  28: { freq: 554.37, dur: 1.8, glide: 493.88 }, // C#5
};

// Soft winter music-box sparkle accents
const BELL_ACCENTS: Record<number, number> = {
  0: 1174.66, // D6
  10: 1479.98, // F#6
  18: 1108.73, // C#6
  26: 1318.51, // E6
};

const EIGHTH_MS = 385; // ~78 BPM gentle winter sway

function tickMusicLoop() {
  if (!musicPlaying) return;
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx } = bundle;
  const now = ctx.currentTime + 0.03;

  const slotInLoop = stepIndex % 32;
  const barIndex = Math.floor(slotInLoop / 8); // 0..3
  const beatInBar = slotInLoop % 8; // 0..7
  const chord = CHORDS[barIndex];

  // Warm tanpura-like root drone every bar
  if (beatInBar === 0) {
    playDronePad(146.83, now, 3.6, 0.028); // D3 root
    playDronePad(220.0, now, 3.4, 0.016); // A3 fifth
  }

  // Soft nylon guitar fingerpicking pattern
  const pattern = [0, 1, 2, 3, 2, 1, 3, 2];
  const pluckFreq = chord[pattern[beatInBar]];
  playGuitarPluck(pluckFreq, now, beatInBar === 0 ? 2.6 : 1.75, beatInBar === 0 ? 0.1 : 0.068);

  // Subtle airy flute melody
  const flute = FLUTE_PHRASE[slotInLoop];
  if (flute) {
    playBansuriNote(flute.freq, now, flute.dur, 0.048, flute.glide);
  }

  // Delicate Christmas celesta sparkle
  const bellFreq = BELL_ACCENTS[slotInLoop];
  if (bellFreq) {
    playCelestaBell(bellFreq, now + 0.02, 2.2, 0.022);
  }

  stepIndex += 1;
}

export function startAmbientMusic(): void {
  const bundle = ensureMusicBus();
  if (!bundle) return;
  const { ctx, bus } = bundle;

  if (musicPlaying) return;
  musicPlaying = true;

  bus.gain.cancelScheduledValues(ctx.currentTime);
  bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(0.85, ctx.currentTime + 0.9);

  tickMusicLoop();
  musicLoopTimer = window.setInterval(tickMusicLoop, EIGHTH_MS);
}

export function stopAmbientMusic(): void {
  musicPlaying = false;
  if (musicLoopTimer !== null) {
    window.clearInterval(musicLoopTimer);
    musicLoopTimer = null;
  }
  if (audioCtx && masterBus) {
    const now = audioCtx.currentTime;
    masterBus.gain.cancelScheduledValues(now);
    masterBus.gain.setValueAtTime(Math.max(0.0001, masterBus.gain.value), now);
    masterBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  }
}

export function isAmbientMusicPlaying(): boolean {
  return musicPlaying;
}

// -----------------------------------------------------------------------------
// Short UI Chimes
// -----------------------------------------------------------------------------

function playTone(
  frequency: number,
  duration: number,
  startOffset: number,
  gainPeak: number,
  type: OscillatorType = "sine",
) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function playToggleChime(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0.35, 0, 0.04, "sine");
  playTone(880, 0.45, 0.08, 0.03, "sine");
}

export function playLockedTap(enabled: boolean) {
  if (!enabled) return;
  playTone(210, 0.14, 0, 0.045, "triangle");
  playTone(175, 0.16, 0.09, 0.03, "triangle");
}

export function playGiftDroppedChime(enabled: boolean) {
  if (!enabled) return;
  playTone(587.33, 0.42, 0, 0.04, "sine");
  playTone(739.99, 0.45, 0.07, 0.035, "sine");
  playTone(880, 0.56, 0.14, 0.035, "sine");
}

export function playUnwrapChord(enabled: boolean) {
  if (!enabled) return;
  const notes = [587.33, 739.99, 880, 1174.66];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.72, idx * 0.06, 0.038, "sine");
  });
}
