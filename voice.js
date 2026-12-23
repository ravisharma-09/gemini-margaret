// The voice model adds long silences between words. This keeps at most a quarter of a second of each one.
// The audio is 16-bit mono at 24,000 samples a second, so 10 ms is 240 samples, or 480 bytes.
const FRAME_BYTES = 480;
const MAX_QUIET_FRAMES = 25;
const QUIET = 330; // about 1% of full volume

function isQuiet(frame) {
  for (let i = 0; i + 1 < frame.length; i += 2) {
    if (Math.abs(frame.readInt16LE(i)) > QUIET) return false;
  }
  return true;
}

export function shortenPauses(wav) {
  const start = wav.indexOf("data") + 8;
  const kept = [];
  let quietFrames = 0;
  for (let i = start; i < wav.length; i += FRAME_BYTES) {
    const frame = wav.subarray(i, i + FRAME_BYTES);
    quietFrames = isQuiet(frame) ? quietFrames + 1 : 0;
    if (quietFrames <= MAX_QUIET_FRAMES) kept.push(frame);
  }
  const result = Buffer.concat([wav.subarray(0, start), ...kept]);
  // The model leaves the length unknown. The page needs it to light up the words in time.
  result.writeUInt32LE(result.length - 8, 4);
  result.writeUInt32LE(result.length - start, start - 4);
  return result;
}
