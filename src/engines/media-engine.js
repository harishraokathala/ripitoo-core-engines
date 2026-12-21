/**
 * Ripitoo Media Engine
 * Client-side canvas transformations (resize, crop, rotate, transcode) and Web Audio tone/BPM synthesis.
 */

export const mediaEngine = {
  // Image Transformations via Canvas
  loadImage(srcOrBlob) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image resource'));

      if (typeof srcOrBlob === 'string') {
        img.src = srcOrBlob;
      } else if (srcOrBlob instanceof Blob) {
        img.src = URL.createObjectURL(srcOrBlob);
      } else {
        reject(new Error('Invalid image source type'));
      }
    });
  },

  getAspectDimensions(origWidth, origHeight, maxWidth, maxHeight) {
    let width = origWidth;
    let height = origHeight;

    if (width > maxWidth) {
      height = (maxWidth / width) * height;
      width = maxWidth;
    }
    if (height > maxHeight) {
      width = (maxHeight / height) * width;
      height = maxHeight;
    }

    return {
      width: Math.round(width),
      height: Math.round(height),
      aspectRatio: Number((origWidth / origHeight).toFixed(3))
    };
  },

  resizeImage(img, targetWidth, targetHeight, format = 'image/jpeg', quality = 0.85) {
    return new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas 2D context unavailable'));

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export canvas blob'));
        }, format, quality);
      } catch (err) {
        reject(err);
      }
    });
  },

  cropImage(img, cropX, cropY, cropWidth, cropHeight, format = 'image/png', quality = 1.0) {
    return new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = cropWidth;
        canvas.height = cropHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas 2D context unavailable'));

        ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);

        canvas.toBlob(blob => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to export cropped blob'));
        }, format, quality);
      } catch (err) {
        reject(err);
      }
    });
  },

  // Audio & Metronome Utilities
  calculateBpm(timestamps) {
    if (!Array.isArray(timestamps) || timestamps.length < 2) return 0;
    // Calculate intervals between consecutive taps
    const intervals = [];
    for (let i = 1; i < timestamps.length; i++) {
      const delta = timestamps[i] - timestamps[i - 1];
      if (delta >= 200 && delta <= 3000) { // Valid human tap interval: 20 BPM to 300 BPM
        intervals.push(delta);
      }
    }

    if (intervals.length === 0) return 0;
    const avgIntervalMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const bpm = 60000 / avgIntervalMs;
    return Math.round(bpm);
  },

  msPerBeat(bpm) {
    const val = Number(bpm);
    if (val <= 0) return 0;
    return Number((60000 / val).toFixed(1));
  },

  frequencyToNote(freqHz) {
    const f = Number(freqHz);
    if (f <= 0) return { note: 'A4', cents: 0, midiNumber: 69 };

    // A4 = 440 Hz = MIDI 69
    const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const midiExact = 69 + 12 * Math.log2(f / 440);
    const midiNumber = Math.round(midiExact);
    const cents = Math.round((midiExact - midiNumber) * 100);

    const noteIndex = (midiNumber % 12 + 12) % 12;
    const octave = Math.floor(midiNumber / 12) - 1;

    return {
      note: `${noteNames[noteIndex]}${octave}`,
      cents,
      midiNumber
    };
  },

  // Encode Web Audio AudioBuffer to standard 16-bit PCM WAV Blob
  audioBufferToWav(buffer) {
    if (!buffer) return null;
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const length = buffer.length;
    const bytesPerSample = 2; // 16-bit
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = length * blockAlign;
    const bufferSize = 44 + dataSize;
    const arrayBuffer = new ArrayBuffer(bufferSize);
    const view = new DataView(arrayBuffer);

    const writeString = (offset, string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    // RIFF chunk descriptor
    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');

    // "fmt " sub-chunk
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true); // BitsPerSample

    // "data" sub-chunk
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Interleave channels & write 16-bit PCM
    let offset = 44;
    const channels = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(buffer.getChannelData(c));
    }

    for (let i = 0; i < length; i++) {
      for (let c = 0; c < numChannels; c++) {
        let sample = channels[c][i];
        // Clip to [-1, 1]
        sample = Math.max(-1, Math.min(1, sample));
        // Scale to 16-bit signed integer
        const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        view.setInt16(offset, intSample, true);
        offset += 2;
      }
    }

    return new Blob([arrayBuffer], { type: 'audio/wav' });
  },

  // Slice AudioBuffer between startSec and endSec
  sliceAudioBuffer(audioCtx, buffer, startSec, endSec) {
    if (!buffer || !audioCtx) return buffer;
    const rate = buffer.sampleRate;
    const startSample = Math.max(0, Math.floor(startSec * rate));
    const endSample = Math.min(buffer.length, Math.floor(endSec * rate));
    const sliceLength = Math.max(1, endSample - startSample);

    const newBuffer = audioCtx.createBuffer(buffer.numberOfChannels, sliceLength, rate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const srcData = buffer.getChannelData(c);
      const dstData = newBuffer.getChannelData(c);
      for (let i = 0; i < sliceLength; i++) {
        dstData[i] = srcData[startSample + i];
      }
    }
    return newBuffer;
  },

  // Normalize AudioBuffer peak to target peak dB (default -0.1 dB)
  normalizeAudioBuffer(buffer, targetPeakDb = -0.1) {
    if (!buffer) return buffer;
    let maxPeak = 0;
    const numChannels = buffer.numberOfChannels;

    for (let c = 0; c < numChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i]);
        if (abs > maxPeak) maxPeak = abs;
      }
    }

    if (maxPeak === 0) return buffer;
    const targetAmp = Math.pow(10, targetPeakDb / 20);
    const gainFactor = targetAmp / maxPeak;

    for (let c = 0; c < numChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.max(-1, Math.min(1, data[i] * gainFactor));
      }
    }

    return {
      buffer,
      originalPeakDb: Number((20 * Math.log10(maxPeak)).toFixed(2)),
      gainAppliedDb: Number((20 * Math.log10(gainFactor)).toFixed(2))
    };
  },

  // Sequentially concatenate multiple AudioBuffers into a single continuous buffer
  concatAudioBuffers(audioCtx, buffers) {
    if (!buffers || buffers.length === 0) return null;
    if (buffers.length === 1) return buffers[0];

    const rate = buffers[0].sampleRate;
    const channels = Math.max(...buffers.map(b => b.numberOfChannels));
    const totalLength = buffers.reduce((acc, b) => acc + b.length, 0);

    const merged = audioCtx.createBuffer(channels, totalLength, rate);
    for (let c = 0; c < channels; c++) {
      const dst = merged.getChannelData(c);
      let offset = 0;
      for (const buf of buffers) {
        const src = c < buf.numberOfChannels ? buf.getChannelData(c) : buf.getChannelData(0);
        dst.set(src, offset);
        offset += buf.length;
      }
    }
    return merged;
  },

  // Scan AudioBuffer and remove leading & trailing silence below dB threshold
  trimAudioSilence(audioCtx, buffer, thresholdDb = -45) {
    if (!buffer || !audioCtx) return buffer;
    const numChannels = buffer.numberOfChannels;
    const length = buffer.length;
    const thresholdAmp = Math.pow(10, thresholdDb / 20);

    let firstIndex = length;
    let lastIndex = 0;

    for (let c = 0; c < numChannels; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < length; i++) {
        if (Math.abs(data[i]) >= thresholdAmp) {
          if (i < firstIndex) firstIndex = i;
          break;
        }
      }
      for (let i = length - 1; i >= 0; i--) {
        if (Math.abs(data[i]) >= thresholdAmp) {
          if (i > lastIndex) lastIndex = i;
          break;
        }
      }
    }

    if (firstIndex >= lastIndex) {
      // Audio is completely silent, return original
      return {
        buffer,
        leadingTrimSec: 0,
        trailingTrimSec: 0,
        trimmedDurationSec: buffer.duration
      };
    }

    const startSec = firstIndex / buffer.sampleRate;
    const endSec = (lastIndex + 1) / buffer.sampleRate;
    const trimmedBuffer = this.sliceAudioBuffer(audioCtx, buffer, startSec, endSec);

    return {
      buffer: trimmedBuffer,
      leadingTrimSec: Number(startSec.toFixed(3)),
      trailingTrimSec: Number((buffer.duration - endSec).toFixed(3)),
      trimmedDurationSec: Number(trimmedBuffer.duration.toFixed(3))
    };
  },

  // Apply smooth fade-in and fade-out envelope to an AudioBuffer
  applyFades(buffer, fadeInSec = 0, fadeOutSec = 0) {
    if (!buffer) return buffer;
    const numChannels = buffer.numberOfChannels;
    const rate = buffer.sampleRate;
    const length = buffer.length;

    const fadeInSamples = Math.min(length, Math.floor(fadeInSec * rate));
    const fadeOutSamples = Math.min(length, Math.floor(fadeOutSec * rate));

    for (let c = 0; c < numChannels; c++) {
      const data = buffer.getChannelData(c);

      // Apply Fade In
      if (fadeInSamples > 0) {
        for (let i = 0; i < fadeInSamples; i++) {
          const factor = i / fadeInSamples;
          data[i] *= factor;
        }
      }

      // Apply Fade Out
      if (fadeOutSamples > 0) {
        const startIndex = length - fadeOutSamples;
        for (let i = 0; i < fadeOutSamples; i++) {
          const factor = 1.0 - (i / fadeOutSamples);
          data[startIndex + i] *= factor;
        }
      }
    }

    return buffer;
  },

  // Cut out a middle section between cutStartSec and cutEndSec, and stitch outer parts
  cutAndStitchAudioBuffer(audioCtx, buffer, cutStartSec, cutEndSec) {
    if (!buffer || !audioCtx) return buffer;
    if (cutStartSec <= 0 && cutEndSec >= buffer.duration) {
      // Entire track removed, return minimal silent buffer
      return audioCtx.createBuffer(buffer.numberOfChannels, 100, buffer.sampleRate);
    }

    const part1 = cutStartSec > 0.05 ? this.sliceAudioBuffer(audioCtx, buffer, 0, cutStartSec) : null;
    const part2 = cutEndSec < buffer.duration - 0.05 ? this.sliceAudioBuffer(audioCtx, buffer, cutEndSec, buffer.duration) : null;

    if (part1 && part2) {
      return this.concatAudioBuffers(audioCtx, [part1, part2]);
    } else if (part1) {
      return part1;
    } else if (part2) {
      return part2;
    }
    return buffer;
  },

  // Reverse audio buffer samples for backwards audio effect
  reverseAudioBuffer(audioCtx, buffer) {
    if (!buffer || !audioCtx) return buffer;
    const reversed = audioCtx.createBuffer(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const src = buffer.getChannelData(c);
      const dst = reversed.getChannelData(c);
      const len = buffer.length;
      for (let i = 0; i < len; i++) {
        dst[i] = src[len - 1 - i];
      }
    }
    return reversed;
  },

  // Synthesize Color Noise (White, Pink, Brown) AudioBuffer
  generateNoiseBuffer(audioCtx, type = 'white', durationSec = 5, sampleRate = 44100) {
    if (!audioCtx) return null;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(2, length, sampleRate); // Stereo noise

    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      if (type === 'white') {
        for (let i = 0; i < length; i++) {
          data[i] = (Math.random() * 2 - 1) * 0.3;
        }
      } else if (type === 'pink') {
        // Paul Kellet's filter method for 1/f Pink Noise
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        }
      } else {
        // Brown / Brownian Noise (Integrated white noise with leak)
        let lastOut = 0.0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = data[i];
          data[i] *= 1.8; // Normalize volume
        }
      }
    }
    return buffer;
  },

  // Synthesize Binaural Beat AudioBuffer (Left: baseFreq, Right: baseFreq + beatFreq)
  generateBinauralBuffer(audioCtx, baseFreq = 216, beatFreq = 10, durationSec = 10, sampleRate = 44100) {
    if (!audioCtx) return null;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(2, length, sampleRate);
    const leftData = buffer.getChannelData(0);
    const rightData = buffer.getChannelData(1);

    const fLeft = Number(baseFreq) || 216;
    const fRight = fLeft + (Number(beatFreq) || 10);

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      leftData[i] = Math.sin(2 * Math.PI * fLeft * t) * 0.4;
      rightData[i] = Math.sin(2 * Math.PI * fRight * t) * 0.4;
    }
    return buffer;
  },

  // Synthesize an in-memory melodic demo AudioBuffer for instant 1-click testing
  generateDemoMelody(audioCtx, durationSec = 4.0, sampleRate = 44100) {
    if (!audioCtx) return null;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(2, length, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // Pentatonic scale frequencies: C4, E4, G4, A4, C5, G4, E4, C4
    const notes = [261.63, 329.63, 392.00, 440.00, 523.25, 392.00, 329.63, 261.63];
    const noteDuration = durationSec / notes.length;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const noteIdx = Math.min(notes.length - 1, Math.floor(t / noteDuration));
      const freq = notes[noteIdx];
      const noteLocalTime = t % noteDuration;
      // Exponential decay envelope per note
      const envelope = Math.exp(-3.5 * (noteLocalTime / noteDuration));

      // Dual harmonic rich organ tone
      const sample = (Math.sin(2 * Math.PI * freq * t) * 0.4 +
                      Math.sin(2 * Math.PI * freq * 2 * t) * 0.15 +
                      Math.sin(2 * Math.PI * freq * 3 * t) * 0.08) * envelope;

      left[i] = sample;
      right[i] = sample * 0.95; // Slight stereo width
    }
    return buffer;
  }
};

export default mediaEngine;

