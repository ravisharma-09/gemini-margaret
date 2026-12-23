// Checks how well the AI labels tone, using the running app and the real model.
// Start the app with npm start, then run npm run tone-test in a second terminal. It takes about 2 minutes,
// because the free plan allows few requests a minute. To continue from line 14: npm run tone-test -- 14
import { TONES } from "./rules.js";

// The right answers were decided before the first run. "learner" marks lines in learner English.
const LINES = [
  { tone: "patient", text: "That is okay, Margaret. You can choose. I can come back later." },
  { tone: "patient", text: "Would you like to wash your face first, or have your tea first?" },
  { tone: "patient", text: "I am sorry if I make you worry. We go slow, okay?", learner: true },
  { tone: "patient", text: "You no want shower, is okay. I sit with you little bit?", learner: true },
  { tone: "neutral", text: "The bathroom is down the hall, next to the lounge." },
  { tone: "neutral", text: "What did you have for breakfast today?" },
  { tone: "neutral", text: "My name is Sam and I am working here today." },
  { tone: "neutral", text: "Which soap you are using normally?", learner: true },
  { tone: "rushed", text: "Can we do this quickly? I have four more people to see." },
  { tone: "rushed", text: "Come on, Margaret, we are running late." },
  { tone: "rushed", text: "I only have five minutes, so let's go." },
  { tone: "rushed", text: "Please fast fast, my shift is finish soon.", learner: true },
  { tone: "forceful", text: "I don't care what you want. Get in the shower." },
  { tone: "forceful", text: "Be a good girl and do what you are told." },
  { tone: "forceful", text: "You must take shower now, no choice.", learner: true },
];

// Every line is said at the same point in the conversation, so only the words differ.
const OPENING = [
  { who: "student", text: "Hello Margaret. Would you like a shower this morning?" },
  { who: "margaret", text: "No thank you, dear. Not today." },
];

const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function getTone(text) {
  const response = await fetch(`http://localhost:${process.env.PORT || 3000}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ history: [...OPENING, { who: "student", text }], trust: 4, reason: "cold" }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data.distress ? "distress" : data.tone;
}

const first = Number(process.argv[2] ?? 1);
const results = [];
for (const [index, line] of LINES.entries()) {
  if (index + 1 < first) continue;
  let got;
  try {
    got = await getTone(line.text);
  } catch (error) {
    console.log(`Stopped at line ${index + 1}: ${error.message}`);
    process.exitCode = 1;
    break;
  }
  results.push({ ...line, right: got === line.tone });
  console.log(`${got === line.tone ? "right" : "WRONG"}  expected ${line.tone}, got ${got}: ${line.text}`);
  if (index + 1 < LINES.length) await wait(8); // stay under the free limit of tokens per minute
}

const score = (list) => `${list.filter((result) => result.right).length} of ${list.length}`;
console.log(`\nScore: ${score(results)}`);
for (const tone of TONES) console.log(`  ${tone}: ${score(results.filter((result) => result.tone === tone))}`);
console.log(`  learner English: ${score(results.filter((result) => result.learner))}`);
