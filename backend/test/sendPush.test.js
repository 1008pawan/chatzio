const test = require("node:test");
const assert = require("node:assert/strict");
const sendPush = require("../src/utils/sendPush");

test("does not call Expo when the receiver has no push token", async (t) => {
  let requests = 0;
  t.mock.method(globalThis, "fetch", async () => {
    requests += 1;
  });

  await sendPush({ pushToken: null }, { fullName: "Sender" });

  assert.equal(requests, 0);
});

test("sends a message notification through Expo", async (t) => {
  let request;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    request = { url, options };
    return {
      ok: true,
      status: 200,
      json: async () => ({ data: { status: "ok" } }),
    };
  });

  await sendPush(
    { pushToken: "ExponentPushToken[test]" },
    { fullName: "Sender" },
  );

  assert.equal(request.url, "https://exp.host/--/api/v2/push/send");
  assert.deepEqual(JSON.parse(request.options.body), {
    to: "ExponentPushToken[test]",
    title: "Sender",
    body: "New message",
    channelId: "messages",
    priority: "high",
    sound: "default",
  });
});

test("logs Expo ticket failures without throwing", async (t) => {
  const errors = [];
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      data: { status: "error", message: "DeviceNotRegistered" },
    }),
  }));
  t.mock.method(console, "error", (...args) => errors.push(args));

  await assert.doesNotReject(() =>
    sendPush({ pushToken: "ExponentPushToken[test]" }, { name: "Sender" }),
  );
  assert.equal(errors[0][0], "Push notification failed:");
  assert.match(errors[0][1], /DeviceNotRegistered/);
});
