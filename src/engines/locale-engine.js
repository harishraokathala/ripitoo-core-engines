/**
 * Ripitoo Locale Engine
 * Deep multi-country localization, Indian numbering system (Lakh/Crore), number-to-words, cheque wording, and fiscal year calculations.
 */

import { currencyService } from '../currency.js';
import { localeService, numberFormatService } from '../format-engine.js';

export const localeEngine = {
  // Country Packs
  countryPacks: {
    IN: {
      name: 'India',
      currency: 'INR',
      numberFormat: 'indian',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'GST', incomeTax: 'IT', withholding: 'TDS' },
      financialYearStartMonth: 4 // April 1st
    },
    US: {
      name: 'United States',
      currency: 'USD',
      numberFormat: 'western',
      dateFormat: 'MM/DD/YYYY',
      taxTerminology: { salesTax: 'Sales Tax', incomeTax: 'Federal/State Tax', withholding: 'Withholding' },
      financialYearStartMonth: 1
    },
    GB: {
      name: 'United Kingdom',
      currency: 'GBP',
      numberFormat: 'western',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'VAT', incomeTax: 'PAYE', withholding: 'PAYE' },
      financialYearStartMonth: 4 // April 6th
    },
    CA: {
      name: 'Canada',
      currency: 'CAD',
      numberFormat: 'western',
      dateFormat: 'YYYY-MM-DD',
      taxTerminology: { salesTax: 'GST/HST', incomeTax: 'Income Tax', withholding: 'Withholding' },
      financialYearStartMonth: 1
    },
    AU: {
      name: 'Australia',
      currency: 'AUD',
      numberFormat: 'western',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'GST', incomeTax: 'Income Tax', withholding: 'PAYG' },
      financialYearStartMonth: 7 // July 1st
    },
    AE: {
      name: 'United Arab Emirates',
      currency: 'AED',
      numberFormat: 'western',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'VAT', incomeTax: 'Corporate Tax', withholding: 'N/A' },
      financialYearStartMonth: 1
    },
    SG: {
      name: 'Singapore',
      currency: 'SGD',
      numberFormat: 'western',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'GST', incomeTax: 'Income Tax', withholding: 'Withholding' },
      financialYearStartMonth: 1
    },
    EU: {
      name: 'European Union',
      currency: 'EUR',
      numberFormat: 'european',
      dateFormat: 'DD/MM/YYYY',
      taxTerminology: { salesTax: 'VAT', incomeTax: 'Income Tax', withholding: 'Withholding' },
      financialYearStartMonth: 1
    }
  },

  getCountryPack(countryCode = 'IN') {
    return this.countryPacks[countryCode.toUpperCase()] || this.countryPacks.IN;
  },

  // Indian Financial Year & Assessment Year
  getFinancialYear(date = new Date()) {
    const d = new Date(date);
    const month = d.getMonth() + 1; // 1-12
    const year = d.getFullYear();

    let fyStart = 0;
    let fyEnd = 0;

    if (month >= 4) {
      fyStart = year;
      fyEnd = year + 1;
    } else {
      fyStart = year - 1;
      fyEnd = year;
    }

    const ayStart = fyStart + 1;
    const ayEnd = fyEnd + 1;

    return {
      financialYear: `${fyStart}-${String(fyEnd).slice(-2)}`,
      assessmentYear: `${ayStart}-${String(ayEnd).slice(-2)}`,
      fyStartYear: fyStart,
      fyEndYear: fyEnd
    };
  },

  // Format with Indian grouping (e.g. 1,00,000)
  formatIndian(num) {
    const val = Number(num);
    if (isNaN(val)) return '-';
    return val.toLocaleString('en-IN');
  },

  // Number to Words (Indian System: Lakhs & Crores)
  numberToWordsIndian(num) {
    let n = Math.floor(Math.abs(Number(num)));
    if (isNaN(n) || n === 0) return 'Zero';

    const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convertTwoDigit = (val) => {
      if (val < 20) return units[val];
      return tens[Math.floor(val / 10)] + (val % 10 !== 0 ? ' ' + units[val % 10] : '');
    };

    const convertThreeDigit = (val) => {
      const hundred = Math.floor(val / 100);
      const rest = val % 100;
      let str = '';
      if (hundred > 0) str += units[hundred] + ' Hundred';
      if (rest > 0) str += (str ? ' and ' : '') + convertTwoDigit(rest);
      return str;
    };

    let result = '';

    const crore = Math.floor(n / 10000000);
    n %= 10000000;

    const lakh = Math.floor(n / 100000);
    n %= 100000;

    const thousand = Math.floor(n / 1000);
    n %= 1000;

    const hundred = n;

    if (crore > 0) result += convertTwoDigit(crore) + ' Crore ';
    if (lakh > 0) result += convertTwoDigit(lakh) + ' Lakh ';
    if (thousand > 0) result += convertTwoDigit(thousand) + ' Thousand ';
    if (hundred > 0) result += convertThreeDigit(hundred);

    return result.trim();
  },

  // Cheque Amount in Words (e.g. Rupees One Lakh Twenty Thousand Only)
  toChequeWords(num, currency = 'INR') {
    const val = Number(num);
    if (isNaN(val)) return '-';

    const integerPart = Math.floor(Math.abs(val));
    const decimalPart = Math.round((Math.abs(val) - integerPart) * 100);

    const intWords = this.numberToWordsIndian(integerPart);
    const currName = currency === 'INR' ? 'Rupees' : currency;
    const subName = currency === 'INR' ? 'Paise' : 'Cents';

    let result = `${currName} ${intWords}`;
    if (decimalPart > 0) {
      const decWords = this.numberToWordsIndian(decimalPart);
      result += ` and ${decWords} ${subName}`;
    }
    return `${result} Only`;
  },

  // Western Number to Words
  numberToWordsWestern(num) {
    let n = Math.floor(Math.abs(Number(num)));
    if (isNaN(n) || n === 0) return 'Zero';

    const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const convertThreeDigit = (val) => {
      let str = '';
      const h = Math.floor(val / 100);
      const r = val % 100;
      if (h > 0) str += units[h] + ' Hundred';
      if (r > 0) {
        if (str) str += ' and ';
        if (r < 20) str += units[r];
        else str += tens[Math.floor(r / 10)] + (r % 10 !== 0 ? '-' + units[r % 10] : '');
      }
      return str;
    };

    const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
    let scaleIdx = 0;
    const parts = [];

    while (n > 0) {
      const chunk = n % 1000;
      if (chunk > 0) {
        const chunkWords = convertThreeDigit(chunk);
        parts.unshift(chunkWords + (scales[scaleIdx] ? ' ' + scales[scaleIdx] : ''));
      }
      n = Math.floor(n / 1000);
      scaleIdx++;
    }

    return parts.join(', ');
  }
};

export default localeEngine;
