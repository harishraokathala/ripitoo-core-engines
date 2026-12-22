import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  fileEngine,
  mediaEngine,
  liveDataEngine,
  seoPageEngine
} from '../src/engines/index.js';
import {
  generateSiteSchema,
  generateToolSchema,
  generateCategorySchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
  generateArticleSchema
} from '../src/schema.js';
import {
  localeService,
  numberFormatService,
  unitService,
  dateFormatService,
  timezoneService
} from '../src/format-engine.js';
import {
  SUPPORTED_CURRENCIES,
  BENCHMARK_RATES,
  BenchmarkRateProvider,
  currencyService
} from '../src/currency.js';

describe('fileEngine (pure helpers)', () => {
  it('detects common binary MIME types via magic bytes', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(png), 'image/png');

    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(jpeg), 'image/jpeg');

    const gif = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(gif), 'image/gif');

    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(pdf), 'application/pdf');

    const zip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(zip), 'application/zip');

    // RIFF....WEBP
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50
    ]).buffer;
    assert.strictEqual(fileEngine.detectMimeType(webp), 'image/webp');
  });

  it('falls back to application/octet-stream for unknown or short buffers', () => {
    assert.strictEqual(fileEngine.detectMimeType(null), 'application/octet-stream');
    assert.strictEqual(fileEngine.detectMimeType(new Uint8Array([0x01, 0x02]).buffer), 'application/octet-stream');
    assert.strictEqual(fileEngine.detectMimeType(new Uint8Array([0x00, 0x01, 0x02, 0x03, 0x04]).buffer), 'application/octet-stream');
  });

  it('rejects createZip cleanly when JSZip is unavailable', async () => {
    await assert.rejects(
      () => fileEngine.createZip([{ name: 'a.txt', data: 'hello' }]),
      /unavailable/i
    );
  });
});

describe('mediaEngine (pure helpers)', () => {
  it('calculates aspect-preserving target dimensions', () => {
    const res = mediaEngine.getAspectDimensions(2000, 1000, 1000, 1000);
    assert.strictEqual(res.width, 1000);
    assert.strictEqual(res.height, 500);
    assert.strictEqual(res.aspectRatio, 2);
  });

  it('computes BPM and ms per beat accurately', () => {
    // 500ms intervals => 120 BPM
    assert.strictEqual(mediaEngine.calculateBpm([0, 500, 1000, 1500]), 120);
    assert.strictEqual(mediaEngine.calculateBpm([100]), 0);
    assert.strictEqual(mediaEngine.msPerBeat(120), 500);
    assert.strictEqual(mediaEngine.msPerBeat(0), 0);
  });

  it('maps 440 Hz to A4 (MIDI 69)', () => {
    const note = mediaEngine.frequencyToNote(440);
    assert.strictEqual(note.note, 'A4');
    assert.strictEqual(note.midiNumber, 69);
    assert.strictEqual(note.cents, 0);
  });
});

describe('liveDataEngine', () => {
  it('caches values and returns stale data when a refresh fails', async () => {
    liveDataEngine.cache.clear();
    let calls = 0;

    const first = await liveDataEngine.fetchWithCache('fx:test', async () => {
      calls += 1;
      return { USD: 1, INR: 83.5 };
    }, 60000);
    assert.strictEqual(first.cached, false);
    assert.strictEqual(calls, 1);

    const second = await liveDataEngine.fetchWithCache('fx:test', async () => {
      calls += 1;
      return { USD: 1, INR: 84 };
    }, 60000);
    assert.strictEqual(second.cached, true);
    assert.strictEqual(calls, 1);

    // Force stale cache entry
    liveDataEngine.cache.set('fx:test', { data: { USD: 1, INR: 83.5 }, timestamp: 0 });
    const stale = await liveDataEngine.fetchWithCache('fx:test', async () => {
      throw new Error('network down');
    }, 1000);
    assert.strictEqual(stale.cached, true);
    assert.strictEqual(stale.isStale, true);
    assert.strictEqual(stale.error, 'network down');
  });

  it('returns distinct status metadata for live, manual, and benchmark modes', () => {
    assert.strictEqual(liveDataEngine.getRateStatus('live').label, 'Live Exchange Rate');
    assert.strictEqual(liveDataEngine.getRateStatus('manual').label, 'Manual Custom Rate');
    assert.strictEqual(liveDataEngine.getRateStatus('benchmark').label, 'Benchmark Reference Rate');
    assert.strictEqual(typeof liveDataEngine.isOnline(), 'boolean');
  });
});

describe('seoPageEngine & schema.js', () => {
  it('resolves topic clusters and snippet boxes', () => {
    const rootCluster = seoPageEngine.getClusterForTool('json-formatter');
    assert.strictEqual(rootCluster?.key, 'developer');

    const childCluster = seoPageEngine.getClusterForTool('gst-calculator');
    assert.strictEqual(childCluster?.key, 'salary');

    assert.strictEqual(seoPageEngine.getClusterForTool('non-existent-tool'), null);

    const box = seoPageEngine.buildSnippetAnswerBox({
      title: 'GST Formula',
      formula: 'Amount * (Rate / 100)',
      summary: 'Adds GST to net amount.'
    });
    assert.deepStrictEqual(box.steps, []);
  });

  it('generates valid Schema.org JSON-LD objects', () => {
    const site = generateSiteSchema();
    assert.strictEqual(site.length, 2);
    assert.strictEqual(site[0]['@type'], 'WebSite');
    assert.strictEqual(site[1]['@type'], 'Organization');

    const tool = generateToolSchema(
      { name: 'GST Calculator', description: 'Compute GST splits.', purpose: 'Tax math' },
      'https://ripitoo.com/tools/gst-calculator'
    );
    assert.strictEqual(tool['@type'], 'WebApplication');
    assert.strictEqual(tool.offers.priceCurrency, 'USD');

    const cat = generateCategorySchema(
      { name: 'Finance', slug: 'finance', description: 'Finance tools' },
      [{ id: 'sip', name: 'SIP Calculator' }]
    );
    assert.strictEqual(cat.length, 2);
    assert.strictEqual(cat[0].mainEntity.numberOfItems, 1);

    const bc = generateBreadcrumbSchema([{ name: 'Home', url: '/' }]);
    assert.strictEqual(bc['@type'], 'BreadcrumbList');

    assert.strictEqual(generateFAQSchema([]), null);
    const faq = generateFAQSchema([{ question: 'Free?', answer: 'Yes.' }]);
    assert.strictEqual(faq['@type'], 'FAQPage');

    const article = generateArticleSchema({
      title: 'Guide',
      description: 'Short guide',
      url: 'https://ripitoo.com/blog/guide'
    });
    assert.strictEqual(article['@type'], 'TechArticle');
  });
});

describe('format-engine.js', () => {
  it('handles locale direction, separators, and number formatting', () => {
    assert.strictEqual(localeService.isRTL('ar-SA'), true);
    assert.strictEqual(localeService.isRTL('en-US'), false);
    assert.strictEqual(localeService.getSeparators('en-US').decimal, '.');
    assert.strictEqual(numberFormatService.format('not-a-number'), '-');
    assert.strictEqual(numberFormatService.formatScientific(1000, 2), '1.00e+3');
    assert.ok(numberFormatService.formatCompact(1500000, { locale: 'en-US' }).includes('M'));
  });

  it('converts units across domains and throws on invalid domain/unit', () => {
    const km = unitService.convert(1000, 'length', 'm', 'km');
    assert.strictEqual(km, 1);
    const psi = unitService.convert(1, 'pressure', 'atm', 'psi');
    assert.ok(psi > 14.6 && psi < 14.8);
    assert.throws(() => unitService.convert(1, 'unknown', 'm', 'km'), /Unknown unit domain/);
    assert.throws(() => unitService.convert(1, 'length', 'm', 'bogus'), /Invalid unit keys/);
  });

  it('formats dates, relative timestamps, and timezone offsets', () => {
    assert.strictEqual(dateFormatService.formatDate('invalid'), '-');
    const base = new Date('2026-12-01T12:00:00Z');
    const plusTwoDays = new Date('2026-12-03T12:00:00Z');
    assert.ok(dateFormatService.formatRelative(plusTwoDays, base).length > 0);
    assert.strictEqual(timezoneService.getOffsetHours('UTC', base), 0);
    assert.strictEqual(timezoneService.getOffsetHours('Asia/Kolkata', base), 5.5);
  });
});

describe('currency.js', () => {
  it('formats INR and compact INR amounts cleanly', () => {
    assert.strictEqual(currencyService.formatINR(150000), '₹1,50,000');
    assert.strictEqual(currencyService.formatINR(NaN), '₹0');
    assert.strictEqual(currencyService.formatCompactINR(150000), '₹1.50 Lakh');
    assert.strictEqual(currencyService.formatCompactINR(25000000), '₹2.50 Cr');
  });

  it('converts via benchmark rates and supports offline provider fallback', async () => {
    assert.ok(SUPPORTED_CURRENCIES.INR && BENCHMARK_RATES.INR > 0);
    assert.strictEqual(currencyService.convert(100, 'USD', 'USD'), 100);
    assert.strictEqual(currencyService.convert(10, 'USD', 'INR', 85), 850);
    assert.strictEqual(currencyService.getBenchmarkRate('USD', 'INR'), BENCHMARK_RATES.INR);

    const provider = new BenchmarkRateProvider();
    assert.strictEqual(provider.isLive(), false);
    const meta = await currencyService.getExchangeRateMeta('USD', 'EUR');
    assert.strictEqual(meta.fromCode, 'USD');
    assert.strictEqual(meta.toCode, 'EUR');
    assert.strictEqual(meta.isOfflineFallback, true);
  });
});
