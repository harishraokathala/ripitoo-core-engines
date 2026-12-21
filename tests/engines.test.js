import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculatorEngine,
  converterEngine,
  generatorEngine,
  validatorEngine,
  formatterEngine,
  analyzerEngine,
  fileEngine,
  mediaEngine,
  localeEngine,
  formulaRulesEngine,
  liveDataEngine,
  seoPageEngine
} from '../src/engines/index.js';

describe('12 Reusable Engines Architecture', () => {
  it('CalculatorEngine evaluates compound interest and SIP accurately', () => {
    const ci = calculatorEngine.compoundInterest({ principal: 10000, rate: 8, years: 5, timesPerYear: 12 });
    assert.ok(ci.futureValue > 14000);
    assert.strictEqual(ci.totalInvested, 10000);

    const sip = calculatorEngine.sip({ monthlyInvestment: 5000, annualReturnRate: 12, years: 5 });
    assert.ok(sip.futureValue > 400000);
    assert.strictEqual(sip.totalInvested, 300000);
  });

  it('CalculatorEngine evaluates statistics and linear regression', () => {
    const stats = calculatorEngine.statistics([10, 20, 30, 40, 50]);
    assert.strictEqual(stats.mean, 30);
    assert.strictEqual(stats.median, 30);
    assert.strictEqual(stats.iqr, 30);

    const reg = calculatorEngine.linearRegression([[1, 2], [2, 4], [3, 6]]);
    assert.strictEqual(reg.slope, 2);
    assert.strictEqual(reg.intercept, 0);
    assert.strictEqual(reg.r2, 1);
  });

  it('CalculatorEngine evaluates health and electrical formulas', () => {
    const bmiRes = calculatorEngine.bmi(70, 175);
    assert.strictEqual(bmiRes.bmi, 22.9);
    assert.strictEqual(bmiRes.category, 'Normal weight');

    const vDrop = calculatorEngine.voltageDrop({ voltage: 230, current: 16, lengthMeters: 25, wireGaugeMm2: 2.5 });
    assert.ok(vDrop.dropVolts > 0 && vDrop.dropVolts < 10);
    assert.ok(vDrop.dropPercentage < 5);
  });

  it('ConverterEngine converts length, area, speed, and color correctly', () => {
    const metersToFt = converterEngine.convert('length', 10, 'm', 'ft');
    assert.ok(Math.abs(metersToFt - 32.8084) < 0.01);

    const rgb = converterEngine.hexToRgb('#3b82f6');
    assert.strictEqual(rgb.r, 59);
    assert.strictEqual(rgb.g, 130);
    assert.strictEqual(rgb.b, 246);

    const hex = converterEngine.rgbToHex(59, 130, 246);
    assert.strictEqual(hex.toLowerCase(), '#3b82f6');
  });

  it('GeneratorEngine produces passwords, PINs, and valid UUIDs', () => {
    const pwd = generatorEngine.generatePassword({ length: 16 });
    assert.strictEqual(pwd.password.length, 16);
    assert.ok(pwd.entropyBits >= 60);

    const pin = generatorEngine.generatePin(6);
    assert.strictEqual(pin.length, 6);
    assert.match(pin, /^[0-9]{6}$/);

    const uuid = generatorEngine.generateUuidV4();
    assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('ValidatorEngine validates JSON, Luhn credit cards, and Indian PAN/GSTIN', () => {
    const jsonGood = validatorEngine.validateJson('{"key": "value"}');
    assert.strictEqual(jsonGood.valid, true);

    const jsonBad = validatorEngine.validateJson('{"key": value}');
    assert.strictEqual(jsonBad.valid, false);
    assert.ok(jsonBad.error);

    // Luhn card check (16-digit Visa)
    const luhnTest = validatorEngine.validateLuhn('4012888888881881');
    assert.strictEqual(luhnTest.valid, true);
    assert.strictEqual(luhnTest.brand, 'Visa');

    // Indian PAN (4th letter P for Person)
    const panValid = validatorEngine.validatePan('ABCPE1234F');
    assert.strictEqual(panValid.valid, true);
    assert.strictEqual(panValid.entityType, 'P');

    // Indian IFSC
    const ifsc = validatorEngine.validateIfsc('HDFC0001234');
    assert.strictEqual(ifsc.valid, true);
  });

  it('FormatterEngine formats JSON, SQL, and Indian commas', () => {
    const jsonFormatted = formatterEngine.formatJson({ a: 1, b: 2 });
    assert.ok(jsonFormatted.includes('\n'));

    const sql = formatterEngine.formatSql('select id, name from users where age > 18');
    assert.ok(sql.includes('SELECT'));
    assert.ok(sql.includes('FROM'));

    const commaFormatted = formatterEngine.formatIndianComma(10000000);
    assert.strictEqual(commaFormatted, '1,00,00,000');
  });

  it('AnalyzerEngine evaluates Shannon entropy and WCAG contrast', () => {
    const analysis = analyzerEngine.analyzeText('The quick brown fox jumps over the lazy dog. It was a sunny afternoon.');
    assert.ok(analysis.words > 10);
    assert.ok(analysis.shannonEntropy > 3);

    const contrast = analyzerEngine.calculateContrastRatio('#000000', '#ffffff');
    assert.strictEqual(contrast.ratio, 21);
    assert.strictEqual(contrast.isAaNormal, true);
    assert.strictEqual(contrast.isAaaNormal, true);
  });

  it('LocaleEngine converts numbers to Indian and Western words', () => {
    const indianWords = localeEngine.numberToWordsIndian(120000);
    assert.strictEqual(indianWords, 'One Lakh Twenty Thousand');

    const chequeWords = localeEngine.toChequeWords(120000);
    assert.strictEqual(chequeWords, 'Rupees One Lakh Twenty Thousand Only');

    const westernWords = localeEngine.numberToWordsWestern(1200000);
    assert.strictEqual(westernWords, 'One Million, Two Hundred Thousand');

    const fy = localeEngine.getFinancialYear(new Date('2025-08-15'));
    assert.strictEqual(fy.financialYear, '2025-26');
    assert.strictEqual(fy.assessmentYear, '2026-27');
  });

  it('FormulaRulesEngine accurately computes Old vs New Tax Regime for AY 2027-28', () => {
    const taxRes = formulaRulesEngine.calculateIndiaIncomeTax({
      annualGrossIncome: 2000000,
      deduction80C: 150000,
      deduction80D: 25000
    });

    assert.strictEqual(taxRes.assessmentYear, '2027-28 (FY 2026-27)');
    assert.ok(taxRes.newRegime.taxableIncome === 2000000 - 75000);
    assert.ok(taxRes.newRegime.totalTaxPayable > 0);
    assert.ok(taxRes.recommendedRegime);
  });

  it('FormulaRulesEngine computes GST inclusive and exclusive with split', () => {
    const gstExcl = formulaRulesEngine.calculateGst({ amount: 1000, ratePercent: 18, mode: 'exclusive' });
    assert.strictEqual(gstExcl.netAmount, 1000);
    assert.strictEqual(gstExcl.gstAmount, 180);
    assert.strictEqual(gstExcl.grossAmount, 1180);
    assert.strictEqual(gstExcl.split.cgst, 90);
    assert.strictEqual(gstExcl.split.sgst, 90);

    const gstIncl = formulaRulesEngine.calculateGst({ amount: 1180, ratePercent: 18, mode: 'inclusive' });
    assert.strictEqual(gstIncl.netAmount, 1000);
    assert.strictEqual(gstIncl.gstAmount, 180);
    assert.strictEqual(gstIncl.grossAmount, 1180);
  });
});

