import test from "node:test";
import assert from "node:assert/strict";
import { shortenPauses } from "./voice.js";

const RATE = 24000;

// Builds a small wav file like the voice model's: sound, silence, sound, with an unknown length in the header.
function makeWav(silentSeconds) {
  const tone = Array.from({ length: RATE / 2 }, (_, i) => Math.round(8000 * Math.sin(i / 10)));
  const samples = Int16Array.from([...tone, ...new Array(RATE * silentSeconds).fill(0), ...tone]);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(0xffffffff, 4);
  header.write("WAVEfmt ", 8);
  header.write("data", 36);
  header.writeUInt32LE(0xffffffff, 40);
  return Buffer.concat([header, Buffer.from(samples.buffer)]);
}

const seconds = (wav) => (wav.length - 44) / 2 / RATE;

test("a long pause becomes a short one, and the speech is kept", () => {
  const result = seconds(shortenPauses(makeWav(2)));
  assert.ok(result > 1.2 && result < 1.35, `${result} seconds`);
});

test("a natural short pause is not changed", () => {
  assert.equal(seconds(shortenPauses(makeWav(0.125))), 1.125);
});

test("the header gets the real length", () => {
  const wav = shortenPauses(makeWav(1));
  assert.equal(wav.readUInt32LE(4), wav.length - 8);
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
});
