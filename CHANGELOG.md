# Changelog

## 2.1.0

- Added: `decode()` and the `DecodeErrorHandler`, `MessageOptions` and `AnyStructure` types are
  exported.
- **Changed behaviour:** a `Message` built from a `Buffer` now honours the character set in MSH-18
  (the first entry if it repeats). Before, the lookup read MSH-19 and the buffer was always decoded
  as UTF-8. A sender that declares one character set and sends another (for example `8859/1` with
  UTF-8 bytes) was read correctly by accident and is now read wrongly; such a sender has to
  correct MSH-18.
- Fixed: a `Message` built from a UTF-16 `Buffer` is recognised by its byte order mark or its
  first bytes. Before, MSH-18 was not found and every field held zero characters.
- Added: `new Message(buffer, { onDecodeError })` reports a failed decode.
- Added: `new Message(buffer, { encoding })` reads the buffer with the given character set instead
  of the one in MSH-18.
- Fixed: decoding errors are no longer written with `console.error`. They are reported to the
  optional `onError` handler of `decode()`, as is a character set the library does not support.
- Changed: requires Node.js 20 or newer; `iconv-lite` 0.7.
- Packaging: `dist` is built on `npm pack` and `npm publish` (`prepack`).
- Internal: tests run on Vitest, linting on ESLint 10 with typescript-eslint, TypeScript 6,
  Prettier 3. `dist` is no longer checked in.
