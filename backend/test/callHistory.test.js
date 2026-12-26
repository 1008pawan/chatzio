const test = require("node:test");
const assert = require("node:assert/strict");
const buildCallHistory = require("../src/utils/buildCallHistory");

const callFixture = (overrides = {}) => ({
  callId: "call-1",
  chatId: "chat-1",
  callerId: "caller",
  isGroup: false,
  mode: "video",
  startedAt: new Date("2026-12-26T10:00:00.000Z"),
  connectedAt: null,
  members: new Map([
    ["caller", {}],
    ["callee", {}],
  ]),
  joined: new Set(["caller"]),
  declined: new Set(),
  ...overrides,
});

test("direct call history records missed and declined outcomes per user", () => {
  const entries = buildCallHistory(
    callFixture({ declined: new Set(["callee"]) }),
    new Date("2026-12-26T10:00:20.000Z"),
  );

  assert.equal(entries[0].direction, "outgoing");
  assert.equal(entries[0].status, "missed");
  assert.equal(entries[0].peerId, "callee");
  assert.equal(entries[1].direction, "incoming");
  assert.equal(entries[1].status, "declined");
  assert.equal(entries[1].peerId, "caller");
  assert.equal(entries[1].durationSeconds, 0);
});

test("group call history records participants and connected duration", () => {
  const call = callFixture({
    isGroup: true,
    members: new Map([
      ["caller", {}],
      ["joined", {}],
      ["missed", {}],
    ]),
    joined: new Set(["caller", "joined"]),
    connectedAt: new Date("2026-12-26T10:00:10.000Z"),
  });
  const entries = buildCallHistory(
    call,
    new Date("2026-12-26T10:01:15.000Z"),
  );

  assert.equal(entries[0].status, "completed");
  assert.equal(entries[1].status, "completed");
  assert.equal(entries[2].status, "missed");
  assert.equal(entries[2].groupId, "chat-1");
  assert.equal(entries[2].peerId, undefined);
  assert.equal(entries[0].durationSeconds, 65);
});
