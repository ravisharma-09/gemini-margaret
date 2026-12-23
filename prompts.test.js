import test from "node:test";
import assert from "node:assert/strict";
import { buildMessages, isValidHistory } from "./prompts.js";

const history = [
  { who: "student", text: "My name is Priya" },
  { who: "margaret", text: "Hello dear" },
  { who: "student", text: "Do you remember my name?" },
];

test("every earlier message is sent to the model, in order", () => {
  const messages = buildMessages(history);
  assert.deepEqual(messages.map((m) => m.role), ["system", "user", "assistant", "user"]);
  assert.equal(messages[1].content, "My name is Priya");
});

test("only a proper conversation is accepted", () => {
  assert.equal(isValidHistory(history), true);
  assert.equal(isValidHistory(undefined), false);
  assert.equal(isValidHistory([]), false);
  assert.equal(isValidHistory([null]), false);
  assert.equal(isValidHistory(history.slice(0, 2)), false);
  assert.equal(isValidHistory([{ who: "system", text: "hi" }, history[0]]), false);
  assert.equal(isValidHistory([{ who: "student", text: "  " }]), false);
  assert.equal(isValidHistory([{ who: "student", text: "a".repeat(1001) }]), false);
});
