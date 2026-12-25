import express from "express";
import { buildFeedbackMessages, buildMessages, describeReason, isValidHistory, isValidReason } from "./prompts.js";
import { TONES, hasDistressPhrase, isRealQuote, isValidTrust, removeDear, updateTrust } from "./rules.js";
import { shortenPauses } from "./voice.js";

const MODEL = "openai/gpt-oss-120b";
const VOICE_MODEL = "canopylabs/orpheus-v1-english";

// Acting directions for the voice model. They are not spoken.
const VOICE_STYLE = { warm: "[warm]", guarded: "[gentle]", upset: "[upset]" };

// The model must answer in exactly this shape.
const chatSchema = {
  type: "object",
  properties: {
    distress: { type: "boolean" },
    tone: { type: "string", enum: TONES },
    reply: { type: "string" },
  },
  required: ["distress", "tone", "reply"],
  additionalProperties: false,
};

const pointSchema = {
  type: "object",
  properties: {
    quote: { type: "string" },
    wentWell: { type: "boolean" },
    comment: { type: "string" },
    tryInstead: { type: "string" },
  },
  required: ["quote", "wentWell", "comment", "tryInstead"],
  additionalProperties: false,
};

const feedbackSchema = {
  type: "object",
  properties: { communication: pointSchema, consent: pointSchema, dignity: pointSchema },
  required: ["communication", "consent", "dignity"],
  additionalProperties: false,
};

// From the course unit CHCAGE011. Fixed here, so the model cannot make up a number.
const CRITERIA = { communication: "2.3", consent: "2.1", dignity: "2.1" };

const app = express();
app.use(express.json());
app.use(express.static("public"));

async function callGroq(path, body) {
  const response = await fetch(`https://api.groq.com/openai/v1/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const error = new Error(`Groq ${response.status}: ${await response.text()}`);
    error.status = response.status;
    throw error;
  }
  return response;
}

async function askModel(messages, schema) {
  const response = await callGroq("chat/completions", {
    model: MODEL,
    messages,
    reasoning_effort: "low",
    response_format: {
      type: "json_schema",
      json_schema: { name: "answer", strict: true, schema },
    },
  });
  const data = await response.json();
  console.log("tokens used:", data.usage);
  return JSON.parse(data.choices[0].message.content);
}

function sendError(res, error, message) {
  console.error(error.message);
  const busy = error.status === 429;
  const limit = error.message.includes("per day")
    ? "Today's free limit is used up. Please try again later."
    : "The free limit was reached. Wait a minute and try again.";
  res.status(busy ? 429 : 502).json({ error: busy ? limit : message });
}

app.post("/chat", async (req, res) => {
  const { history, trust, reason } = req.body ?? {};
  if (!isValidHistory(history) || history.at(-1).who !== "student" || !isValidTrust(trust) || !isValidReason(reason)) {
    return res.status(400).json({ error: "That message could not be sent. Try a shorter one." });
  }
  // First check: clear phrases. This works even if the model is slow or down.
  if (hasDistressPhrase(history.at(-1).text)) {
    console.log("distress: found by phrase");
    return res.json({ distress: true });
  }
  try {
    const { distress, tone, reply } = await askModel(buildMessages(history, trust, reason), chatSchema);
    // Second check: the model, for less obvious signs. Margaret's reply is thrown away.
    if (distress) {
      console.log("distress: found by model");
      return res.json({ distress: true });
    }
    if (!TONES.includes(tone) || !reply?.trim()) throw new Error("The model sent an incomplete answer");
    const newTrust = updateTrust(trust, tone);
    console.log(`tone: ${tone}, trust: ${trust} -> ${newTrust}`);
    const unkind = tone === "rushed" || tone === "forceful";
    res.json({ distress: false, tone, reply: unkind ? removeDear(reply) : reply, trust: newTrust });
  } catch (error) {
    sendError(res, error, "Margaret could not reply. Please try again.");
  }
});

app.post("/feedback", async (req, res) => {
  const { history, reason } = req.body ?? {};
  if (!isValidHistory(history) || !history.some((turn) => turn.who === "student") || !isValidReason(reason)) {
    return res.status(400).json({ error: "There is no conversation to give feedback on." });
  }
  try {
    const answer = await askModel(buildFeedbackMessages(history, reason), feedbackSchema);
    const points = Object.keys(CRITERIA)
      .map((area) => ({ area, criterion: CRITERIA[area], ...answer[area] }))
      .filter((point) => isRealQuote(point.quote, history));
    console.log(`feedback: ${points.length} of 3 quotes are real`);
    if (points.length === 0) throw new Error("No feedback had a real quote");
    res.json({ why: describeReason(reason), points });
  } catch (error) {
    sendError(res, error, "The feedback could not be written. Please try again.");
  }
});

// Margaret's voice. If this fails, the page uses the browser's own voice instead.
app.post("/speech", async (req, res) => {
  const { text, mood } = req.body ?? {};
  const input = `${VOICE_STYLE[mood]} ${text}`;
  // The voice model accepts at most 200 characters.
  if (typeof text !== "string" || !Object.hasOwn(VOICE_STYLE, mood) || input.length > 200) {
    return res.status(400).json({ error: "This text cannot be spoken." });
  }
  try {
    const response = await callGroq("audio/speech", {
      model: VOICE_MODEL,
      voice: "hannah",
      input,
      response_format: "wav",
    });
    res.type("audio/wav").send(shortenPauses(Buffer.from(await response.arrayBuffer())));
  } catch (error) {
    console.error(error.message);
    res.status(502).json({ error: "The voice is not available." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, (error) => {
  if (error) {
    console.error(error.code === "EADDRINUSE" ? `Port ${port} is already in use. The app may be running in another terminal.` : error.message);
    process.exit(1);
  }
  console.log(`Open http://localhost:${port}`);
  if (!process.env.GROQ_API_KEY) console.warn("GROQ_API_KEY is empty. Add it to .env");
});
