const test = require("node:test");
const assert = require("node:assert/strict");
const { escapeRegexLiteral } = require("../controllers");

const matches = (content, query) =>
    new RegExp(escapeRegexLiteral(query), "i").test(content);

test("c++ matches literally and not as a quantifier", () => {
    assert.equal(matches("Learning c++ today", "c++"), true);
    assert.equal(matches("Learning C++ today", "c++"), true);
    assert.equal(matches("cccc", "c++"), false);
    assert.equal(matches("cac", "c++"), false);
});

test("(1) matches literally and not as a group", () => {
    assert.equal(matches("step (1) done", "(1)"), true);
    assert.equal(matches("step 1 done", "(1)"), false);
    assert.equal(matches("see item 1", "(1)"), false);
});

test("matching is case-insensitive", () => {
    assert.equal(matches("HeLLo there", "hello"), true);
    assert.equal(matches("HELLO WORLD", "world"), true);
    assert.equal(matches("goodbye", "hello"), false);
});

test("multibyte content matches by code point", () => {
    assert.equal(matches("Un café con ñoña", "café"), true);
    assert.equal(matches("Un cafe con nona", "café"), false);
    assert.equal(matches("número ñandú", "ñandú"), true);
    assert.equal(matches("room ☕ break", "☕"), true);
});

test("markdown-style literals survive escaping", () => {
    assert.equal(matches("use **bold** text", "**bold**"), true);
    assert.equal(matches("array[0] access", "array[0]"), true);
    assert.equal(matches("a.b", "a.b"), true);
    assert.equal(matches("axb", "a.b"), false);
});

test("empty pattern is a valid literal", () => {
    assert.equal(matches("anything", ""), true);
});
