# Margaret: voice practice for aged care students

A web page where a care student practises a hard conversation out loud before doing it with a real person.

The student talks with Margaret, a fictional 82-year-old resident with mild memory loss who does not want a shower. The goal is not to make her shower. The goal is to treat her with respect. If she says no and the student accepts it kindly, that is a good session.

This is a simulation. Margaret is not a real person. Do not enter real student or resident data.

## What it does

1. You read Margaret's care plan.
2. You speak or type to her. She answers out loud and remembers the conversation.
3. She warms up or pulls away depending on how you speak. Each session she has a different private reason for saying no, and gentle questions bring it out.
4. If you seem truly distressed, or press "I need a break", the roleplay stops and you are sent to a trainer.
5. You press End session and get short feedback on communication, consent and dignity, using your own words. Code checks that you really said each quote before it is shown.

The design choices, limitations and cost are in [NOTE.md](NOTE.md).

## How to run it

You need Node.js 22.9 or newer and a free API key from https://console.groq.com/keys

1. `npm install`
2. Create a file called `.env` with one line: `GROQ_API_KEY=your-key`
3. `npm start`, then open http://localhost:3000 in Chrome

Run the tests with `npm test`.

To check how well the AI labels tone, start the app and run `npm run tone-test` in a second terminal. It sends 15 example lines to the real model, takes about 2 minutes, and uses 15 of the free plan's 100 requests a day.

Result on 25 December 2026: 15 of 15 right, including 5 of 5 lines in learner English. The day before it was 14 of 15, and I then made the rule for "patient" clearer. This is a small test, written by the same author as the answers, so real students will be harder to judge. One known miss outside the test: "Is there something worrying you about the shower?" is labelled neutral, not patient.

## Tools

- Page: HTML, CSS, JavaScript. Margaret and her room are drawn in SVG inside `public/index.html`
- Font: Atkinson Hyperlegible Next, from Google Fonts
- Voice in: the browser's built-in speech recognition (Chrome)
- Voice out: `canopylabs/orpheus-v1-english` through the Groq API, with the browser's own voice as a backup. Accept the model's terms once in the Groq console before you use it
- Server: Node.js and Express
- AI model: `openai/gpt-oss-120b`, an open-source model, through the Groq API

## Files

- `server.js`: receives messages, calls the AI and checks its answers
- `prompts.js`: Margaret's character, and the instructions for the AI
- `rules.js`: the trust score, distress phrases and quote check
- `voice.js`: shortens long silences in Margaret's voice
- `tone-test.js`: the 15 line tone test
- `public/`: the page
