import express from "express";
import { buildMessages, isValidHistory } from "./prompts.js";

const MODEL = "openai/gpt-oss-120b";

const app = express();
app.use(express.json());
app.use(express.static("public"));

async function askModel(messages) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({ model: MODEL, messages, reasoning_effort: "low" }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const error = new Error(`Groq ${response.status}: ${await response.text()}`);
    error.status = response.status;
    throw error;
  }
  const data = await response.json();
  console.log("tokens used:", data.usage);
  const reply = data.choices[0].message.content?.trim();
  if (!reply) throw new Error("The model sent an empty reply");
  return reply;
}

app.post("/chat", async (req, res) => {
  const history = req.body?.history;
  if (!isValidHistory(history)) {
    return res.status(400).json({ error: "That message could not be sent. Try a shorter one." });
  }
  try {
    res.json({ reply: await askModel(buildMessages(history)) });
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

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Open http://localhost:${port}`);
  if (!process.env.GROQ_API_KEY) console.warn("GROQ_API_KEY is empty. Add it to .env");
});
