const DirectChatSettings = require("../models/directChatSettingsModel");
const Message = require("../models/messageModel");
const User = require("../models/userModel");
const { assert } = require("../utils/validation");
const emitDirectChatEvent = require("../utils/emitDirectChatEvent");
const emitChatMessage = require("../utils/emitChatMessage");
const getMessageExpiryAt = require("../utils/messageExpiry");
const { directSettingsQuery, findChat, isObjectId } = require("./messageControllerHelpers");

const emitDisappearingRequestState = (io, userId, peerId, requestBy) => {
  emitDirectChatEvent(
    io,
    userId,
    peerId,
    "chatDisappearingRequestUpdated",
    {
      disappearingRequestBy: requestBy ? String(requestBy) : null,
    },
  );
};

const createDisappearingNotice = async (
  io,
  chat,
  senderId,
  receiverId,
  message,
) => {
  const notice = await Message.create({
    senderId,
    receiverId,
    isSystemMessage: true,
    message,
  });
  await notice.populate("senderId", "fullName");
  await emitChatMessage(io, chat, senderId, notice.toObject());
};


const updateDisappearingMode = async (req, res) => {
  const me = req.user._id;
  const { enabled } = req.body;
  assert(typeof enabled === "boolean", "Invalid disappearing-message setting");
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  assert(
    !chat.group,
    "Disappearing messages are only available in direct chats",
  );

  const query = directSettingsQuery(me, req.params.chatId);
  const previous = await DirectChatSettings.findOne(query)
    .select("disappearingEnabled disappearingRequestBy")
    .lean();
  const io = req.app.get("io");
  const peerId = req.params.chatId;

  if (enabled) {
    if (previous?.disappearingEnabled)
      return res.json({
        disappearingEnabled: true,
        disappearingRequestBy: null,
        requestPending: false,
        changed: false,
      });

    if (previous?.disappearingRequestBy) {
      assert(
        String(previous.disappearingRequestBy) === String(me),
        "A disappearing-message request is already pending",
        409,
      );
      return res.json({
        disappearingEnabled: false,
        disappearingRequestBy: String(me),
        requestPending: true,
        changed: false,
      });
    }

    const updated = await DirectChatSettings.findOneAndUpdate(
      {
        ...query,
        disappearingEnabled: { $ne: true },
        disappearingRequestBy: null,
      },
      {
        $set: { disappearingRequestBy: me },
        $setOnInsert: query,
      },
      { new: true, upsert: !previous, setDefaultsOnInsert: true },
    );
    assert(
      updated &&
        String(updated.disappearingRequestBy) === String(me),
      "A disappearing-message request is already pending",
      409,
    );

    await createDisappearingNotice(
      io,
      chat,
      me,
      peerId,
      `${req.user.fullName || "A participant"} requested to turn on disappearing messages. If accepted, new messages will disappear 2 minutes after being seen.`,
    );
    emitDisappearingRequestState(io, me, peerId, me);
    return res.json({
      disappearingEnabled: false,
      disappearingRequestBy: String(me),
      requestPending: true,
      changed: true,
    });
  }

  if (previous?.disappearingEnabled) {
    const result = await DirectChatSettings.updateOne(
      { ...query, disappearingEnabled: true },
      {
        $set: {
          disappearingEnabled: false,
          disappearingRequestBy: null,
        },
      },
    );
    assert(result.modifiedCount, "Disappearing messages could not be turned off", 409);
    await createDisappearingNotice(
      io,
      chat,
      me,
      peerId,
      `${req.user.fullName || "A participant"} turned off disappearing messages.`,
    );
    emitDirectChatEvent(io, me, peerId, "chatDisappearingUpdated", {
      enabled: false,
    });
    emitDisappearingRequestState(io, me, peerId, null);
    return res.json({
      disappearingEnabled: false,
      disappearingRequestBy: null,
      requestPending: false,
      changed: true,
    });
  }

  if (
    previous?.disappearingRequestBy &&
    String(previous.disappearingRequestBy) === String(me)
  ) {
    const result = await DirectChatSettings.updateOne(
      { ...query, disappearingRequestBy: me },
      { $set: { disappearingRequestBy: null } },
    );
    assert(result.modifiedCount, "Disappearing-message request is no longer pending", 409);
    await createDisappearingNotice(
      io,
      chat,
      me,
      peerId,
      `${req.user.fullName || "A participant"} cancelled the disappearing-message request.`,
    );
    emitDisappearingRequestState(io, me, peerId, null);
    return res.json({
      disappearingEnabled: false,
      disappearingRequestBy: null,
      requestPending: false,
      requestCancelled: true,
      changed: true,
    });
  }

  assert(
    !previous?.disappearingRequestBy,
    "Only the recipient can respond to this disappearing-message request",
    409,
  );
  return res.json({
    disappearingEnabled: false,
    disappearingRequestBy: null,
    requestPending: false,
    changed: false,
  });
};


const respondToDisappearingRequest = async (req, res) => {
  const me = req.user._id;
  const { accept } = req.body;
  assert(typeof accept === "boolean", "Invalid disappearing-message response");
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  assert(
    !chat.group,
    "Disappearing messages are only available in direct chats",
  );

  const peerId = req.params.chatId;
  const query = directSettingsQuery(me, peerId);
  const settings = await DirectChatSettings.findOne(query)
    .select("disappearingEnabled disappearingRequestBy")
    .lean();
  assert(
    settings?.disappearingRequestBy,
    "There is no pending disappearing-message request",
    409,
  );
  assert(
    String(settings.disappearingRequestBy) !== String(me),
    "You cannot respond to your own request",
    403,
  );

  const result = await DirectChatSettings.updateOne(
    {
      ...query,
      disappearingEnabled: { $ne: true },
      disappearingRequestBy: settings.disappearingRequestBy,
    },
    {
      $set: {
        disappearingEnabled: accept,
        disappearingRequestBy: null,
      },
    },
  );
  assert(result.modifiedCount, "Disappearing-message request is no longer pending", 409);

  const io = req.app.get("io");
  const requesterName = req.user.fullName || "A participant";
  await createDisappearingNotice(
    io,
    chat,
    me,
    peerId,
    accept
      ? "Both participants enabled disappearing messages. New messages will disappear 2 minutes after being seen."
      : `${requesterName} declined the request to turn on disappearing messages.`,
  );
  emitDirectChatEvent(io, me, peerId, "chatDisappearingUpdated", {
    enabled: accept,
  });
  emitDisappearingRequestState(io, me, peerId, null);
  res.json({
    disappearingEnabled: accept,
    disappearingRequestBy: null,
    requestPending: false,
    changed: true,
  });
};


const markMessagesSeen = async (req, res) => {
  const me = req.user._id;
  const messageIds = req.body.messageIds;
  assert(
    Array.isArray(messageIds) &&
      messageIds.length > 0 &&
      messageIds.length <= 100 &&
      messageIds.every(isObjectId),
    "Invalid message ids",
  );
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  assert(
    !chat.group,
    "Disappearing messages are only available in direct chats",
  );

  const seenAt = new Date();
  const deleteAt = getMessageExpiryAt(seenAt);
  const unreadQuery = {
    _id: { $in: messageIds },
    ...chat.query,
    receiverId: me,
    seenAt: null,
  };
  const [disappearingResult, regularResult] = await Promise.all([
    Message.updateMany(
      {
        ...unreadQuery,
        autoDeleteOnRead: true,
        deleteAt: null,
      },
      { $set: { seenAt, deleteAt } },
    ),
    Message.updateMany(
      {
        ...unreadQuery,
        autoDeleteOnRead: { $ne: true },
      },
      { $set: { seenAt } },
    ),
  ]);
  const seenMessages = await Message.find({
    _id: { $in: messageIds },
    ...chat.query,
    receiverId: me,
    seenAt: { $ne: null },
  })
    .select("_id deliveredAt seenAt deleteAt")
    .lean();
  const payload = {
    chatId: String(req.params.chatId),
    messages: seenMessages.map((message) => ({
      messageId: String(message._id),
      deliveredAt: message.deliveredAt,
      seenAt: message.seenAt,
      deleteAt: message.deleteAt,
    })),
  };
  if (
    disappearingResult.modifiedCount + regularResult.modifiedCount &&
    seenMessages.length
  )
    emitDirectChatEvent(
      req.app.get("io"),
      me,
      req.params.chatId,
      "messagesSeen",
      { messages: payload.messages },
    );
  res.json(payload);
};


const markMessagesDelivered = async (req, res) => {
  const me = req.user._id;
  const messageIds = req.body.messageIds;
  assert(
    Array.isArray(messageIds) &&
      messageIds.length > 0 &&
      messageIds.length <= 100 &&
      messageIds.every(isObjectId),
    "Invalid message ids",
  );
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  assert(
    !chat.group,
    "Delivery receipts are only available in direct chats",
  );

  const deliveredAt = new Date();
  const messageQuery = {
    _id: { $in: messageIds },
    ...chat.query,
    receiverId: me,
    deletedAt: null,
    deletedFor: { $ne: me },
  };
  const result = await Message.updateMany(
    { ...messageQuery, deliveredAt: null },
    { $set: { deliveredAt } },
  );
  const deliveredMessages = await Message.find({
    ...messageQuery,
    deliveredAt: { $ne: null },
  })
    .select("_id deliveredAt")
    .lean();
  const payload = {
    chatId: String(req.params.chatId),
    messages: deliveredMessages.map((message) => ({
      messageId: String(message._id),
      deliveredAt: message.deliveredAt,
    })),
  };
  if (result.modifiedCount && deliveredMessages.length)
    emitDirectChatEvent(
      req.app.get("io"),
      me,
      req.params.chatId,
      "messagesDelivered",
      { messages: payload.messages },
    );
  res.json(payload);
};


module.exports = { updateDisappearingMode, respondToDisappearingRequest, markMessagesSeen, markMessagesDelivered };
