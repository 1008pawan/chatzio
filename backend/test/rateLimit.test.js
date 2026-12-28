const test = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const http = require("node:http");
const { authRateLimit } = require("../src/middleware/rateLimit");

test("authentication rate limit responds with 429 after ten requests", async (t) => {
  const app = express();
  app.post("/authenticate", authRateLimit, (_req, res) => res.sendStatus(200));
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/authenticate`;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await fetch(url, { method: "POST" });
    assert.equal(response.status, 200);
  }

  const response = await fetch(url, { method: "POST" });
  assert.equal(response.status, 429);
  assert.deepEqual(await response.json(), {
    message: "Too many requests. Please try again later.",
  });
});
