# Changelog

## 2.1.0

- Added: `decode()` and the `DecodeErrorHandler` and `AnyStructure` types are exported.
- Fixed: a `Message` built from a `Buffer` now honours the character set in MSH-18. Before, the
  lookup read MSH-19 and the buffer was always decoded as UTF-8.
- Fixed: decoding errors are no longer written with `console.error`. They are reported to the
  optional `onError` handler of `decode()`.
- Changed: requires Node.js 20 or newer; `iconv-lite` 0.7.
- Internal: tests run on Vitest, linting on ESLint 10 with typescript-eslint, TypeScript 6,
  Prettier 3. `dist` is no longer checked in.
