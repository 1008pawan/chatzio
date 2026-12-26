const test = require("node:test");
const assert = require("node:assert/strict");
const { hash, verify } = require("../src/middleware/auth");

test("password hashes are salted and do not contain the plaintext password", () => {
  const password = "ChatzioPass123!";
  const firstHash = hash(password);
  const secondHash = hash(password);

  assert.match(firstHash, /^scrypt:[\da-f]{32}:[\da-f]{128}$/);
  assert.notEqual(firstHash, password);
  assert.notEqual(firstHash, secondHash);
});

test("password verification accepts the correct password and rejects an incorrect one", () => {
  const passwordHash = hash("ChatzioPass123!");

  assert.equal(verify("ChatzioPass123!", passwordHash), true);
  assert.equal(verify("WrongPassword123!", passwordHash), false);
});
