/**
 * Ripitoo 12 Reusable Engines
 * Unified export point for all platform computing, validation, formatting, and file engines.
 */

export { calculatorEngine } from './calculator-engine.js';
export { converterEngine } from './converter-engine.js';
export { generatorEngine } from './generator-engine.js';
export { validatorEngine } from './validator-engine.js';
export { formatterEngine } from './formatter-engine.js';
export { analyzerEngine } from './analyzer-engine.js';
export { fileEngine } from './file-engine.js';
export { mediaEngine } from './media-engine.js';
export { localeEngine } from './locale-engine.js';
export { formulaRulesEngine } from './formula-rules-engine.js';
export { liveDataEngine } from './live-data-engine.js';
export { seoPageEngine } from './seo-page-engine.js';

import { calculatorEngine } from './calculator-engine.js';
import { converterEngine } from './converter-engine.js';
import { generatorEngine } from './generator-engine.js';
import { validatorEngine } from './validator-engine.js';
import { formatterEngine } from './formatter-engine.js';
import { analyzerEngine } from './analyzer-engine.js';
import { fileEngine } from './file-engine.js';
import { mediaEngine } from './media-engine.js';
import { localeEngine } from './locale-engine.js';
import { formulaRulesEngine } from './formula-rules-engine.js';
import { liveDataEngine } from './live-data-engine.js';
import { seoPageEngine } from './seo-page-engine.js';

export const engines = {
  calculator: calculatorEngine,
  converter: converterEngine,
  generator: generatorEngine,
  validator: validatorEngine,
  formatter: formatterEngine,
  analyzer: analyzerEngine,
  file: fileEngine,
  media: mediaEngine,
  locale: localeEngine,
  formulaRules: formulaRulesEngine,
  liveData: liveDataEngine,
  seoPage: seoPageEngine
};

export default engines;
