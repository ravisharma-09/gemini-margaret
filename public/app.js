const transcript = document.getElementById("transcript");
const statusLine = document.getElementById("status");
const form = document.getElementById("form");
const input = document.getElementById("text");
const sendButton = document.getElementById("send");

// The whole conversation. This list is Margaret's memory.
let history = [];
let trust = 4;

function show(who, text) {
  const line = document.createElement("p");
  line.textContent = `${who === "student" ? "You" : "Margaret"}: ${text}`;
  transcript.append(line);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  const newHistory = [...history, { who: "student", text }];
  sendButton.disabled = true;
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
    input.value = "";
    statusLine.textContent = "";
  } catch (error) {
    // The message stays in the box, so the student can send it again.
    statusLine.textContent = error.message || "Something went wrong. Please try again.";
  }
  sendButton.disabled = false;
  input.focus();
});
