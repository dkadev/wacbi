const test = require("node:test");
const assert = require("node:assert/strict");
const { messageWindowBounds } = require("../lib/message-window");

test("newest window when before is omitted", () => {
    assert.deepEqual(messageWindowBounds(250, undefined, undefined), {
        position: 150,
        count: 100,
        hasMore: true,
    });
});

test("single window covers the whole history and has no older messages", () => {
    assert.deepEqual(messageWindowBounds(80, undefined, undefined), {
        position: 0,
        count: 80,
        hasMore: false,
    });
});

test("empty chat yields an empty window", () => {
    assert.deepEqual(messageWindowBounds(0, undefined, undefined), {
        position: 0,
        count: 0,
        hasMore: false,
    });
});

test("window ending at before excludes the message at before", () => {
    assert.deepEqual(messageWindowBounds(250, 120, undefined), {
        position: 20,
        count: 100,
        hasMore: true,
    });
});

test("before near the start returns the first messages", () => {
    assert.deepEqual(messageWindowBounds(250, 50, undefined), {
        position: 0,
        count: 50,
        hasMore: false,
    });
});

test("before past the end is clamped to the total", () => {
    assert.deepEqual(messageWindowBounds(120, 999, undefined), {
        position: 20,
        count: 100,
        hasMore: true,
    });
});

test("negative before yields an empty window", () => {
    assert.deepEqual(messageWindowBounds(120, -5, undefined), {
        position: 0,
        count: 0,
        hasMore: false,
    });
});

test("custom limit is honored and capped", () => {
    assert.deepEqual(messageWindowBounds(1000, 500, 10), {
        position: 490,
        count: 10,
        hasMore: true,
    });
    assert.equal(messageWindowBounds(1000, 500, 9999).count, 200);
    assert.equal(messageWindowBounds(1000, 500, 0).count, 1);
    assert.equal(messageWindowBounds(1000, 500, -3).count, 1);
});

test("numeric strings are coerced, invalid values fall back to defaults", () => {
    assert.deepEqual(messageWindowBounds("250", "120", "50"), {
        position: 70,
        count: 50,
        hasMore: true,
    });
    assert.deepEqual(messageWindowBounds(NaN, NaN, NaN), {
        position: 0,
        count: 0,
        hasMore: false,
    });
    assert.deepEqual(messageWindowBounds(250, "abc", "abc"), {
        position: 150,
        count: 100,
        hasMore: true,
    });
});

test("negative totals are treated as empty", () => {
    assert.deepEqual(messageWindowBounds(-10, undefined, undefined), {
        position: 0,
        count: 0,
        hasMore: false,
    });
});
