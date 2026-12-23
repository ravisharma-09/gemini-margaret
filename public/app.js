const transcript = document.getElementById("transcript");
const statusLine = document.getElementById("status");
const form = document.getElementById("form");
const input = document.getElementById("text");
const sendButton = document.getElementById("send");
const micButton = document.getElementById("mic");
const micLabel = document.getElementById("mic-label");
const micRing = micButton.querySelector(".ring");
const caption = document.getElementById("caption");

// The whole conversation. This list is Margaret's memory.
let history = [];
let trust = 4;

// Why Margaret says no this time. The student has to find out by asking gently.
const REASONS = ["cold", "embarrassed", "washed"];
const reason = REASONS[Math.floor(Math.random() * REASONS.length)];

// The page is always in one state: idle, listening, thinking, speaking or paused. style.css draws each one.
let state = "idle";

function setState(newState, message = "") {
  state = newState;
  document.body.dataset.state = state;
  statusLine.textContent = message;
  micLabel.textContent = state === "listening" ? "Stop" : "Speak";
  sendButton.disabled = micButton.disabled = input.readOnly = state === "thinking";
}

// Margaret's face and roses show how she feels, using the same levels as describeTrust in prompts.js.
function showMood() {
  document.body.dataset.mood = trust <= 2 ? "upset" : trust <= 6 ? "guarded" : "warm";
  document.body.style.setProperty("--bloom", trust / 10);
}

function addLine(who, text) {
  const line = document.createElement("p");
  const name = document.createElement("b");
  line.className = `${who}-line`;
  name.textContent = who === "student" ? "You" : "Margaret";
  line.append(name, text);
  transcript.append(line);
  transcript.scrollTop = transcript.scrollHeight;
  return line;
}

speechSynthesis.getVoices(); // Chrome loads its voices late, so ask early
const player = new Audio();

function stopVoice() {
  player.pause();
  speechSynthesis.cancel();
  caption.querySelector(".now")?.classList.remove("now");
}

// Voice out: the server asks the voice model for audio. Returns false if it is not available.
async function loadVoice(text) {
  try {
    const response = await fetch("/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, mood: document.body.dataset.mood }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return false;
    URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(await response.blob());
    return true;
  } catch {
    return false;
  }
}

// Margaret speaks, and the caption lights up each word as she says it.
async function speak(text, hasVoice) {
  const words = [...text.matchAll(/\S+/g)].map((match) => {
    const word = document.createElement("span");
    word.textContent = match[0];
    return { word, start: match.index };
  });
  caption.replaceChildren(...words.flatMap(({ word }) => [word, " "]));

  const lightUp = (charIndex) => {
    const current = words.findLast(({ start }) => start <= charIndex);
    for (const { word } of words) word.classList.toggle("now", word === current?.word);
  };
  const finish = () => {
    if (state !== "speaking") return;
    stopVoice();
    setState("idle");
  };
  setState("speaking", "Margaret is speaking.");

  if (hasVoice) {
    player.onended = player.onerror = finish;
    try {
      await player.play();
      // shortcut: the voice model gives no word times, so we guess from how much audio has played. Use real word times if a model offers them.
      const follow = () => {
        if (player.paused) return;
        lightUp((player.currentTime / player.duration) * text.length);
        requestAnimationFrame(follow);
      };
      return follow();
    } catch {
      if (state !== "speaking") return; // the student interrupted her
    }
  }

  // Backup: the browser's own voice.
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-AU";
  speech.voice = speechSynthesis.getVoices().find((voice) => voice.lang === "en-AU") ?? null;
  speech.rate = 0.9;
  speech.onboundary = (event) => lightUp(event.charIndex);
  speech.onend = speech.onerror = finish;
  speechSynthesis.speak(speech);
}

// Voice in: the browser turns speech into text and puts it in the box. Nothing is sent until the student presses Send.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = Recognition && new Recognition();
let micProblem = "";

if (recognition) {
  recognition.lang = "en-AU";
  recognition.continuous = true; // keep listening through pauses, until the student presses Stop
  recognition.interimResults = true; // show words while the student is still talking

  recognition.onresult = (event) => {
    input.value = [...event.results].map((result) => result[0].transcript).join("").trim().slice(0, 1000);
    input.scrollTop = input.scrollHeight;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      micRing.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.12, 1.45)" }], { duration: 700, easing: "ease-out" });
    }
  };
  recognition.onerror = (event) => {
    if (event.error === "aborted") return;
    micProblem =
      event.error === "not-allowed"
        ? "The microphone is blocked. Allow it in the browser, or type instead."
        : event.error === "no-speech"
          ? "I did not hear anything. Try again, or type instead."
          : "The microphone did not work. Try again, or type instead.";
  };
  recognition.onend = () => {
    if (state !== "listening") return;
    setState("idle", micProblem || (input.value ? "Check your words, then press Send." : ""));
  };

  micButton.addEventListener("click", () => {
    if (state === "listening") return recognition.stop();
    stopVoice(); // so the microphone does not hear Margaret
    micProblem = "";
    recognition.start();
    setState("listening", "Listening. Press Stop when you finish.");
  });

  // If the student starts correcting the text, stop listening so their fix is not overwritten.
  input.addEventListener("input", () => recognition.abort());
} else {
  micButton.hidden = true;
  statusLine.textContent = "Voice input needs Chrome. You can type instead.";
}

// The student may be in real distress. Stop the roleplay, and do not let Margaret speak again.
function pauseRoleplay() {
  stopVoice();
  history = [];
  transcript.replaceChildren();
  setState("paused");
  document.querySelector("main").hidden = true;
  document.getElementById("pause").hidden = false;
  document.getElementById("pause-title").focus();
}

document.getElementById("restart").addEventListener("click", () => location.reload());

// Enter sends. Shift + Enter makes a new line.
input.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  if (!sendButton.disabled) form.requestSubmit();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const newHistory = [...history, { who: "student", text }];
  setState("thinking", "Margaret is thinking.");
  recognition?.abort();
  stopVoice();
  const line = addLine("student", text);
  input.value = "";

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ history: newHistory, trust, reason }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    if (data.distress) return pauseRoleplay();

    history = [...newHistory, { who: "margaret", text: data.reply }];
    trust = data.trust;
    showMood();
    const hasVoice = await loadVoice(data.reply);
    addLine("margaret", data.reply);
    speak(data.reply, hasVoice);
  } catch (error) {
    // Put the message back in the box, so the student can send it again.
    line.remove();
    input.value = text;
    setState("idle", error.message || "Something went wrong. Please try again.");
  }
  // On a phone this would open the keyboard and hide Margaret.
  if (matchMedia("(pointer: fine)").matches) input.focus();
});

showMood();
