const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const mongoose = require("mongoose");
const databasePath = require.resolve("../src/config/database");
const databaseModule = new Module(databasePath, module);
databaseModule.filename = databasePath;
databaseModule.loaded = true;
databaseModule.exports = mongoose;
require.cache[databasePath] = databaseModule;

const Group = require("../src/models/groupModel");
const DirectChatSettings = require("../src/models/directChatSettingsModel");
const Message = require("../src/models/messageModel");
const User = require("../src/models/userModel");
const messageController = require("../src/controllers/messageController");

const requesterId = "64b000000000000000000001";
const recipientId = "64b000000000000000000002";

const installChatMocks = (t, { settings }) => {
  const emitted = [];
  const notices = [];
  const io = {
    to(userIds) {
      return {
        emit(event, payload) {
          emitted.push({ userIds, event, payload });
        },
      };
    },
  };
  const notice = (document) => {
    const saved = {
      ...document,
      _id: "64b000000000000000000099",
      async populate() {
        return this;
      },
      toObject() {
        return {
          _id: this._id,
          ...document,
        };
      },
    };
    notices.push(document);
    return saved;
  };

  t.mock.method(Group, "findById", async () => null);
  t.mock.method(User, "exists", async () => ({ _id: recipientId }));
  t.mock.method(User, "find", () => ({
    select: () => ({
      lean: async () => [
        { _id: requesterId, lockedChats: [] },
        { _id: recipientId, lockedChats: [] },
      ],
    }),
  }));
  t.mock.method(Message, "create", async (document) => notice(document));
  t.mock.method(DirectChatSettings, "findOne", () => ({
    select: () => ({ lean: async () => settings }),
  }));

  return { emitted, io, notices };
};

const makeRequest = ({ userId, chatId, io, body }) => ({
  user: {
    _id: userId,
    fullName: userId === requesterId ? "Requester" : "Recipient",
  },
  params: { chatId },
  body,
  app: { get: () => io },
});

const makeResponse = () => ({
  json(body) {
    this.body = body;
    return this;
  },
});

test("requesting disappearing messages keeps them off until the peer accepts", async (t) => {
  const context = installChatMocks(t, { settings: null });
  let update;
  t.mock.method(
    DirectChatSettings,
    "findOneAndUpdate",
    async (_filter, updateDoc) => {
      update = updateDoc;
      return { disappearingRequestBy: requesterId };
    },
  );

  const response = makeResponse();
  await messageController.updateDisappearingMode(
    makeRequest({
      userId: requesterId,
      chatId: recipientId,
      io: context.io,
      body: { enabled: true },
    }),
    response,
  );

  assert.equal(response.body.disappearingEnabled, false);
  assert.equal(response.body.requestPending, true);
  assert.equal(response.body.disappearingRequestBy, requesterId);
  assert.equal(update.$set.disappearingRequestBy, requesterId);
  assert.equal(update.$set.disappearingEnabled, undefined);
  assert.match(context.notices[0].message, /requested to turn on/);
  assert.ok(
    context.emitted.some(
      ({ event, payload }) =>
        event === "chatDisappearingRequestUpdated" &&
        payload.disappearingRequestBy === requesterId,
    ),
  );
});

test("only the recipient's decision changes disappearing-message status", async (t) => {
  for (const accept of [true, false]) {
    await t.test(accept ? "accept" : "decline", async (t) => {
      const context = installChatMocks(t, {
        settings: {
          disappearingEnabled: false,
          disappearingRequestBy: requesterId,
        },
      });
      let update;
      t.mock.method(DirectChatSettings, "updateOne", async (_filter, doc) => {
        update = doc;
        return { modifiedCount: 1 };
      });

      const response = makeResponse();
      await messageController.respondToDisappearingRequest(
        makeRequest({
          userId: recipientId,
          chatId: requesterId,
          io: context.io,
          body: { accept },
        }),
        response,
      );

      assert.equal(response.body.disappearingEnabled, accept);
      assert.equal(response.body.requestPending, false);
      assert.equal(update.$set.disappearingEnabled, accept);
      assert.equal(update.$set.disappearingRequestBy, null);
      assert.ok(
        context.emitted.some(
          ({ event, payload }) =>
            event === "chatDisappearingUpdated" &&
            payload.enabled === accept,
        ),
      );
    });
  }
});

test("reading direct messages records read time and preserves disappearing expiry", async (t) => {
  const context = installChatMocks(t, { settings: null });
  const messageIds = [
    "64b000000000000000000003",
    "64b000000000000000000004",
  ];
  const seenAt = new Date();
  const seenMessages = messageIds.map((messageId, index) => ({
    _id: messageId,
    seenAt,
    deleteAt: index === 0 ? new Date(seenAt.getTime() + 120000) : null,
  }));
  const updates = [];
  t.mock.method(Message, "updateMany", async (filter, update) => {
    updates.push({ filter, update });
    return { modifiedCount: 1 };
  });
  t.mock.method(Message, "find", () => ({
    select: () => ({ lean: async () => seenMessages }),
  }));

  const response = makeResponse();
  await messageController.markMessagesSeen(
    makeRequest({
      userId: recipientId,
      chatId: requesterId,
      io: context.io,
      body: { messageIds },
    }),
    response,
  );

  assert.equal(updates.length, 2);
  assert.ok(
    updates.some(
      ({ filter, update }) =>
        filter.autoDeleteOnRead === true &&
        update.$set.seenAt instanceof Date &&
        update.$set.deleteAt instanceof Date,
    ),
  );
  assert.ok(
    updates.some(
      ({ filter, update }) =>
        filter.autoDeleteOnRead.$ne === true &&
        update.$set.seenAt instanceof Date &&
        update.$set.deleteAt === undefined,
    ),
  );
  assert.equal(response.body.messages.length, messageIds.length);
  assert.ok(
    context.emitted.some(
      ({ event, payload }) =>
        event === "messagesSeen" && payload.messages.length === messageIds.length,
    ),
  );
});

test("delivery receipts update only messages received by the current user", async (t) => {
  const context = installChatMocks(t, { settings: null });
  const messageIds = ["64b000000000000000000005"];
  const deliveredAt = new Date();
  let updateFilter;
  t.mock.method(Message, "updateMany", async (filter) => {
    updateFilter = filter;
    return { modifiedCount: 1 };
  });
  t.mock.method(Message, "find", () => ({
    select: () => ({
      lean: async () => [{ _id: messageIds[0], deliveredAt }],
    }),
  }));

  const response = makeResponse();
  await messageController.markMessagesDelivered(
    makeRequest({
      userId: recipientId,
      chatId: requesterId,
      io: context.io,
      body: { messageIds },
    }),
    response,
  );

  assert.equal(String(updateFilter.receiverId), recipientId);
  assert.equal(updateFilter.deliveredAt, null);
  assert.equal(response.body.messages[0].deliveredAt, deliveredAt);
  assert.ok(
    context.emitted.some(
      ({ event, payload }) =>
        event === "messagesDelivered" &&
        payload.messages[0].messageId === messageIds[0],
    ),
  );
});
