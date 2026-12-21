/**
 * Ripitoo Validator Engine
 * Syntax verification, Luhn algorithm, ISBN/EAN check digits, Indian statutory IDs, and data format validation.
 */

export const validatorEngine = {
  // Syntax & Code Validators
  validateJson(str) {
    if (!str || typeof str !== 'string') return { valid: false, error: 'Empty JSON input' };
    try {
      JSON.parse(str);
      return { valid: true, error: null };
    } catch (err) {
      // Extract line and column if available
      const match = err.message.match(/position (\d+)/i);
      let line = 1, col = 1;
      if (match && match[1]) {
        const pos = parseInt(match[1], 10);
        const upToPos = str.substring(0, pos);
        const lines = upToPos.split('\n');
        line = lines.length;
        col = lines[lines.length - 1].length + 1;
      }
      return { valid: false, error: err.message, line, column: col };
    }
  },

  validateRegex(pattern, flags = '') {
    try {
      new RegExp(pattern, flags);
      return { valid: true, error: null };
    } catch (err) {
      return { valid: false, error: err.message };
    }
  },

  // Identifiers & Checksums
  validateLuhn(cardNumber) {
    const clean = String(cardNumber).replace(/\D/g, '');
    if (clean.length < 13 || clean.length > 19) {
      return { valid: false, brand: 'Unknown' };
    }

    let sum = 0;
    let shouldDouble = false;
    for (let i = clean.length - 1; i >= 0; i--) {
      let digit = parseInt(clean.charAt(i), 10);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }

    const isValid = (sum % 10) === 0;

    // Detect Network Brand
    let brand = 'Unknown';
    if (/^4/.test(clean)) brand = 'Visa';
    else if (/^(5[1-5]|2[2-7])/.test(clean)) brand = 'MasterCard';
    else if (/^3[47]/.test(clean)) brand = 'American Express';
    else if (/^6(?:011|5)/.test(clean)) brand = 'Discover';
    else if (/^(60|65|81|82)/.test(clean)) brand = 'RuPay';

    return { valid: isValid, brand, cleanNumber: clean };
  },

  validateIsbn10(str) {
    const clean = String(str).replace(/[\s-]/g, '').toUpperCase();
    if (!/^[0-9]{9}[0-9X]$/.test(clean)) return false;

    let sum = 0;
    for (let i = 0; i < 9; i++) {
      sum += parseInt(clean[i], 10) * (10 - i);
    }
    const lastChar = clean[9];
    sum += lastChar === 'X' ? 10 : parseInt(lastChar, 10);

    return (sum % 11) === 0;
  },

  validateIsbn13(str) {
    const clean = String(str).replace(/[\s-]/g, '');
    if (!/^[0-9]{13}$/.test(clean)) return false;

    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(clean[i], 10);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === parseInt(clean[12], 10);
  },

  validateEan13(str) {
    return this.validateIsbn13(str); // EAN-13 uses exact same algorithm as ISBN-13
  },

  // Indian Statutory Formats
  validatePan(str) {
    // 5 letters, 4 digits, 1 letter. 4th char represents entity: P (Person), C (Company), F (Firm), H (HUF)
    const clean = String(str).trim().toUpperCase();
    const panRegex = /^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$/;
    return {
      valid: panRegex.test(clean),
      entityType: clean.length >= 4 ? clean[3] : null
    };
  },

  validateGstin(str) {
    // 15-char: 2-digit state code, 10-char PAN, 1-entity number, 'Z' default, 1 check digit
    const clean = String(str).trim().toUpperCase();
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (!gstinRegex.test(clean)) {
      return { valid: false, stateCode: null, pan: null };
    }
    return {
      valid: true,
      stateCode: clean.substring(0, 2),
      pan: clean.substring(2, 12)
    };
  },

  validateIfsc(str) {
    // 4 alphabetic chars, '0', 6 alphanumeric chars
    const clean = String(str).trim().toUpperCase();
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    return {
      valid: ifscRegex.test(clean),
      bankCode: clean.length >= 4 ? clean.substring(0, 4) : null
    };
  },

  // Internet & Network
  validateEmail(str) {
    if (!str || typeof str !== 'string') return { valid: false, isDisposable: false };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const isValid = emailRegex.test(str.trim());

    // Basic disposable heuristics
    const domain = str.split('@')[1]?.toLowerCase() || '';
    const disposableDomains = ['tempmail.com', '10minutemail.com', 'throwawaymail.com', 'mailinator.com', 'guerrillamail.com'];
    const isDisposable = disposableDomains.includes(domain);

    return { valid: isValid, isDisposable, domain };
  },

  validateUuid(str) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(String(str).trim());
  },

  validateUrl(str) {
    try {
      const url = new URL(str);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }
};

export default validatorEngine;
