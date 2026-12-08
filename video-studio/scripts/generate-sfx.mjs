import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/sfx');
const SAMPLE_RATE = 48000;

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

function writeStereoWav(filePath, monoSamples) {
  const numFrames = monoSamples.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const clamped = Math.max(-1, Math.min(1, monoSamples[i]));
    const int16 = Math.round(clamped * 32767);
    buffer.writeInt16LE(int16, offset);
    buffer.writeInt16LE(int16, offset + 2);
    offset += 4;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

function normalize(samples, targetPeak = 0.78) {
  let max = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > max) max = a;
  }
  if (max < 1e-6) return samples;
  const gain = targetPeak / max;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    out[i] = samples[i] * gain;
  }
  return out;
}

function buildWhooshDash() {
  const duration = 0.62;
  const total = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(total);
  const rand = createRng(104729);
  let low = 0;
  let band = 0;
  let phase = 0;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / duration;
    const env = Math.sin(Math.PI * Math.pow(p, 0.72));
    const centerHz = 220 + 1180 * Math.sin(Math.PI * Math.pow(p, 0.85));
    const f = 2 * Math.sin((Math.PI * centerHz) / SAMPLE_RATE);
    const q = 0.55;

    const white = rand();
    const high = white - low - q * band;
    band += f * high;
    low += f * band;

    const subHz = 110 - 68 * Math.pow(p, 0.65);
    phase += (2 * Math.PI * subHz) / SAMPLE_RATE;
    const subEnv = Math.exp(-t * 5.2) * Math.min(1, t / 0.012);
    const sub = Math.sin(phase) * subEnv * 0.42;

    const edgeFade = Math.min(1, t / 0.01) * Math.min(1, (duration - t) / 0.025);
    out[i] = (band * env * 0.85 + sub) * edgeFade;
  }
  return normalize(out, 0.8);
}

function buildWhooshSoft() {
  const duration = 0.34;
  const total = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(total);
  const rand = createRng(22993);
  let low = 0;
  let band = 0;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / duration;
    const env = Math.sin(Math.PI * Math.pow(p, 0.8));
    const centerHz = 180 + 500 * Math.sin(Math.PI * p);
    const f = 2 * Math.sin((Math.PI * centerHz) / SAMPLE_RATE);
    const q = 0.72;

    const white = rand();
    const high = white - low - q * band;
    band += f * high;
    low += f * band;

    const edgeFade = Math.min(1, t / 0.012) * Math.min(1, (duration - t) / 0.025);
    out[i] = band * env * edgeFade;
  }
  return normalize(out, 0.62);
}

function buildPopPin() {
  const duration = 0.14;
  const total = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(total);
  let phase = 0;
  let harmonicPhase = 0;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / duration;
    const freq =
      p < 0.28
        ? 240 + (580 - 240) * (p / 0.28)
        : 580 - (580 - 360) * ((p - 0.28) / 0.72);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    harmonicPhase += (2 * Math.PI * freq * 2.02) / SAMPLE_RATE;

    const attack = Math.min(1, t / 0.004);
    const decay = Math.exp(-t * 34);
    const tailFade = Math.min(1, (duration - t) / 0.015);
    out[i] = (Math.sin(phase) * 0.82 + Math.sin(harmonicPhase) * 0.18) * attack * decay * tailFade;
  }
  return normalize(out, 0.72);
}

function buildPopBubble() {
  const duration = 0.11;
  const total = Math.round(duration * SAMPLE_RATE);
  const out = new Float32Array(total);
  let phase = 0;

  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / duration;
    const freq = 340 + 420 * Math.pow(p, 0.65);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    const attack = Math.min(1, t / 0.003);
    const decay = Math.exp(-t * 38);
    const tailFade = Math.min(1, (duration - t) / 0.012);
    out[i] = Math.sin(phase) * attack * decay * tailFade;
  }
  return normalize(out, 0.65);
}

writeStereoWav(path.join(OUT_DIR, 'whoosh-dash.wav'), buildWhooshDash());
writeStereoWav(path.join(OUT_DIR, 'whoosh-soft.wav'), buildWhooshSoft());
writeStereoWav(path.join(OUT_DIR, 'pop-pin.wav'), buildPopPin());
writeStereoWav(path.join(OUT_DIR, 'pop-bubble.wav'), buildPopBubble());

console.log('Generated 4 clean 48kHz stereo WAV SFX files in', OUT_DIR);
