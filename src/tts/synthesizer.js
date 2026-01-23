/**
 * Formant Synthesizer for Dr. Sbaitso TTS
 *
 * Converts phoneme sequences into audio samples using formant synthesis.
 * Based on the algorithm used by SmoothTalker and similar vintage TTS systems.
 *
 * The synthesizer generates audio by:
 * 1. Creating frames with formant parameters for each phoneme
 * 2. Interpolating between frames for smooth transitions
 * 3. Generating glottal pulses (voiced) or noise (unvoiced)
 * 4. Filtering through formant resonators
 *
 * @module tts/synthesizer
 */

import { getPhoneme, SAMPLE_RATE, DEFAULT_PITCH, PhonemeType } from './phonemes.js';

/**
 * Synthesize audio from phoneme sequence
 *
 * @param {string[]} phonemes - Array of phoneme codes
 * @param {Object} options - Synthesis options
 * @param {number} options.pitch - Base pitch in Hz (default: 100)
 * @param {number} options.speed - Speed multiplier (default: 1.0)
 * @param {number} options.sampleRate - Output sample rate (default: 22050)
 * @returns {Float32Array} Audio samples (-1.0 to 1.0)
 */
export function synthesize(phonemes, options = {}) {
  const {
    pitch = DEFAULT_PITCH,
    speed = 1.0,
    sampleRate = SAMPLE_RATE,
  } = options;

  // Create frames from phonemes
  const frames = createFrames(phonemes, pitch, speed);

  // Generate audio samples
  const samples = renderFrames(frames, sampleRate);

  return samples;
}

/**
 * Create synthesis frames from phoneme sequence
 *
 * @param {string[]} phonemes - Array of phoneme codes
 * @param {number} pitch - Base pitch in Hz
 * @param {number} speed - Speed multiplier
 * @returns {Object[]} Array of frame objects
 */
function createFrames(phonemes, pitch, speed) {
  const frames = [];
  const samplesPerFrame = Math.round(SAMPLE_RATE / 88);  // ~250 samples per frame

  for (let i = 0; i < phonemes.length; i++) {
    const code = phonemes[i];
    const phoneme = getPhoneme(code);

    if (!phoneme) {
      // Skip unknown phonemes
      continue;
    }

    // Calculate frame count for this phoneme
    const durationMs = (phoneme.duration || 60) / speed;
    const frameCount = Math.max(1, Math.round((durationMs / 1000) * 88));

    // Create frames for this phoneme
    for (let f = 0; f < frameCount; f++) {
      const t = frameCount > 1 ? f / (frameCount - 1) : 0.5;

      const frame = {
        phoneme: code,
        pitch: pitch,
        voiced: phoneme.voiced !== false,
        samplesPerFrame,
      };

      // Handle diphthongs (interpolate formants)
      if (phoneme.type === PhonemeType.DIPHTHONG && phoneme.f1End) {
        frame.f1 = lerp(phoneme.f1, phoneme.f1End, t);
        frame.f2 = lerp(phoneme.f2, phoneme.f2End, t);
        frame.f3 = lerp(phoneme.f3, phoneme.f3End, t);
      } else {
        frame.f1 = phoneme.f1 || 0;
        frame.f2 = phoneme.f2 || 0;
        frame.f3 = phoneme.f3 || 0;
      }

      frame.a1 = phoneme.a1 || 0;
      frame.a2 = phoneme.a2 || 0;
      frame.a3 = phoneme.a3 || 0;

      // Handle noise for fricatives
      if (phoneme.noise) {
        frame.noise = phoneme.noise;
        frame.noiseAmp = phoneme.noiseAmp || 8;
        frame.noiseFreq = phoneme.noiseFreq || 4000;
      }

      // Handle pauses
      if (phoneme.type === PhonemeType.PAUSE) {
        frame.pause = true;
        frame.voiced = false;
      }

      frames.push(frame);
    }
  }

  // Add blending between phonemes
  return blendFrames(frames);
}

/**
 * Blend adjacent frames for smooth transitions
 *
 * @param {Object[]} frames - Array of frames
 * @returns {Object[]} Blended frames
 */
function blendFrames(frames) {
  if (frames.length < 2) return frames;

  const blended = [];
  const blendLength = 4;  // Number of frames to blend

  for (let i = 0; i < frames.length; i++) {
    const frame = { ...frames[i] };

    // Check if we're near a phoneme boundary
    const prev = i > 0 ? frames[i - 1] : null;
    const next = i < frames.length - 1 ? frames[i + 1] : null;

    // Blend with adjacent phonemes
    if (prev && prev.phoneme !== frame.phoneme) {
      // Transitioning from previous phoneme
      const t = 0.3;  // Blend factor
      frame.f1 = lerp(prev.f1, frame.f1, t);
      frame.f2 = lerp(prev.f2, frame.f2, t);
      frame.f3 = lerp(prev.f3, frame.f3, t);
    }

    blended.push(frame);
  }

  return blended;
}

/**
 * Render frames to audio samples
 *
 * @param {Object[]} frames - Array of synthesis frames
 * @param {number} sampleRate - Output sample rate
 * @returns {Float32Array} Audio samples
 */
function renderFrames(frames, sampleRate) {
  if (frames.length === 0) {
    return new Float32Array(0);
  }

  // Calculate total samples
  const totalSamples = frames.reduce((sum, f) => sum + f.samplesPerFrame, 0);
  const samples = new Float32Array(totalSamples);

  // Synthesis state
  let sampleIndex = 0;
  let glottalPhase = 0;
  let noiseState = Math.random();

  // Resonator states (for each formant)
  const resonatorState = [
    { y1: 0, y2: 0 },
    { y1: 0, y2: 0 },
    { y1: 0, y2: 0 },
  ];

  for (const frame of frames) {
    const samplesInFrame = frame.samplesPerFrame;
    const pitchPeriod = sampleRate / (frame.pitch || DEFAULT_PITCH);

    for (let s = 0; s < samplesInFrame; s++) {
      let sample = 0;

      if (frame.pause) {
        // Silence for pauses
        sample = 0;
      } else if (frame.voiced) {
        // Generate glottal pulse
        const glottalSample = glottalWaveform(glottalPhase);
        glottalPhase += 1 / pitchPeriod;
        if (glottalPhase >= 1) glottalPhase -= 1;

        // Apply formant filters
        sample = applyFormants(glottalSample, frame, resonatorState, sampleRate);

        // Add noise component if present (for voiced fricatives)
        if (frame.noise && frame.noiseAmp) {
          const noise = generateNoise(noiseState, frame.noise, frame.noiseFreq, sampleRate);
          noiseState = noise.state;
          sample += noise.sample * (frame.noiseAmp / 15) * 0.3;
        }
      } else if (frame.noise) {
        // Unvoiced fricative - pure noise
        const noise = generateNoise(noiseState, frame.noise, frame.noiseFreq, sampleRate);
        noiseState = noise.state;
        sample = noise.sample * (frame.noiseAmp / 15);
      }

      // Soft clip to prevent harsh distortion
      sample = softClip(sample);

      samples[sampleIndex++] = sample;
    }
  }

  // Normalize and apply final processing
  return postProcess(samples);
}

/**
 * Generate glottal waveform (simplified LF model)
 *
 * @param {number} phase - Phase 0-1
 * @returns {number} Sample value
 */
function glottalWaveform(phase) {
  // Simplified glottal pulse - quick open, slow close
  if (phase < 0.1) {
    // Opening phase
    return Math.sin(phase * Math.PI / 0.1) * 0.5;
  } else if (phase < 0.4) {
    // Open phase
    return 0.5 + 0.5 * Math.sin((phase - 0.1) * Math.PI / 0.3);
  } else if (phase < 0.6) {
    // Closing phase
    return Math.cos((phase - 0.4) * Math.PI / 0.4);
  } else {
    // Closed phase
    return -0.2 * Math.exp(-(phase - 0.6) * 10);
  }
}

/**
 * Apply formant resonators
 *
 * @param {number} input - Input sample
 * @param {Object} frame - Current frame with formant parameters
 * @param {Object[]} state - Resonator states
 * @param {number} sampleRate - Sample rate
 * @returns {number} Filtered sample
 */
function applyFormants(input, frame, state, sampleRate) {
  let output = 0;

  // Apply each formant as a resonant filter
  const formants = [
    { freq: frame.f1, amp: frame.a1 / 15, bw: 80 },
    { freq: frame.f2, amp: frame.a2 / 15, bw: 100 },
    { freq: frame.f3, amp: frame.a3 / 15, bw: 120 },
  ];

  for (let i = 0; i < 3; i++) {
    const f = formants[i];
    if (f.freq > 0 && f.amp > 0) {
      // Second-order resonator
      const r = Math.exp(-Math.PI * f.bw / sampleRate);
      const theta = 2 * Math.PI * f.freq / sampleRate;
      const a1 = -2 * r * Math.cos(theta);
      const a2 = r * r;

      // IIR filter
      const y = input - a1 * state[i].y1 - a2 * state[i].y2;
      output += y * f.amp;

      state[i].y2 = state[i].y1;
      state[i].y1 = y;
    }
  }

  return output;
}

/**
 * Generate filtered noise
 *
 * @param {number} state - Previous noise state
 * @param {string} type - Noise type ('high', 'mid', 'low')
 * @param {number} freq - Center frequency
 * @param {number} sampleRate - Sample rate
 * @returns {{sample: number, state: number}} Noise sample and new state
 */
function generateNoise(state, type, freq, sampleRate) {
  // Simple white noise with state update
  const newState = (state * 1103515245 + 12345) % (2 ** 31);
  let sample = (newState / (2 ** 31)) * 2 - 1;

  // Simple low-pass for different noise colors
  const cutoffs = {
    'high': 0.8,
    'mid': 0.5,
    'low': 0.2,
  };

  const alpha = cutoffs[type] || 0.5;
  sample = alpha * sample + (1 - alpha) * state;

  return { sample: sample * 0.5, state: newState / (2 ** 31) };
}

/**
 * Soft clip to prevent harsh distortion
 *
 * @param {number} x - Input sample
 * @returns {number} Clipped sample
 */
function softClip(x) {
  if (x > 0.8) return 0.8 + 0.2 * Math.tanh((x - 0.8) * 5);
  if (x < -0.8) return -0.8 + 0.2 * Math.tanh((x + 0.8) * 5);
  return x;
}

/**
 * Post-process audio samples
 *
 * @param {Float32Array} samples - Raw samples
 * @returns {Float32Array} Processed samples
 */
function postProcess(samples) {
  // Find peak amplitude
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }

  // Normalize to 0.9 peak
  const scale = peak > 0 ? 0.9 / peak : 1;
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= scale;
  }

  return samples;
}

/**
 * Linear interpolation
 *
 * @param {number} a - Start value
 * @param {number} b - End value
 * @param {number} t - Interpolation factor 0-1
 * @returns {number} Interpolated value
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Create an AudioBuffer from synthesized samples
 *
 * @param {AudioContext} audioContext - Web Audio context
 * @param {Float32Array} samples - Audio samples
 * @param {number} sampleRate - Sample rate
 * @returns {AudioBuffer} Web Audio buffer
 */
export function createAudioBuffer(audioContext, samples, sampleRate = SAMPLE_RATE) {
  const buffer = audioContext.createBuffer(1, samples.length, sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

/**
 * Play audio samples using Web Audio API
 *
 * @param {AudioContext} audioContext - Web Audio context
 * @param {Float32Array} samples - Audio samples
 * @param {number} sampleRate - Sample rate
 * @returns {Promise<void>} Resolves when playback completes
 */
export async function playSamples(audioContext, samples, sampleRate = SAMPLE_RATE) {
  const buffer = createAudioBuffer(audioContext, samples, sampleRate);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.connect(audioContext.destination);

  return new Promise((resolve) => {
    source.onended = resolve;
    source.start();
  });
}

export default { synthesize, createAudioBuffer, playSamples };
