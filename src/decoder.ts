import * as iconv from "iconv-lite";

/**
 * Called when a buffer could not be decoded with the requested encoding.
 */
export type DecodeErrorHandler = (error: unknown, hl7Encoding: string) => void;

/**
 * Decodes a message buffer using the character set named in MSH-18.
 *
 * Unsupported encodings and decoding errors fall back to UTF-8. The library
 * never writes to the console; pass `onError` to learn about a failed decode.
 */
export function decode(
  msgBuffer: Buffer,
  hl7Encoding: string,
  onError?: DecodeErrorHandler,
): string {
  try {
    if (hl7Encoding.startsWith("8859/")) {
      return iconv.decode(msgBuffer, `ISO-${hl7Encoding.replace("/", "-")}`);
    }
    if (hl7Encoding.toUpperCase() === "UNICODE UTF-16") {
      return iconv.decode(msgBuffer, "UTF-16BE");
    }
    if (hl7Encoding.toUpperCase() === "ASCII") {
      return iconv.decode(msgBuffer, "ascii");
    }
  } catch (e) {
    onError?.(e, hl7Encoding);
  }
  return msgBuffer.toString(); // Fallback if encoding is not supported.
}

export default decode;
