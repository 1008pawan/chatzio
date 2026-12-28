const test = require("node:test");
const assert = require("node:assert/strict");
const nextReaction = require("../src/utils/nextReaction");

test("reaction selection adds, changes, or removes the user's reaction", () => {
  assert.equal(nextReaction(null, "👍"), "👍");
  assert.equal(nextReaction({ emoji: "👍" }, "❤️"), "❤️");
  assert.equal(nextReaction({ emoji: "👍" }, "👍"), null);
  assert.equal(nextReaction(null, null), null);
});
