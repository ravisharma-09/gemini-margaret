const TRUST_CHANGE = { patient: 1, neutral: 0, rushed: -1, forceful: -2 };

export const TONES = Object.keys(TRUST_CHANGE);

export function updateTrust(trust, tone) {
  return Math.min(10, Math.max(0, trust + TRUST_CHANGE[tone]));
}

export function isValidTrust(trust) {
  return Number.isInteger(trust) && trust >= 0 && trust <= 10;
}
