const transcript = document.getElementById("transcript");
const statusLine = document.getElementById("status");
const form = document.getElementById("form");
const input = document.getElementById("text");
const sendButton = document.getElementById("send");
const micButton = document.getElementById("mic");

// The whole conversation. This list is Margaret's memory.
let history = [];
let trust = 4;

function show(who, text) {
  const line = document.createElement("p");
  line.textContent = `${who === "student" ? "You" : "Margaret"}: ${text}`;
  transcript.append(line);
}

// Voice out: the browser reads Margaret's reply aloud.
function speak(text) {
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-AU";
  speech.voice = speechSynthesis.getVoices().find((voice) => voice.lang === "en-AU") ?? null;
  speech.rate = 0.9;
  speechSynthesis.speak(speech);
}

// Voice in: the browser turns speech into text and puts it in the box. Nothing is sent until the student presses Send.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = Recognition && new Recognition();
let listening = false;

function setListening(value) {
  listening = value;
  micButton.textContent = value ? "Stop" : "Speak";
}

if (recognition) {
  recognition.lang = "en-AU";
  recognition.continuous = true; // keep listening through pauses, until the student presses Stop
  recognition.interimResults = true; // show words while the student is still talking

  recognition.onresult = (event) => {
    input.value = [...event.results].map((result) => result[0].transcript).join("").trim().slice(0, 1000);
  };
  recognition.onerror = (event) => {
    if (event.error === "aborted") return;
    statusLine.textContent =
      event.error === "not-allowed"
        ? "The microphone is blocked. Allow it in the browser, or type instead."
        : event.error === "no-speech"
          ? "I did not hear anything. Try again, or type instead."
          : "The microphone did not work. Try again, or type instead.";
  };
  recognition.onend = () => setListening(false);

  micButton.addEventListener("click", () => {
    if (listening) return recognition.stop();
    speechSynthesis.cancel(); // so the microphone does not hear Margaret
    statusLine.textContent = "";
    recognition.start();
    setListening(true);
  });

  // If the student starts correcting the text, stop listening so their fix is not overwritten.
  input.addEventListener("input", () => recognition.abort());
} else {
  micButton.hidden = true;
  statusLine.textContent = "Voice input needs Chrome. You can type instead.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  recognition?.abort();
  speechSynthesis.cancel();

  const newHistory = [...history, { who: "student", text }];
  sendButton.disabled = micButton.disabled = true;
  statusLine.textContent = "Margaret is thinking...";

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: newHistory, trust }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);

    history = [...newHistory, { who: "margaret", text: data.reply }];
    trust = data.trust;
    show("student", text);
    show("margaret", data.reply);
    speak(data.reply);
    input.value = "";
    statusLine.textContent = "";
  } catch (error) {
    // The message stays in the box, so the student can send it again.
    statusLine.textContent = error.message || "Something went wrong. Please try again.";
  }
  sendButton.disabled = micButton.disabled = false;
  input.focus();
});
