# ripitoo-core-engines

[![CI](https://github.com/harishraokathala/ripitoo-core-engines/actions/workflows/ci.yml/badge.svg)](https://github.com/harishraokathala/ripitoo-core-engines/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)

Zero-dependency ES module utility engines extracted from **[Ripitoo.com](https://ripitoo.com)** — a free, privacy-first web utilities platform.

These 12 reusable engines power client-side calculations, conversions, validation, formatting, analysis, generation, locale formatting, tax/GST rule evaluation, and Schema.org JSON-LD generation directly in the browser or Node.js.

## Features

- **Zero runtime dependencies** — pure standard JavaScript (ES modules)
- **Privacy-first** — designed for local execution in browser memory or Node.js
- **Modular subpath exports** — import all engines or just the one you need
- **Unit tested** — runs cleanly with Node's built-in `node:test` runner

## Included Engines

| Engine | Export | What it covers |
| --- | --- | --- |
| Calculator Engine | `calculatorEngine` | Compound interest, SIP, statistics, linear regression, BMI, electrical voltage drop, and more |
| Converter Engine | `converterEngine` | Unit conversions (length, area, speed, etc.) and color space conversions (HEX/RGB) |
| Generator Engine | `generatorEngine` | Passwords with entropy scoring, numeric PINs, UUID v4 generation |
| Validator Engine | `validatorEngine` | JSON syntax, Luhn credit card checks & brand detection, Indian PAN & IFSC validation |
| Formatter Engine | `formatterEngine` | JSON pretty-printing, SQL formatting, Indian comma grouping |
| Analyzer Engine | `analyzerEngine` | Text stats, Shannon entropy, WCAG contrast ratio (AA/AAA) |
| File Engine | `fileEngine` | Client-side file metadata and processing helpers |
| Media Engine | `mediaEngine` | Browser-side media calculation and utility helpers |
| Locale Engine | `localeEngine` | Indian & Western number-to-words, cheque wording, FY/AY helpers |
| Formula Rules Engine | `formulaRulesEngine` | India Income Tax (Old vs New regime), GST inclusive/exclusive & CGST/SGST splits |
| Live Data Engine | `liveDataEngine` | Currency service integration wrapper |
| SEO Page Engine | `seoPageEngine` | Schema.org tool and breadcrumb JSON-LD generators |

## Supporting Modules

- `src/currency.js` — currency definitions and conversion helpers
- `src/format-engine.js` — locale and number formatting helpers
- `src/schema.js` — Schema.org structured data generators (`site.config.js` provides customizable defaults)

## Quick Start

```bash
git clone https://github.com/harishraokathala/ripitoo-core-engines.git
cd ripitoo-core-engines
npm test
```

Requires Node.js `>= 20.0.0` (uses the built-in `node:test` runner — no `npm install` needed).

## Usage Example

```js
import {
  calculatorEngine,
  converterEngine,
  validatorEngine,
  formatterEngine,
  analyzerEngine,
  formulaRulesEngine,
  localeEngine
} from 'ripitoo-core-engines';

// Finance & math
const sip = calculatorEngine.sip({
  monthlyInvestment: 5000,
  annualReturnRate: 12,
  years: 5
});

// Unit & color conversion
const feet = converterEngine.convert('length', 10, 'm', 'ft');
const rgb = converterEngine.hexToRgb('#3b82f6');

// Validation
const card = validatorEngine.validateLuhn('4012888888881881');
const pan = validatorEngine.validatePan('ABCPE1234F');

// Text & accessibility analysis
const contrast = analyzerEngine.calculateContrastRatio('#000000', '#ffffff');

// Indian tax & GST rules
const gst = formulaRulesEngine.calculateGst({
  amount: 1000,
  ratePercent: 18,
  mode: 'exclusive'
});

// Number to words
const words = localeEngine.toChequeWords(120000);
// "Rupees One Lakh Twenty Thousand Only"
```

## Contributing

Contributions, bug reports, and test cases are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.

## License

[MIT](./LICENSE) © 2026 Ripitoo (Harish Rao Kathala)
