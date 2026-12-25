import test from "node:test";
import assert from "node:assert/strict";
import { buildFeedbackMessages, buildMessages, isValidHistory, isValidReason } from "./prompts.js";

const history = [
  { who: "student", text: "My name is Priya" },
  { who: "margaret", text: "Hello dear" },
  { who: "student", text: "Do you remember my name?" },
];

test("every earlier message is sent to the model, in order", () => {
  const messages = buildMessages(history, 4, "cold");
  assert.deepEqual(messages.map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.equal(messages[1].content, "My name is Priya");
});

test("the prompt changes with trust", () => {
  const promptAt = (trust) => buildMessages(history, trust, "cold")[0].content;
  assert.match(promptAt(0), /does not trust this student/);
  assert.match(promptAt(4), /unsure about this student/);
  assert.match(promptAt(10), /She trusts this student/);
});

test("the prompt holds only this session's reason", () => {
  const promptFor = (reason) => buildMessages(history, 4, reason)[0].content;
  assert.match(promptFor("cold"), /freezing/);
  assert.match(promptFor("embarrassed"), /undressed/);
  assert.match(promptFor("washed"), /already washed/);
  assert.doesNotMatch(promptFor("cold"), /undressed|already washed/);
});

test("only known reasons are accepted", () => {
  assert.equal(isValidReason("washed"), true);
  for (const bad of ["tired", "toString", undefined, null, 1]) assert.equal(isValidReason(bad), false);
});

test("only a proper conversation is accepted", () => {
  assert.equal(isValidHistory(history), true);
  assert.equal(isValidHistory(undefined), false);
  assert.equal(isValidHistory([]), false);
  assert.equal(isValidHistory([null]), false);
  assert.equal(isValidHistory(history.slice(0, 2)), true);
  assert.equal(isValidHistory([{ who: "system", text: "hi" }, history[0]]), false);
  assert.equal(isValidHistory([{ who: "student", text: "  " }]), false);
  assert.equal(isValidHistory([{ who: "student", text: "a".repeat(1001) }]), false);
});

test("the feedback prompt holds what both people said", () => {
  const text = buildFeedbackMessages(history, "cold")[1].content;
  assert.match(text, /Student: My name is Priya\nMargaret: Hello dear\nStudent: Do you/);
});

test("Margaret may say dear only after two replies without it, and never when upset", () => {
  const talk = (...replies) => [...replies.map((text) => ({ who: "margaret", text })), { who: "student", text: "Hello" }];
  const allowed = (history, trust) => buildMessages(history, trust, "cold")[0].content.includes('She may say "dear"');
  assert.equal(allowed(talk(), 5), true);
  assert.equal(allowed(talk("Hello, Dear."), 5), false);
  assert.equal(allowed(talk("Hello, dear.", "I am fine."), 5), false);
  assert.equal(allowed(talk("Hello, dear.", "I am fine.", "I like roses."), 5), true);
  assert.equal(allowed(talk(), 2), false);
});
