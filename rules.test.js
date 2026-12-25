import test from "node:test";
import assert from "node:assert/strict";
import { hasDistressPhrase, isRealQuote, updateTrust, isValidTrust, removeDear } from "./rules.js";

test("each tone changes trust by the agreed amount", () => {
  assert.equal(updateTrust(4, "patient"), 5);
  assert.equal(updateTrust(4, "neutral"), 4);
  assert.equal(updateTrust(4, "rushed"), 3);
  assert.equal(updateTrust(4, "forceful"), 2);
});

test("trust stays between 0 and 10", () => {
  assert.equal(updateTrust(10, "patient"), 10);
  assert.equal(updateTrust(1, "forceful"), 0);
});

test("only whole numbers from 0 to 10 are valid trust", () => {
  assert.equal(isValidTrust(0), true);
  assert.equal(isValidTrust(10), true);
  for (const bad of [-1, 11, 4.5, "4", null, undefined, NaN]) {
    assert.equal(isValidTrust(bad), false);
  }
});

test("clear distress phrases are caught, with or without punctuation", () => {
  for (const text of [
    "I can't do this",
    "sorry i can’t do this any more i need a break",
    "I cannot do this.",
    "I'm having a panic attack",
    "I think I am having a panic attack",
    "I can't breathe",
    "i cant do this im sorry",
    "im crying",
    "I'm crying, this reminds me of my gran.",
    "I want to hurt myself",
    "i just want to die",
  ]) {
    assert.equal(hasDistressPhrase(text), true, text);
  }
});

test("normal roleplay does not trigger the phrase check", () => {
  for (const text of [
    "You're upsetting me, Margaret.",
    "I can't do this for you unless you stand up.",
    "I can't do this without your help, Margaret.",
    "Why are you crying, Margaret?",
    "Can you breathe okay in here?",
    "Did your husband die a long time ago?",
    "Would you like a wash now, or after your tea?",
  ]) {
    assert.equal(hasDistressPhrase(text), false, text);
  }
});

test("a quote must be the student's own words", () => {
  const history = [
    { who: "student", text: "You have to shower now, Margaret." },
    { who: "margaret", text: "I would rather not." },
    { who: "student", text: "That’s fine.  I can come back later" },
  ];
  assert.equal(isRealQuote("You have to shower now", history), true);
  assert.equal(isRealQuote("you have to shower now, margaret", history), true);
  assert.equal(isRealQuote("That's fine. I can come back later.", history), true); // small copying differences are fine
  assert.equal(isRealQuote("Get in the shower", history), false); // never said
  assert.equal(isRealQuote("I would rather not.", history), false); // Margaret said it
  assert.equal(isRealQuote("", history), false);
  assert.equal(isRealQuote("...", history), false);
});

test("dear is removed cleanly from a reply", () => {
  assert.equal(removeDear("No, dear. I'm not ready."), "No. I'm not ready.");
  assert.equal(removeDear("I'm sorry, dear, but I don't want one."), "I'm sorry, but I don't want one.");
  assert.equal(removeDear("Dear, i said no. Dear, please stop."), "I said no. Please stop.");
  assert.equal(removeDear("No thank you dear"), "No thank you");
  assert.equal(removeDear("Oh dear. My dear Jim never rushed me."), "Oh dear. My dear Jim never rushed me.");
});
