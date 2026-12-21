/**
 * Ripitoo International Currency & Number Formatting Service
 * Handles user currency preferences, automatic locale detection, persistent storage,
 * and robust Intl.NumberFormat localized currency display.
 */

const STORAGE_KEY = 'ot_currency_v1';
const FX_CACHE_KEY = 'ot_fx_cache_v1';

export const SUPPORTED_CURRENCIES = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', decimals: 2 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', locale: 'en-CA', decimals: 2 },
  AUD: { code: 'AUD', symbol: 'AU$', name: 'Australian Dollar', locale: 'en-AU', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', decimals: 0 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', locale: 'de-CH', decimals: 2 },
  SGD: { code: 'SGD', symbol: 'SG$', name: 'Singapore Dollar', locale: 'en-SG', decimals: 2 },
  AED: { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'ar-AE', decimals: 2 },
  SAR: { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal', locale: 'ar-SA', decimals: 2 },
  CNY: { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', locale: 'zh-CN', decimals: 2 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', locale: 'pt-BR', decimals: 2 },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', locale: 'es-MX', decimals: 2 },
  KRW: { code: 'KRW', symbol: '₩', name: 'South Korean Won', locale: 'ko-KR', decimals: 0 },
  NZD: { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', locale: 'en-NZ', decimals: 2 },
  SEK: { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', locale: 'sv-SE', decimals: 2 },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', locale: 'en-ZA', decimals: 2 }
};

// Common benchmark exchange rates relative to USD for offline conversion
export const BENCHMARK_RATES = {
  USD: 1.0,
  INR: 83.50,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.36,
  AUD: 1.52,
  JPY: 154.20,
  CHF: 0.90,
  SGD: 1.35,
  AED: 3.67,
  SAR: 3.75,
  CNY: 7.24,
  BRL: 5.15,
  MXN: 16.90,
  KRW: 1375.0,
  NZD: 1.66,
  SEK: 10.75,
  ZAR: 18.50
};

/**
 * Pluggable Rate Provider Adapter Architecture
 */
export class RateProvider {
  async getRates() {
    throw new Error('RateProvider subclass must implement getRates()');
  }
  isLive() {
    return false;
  }
  getSourceName() {
    return 'Base Provider';
  }
}

export class BenchmarkRateProvider extends RateProvider {
  async getRates() {
    return {
      rates: { ...BENCHMARK_RATES },
      timestamp: '2026-09-23T00:00:00Z',
      isLive: false,
      source: 'Benchmark Reference Rates'
    };
  }
  isLive() {
    return false;
  }
  getSourceName() {
    return 'Benchmark Reference Rates';
  }
}

export class CustomEndpointProvider extends RateProvider {
  constructor(endpointUrl) {
    super();
    this.endpointUrl = endpointUrl;
  }
  async getRates() {
    if (!this.endpointUrl) throw new Error('No exchange rate endpoint URL provided.');
    const res = await fetch(this.endpointUrl);
    if (!res.ok) throw new Error(`Rate fetch failed with status ${res.status}`);
    const data = await res.json();
    return {
      rates: data.rates || BENCHMARK_RATES,
      timestamp: data.timestamp || new Date().toISOString(),
      isLive: true,
      source: 'Configured Live Provider'
    };
  }
  isLive() {
    return true;
  }
  getSourceName() {
    return 'Configured Live Provider';
  }
}

/**
 * Detect user's preferred currency based on stored preference, region, timezone, or browser locale
 */
export function detectUserCurrency() {
  // 1. Check explicitly selected and persisted user currency preference
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && SUPPORTED_CURRENCIES[stored]) {
        return stored;
      }

      // Check explicitly selected and persisted user region
      const reg = window.localStorage.getItem('ot_user_region');
      if (reg) {
        const regUpper = String(reg).toUpperCase();
        if (regUpper === 'IN') return 'INR';
        if (regUpper === 'US' || regUpper === 'GLOBAL') return 'USD';
        if (regUpper === 'GB') return 'GBP';
        if (regUpper === 'EU') return 'EUR';
      }
    } catch {}
  }

  // 2. Check timezone mapping before generic language
  if (typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Kolkata') || tz.includes('Calcutta') || tz === 'IST') {
        return 'INR';
      }
      if (tz.includes('London')) return 'GBP';
      if (tz.startsWith('Europe/')) return 'EUR';
      if (tz.startsWith('America/')) return 'USD';
    } catch {}
  }

  // 3. Browser Locale detection (Never request GPS/geolocation)
  if (typeof navigator !== 'undefined') {
    const rawLocales = [
      ...(navigator.languages || []),
      navigator.language,
      (typeof Intl !== 'undefined' && Intl.NumberFormat) ? Intl.NumberFormat().resolvedOptions().locale : null
    ].filter(Boolean);

    for (const loc of rawLocales) {
      const l = loc.toLowerCase();
      if (l.includes('-sa')) return 'SAR';
      if (l.includes('-ae')) return 'AED';
      if (l.includes('-in') || l === 'hi' || l === 'bn' || l === 'ta' || l === 'te' || l === 'mr' || l === 'gu' || l === 'kn' || l === 'ml' || l === 'pa' || l === 'ur') return 'INR';
      if (l.includes('-gb')) return 'GBP';
      if (l.includes('-de') || l.includes('-fr') || l.includes('-it') || l.includes('-es') || l.includes('-nl') || l.includes('-be') || l.includes('-at') || l.includes('-ie')) return 'EUR';
      if (l.includes('-ca')) return 'CAD';
      if (l.includes('-au')) return 'AUD';
      if (l.includes('-jp') || l === 'ja') return 'JPY';
      if (l.includes('-ch')) return 'CHF';
      if (l.includes('-sg')) return 'SGD';
      if (l === 'ar') return 'AED';
      if (l.includes('-cn') || l === 'zh') return 'CNY';
      if (l.includes('-br')) return 'BRL';
      if (l.includes('-mx')) return 'MXN';
      if (l.includes('-kr') || l === 'ko') return 'KRW';
      if (l.includes('-nz')) return 'NZD';
      if (l.includes('-se')) return 'SEK';
      if (l.includes('-za')) return 'ZAR';
      if (l.includes('-us')) return 'USD';
    }
  }

  // 4. Reliable regional default: India (IN / INR) as fallback for India-focused product
  return 'INR';
}

let currentCurrency = null;

export const currencyService = {
  currencies: SUPPORTED_CURRENCIES,
  rates: BENCHMARK_RATES,

  /**
   * Get default currency based on locale detection
   */
  getDefaultCurrency() {
    return detectUserCurrency();
  },

  /**
   * Get active currency code
   */
  getCurrency() {
    if (!currentCurrency) {
      currentCurrency = detectUserCurrency();
    }
    return currentCurrency;
  },

  /**
   * Get currency metadata
   */
  getCurrencyInfo(code = null) {
    let c = code;
    if (c && typeof c === 'object') {
      c = c.code || c.currency || (typeof c.toString === 'function' ? c.toString() : null);
    }
    if (!c || c === '[object Object]') {
      c = this.getCurrency();
    }
    return SUPPORTED_CURRENCIES[c] || SUPPORTED_CURRENCIES[this.getCurrency()] || SUPPORTED_CURRENCIES.INR;
  },

  /**
   * Get currency symbol
   */
  getSymbol(code = null) {
    return this.getCurrencyInfo(code).symbol;
  },

  /**
   * Get currency symbol by code or active
   */
  getCurrencySymbol(code = null) {
    return this.getSymbol(code);
  },

  /**
   * Get currency full name
   */
  getCurrencyName(code = null) {
    return this.getCurrencyInfo(code).name;
  },

  /**
   * Set user preferred currency and persist
   */
  setCurrency(code) {
    if (!SUPPORTED_CURRENCIES[code]) return;
    currentCurrency = code;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, code);
      } catch {}
    }
    if (typeof window !== 'undefined') {
      const detail = {
        currency: code,
        info: SUPPORTED_CURRENCIES[code]
      };
      window.dispatchEvent(new CustomEvent('ot:currency-changed', { detail }));
      window.dispatchEvent(new CustomEvent('currency-change', { detail }));
    }
  },

  /**
   * Alias for setCurrency to match architectural specification
   */
  setActiveCurrency(code) {
    this.setCurrency(code);
    return this.getActiveCurrency();
  },

  /**
   * Get active currency info (alias for getCurrencyInfo)
   */
  getActiveCurrency() {
    return this.getCurrencyInfo();
  },

  /**
   * Get current currency code with attached metadata for dual string/object compatibility
   */
  getCurrentCurrency() {
    const code = this.getCurrency();
    const info = this.getCurrencyInfo(code);
    const str = new String(code);
    Object.assign(str, info);
    return str;
  },

  /**
   * Format money alias to match architectural specification
   */
  formatMoney(amount, code = null, options = {}) {
    return this.format(amount, code, options);
  },

  /**
   * Format a numerical amount using international standard formatting
   */
  format(amount, code = null, options = {}) {
    let val = Number(amount);
    if (isNaN(val) || !Number.isFinite(val)) return '-';
    if (val === 0 || Object.is(val, -0)) val = 0;

    let resolvedCode = code;
    let resolvedOpts = options || {};
    if (resolvedCode && typeof resolvedCode === 'object' && !resolvedCode.code && !resolvedCode.currency) {
      resolvedOpts = resolvedCode;
      resolvedCode = null;
    }

    const info = this.getCurrencyInfo(resolvedCode);
    const rawMin = resolvedOpts.minimumFractionDigits ?? info.decimals ?? 2;
    const rawMax = resolvedOpts.maximumFractionDigits ?? info.decimals ?? 2;
    const minDec = Math.max(0, Math.min(20, Number.isFinite(rawMin) ? rawMin : 2));
    const maxDec = Math.max(minDec, Math.min(20, Number.isFinite(rawMax) ? rawMax : minDec));

    try {
      return new Intl.NumberFormat(info.locale, {
        style: 'currency',
        currency: info.code,
        minimumFractionDigits: minDec,
        maximumFractionDigits: maxDec
      }).format(val);
    } catch {
      // Fallback with proper negative sign placement
      const abs = Math.abs(val);
      const sign = val < 0 ? '-' : '';
      return `${sign}${info.symbol}${abs.toLocaleString(undefined, { minimumFractionDigits: minDec, maximumFractionDigits: maxDec })}`;
    }
  },

  /**
   * Format just the number with proper group separators without symbol
   */
  formatNumber(amount, code = null, options = {}) {
    let val = Number(amount);
    if (isNaN(val) || !Number.isFinite(val)) return '0';
    if (val === 0 || Object.is(val, -0)) val = 0;
    const info = this.getCurrencyInfo(code);
    const minDec = options.minimumFractionDigits ?? info.decimals;
    const maxDec = options.maximumFractionDigits ?? info.decimals;

    return val.toLocaleString(info.locale, {
      minimumFractionDigits: minDec,
      maximumFractionDigits: maxDec
    });
  },

  /**
   * Strictly format with Indian Rupee (₹) symbol and Indian numbering system (Lakhs & Crores)
   * Example: 150000 -> "₹1,50,000", 10000000 -> "₹1,00,00,000"
   */
  formatINR(amount, options = {}) {
    let val = Number(amount);
    if (isNaN(val) || !Number.isFinite(val)) return '₹0';
    if (val === 0 || Object.is(val, -0)) val = 0;

    const minDec = options.minimumFractionDigits !== undefined ? options.minimumFractionDigits : (val % 1 !== 0 ? 2 : 0);
    const maxDec = options.maximumFractionDigits !== undefined ? options.maximumFractionDigits : 2;

    try {
      return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: minDec,
        maximumFractionDigits: maxDec
      }).format(val);
    } catch {
      const abs = Math.abs(val);
      const sign = val < 0 ? '-' : '';
      return `${sign}₹${abs.toLocaleString('en-IN', { minimumFractionDigits: minDec, maximumFractionDigits: maxDec })}`;
    }
  },

  /**
   * Format Indian currency into human-readable compact words (Lakh / Crore)
   * Example: 150000 -> "₹1.50 Lakh", 25000000 -> "₹2.50 Cr"
   */
  formatCompactINR(amount) {
    let val = Number(amount);
    if (isNaN(val) || !Number.isFinite(val)) return '₹0';
    if (val === 0 || Object.is(val, -0)) val = 0;
    const abs = Math.abs(val);
    const sign = val < 0 ? '-' : '';

    if (abs >= 1e7) {
      return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    }
    if (abs >= 1e5) {
      return `${sign}₹${(abs / 1e5).toFixed(2)} Lakh`;
    }
    if (abs >= 1e3) {
      return `${sign}₹${(abs / 1e3).toFixed(1)}k`;
    }
    return `${sign}₹${abs.toLocaleString('en-IN')}`;
  },

  /**
   * Convert amount from one currency to another using reference benchmark rates
   */
  convert(amount, fromCode, toCode, customRate = null) {
    const val = Number(amount);
    if (isNaN(val)) return 0;
    if (fromCode === toCode) return val;

    if (customRate && !isNaN(customRate) && Number(customRate) > 0) {
      return val * Number(customRate);
    }

    const rateFrom = BENCHMARK_RATES[fromCode] || 1.0;
    const rateTo = BENCHMARK_RATES[toCode] || 1.0;

    // Convert via USD baseline
    const inUSD = val / rateFrom;
    return inUSD * rateTo;
  },

  /**
   * Get direct benchmark exchange rate between two currencies
   */
  getBenchmarkRate(fromCode, toCode) {
    if (fromCode === toCode) return 1.0;
    const rateFrom = BENCHMARK_RATES[fromCode] || 1.0;
    const rateTo = BENCHMARK_RATES[toCode] || 1.0;
    return rateTo / rateFrom;
  },

  rateProvider: new BenchmarkRateProvider(),

  /**
   * Set custom exchange rate provider adapter
   */
  setRateProvider(provider) {
    if (provider && typeof provider.getRates === 'function') {
      this.rateProvider = provider;
    }
  },

  /**
   * Get exchange rate metadata with timestamp, source, and live/benchmark status
   */
  async getExchangeRateMeta(fromCode, toCode) {
    let providerData = null;
    try {
      providerData = await this.rateProvider.getRates();
    } catch {
      providerData = {
        rates: BENCHMARK_RATES,
        timestamp: new Date().toISOString(),
        isLive: false,
        source: 'Benchmark Reference (Provider Offline)'
      };
    }

    const rates = providerData.rates || BENCHMARK_RATES;
    const rateFrom = rates[fromCode] || 1.0;
    const rateTo = rates[toCode] || 1.0;
    const directRate = rateTo / rateFrom;

    return {
      directRate,
      fromCode,
      toCode,
      timestamp: providerData.timestamp,
      isLive: Boolean(providerData.isLive),
      source: providerData.source || 'Benchmark Reference Rates',
      isOfflineFallback: !providerData.isLive
    };
  },

  /**
   * Get full list of supported currencies
   */
  getSupportedCurrencies() {
    return Object.values(SUPPORTED_CURRENCIES);
  },

  /**
   * Render compact HTML switcher dropdown: [ ₹ INR ▾ ]
   */
  renderSwitcherHtml(targetId = 'ot-currency-select', currentCode = null) {
    const active = currentCode || this.getCurrency();
    return `
      <div class="dropdown d-inline-block" id="ot-currency-switcher-wrap">
        <button class="btn btn-sm btn-outline-secondary dropdown-toggle d-flex align-items-center gap-1 py-1 px-2 rounded-2 fw-semibold"
                type="button"
                id="${targetId}-btn"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                title="Change active currency">
          <span class="text-primary fw-bold">${SUPPORTED_CURRENCIES[active]?.symbol || '$'}</span>
          <span>${active}</span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow border py-1" style="max-height: 280px; overflow-y: auto; min-width: 200px;">
          <li class="dropdown-header text-uppercase small py-1">Select Currency</li>
          ${Object.values(SUPPORTED_CURRENCIES).map(c => `
            <li>
              <button class="dropdown-item d-flex align-items-center justify-content-between py-1 px-3 ${c.code === active ? 'active fw-bold' : ''}"
                      type="button"
                      data-currency-code="${c.code}">
                <span><span class="me-2 text-muted">${c.symbol}</span>${c.name}</span>
                <span class="badge ${c.code === active ? 'bg-white text-primary' : 'bg-light-subtle text-muted'} ms-2">${c.code}</span>
              </button>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  },

  /**
   * Attach switcher click listeners to a container
   */
  attachSwitcher(container, onCurrencyChange = null) {
    const buttons = container.querySelectorAll('[data-currency-code]');
    buttons.forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        const code = btn.getAttribute('data-currency-code');
        this.setCurrency(code);
        if (typeof onCurrencyChange === 'function') {
          onCurrencyChange(code);
        }
      };
    });
  }
};

export default currencyService;
