/**
 * Ripitoo Global Format Engine
 * Centralized, reusable services for:
 * - localeService: locale detection, writing direction, user preferences
 * - numberFormatService: localized decimals, compact notation, percentages
 * - unitService: universal unit conversion engine (12 domains)
 * - dateFormatService: relative dates, localized formatting, ISO parser
 * - timezoneService: timezone offset and meeting overlap calculations
 */

// ==========================================
// 1. LOCALE SERVICE
// ==========================================
export const localeService = {
  getLocale() {
    if (typeof navigator !== 'undefined') {
      return (navigator.languages && navigator.languages[0]) || navigator.language || 'en-US';
    }
    return 'en-US';
  },

  isRTL(locale = null) {
    const loc = (locale || this.getLocale()).toLowerCase();
    const rtlPrefixes = ['ar', 'he', 'fa', 'ur', 'ps', 'yi'];
    return rtlPrefixes.some(p => loc.startsWith(p));
  },

  getSeparators(locale = null) {
    const loc = locale || this.getLocale();
    try {
      const parts = new Intl.NumberFormat(loc).formatToParts(1000.5);
      const decimal = parts.find(p => p.type === 'decimal')?.value || '.';
      const group = parts.find(p => p.type === 'group')?.value || ',';
      return { decimal, group };
    } catch {
      return { decimal: '.', group: ',' };
    }
  }
};

// ==========================================
// 2. NUMBER FORMAT SERVICE
// ==========================================
export const numberFormatService = {
  format(val, options = {}) {
    const num = Number(val);
    if (isNaN(num)) return '-';
    const loc = options.locale || localeService.getLocale();
    return new Intl.NumberFormat(loc, options).format(num);
  },

  formatCompact(val, options = {}) {
    const num = Number(val);
    if (isNaN(num)) return '-';
    const loc = options.locale || localeService.getLocale();
    return new Intl.NumberFormat(loc, { notation: 'compact', compactDisplay: 'short', ...options }).format(num);
  },

  formatPercent(val, options = {}) {
    const num = Number(val);
    if (isNaN(num)) return '-';
    const loc = options.locale || localeService.getLocale();
    // If val is 15.5%, pass val/100 or format as direct decimal
    return new Intl.NumberFormat(loc, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 2, ...options }).format(num);
  },

  formatScientific(val, fractionDigits = 4) {
    const num = Number(val);
    if (isNaN(num)) return '-';
    return num.toExponential(fractionDigits);
  }
};

// ==========================================
// 3. UNIVERSAL UNIT SERVICE (12 Domains)
// ==========================================
export const UNIT_DOMAINS = {
  length: {
    name: 'Length',
    base: 'm',
    units: {
      mm: { name: 'Millimeter (mm)', toBase: v => v * 0.001, fromBase: v => v / 0.001 },
      cm: { name: 'Centimeter (cm)', toBase: v => v * 0.01, fromBase: v => v / 0.01 },
      m: { name: 'Meter (m)', toBase: v => v, fromBase: v => v },
      km: { name: 'Kilometer (km)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      in: { name: 'Inch (in)', toBase: v => v * 0.0254, fromBase: v => v / 0.0254 },
      ft: { name: 'Foot (ft)', toBase: v => v * 0.3048, fromBase: v => v / 0.3048 },
      yd: { name: 'Yard (yd)', toBase: v => v * 0.9144, fromBase: v => v / 0.9144 },
      mi: { name: 'Mile (mi)', toBase: v => v * 1609.344, fromBase: v => v / 1609.344 },
      nmi: { name: 'Nautical Mile (nmi)', toBase: v => v * 1852, fromBase: v => v / 1852 }
    }
  },
  area: {
    name: 'Area',
    base: 'sq_m',
    units: {
      sq_mm: { name: 'Square Millimeter (mm²)', toBase: v => v * 1e-6, fromBase: v => v / 1e-6 },
      sq_cm: { name: 'Square Centimeter (cm²)', toBase: v => v * 0.0001, fromBase: v => v / 0.0001 },
      sq_m: { name: 'Square Meter (m²)', toBase: v => v, fromBase: v => v },
      sq_km: { name: 'Square Kilometer (km²)', toBase: v => v * 1e6, fromBase: v => v / 1e6 },
      sq_in: { name: 'Square Inch (in²)', toBase: v => v * 0.00064516, fromBase: v => v / 0.00064516 },
      sq_ft: { name: 'Square Foot (ft²)', toBase: v => v * 0.092903, fromBase: v => v / 0.092903 },
      acre: { name: 'Acre (ac)', toBase: v => v * 4046.856, fromBase: v => v / 4046.856 },
      ha: { name: 'Hectare (ha)', toBase: v => v * 10000, fromBase: v => v / 10000 }
    }
  },
  volume: {
    name: 'Volume',
    base: 'L',
    units: {
      ml: { name: 'Milliliter (mL)', toBase: v => v * 0.001, fromBase: v => v / 0.001 },
      L: { name: 'Liter (L)', toBase: v => v, fromBase: v => v },
      cu_m: { name: 'Cubic Meter (m³)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      fl_oz_us: { name: 'Fluid Ounce (US fl oz)', toBase: v => v * 0.0295735, fromBase: v => v / 0.0295735 },
      cup_us: { name: 'Cup (US)', toBase: v => v * 0.236588, fromBase: v => v / 0.236588 },
      pt_us: { name: 'Pint (US pt)', toBase: v => v * 0.473176, fromBase: v => v / 0.473176 },
      qt_us: { name: 'Quart (US qt)', toBase: v => v * 0.946353, fromBase: v => v / 0.946353 },
      gal_us: { name: 'Gallon (US gal)', toBase: v => v * 3.78541, fromBase: v => v / 3.78541 },
      gal_uk: { name: 'Gallon (Imperial gal)', toBase: v => v * 4.54609, fromBase: v => v / 4.54609 }
    }
  },
  mass: {
    name: 'Mass & Weight',
    base: 'g',
    units: {
      mg: { name: 'Milligram (mg)', toBase: v => v * 0.001, fromBase: v => v / 0.001 },
      g: { name: 'Gram (g)', toBase: v => v, fromBase: v => v },
      kg: { name: 'Kilogram (kg)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      ton_metric: { name: 'Metric Ton (t)', toBase: v => v * 1e6, fromBase: v => v / 1e6 },
      oz: { name: 'Ounce (oz)', toBase: v => v * 28.3495, fromBase: v => v / 28.3495 },
      lb: { name: 'Pound (lb)', toBase: v => v * 453.592, fromBase: v => v / 453.592 },
      stone: { name: 'Stone (st)', toBase: v => v * 6350.29, fromBase: v => v / 6350.29 }
    }
  },
  temperature: {
    name: 'Temperature',
    base: 'celsius',
    units: {
      celsius: { name: 'Celsius (°C)', toBase: v => v, fromBase: v => v },
      fahrenheit: { name: 'Fahrenheit (°F)', toBase: v => (v - 32) * (5 / 9), fromBase: v => v * (9 / 5) + 32 },
      kelvin: { name: 'Kelvin (K)', toBase: v => v - 273.15, fromBase: v => v + 273.15 }
    }
  },
  speed: {
    name: 'Speed',
    base: 'm_s',
    units: {
      m_s: { name: 'Meters per Second (m/s)', toBase: v => v, fromBase: v => v },
      km_h: { name: 'Kilometers per Hour (km/h)', toBase: v => v / 3.6, fromBase: v => v * 3.6 },
      mph: { name: 'Miles per Hour (mph)', toBase: v => v * 0.44704, fromBase: v => v / 0.44704 },
      knot: { name: 'Knot (kn)', toBase: v => v * 0.514444, fromBase: v => v / 0.514444 }
    }
  },
  digital: {
    name: 'Digital Storage',
    base: 'B',
    units: {
      B: { name: 'Byte (B)', toBase: v => v, fromBase: v => v },
      KB: { name: 'Kilobyte (KB - 1000B)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      KiB: { name: 'Kibibyte (KiB - 1024B)', toBase: v => v * 1024, fromBase: v => v / 1024 },
      MB: { name: 'Megabyte (MB)', toBase: v => v * 1e6, fromBase: v => v / 1e6 },
      MiB: { name: 'Mebibyte (MiB)', toBase: v => v * 1048576, fromBase: v => v / 1048576 },
      GB: { name: 'Gigabyte (GB)', toBase: v => v * 1e9, fromBase: v => v / 1e9 },
      GiB: { name: 'Gibibyte (GiB)', toBase: v => v * 1073741824, fromBase: v => v / 1073741824 },
      TB: { name: 'Terabyte (TB)', toBase: v => v * 1e12, fromBase: v => v / 1e12 },
      TiB: { name: 'Tebibyte (TiB)', toBase: v => v * 1099511627776, fromBase: v => v / 1099511627776 }
    }
  },
  energy: {
    name: 'Energy',
    base: 'J',
    units: {
      J: { name: 'Joule (J)', toBase: v => v, fromBase: v => v },
      kJ: { name: 'Kilojoule (kJ)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      cal: { name: 'Gram Calorie (cal)', toBase: v => v * 4.184, fromBase: v => v / 4.184 },
      kcal: { name: 'Kilocalorie / Food Cal (kcal)', toBase: v => v * 4184, fromBase: v => v / 4184 },
      Wh: { name: 'Watt-hour (Wh)', toBase: v => v * 3600, fromBase: v => v / 3600 },
      kWh: { name: 'Kilowatt-hour (kWh)', toBase: v => v * 3.6e6, fromBase: v => v / 3.6e6 },
      BTU: { name: 'British Thermal Unit (BTU)', toBase: v => v * 1055.06, fromBase: v => v / 1055.06 }
    }
  },
  power: {
    name: 'Power',
    base: 'W',
    units: {
      W: { name: 'Watt (W)', toBase: v => v, fromBase: v => v },
      kW: { name: 'Kilowatt (kW)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      MW: { name: 'Megawatt (MW)', toBase: v => v * 1e6, fromBase: v => v / 1e6 },
      hp: { name: 'Horsepower (hp)', toBase: v => v * 745.7, fromBase: v => v / 745.7 }
    }
  },
  pressure: {
    name: 'Pressure',
    base: 'Pa',
    units: {
      Pa: { name: 'Pascal (Pa)', toBase: v => v, fromBase: v => v },
      kPa: { name: 'Kilopascal (kPa)', toBase: v => v * 1000, fromBase: v => v / 1000 },
      bar: { name: 'Bar (bar)', toBase: v => v * 100000, fromBase: v => v / 100000 },
      psi: { name: 'Pound per sq inch (psi)', toBase: v => v * 6894.76, fromBase: v => v / 6894.76 },
      atm: { name: 'Standard Atmosphere (atm)', toBase: v => v * 101325, fromBase: v => v / 101325 }
    }
  },
  angle: {
    name: 'Angle',
    base: 'deg',
    units: {
      deg: { name: 'Degree (°)', toBase: v => v, fromBase: v => v },
      rad: { name: 'Radian (rad)', toBase: v => v * (180 / Math.PI), fromBase: v => v * (Math.PI / 180) },
      grad: { name: 'Gradian (grad)', toBase: v => v * 0.9, fromBase: v => v / 0.9 }
    }
  },
  fuel: {
    name: 'Fuel Economy',
    base: 'km_L',
    units: {
      km_L: { name: 'Kilometers per Liter (km/L)', toBase: v => v, fromBase: v => v },
      mpg_us: { name: 'Miles per Gallon (US mpg)', toBase: v => v * 0.425144, fromBase: v => v / 0.425144 },
      mpg_uk: { name: 'Miles per Gallon (UK mpg)', toBase: v => v * 0.354006, fromBase: v => v / 0.354006 },
      L_100km: { name: 'Liters per 100km (L/100km)', toBase: v => v === 0 ? 0 : 100 / v, fromBase: v => v === 0 ? 0 : 100 / v }
    }
  }
};

export const unitService = {
  getDomains() {
    return UNIT_DOMAINS;
  },

  convert(value, domainKey, fromUnitKey, toUnitKey) {
    const domain = UNIT_DOMAINS[domainKey];
    if (!domain) throw new Error(`Unknown unit domain: ${domainKey}`);
    const fromUnit = domain.units[fromUnitKey];
    const toUnit = domain.units[toUnitKey];
    if (!fromUnit || !toUnit) throw new Error(`Invalid unit keys: ${fromUnitKey} -> ${toUnitKey}`);

    const num = Number(value);
    if (isNaN(num)) return 0;

    const baseVal = fromUnit.toBase(num);
    return toUnit.fromBase(baseVal);
  }
};

// ==========================================
// 4. DATE FORMAT SERVICE
// ==========================================
export const dateFormatService = {
  formatDate(date, options = {}) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '-';
    const loc = options.locale || localeService.getLocale();
    return new Intl.DateTimeFormat(loc, options).format(d);
  },

  formatRelative(date, baseDate = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const now = baseDate instanceof Date ? baseDate : new Date(baseDate);
    const diffSeconds = Math.round((d.getTime() - now.getTime()) / 1000);

    const rtf = new Intl.RelativeTimeFormat(localeService.getLocale(), { numeric: 'auto' });

    if (Math.abs(diffSeconds) < 60) return rtf.format(diffSeconds, 'second');
    const diffMinutes = Math.round(diffSeconds / 60);
    if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute');
    const diffHours = Math.round(diffMinutes / 60);
    if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
    const diffDays = Math.round(diffHours / 24);
    if (Math.abs(diffDays) < 30) return rtf.format(diffDays, 'day');
    const diffMonths = Math.round(diffDays / 30.44);
    if (Math.abs(diffMonths) < 12) return rtf.format(diffMonths, 'month');
    const diffYears = Math.round(diffDays / 365.25);
    return rtf.format(diffYears, 'year');
  }
};

// ==========================================
// 5. TIMEZONE SERVICE
// ==========================================
export const timezoneService = {
  getTimezone() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  },

  formatInTimezone(date, timeZone, options = {}) {
    const d = date instanceof Date ? date : new Date(date);
    return new Intl.DateTimeFormat(localeService.getLocale(), {
      timeZone,
      ...options
    }).format(d);
  },

  getOffsetHours(timeZone, date = new Date()) {
    try {
      const utcDate = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(date.toLocaleString('en-US', { timeZone }));
      return (tzDate.getTime() - utcDate.getTime()) / 3600000;
    } catch {
      return 0;
    }
  }
};
