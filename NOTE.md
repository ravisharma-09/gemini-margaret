# Margaret: one-page note

**What it is.** A web page where an aged care student practises a hard conversation out loud before having it with a real person. Margaret is a fictional 82-year-old with mild memory loss who does not want a shower. The goal is respect, not the shower. If she says no and the student accepts it kindly, that is a good session.

## Design choices

- **Care plan first.** The student reads Margaret's plan before meeting her, as in real work (CHCAGE011, 1.1). It does not say why she refuses. Gentle questions bring out her reason, which changes between sessions.
- **AI for language, code for rules.** The AI labels the student's tone as patient, neutral, rushed or forceful. Code changes a trust score, so the rule is predictable and tested. The student sees Margaret's face change, never a number.
- **Three ways to stop.** Code looks for clear distress phrases, the AI looks for quieter signs, and an "I need a break" button works even if the AI does not. Each one ends the roleplay and sends the student to their trainer.
- **Feedback with proof.** Each comment on communication, consent and dignity quotes the student. Code checks that the student really said it, and leaves the comment out if not. Course numbers are fixed in code.
- **Fair to English learners.** Students can fix misheard words before sending. Accent and grammar are never marked.
- **Tools.** Plain HTML, CSS and JavaScript, Node.js and Express. Open-weight models run through the Groq API: gpt-oss-120b for Margaret's words and Orpheus for her voice. Chrome turns speech into text.

## Testing

16 automated tests pass. In a separate test with the real AI, 15 of 15 example lines got the right tone, including all 5 in learner English. An earlier version got 14. This is a small test, so it is a good sign, not proof: outside it, the kind question "Is there something worrying you about the shower?" is still labelled neutral, not patient. I also ran five full conversations: patient, rushed, forceful, distressed, and one that accepted her no. All 12 quotes in the feedback were real, and the distressed one stopped the roleplay. They also showed problems, such as Margaret sounding too polite to a forceful student, which I then fixed.

## Limitations

- No care professional has reviewed it. The distress check can miss cases, so it must not replace a trainer.
- Tone is judged from words only, not from how the voice sounds.
- The code proves a quote is real. It cannot prove the AI's advice is right.
- Chrome may send the student's voice to Google. The conversation goes to Groq. The app itself stores nothing.
- The free plan allows 100 AI requests a day, which is about 9 sessions. Margaret's voice is not Australian.

## Cost per session

About **1.4 US cents** at paid prices, measured on a real session of 7 messages and feedback. Text cost 0.4 cents (8,760 input and 1,025 output tokens) and voice cost 1.0 cent (460 characters). Longer sessions cost more. The browser's free voice would remove most of the cost.

## Next steps

1. Ask an aged care trainer to review Margaret, the feedback and the distress check.
2. Test with real students, with a trainer in the room.
3. Test tone and distress on many more unclear, real examples.
4. Add more people and situations, such as refusing medicine or asking to go home.

**AI assistance.** I built this with Claude Code, an AI coding assistant.
