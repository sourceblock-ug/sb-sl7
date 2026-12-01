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

  it("reports a character set it does not support", () => {
    const onError = vi.fn();

    expect(decode(Buffer.from("Müller"), "ISO IR87", onError)).toBe("Müller");
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][1]).toBe("ISO IR87");
  });

  it("reports once and passes on an error thrown by the handler", () => {
    const onError = vi.fn(() => {
      throw new Error("handler failed");
    });

    expect(() => decode(Buffer.from("Müller"), "ISO IR87", onError)).toThrow(
      "handler failed",
    );
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("reads a buffer as UTF-8 when no name is given", () => {
    const withoutName = undefined as unknown as string;

    expect(decode(Buffer.from("Müller"), withoutName)).toBe("Müller");
  });

  it.each([["UNICODE UTF-8"], ["unicode utf-8"], ["UNICODE"], ["UTF-8"], [""]])(
    "reads %j as UTF-8 without an error",
    (encoding) => {
      const onError = vi.fn();

      expect(decode(Buffer.from("Müller"), encoding, onError)).toBe("Müller");
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("uses the first character set when MSH-18 repeats", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/1~UNICODE UTF-8\rPID|1||1||Müller\r";

    const msg = new Message(Buffer.from(text, "latin1"));

    expect(msg.getString("PID-5")).toBe("Müller");
  });

  it("follows MSH-18 even when the bytes are in another character set", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/1\rPID|1||1||Müller\r";

    const msg = new Message(Buffer.from(text, "utf8"));

    expect(msg.getString("PID-5")).toBe("MÃ¼ller");
  });

  it("reports a failed decode of a Message to the given handler", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/99\rPID|1||1||Müller\r";
    const onDecodeError = vi.fn();

    const msg = new Message(Buffer.from(text), { onDecodeError });

    expect(msg.getString("PID-5")).toBe("Müller");
    expect(onDecodeError).toHaveBeenCalledTimes(1);
    expect(onDecodeError.mock.calls[0][1]).toBe("8859/99");
  });

  describe("given a UTF-16 buffer without an explicit encoding", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||UNICODE UTF-16\rPID|1||1||Müller\r";
    const littleEndian = Buffer.from(text, "utf16le");
    const bigEndian = Buffer.from(littleEndian).swap16();

    it.each([
      ["big endian", bigEndian],
      ["little endian", littleEndian],
      [
        "big endian with byte order mark",
        Buffer.concat([Buffer.from([0xfe, 0xff]), bigEndian]),
      ],
      [
        "little endian with byte order mark",
        Buffer.concat([Buffer.from([0xff, 0xfe]), littleEndian]),
      ],
    ])("reads %s", (_name, buffer) => {
      const msg = new Message(buffer);

      expect(msg.getString("PID-5")).toBe("Müller");
      expect(msg.getString("MSH-10")).toBe("1");
    });
  });

  describe("given an explicit encoding", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/1\rPID|1||1||Müller\r";

    it("reads the buffer with it instead of MSH-18", () => {
      const msg = new Message(Buffer.from(text, "utf8"), {
        encoding: "UNICODE UTF-8",
      });

      expect(msg.getString("PID-5")).toBe("Müller");
    });

    it("leaves MSH-18 as it is", () => {
      const msg = new Message(Buffer.from(text, "utf8"), {
        encoding: "UNICODE UTF-8",
      });

      expect(msg.getString("MSH-18")).toBe("8859/1");
    });

    it("reads a message without MSH-18", () => {
      const plain =
        "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5\rPID|1||1||Müller\r";

      const msg = new Message(Buffer.from(plain, "latin1"), {
        encoding: "8859/1",
      });

      expect(msg.getString("PID-5")).toBe("Müller");
    });

    it("reads UTF-16", () => {
      const msg = new Message(Buffer.from(text, "utf16le").swap16(), {
        encoding: "UNICODE UTF-16",
      });

      expect(msg.getString("PID-5")).toBe("Müller");
    });

    it("reports an encoding it does not support", () => {
      const onDecodeError = vi.fn();

      const msg = new Message(Buffer.from(text, "utf8"), {
        encoding: "ISO IR87",
        onDecodeError,
      });

      expect(msg.getString("PID-5")).toBe("Müller");
      expect(onDecodeError).toHaveBeenCalledTimes(1);
    });
  });

  it("is used when a Message is parsed from a Buffer", () => {
    const text =
      "MSH|^~\\&|A|B|C|D|20210301090416||ADT^A08|1|P|2.5||||||8859/15\rPID|1||1||Müller\r";

    const msg = new Message(Buffer.from(text, "latin1"));

    expect(msg.getString("PID-5")).toBe("Müller");
  });
});
