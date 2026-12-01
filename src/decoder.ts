import * as iconv from "iconv-lite";

/**
 * Called when a buffer could not be decoded with the requested encoding.
 */
export type DecodeErrorHandler = (error: unknown, hl7Encoding: string) => void;

const UTF8_NAMES = ["", "UNICODE UTF-8", "UNICODE", "UTF-8"];

/**
 * Decodes a message buffer using the character set named in MSH-18.
 *
 * A character set the library does not support and a decoding error fall
 * back to UTF-8. The library never writes to the console; pass `onError` to
 * learn about both. The error names the character set only, never content.
 */
export function decode(
  msgBuffer: Buffer,
  hl7Encoding: string,
  onError?: DecodeErrorHandler,
): string {
  // Callers without type checking may pass no name at all.
  const name = (typeof hl7Encoding === "string" ? hl7Encoding : "")
    .trim()
    .toUpperCase();
  if (UTF8_NAMES.includes(name)) {
    return msgBuffer.toString();
  }
  let failure: unknown = new Error("Unsupported character set");
  try {
    if (name.startsWith("8859/")) {
      return iconv.decode(msgBuffer, `ISO-${name.replace("/", "-")}`);
    }
    if (name === "UNICODE UTF-16") {
      return iconv.decode(msgBuffer, "UTF-16BE");
    }
    if (name === "ASCII") {
      return iconv.decode(msgBuffer, "ascii");
    }
  } catch (e) {
    failure = e;
  }
  // Reported once and outside the try, so an error thrown by the handler
  // reaches the caller instead of being reported a second time.
  onError?.(failure, hl7Encoding);
  return msgBuffer.toString(); // Fallback to UTF-8.
}

export default decode;
