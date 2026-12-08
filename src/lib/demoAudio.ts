// Generates pleasant synthetic ambient chords & store announcement chimes as valid WAV data URLs / Blobs
// so the user can test the Radio + Automatic Ad/Vinheta insertion out-of-the-box even offline!

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export function createAmbientTrackBlob(frequencies: number[], durationSec = 14): Blob {
  const sampleRate = 22050;
  const length = sampleRate * durationSec;
  const samples = new Float32Array(length);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, (durationSec - t) / 1.5);
    const env = fadeIn * fadeOut;

    let val = 0;
    for (let fIdx = 0; fIdx < frequencies.length; fIdx++) {
      const f = frequencies[fIdx];
      const lfo = 0.85 + 0.15 * Math.sin(2 * Math.PI * (0.25 + fIdx * 0.1) * t);
      val += Math.sin(2 * Math.PI * f * t) * lfo * (0.22 / frequencies.length);
      // Warm octave harmonic
      val += Math.sin(2 * Math.PI * (f * 0.5) * t) * (0.12 / frequencies.length);
    }
    // Gentle rhythmic pulse
    const pulse = 0.8 + 0.2 * Math.sin(2 * Math.PI * 1.5 * t);
    samples[i] = val * pulse * env;
  }

  return encodeWav(samples, sampleRate);
}

export function createJingleChimeBlob(durationSec = 6): Blob {
  const sampleRate = 22050;
  const length = sampleRate * durationSec;
  const samples = new Float32Array(length);
  // Four-note airport/mall chime (C5 - E5 - G5 - C6) followed by warm pad
  const notes = [
    { start: 0.0, dur: 0.45, freq: 523.25 },
    { start: 0.35, dur: 0.45, freq: 659.25 },
    { start: 0.7, dur: 0.55, freq: 783.99 },
    { start: 1.1, dur: 1.4, freq: 1046.5 }
  ];

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let val = 0;
    for (const n of notes) {
      if (t >= n.start && t <= n.start + n.dur + 0.8) {
        const dt = t - n.start;
        const decay = Math.exp(-dt * 2.6);
        val += Math.sin(2 * Math.PI * n.freq * dt) * decay * 0.35;
        val += Math.sin(2 * Math.PI * (n.freq * 2) * dt) * decay * 0.1;
      }
    }
    // Soft background bed after chime
    if (t > 1.2) {
      const fadeOut = Math.min(1, (durationSec - t) / 1.0);
      val +=
        (Math.sin(2 * Math.PI * 261.63 * t) + Math.sin(2 * Math.PI * 329.63 * t)) *
        0.08 *
        fadeOut;
    }
    samples[i] = val;
  }

  return encodeWav(samples, sampleRate);
}
