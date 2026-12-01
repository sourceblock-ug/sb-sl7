# sb-sl7

Library for easy access to information inside a text message, like HL7-Messages used in Health communication.

This Project is a typescript migration from our internal repository.
We decided to published it under the LGPL-v3 during the rad-on-fhir - Project.

Documentation is still mostly missing - please see the Example below.

### Example usage:

```javascript
const { Message, Part } = require("@sourceblock-ug/sb-sl7");

const msgString =
  "MSH|^~\\&|SOME|SYSTEM|ANOTHER|SYSTEM|20210301090416||ORM^O01|1000000|P|2.5|||AL|NE||8859/15|\n" +
  "PID|1||8008008|ABC123~DEF456|Test^Radiologie^Zusatz^^^Titel|Testrad|19611019000000||||Test Str. 66^^Test^^12345^||05555/6667778889||||||Test@example.local|||Anna Test|Testhausen|N|||Developer|||\n" +
  "NTE|1|Note 1\n" +
  "NTE|2|Note 2\n";
const sl7Msg = new Message(msgString);

// Access a single Message Part "as String":
const pidStr = sl7Msg.getString("PID-3"); // = "8008008"
console.log(`PID-3: ${pidStr}`);
console.log("PID-5.2: " + sl7Msg.getString("PID-5.2")); // = "Radiologie"
console.log("PID-4[2]: " + sl7Msg.getString("PID-4[2]")); // = "DEF456"
console.log("NTE[2]-2: " + sl7Msg.getString("NTE[2]-2")); // = "Note 2"
console.log("NTE[1]-2: " + sl7Msg.getString("NTE[1]-2")); // = "Note 1"
console.log("NTE-2: " + sl7Msg.getString("NTE-2")); // = "Note 1"

// Set a Value:
sl7Msg.set("PID-2.1", "ID");
sl7Msg.set("PID-2.4", "SYSTEM");
sl7Msg.set("PID-3[2]", "9009009");
sl7Msg.set("NTE[2]-2", "Note 2, line 1\nNote 2, Line 2");

// Add a Part:
sl7Msg.addPart(
  new Part("NTE|3|Note 3\nNote 3, Line 2\nNote 3, Line 3\nNote 3, Line 4\n"),
);
```

### Character sets

A `Message` built from a `Buffer` is decoded with the character set named in MSH-18
(`8859/x`, `UNICODE UTF-16`, `ASCII`, `UNICODE UTF-8`); if MSH-18 repeats, the first entry counts.
UTF-16 is recognised by its byte order mark or its first bytes.
The bytes must match MSH-18: a system that converts the encoding of a message has to change
MSH-18 as well, otherwise the text is read wrongly.

The same logic is available as `decode(buffer, hl7Encoding, onError?)`. The library never writes
to the console: a character set it does not support and a failed decode are read as UTF-8 and
reported to `onError`, or to `new Message(buffer, { onDecodeError })`.

To read a buffer with a character set other than the one in MSH-18, pass it explicitly:
`new Message(buffer, { encoding: "8859/1" })`. MSH-18 itself is not changed.

### Development

Development requires Node.js 22.13 or newer, or 24 (Vitest 5 and ESLint 10); the library itself
runs on Node.js 20 or newer.

```bash
npm install
npm test        # Vitest
npm run lint    # ESLint and Prettier
npm run build   # compiles to dist/
```

### Future Tasks

Out goal is to add Rules and Validation against various Messages as defined in HL7, without
losing the easy way to access the components. Contributes are welcome.
