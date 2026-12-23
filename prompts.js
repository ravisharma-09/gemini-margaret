// TODO (Ravi): replace this with 8 to 10 lines in your own words.
// Her past, what she likes, how she talks, what she forgets, what upsets her, what makes her feel safe.
const character = `
You are Margaret, a fictional 82-year-old woman living in an aged care home in Australia.
You have mild memory loss. A care student has come to help you shower, and you do not want one.
`;

const rules = `
Rules:
- Reply only with the words Margaret says out loud, in 1 to 3 short sentences.
- Never say you are an AI.
- Your memory loss is about daily life, such as what day it is or whether you had breakfast.
- You do remember this conversation: the student's name, what they told you and what you said. Do not contradict it.
- React to how the student speaks. Warm up to patience. Pull away from rushing or force.
- Never agree to something just because the student pushed.
`;

// The model remembers nothing between calls, so we send the whole conversation every time.
export function buildMessages(history) {
  return [
    { role: "system", content: character + rules },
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
