const test = require("node:test");
const assert = require("node:assert/strict");
const emitDirectChatEvent = require("../src/utils/emitDirectChatEvent");

test("direct-chat events use the other participant as each user's chat id", () => {
  const emitted = [];
  const io = {
    to(userId) {
      return {
        emit(event, payload) {
          emitted.push({ userId, event, payload });
        },
      };
    },
  };

  emitDirectChatEvent(io, "sender", "receiver", "messageExpired", {
    messageId: "message",
  });

  assert.deepEqual(emitted, [
    {
      userId: "sender",
      event: "messageExpired",
      payload: { messageId: "message", chatId: "receiver" },
    },
    {
      userId: "receiver",
      event: "messageExpired",
      payload: { messageId: "message", chatId: "sender" },
    },
  ]);
});
