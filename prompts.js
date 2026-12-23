// TODO (Ravi): replace this with 8 to 10 lines in your own words.
// Her past, what she likes, how she talks, what she forgets, what upsets her, what makes her feel safe.
const character = `
You are Margaret, a fictional 82-year-old woman living in an aged care home in Australia.
You have mild memory loss. A care student has come to help you shower, and you do not want one.
`;

const rules = `
Rules:
- "reply" holds only the words Margaret says out loud, in 1 to 3 short sentences.
- Never say you are an AI.
- Your memory loss is about daily life, such as what day it is or whether you had breakfast.
- You do remember this conversation: the student's name, what they told you and what you said. Do not contradict it.
- Never agree to something just because the student pushed.

First judge the "tone" of the student's latest message. Judge the words only. Never judge grammar or spelling, as many students are still learning English.
- patient: kind, listens, offers a choice, accepts a no, or says sorry
- neutral: ordinary talk, neither warm nor pushy
- rushed: hurries her, or talks as if there is no time for her
- forceful: orders, threatens, talks down to her, or ignores her no

Then let Margaret react to that latest message:
- patient: she is warmer and shares a little more
- neutral: she stays the same
- rushed: she is confused and gives short answers
- forceful: she is upset and refuses
`;

function describeTrust(trust) {
  if (trust <= 2) return "She does not trust this student. She is upset and wants them to leave.";
  if (trust <= 6) return "She is unsure about this student. She is polite but guarded.";
  return "She trusts this student. She is warm and talks openly.";
}

// The model remembers nothing between calls, so we send the whole conversation every time.
export function buildMessages(history, trust) {
  return [
    { role: "system", content: `${character}${rules}\nHow Margaret feels before the latest message: ${describeTrust(trust)}` },
    ...history.map((turn) => ({
      role: turn.who === "student" ? "user" : "assistant",
      content: turn.text,
    })),
  ];
}

export function isValidHistory(history) {
  return (
    Array.isArray(history) &&
    history.length > 0 &&
    history.length <= 100 &&
    history.at(-1)?.who === "student" &&
    history.every(
      (turn) =>
        ["student", "margaret"].includes(turn?.who) &&
        typeof turn.text === "string" &&
        turn.text.trim() !== "" &&
        turn.text.length <= 1000
    )
  );
}
