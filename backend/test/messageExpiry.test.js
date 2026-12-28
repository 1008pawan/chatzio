const test = require("node:test");
const assert = require("node:assert/strict");
const getMessageExpiryAt = require("../src/utils/messageExpiry");

test("disappearing messages expire exactly two minutes after being seen", () => {
  const seenAt = new Date("2026-12-28T06:30:00.000Z");

  assert.equal(
    getMessageExpiryAt(seenAt).getTime() - seenAt.getTime(),
    120_000,
  );
});
