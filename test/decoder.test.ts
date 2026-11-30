import { afterEach, describe, expect, it, vi } from "vitest";
import { decode, Message } from "../src/main";

describe("decode", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("decodes ISO 8859 encodings", () => {
    const buffer = Buffer.from([0x4d, 0xfc, 0x6c, 0x6c, 0x65, 0x72, 0xa4]);

    expect(decode(buffer, "8859/15")).toBe("Müller€");
  });

  it("decodes UTF-16", () => {
    const buffer = Buffer.from([0x00, 0x4d, 0x00, 0xfc]);

    expect(decode(buffer, "UNICODE UTF-16")).toBe("Mü");
  });

  it("falls back to UTF-8 for unsupported encodings", () => {
    expect(decode(Buffer.from("Müller"), "SOMETHING ELSE")).toBe("Müller");
  });

  describe("given an encoding iconv does not know", () => {
    const buffer = Buffer.from("Müller");

    it("falls back to UTF-8", () => {
      expect(decode(buffer, "8859/99")).toBe("Müller");
    });

    it("does not write to the console", () => {
      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => undefined);

      decode(buffer, "8859/99");

      expect(consoleError).not.toHaveBeenCalled();
    });

    it("reports the error to the given handler", () => {
      const onError = vi.fn();

      decode(buffer, "8859/99", onError);

      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
      expect(onError.mock.calls[0][1]).toBe("8859/99");
    });
  });

  it("is used when a Message is parsed from a Buffer", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/15\rPID|1||1||Müller\r";

    const msg = new Message(Buffer.from(text, "latin1"));

    expect(msg.getString("PID-5")).toBe("Müller");
  });
});
