/**
 * Ripitoo Converter Engine
 * Universal conversion graph for physical units, land areas, color spaces, radix bases, and programmatic pairs.
 */

export const converterEngine = {
  // Domain Conversion Factors (normalized to base unit)
  domains: {
    length: {
      base: 'm',
      units: {
        mm: 0.001,
        cm: 0.01,
        m: 1,
        km: 1000,
        in: 0.0254,
        ft: 0.3048,
        yd: 0.9144,
        mi: 1609.344,
        nmi: 1852
      }
    },
    area: {
      base: 'sqm',
      units: {
        sqm: 1,
        sqkm: 1000000,
        sqft: 0.092903,
        sqyd: 0.836127,
        acre: 4046.86,
        hectare: 10000,
        guntha: 101.171, // Subcontinental unit: 1 Guntha = 1,089 sq ft
        cents: 40.4686,  // South India: 1 Cent = 435.6 sq ft
        bigha: 2529.29   // Standard Pucca Bigha ~ 27,225 sq ft
      }
    },
    volume: {
      base: 'l',
      units: {
        ml: 0.001,
        l: 1,
        m3: 1000,
        fl_oz: 0.0295735,
        cup: 0.236588,
        tablespoon: 0.0147868,
        teaspoon: 0.00492892,
        pt: 0.473176,
        qt: 0.946353,
        gal: 3.78541
      }
    },
    mass: {
      base: 'kg',
      units: {
        mg: 0.000001,
        g: 0.001,
        kg: 1,
        t: 1000,
        oz: 0.0283495,
        lb: 0.453592,
        st: 6.35029,
        quintal: 100,
        tola: 0.0116638 // Indian traditional unit ~ 11.66g
      }
    },
    temperature: {
      isOffset: true
    },
    speed: {
      base: 'mps',
      units: {
        mps: 1,
        kmh: 0.277778,
        mph: 0.44704,
        knot: 0.514444,
        fps: 0.3048
      }
    },
    digital: {
      base: 'b',
      units: {
        b: 1,
        kb: 1000,
        kib: 1024,
        mb: 1000000,
        mib: 1048576,
        gb: 1000000000,
        gib: 1073741824,
        tb: 1000000000000,
        tib: 1099511627776
      }
    },
    pressure: {
      base: 'pa',
      units: {
        pa: 1,
        kpa: 1000,
        bar: 100000,
        psi: 6894.76,
        atm: 101325,
        torr: 133.322
      }
    },
    energy: {
      base: 'j',
      units: {
        j: 1,
        kj: 1000,
        cal: 4.184,
        kcal: 4184,
        wh: 3600,
        kwh: 3600000,
        btu: 1055.06
      }
    },
    power: {
      base: 'w',
      units: {
        w: 1,
        kw: 1000,
        hp: 745.7,
        ps: 735.499
      }
    }
  },

  convert(domain, value, fromUnit, toUnit) {
    const val = Number(value);
    if (isNaN(val)) return 0;
    if (fromUnit === toUnit) return val;

    if (domain === 'temperature') {
      return this.convertTemperature(val, fromUnit, toUnit);
    }

    const domainConfig = this.domains[domain];
    if (!domainConfig || !domainConfig.units) return val;

    const fromFactor = domainConfig.units[fromUnit];
    const toFactor = domainConfig.units[toUnit];

    if (!fromFactor || !toFactor) return val;

    // Convert to base, then to target
    const baseValue = val * fromFactor;
    return baseValue / toFactor;
  },

  convertTemperature(val, from, to) {
    let c = 0;
    if (from === 'c') c = val;
    else if (from === 'f') c = (val - 32) * (5 / 9);
    else if (from === 'k') c = val - 273.15;

    if (to === 'c') return Number(c.toFixed(4));
    if (to === 'f') return Number(((c * 9 / 5) + 32).toFixed(4));
    if (to === 'k') return Number((c + 273.15).toFixed(4));
    return val;
  },

  // Color Space Conversions
  hexToRgb(hex) {
    const clean = hex.replace('#', '').trim();
    if (clean.length !== 3 && clean.length !== 6) return null;
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const num = parseInt(full, 16);
    if (isNaN(num)) return null;
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  },

  rgbToHex(r, g, b) {
    const toHex = (n) => {
      const clamped = Math.max(0, Math.min(255, Math.round(n)));
      return clamped.toString(16).padStart(2, '0');
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  },

  rgbToHsl(r, g, b) {
    const rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
    const max = Math.max(rNorm, gNorm, bNorm);
    const min = Math.min(rNorm, gNorm, bNorm);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rNorm: h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0); break;
        case gNorm: h = (bNorm - rNorm) / d + 2; break;
        case bNorm: h = (rNorm - gNorm) / d + 4; break;
      }
      h /= 6;
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  },

  rgbToCmyk(r, g, b) {
    const rN = r / 255, gN = g / 255, bN = b / 255;
    const k = 1 - Math.max(rN, gN, bN);
    if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
    const c = (1 - rN - k) / (1 - k);
    const m = (1 - gN - k) / (1 - k);
    const y = (1 - bN - k) / (1 - k);

    return {
      c: Math.round(c * 100),
      m: Math.round(m * 100),
      y: Math.round(y * 100),
      k: Math.round(k * 100)
    };
  },

  // Base Radix Conversions
  baseConvert(value, fromBase, toBase) {
    try {
      const dec = parseInt(String(value).trim(), fromBase);
      if (isNaN(dec)) return '';
      return dec.toString(toBase).toUpperCase();
    } catch {
      return '';
    }
  },

  // Programmatic Pair Resolver
  resolvePair(pairSlug, val) {
    const parts = pairSlug.split('-to-');
    if (parts.length !== 2) return null;
    const [from, to] = parts;

    for (const [domainName, config] of Object.entries(this.domains)) {
      if (config.units && config.units[from] && config.units[to]) {
        return {
          domain: domainName,
          from,
          to,
          inputValue: val,
          outputValue: this.convert(domainName, val, from, to)
        };
      }
    }
    return null;
  }
};

export default converterEngine;
