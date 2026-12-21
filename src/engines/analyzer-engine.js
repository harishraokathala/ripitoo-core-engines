/**
 * Ripitoo Analyzer Engine
 * Text analytics, Shannon entropy, Flesch readability, WCAG contrast calculation, color blindness simulation, and EXIF extraction.
 */

export const analyzerEngine = {
  // Text Analysis & Metrics
  analyzeText(text) {
    if (!text || typeof text !== 'string') {
      return {
        words: 0, characters: 0, charactersNoSpaces: 0, sentences: 0, paragraphs: 0,
        readingTimeSecs: 0, speakingTimeSecs: 0, shannonEntropy: 0, readingEase: 100
      };
    }

    const chars = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const wordsArray = text.trim().split(/\s+/).filter(Boolean);
    const words = wordsArray.length;

    const sentences = (text.match(/[^.!?]+[.!?]+(\s|$)/g) || []).length || (words > 0 ? 1 : 0);
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length || (words > 0 ? 1 : 0);

    const readingTimeSecs = Math.ceil((words / 200) * 60);
    const speakingTimeSecs = Math.ceil((words / 130) * 60);

    // Shannon Entropy
    const freq = {};
    for (let i = 0; i < chars; i++) {
      const c = text[i];
      freq[c] = (freq[c] || 0) + 1;
    }
    let entropy = 0;
    for (const char in freq) {
      const p = freq[char] / chars;
      entropy -= p * Math.log2(p);
    }

    // Syllable count approximation for Flesch Reading Ease
    let totalSyllables = 0;
    wordsArray.forEach(w => {
      const cleanWord = w.toLowerCase().replace(/[^a-z]/g, '');
      if (cleanWord.length <= 3) {
        totalSyllables += 1;
      } else {
        const matches = cleanWord.replace(/(?:[^laeiouy]|ed|es|e)$/, '').match(/[aeiouy]{1,2}/g);
        totalSyllables += matches ? matches.length : 1;
      }
    });

    const avgWordsPerSentence = sentences > 0 ? words / sentences : 0;
    const avgSyllablesPerWord = words > 0 ? totalSyllables / words : 0;
    let readingEase = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
    readingEase = Math.max(0, Math.min(100, Math.round(readingEase)));

    return {
      words,
      characters: chars,
      charactersNoSpaces: charsNoSpaces,
      sentences,
      paragraphs,
      readingTimeSecs,
      speakingTimeSecs,
      shannonEntropy: Number(entropy.toFixed(3)),
      readingEase,
      gradeLevel: readingEase >= 90 ? '5th grade' : readingEase >= 70 ? '7th-8th grade' : readingEase >= 50 ? 'High School' : 'College'
    };
  },

  // Color & Accessibility Contrast (WCAG 2.2)
  getLuminance(r, g, b) {
    const a = [r, g, b].map(v => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
  },

  contrastRatio(hexForeground, hexBackground) {
    return this.calculateContrastRatio(hexForeground, hexBackground);
  },

  calculateContrastRatio(hexForeground, hexBackground) {
    const parse = (hex) => {
      const clean = hex.replace('#', '').trim();
      const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
      const num = parseInt(full, 16);
      return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
    };

    const fg = parse(hexForeground);
    const bg = parse(hexBackground);

    const l1 = this.getLuminance(fg.r, fg.g, fg.b);
    const l2 = this.getLuminance(bg.r, bg.g, bg.b);

    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const ratioRounded = Number(ratio.toFixed(2));

    return {
      ratio: ratioRounded,
      ratioFormatted: ratioRounded.toFixed(2),
      isAaNormal: ratioRounded >= 4.5,
      isAaLarge: ratioRounded >= 3.0,
      isAaaNormal: ratioRounded >= 7.0,
      isAaaLarge: ratioRounded >= 4.5,
      normalAA: ratioRounded >= 4.5,
      normalAAA: ratioRounded >= 7.0,
      largeAA: ratioRounded >= 3.0,
      largeAAA: ratioRounded >= 4.5,
      uiComponentAA: ratioRounded >= 3.0
    };
  },

  colorBlindness(color, type = 'protanopia') {
    let r = 0, g = 0, b = 0;
    if (typeof color === 'string') {
      const clean = color.replace('#', '').trim();
      if (/^[0-9a-fA-F]{3,6}$/.test(clean)) {
        const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
        const num = parseInt(full, 16);
        r = (num >> 16) & 255;
        g = (num >> 8) & 255;
        b = num & 255;
      }
    } else if (typeof color === 'number' && typeof arguments[1] === 'number') {
      return this.simulateColorBlindness(arguments[0], arguments[1], arguments[2], arguments[3]);
    } else if (typeof color === 'object' && color !== null) {
      r = color.r ?? 0;
      g = color.g ?? 0;
      b = color.b ?? 0;
    }
    return this.simulateColorBlindness(r, g, b, type);
  },

  // Color Blindness Matrix Simulation
  simulateColorBlindness(r, g, b, type = 'protanopia') {
    // Standard Brettel / Viénot color matrix transforms
    let nr = r, ng = g, nb = b;
    if (type === 'protanopia') { // Red-blind
      nr = 0.56667 * r + 0.43333 * g;
      ng = 0.55833 * r + 0.44167 * g;
      nb = 0.24167 * g + 0.75833 * b;
    } else if (type === 'deuteranopia') { // Green-blind
      nr = 0.625 * r + 0.375 * g;
      ng = 0.7 * r + 0.3 * g;
      nb = 0.3 * g + 0.7 * b;
    } else if (type === 'tritanopia') { // Blue-blind
      nr = 0.95 * r + 0.05 * g;
      ng = 0.43333 * g + 0.56667 * b;
      nb = 0.475 * g + 0.525 * b;
    } else if (type === 'achromatopsia') { // Monochromacy
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      nr = gray; ng = gray; nb = gray;
    }

    return {
      r: Math.max(0, Math.min(255, Math.round(nr))),
      g: Math.max(0, Math.min(255, Math.round(ng))),
      b: Math.max(0, Math.min(255, Math.round(nb)))
    };
  },

  // Binary EXIF Metadata Parser
  parseExif(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 64) return null;
    const view = new DataView(arrayBuffer);

    // Verify JPEG SOI marker (0xFFD8)
    if (view.getUint16(0) !== 0xFFD8) return null;

    let offset = 2;
    const length = view.byteLength;

    while (offset < length - 2) {
      const marker = view.getUint16(offset);
      offset += 2;

      // APP1 marker 0xFFE1 (EXIF)
      if (marker === 0xFFE1) {
        const exifHeader = view.getUint32(offset + 2);
        // "Exif" in ASCII = 0x45786966
        if (exifHeader === 0x45786966) {
          const tiffOffset = offset + 8;
          const isLittleEndian = view.getUint16(tiffOffset) === 0x4949;

          return {
            hasExif: true,
            isLittleEndian,
            tiffHeaderOffset: tiffOffset
          };
        }
      }

      // Skip marker payload
      if (marker >= 0xFFE0 && marker <= 0xFFEF) {
        offset += view.getUint16(offset);
      } else {
        break;
      }
    }

    return { hasExif: false };
  }
};

export default analyzerEngine;
