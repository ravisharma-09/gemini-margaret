# Margaret: voice practice for aged care students

Ravi Sharma, AI Agent Development internship. The same note as a PDF: [NOTE.pdf](NOTE.pdf)

**In short:** students practise a hard conversation out loud before having it with a real person. All five parts of the brief work. The goal is respect, not the shower: if Margaret says no and the student accepts it kindly, that is a good session. One session costs about **1.4 US cents**.

## 1. Design choices

| You asked for | What I chose, and why |
|---|---|
| **Voice in and out** | Students speak, and can fix misheard words before sending. Margaret answers out loud. Accent and grammar are never marked, because many students are still learning English. |
| **Character and memory** | She has a fixed life story, and the AI sees the whole conversation each time. Her reason for refusing is picked at random (cold, embarrassed, or sure she has already washed), so students must ask gently to find it. |
| **Different responses** | The AI labels the student's tone as patient, neutral, rushed or forceful. Code, not the AI, then raises or lowers her trust, so the rule is predictable and can be tested. Her words, voice and face change with it. |
| **Student distress** | Three ways to stop: code finds clear phrases, the AI looks for quieter signs, and there is an "I need a break" button. The phrases and button work even if the AI is down. The roleplay ends and the student is told to speak to their trainer. |
| **Feedback** | One point each on communication, consent and dignity, with the student's own words and a better sentence to try. Code checks that the student really said the quote, and hides the point if not. Points link to the unit CHCAGE011. |

**How I tested it.** 17 automated tests pass. The AI labelled the tone correctly in 15 of 15 example lines, including 5 in learner English. I also ran five full conversations: all 12 feedback quotes were real, and the distressed one stopped the roleplay. These are small tests, so they are a good sign, not proof.

## 2. Limitations

- **No care professional has reviewed it.** It is for practice, not for marking students.
- **It can miss distress,** so it must not replace a trainer.
- **Tone comes from words only,** not from how the voice sounds. Some kind questions are still labelled neutral.
- **The advice can be wrong.** Code proves a quote is real, not that the comment is right. The page tells students this.
- **Privacy:** Chrome may send the voice to Google, and the conversation goes to Groq, which runs the AI. The app saves nothing. I used no real student or resident data.
- **Setup:** it needs Chrome for voice input, her accent is not Australian, and the free plan covers about 12 sessions a day.

## 3. Cost per session

| Part | One real session: 7 student messages plus feedback | Cost |
|---|---|---|
| Text: gpt-oss-120b | 8,760 input tokens at $0.33 and 1,025 output tokens at $0.71 per million | $0.0036 |
| Voice: Orpheus | 460 characters at $22 per million | $0.0101 |
| **Total** | | **US$0.014** |

That is about **US$1.40 for 100 sessions**, at Groq's paid prices on 26 December 2026, without hosting. Longer sessions cost more. Using the browser's free voice would cut it to about 0.4 cents. I built it on Groq's free plan.

## 4. Next steps

1. **Trainer review:** ask an aged care trainer to check Margaret, the feedback and the distress check.
2. **Small pilot:** try it with a few students, with a trainer in the room, after a privacy check.
3. **Harder tests:** check tone and distress on many more unclear examples, written by other people.
4. **More practice:** add an Australian voice and new situations, such as refusing medicine or asking to go home.
