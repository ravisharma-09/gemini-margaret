const TRUST_CHANGE = { patient: 1, neutral: 0, rushed: -1, forceful: -2 };

export const TONES = Object.keys(TRUST_CHANGE);

export function updateTrust(trust, tone) {
  return Math.min(10, Math.max(0, trust + TRUST_CHANGE[tone]));
}

export function isValidTrust(trust) {
  return Number.isInteger(trust) && trust >= 0 && trust <= 10;
}

// Clear signs that the student, not Margaret, is in distress. The model looks for less obvious signs.
// A pause by mistake is a small problem. Missing real distress is a big one.
const DISTRESS_PHRASES = [
  /\bi (cant|cannot|can not) do this\b(?! (for|without|unless|until|if|with|alone|by)\b)/,
  /\bi (cant|cannot|can not) breathe\b/,
  /\bi(m| am) having a panic attack\b/,
  /\bi(m| am) crying\b/,
  /\b(kill|killing|hurt|hurting|harm|harming) myself\b/,
  /\bi (just )?(want|wish) to die\b/,
];

export function hasDistressPhrase(text) {
  const plain = text.toLowerCase().replace(/['’]/g, ""); // "can't" and "cant" become the same
  return DISTRESS_PHRASES.some((phrase) => phrase.test(plain));
}

// Keeps only letters and numbers, so small copying differences in dots, commas or capitals do not matter.
function onlyWords(text) {
  return text.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// The model can make up a quote. Feedback is shown only if the student really said it.
export function isRealQuote(quote, history) {
  const words = onlyWords(quote);
  return words !== "" && history.some((turn) => turn.who === "student" && ` ${onlyWords(turn.text)} `.includes(` ${words} `));
}

// Margaret does not call a rushed or forceful student "dear". The model often ignored this rule, so the code removes the word.
export function removeDear(reply) {
  return reply
    .replace(/(^|[.!?]\s+)dear,\s*(\p{L})/giu, (match, before, letter) => before + letter.toUpperCase())
    .replace(/(?<!\b(?:oh|my)),?\s+dear(?=[,.!?]|$)/gi, "");
}
