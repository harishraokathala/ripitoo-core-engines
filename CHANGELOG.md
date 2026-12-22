# Changelog

All notable changes to `ripitoo-core-engines` will be documented in this file.

## [1.1.0] - 2026-12-22
### Added
- Unit tests in `tests/supporting-modules.test.js` covering `fileEngine`, `mediaEngine`, `liveDataEngine`, `seoPageEngine`, `schema.js`, `format-engine.js`, and `currency.js`.
- TypeScript type declarations in `types/index.d.ts` wired via `"types"` in `package.json`.
- npm packaging metadata (`files`, `bugs`, `publishConfig`) for public registry releases.

### Fixed
- `liveDataEngine.isOnline()` now checks `typeof navigator.onLine === 'boolean'` so it returns `true` instead of `undefined` in Node.js runtimes where `globalThis.navigator` exists without `onLine`.

## [1.0.0] - 2026-12-21
### Added
- Initial open-source release with 12 zero-dependency ES module engines and 3 supporting modules extracted from Ripitoo.com.
- Built-in Node.js (`node:test`) suite and GitHub Actions CI workflow (Node 20 & 22).
