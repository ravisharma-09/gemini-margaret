import express from "express";
import { buildMessages, isValidHistory, isValidReason } from "./prompts.js";
import { TONES, hasDistressPhrase, isValidTrust, updateTrust } from "./rules.js";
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

async function askModel(messages) {
  const response = await callGroq("chat/completions", {
    model: MODEL,
    messages,
    reasoning_effort: "low",
    response_format: {
      type: "json_schema",
      json_schema: { name: "chat", strict: true, schema: chatSchema },
    },
  });
  const data = await response.json();
  console.log("tokens used:", data.usage);
  const answer = JSON.parse(data.choices[0].message.content);
  if (!answer.distress && (!TONES.includes(answer.tone) || !answer.reply?.trim())) {
    throw new Error("The model sent an incomplete answer");
  }
  return answer;
}

app.post("/chat", async (req, res) => {
  const { history, trust, reason } = req.body ?? {};
  if (!isValidHistory(history) || !isValidTrust(trust) || !isValidReason(reason)) {
    return res.status(400).json({ error: "That message could not be sent. Try a shorter one." });
  }
  // First check: clear phrases. This works even if the model is slow or down.
  if (hasDistressPhrase(history.at(-1).text)) {
    console.log("distress: found by phrase");
    return res.json({ distress: true });
  }
  try {
    const { distress, tone, reply } = await askModel(buildMessages(history, trust, reason));
    // Second check: the model, for less obvious signs. Margaret's reply is thrown away.
    if (distress) {
      console.log("distress: found by model");
      return res.json({ distress: true });
    }
    const newTrust = updateTrust(trust, tone);
    console.log(`tone: ${tone}, trust: ${trust} -> ${newTrust}`);
    res.json({ distress: false, tone, reply, trust: newTrust });
  } catch (error) {
    console.error(error.message);
    const busy = error.status === 429;
    res.status(busy ? 429 : 502).json({
      error: busy
        ? "The free limit was reached. Wait a minute and try again."
        : "Margaret could not reply. Please try again.",
    });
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
app.listen(port, () => {
  console.log(`Open http://localhost:${port}`);
  if (!process.env.GROQ_API_KEY) console.warn("GROQ_API_KEY is empty. Add it to .env");
});
