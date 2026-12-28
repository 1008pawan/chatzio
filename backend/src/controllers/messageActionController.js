const DirectChatSettings = require("../models/directChatSettingsModel");
const Message = require("../models/messageModel");
const User = require("../models/userModel");
const { assert, fail } = require("../utils/validation");
const assertChatNotBlocked = require("../utils/assertChatNotBlocked");
const nextReaction = require("../utils/nextReaction");
const emitChatMessage = require("../utils/emitChatMessage");
const sendPush = require("../utils/sendPush");
const { directSettingsQuery, findChat, isObjectId } = require("./messageControllerHelpers");

const getMessages = async (req, res) => {
  const chat = await findChat(req.params.chatId, req.user._id);
  assert(chat, "Chat not found", 404);
  const messages = await Message.find({
    $and: [chat.query, { deletedFor: { $ne: req.user._id } }],
  })
    .sort({ createdAt: 1 })
    .populate("senderId", "fullName")
    .populate({
      path: "replyTo",
      select: "message mediaType mediaName deletedAt deletedFor senderId",
      populate: { path: "senderId", select: "fullName" },
    });
  const safeMessages = messages.map((message) => {
    const item = message.toObject();
    const me = String(req.user._id);
    item.isPinned = (item.pinnedBy || []).some(
      (userId) => String(userId) === me,
    );
    item.isStarred = (item.starredBy || []).some(
      (userId) => String(userId) === me,
    );
    item.reactions = (item.reactions || []).map((reaction) => ({
      userId: String(reaction.userId),
      emoji: reaction.emoji,
    }));
    if (
      item.replyTo?.deletedAt ||
      item.replyTo?.deletedFor?.some((userId) => String(userId) === me)
    ) {
      item.replyTo = {
        _id: item.replyTo._id,
        senderId: item.replyTo.senderId,
        deletedAt: true,
      };
    } else if (item.replyTo) {
      delete item.replyTo.deletedFor;
    }
    if (item.deletedAt) {
      item.message = "";
      item.mediaUrl = "";
      item.mediaName = "";
      item.mediaType = "text";
      delete item.deletedBy;
    } else if (item.viewOnce) {
      const viewedBy = (item.viewedBy || []).map(String);
      const senderId = String(item.senderId?._id || item.senderId);
      item.viewOnceOpened =
        senderId === String(req.user._id)
          ? viewedBy.some((viewerId) => viewerId !== senderId)
          : viewedBy.includes(String(req.user._id));
      item.mediaUrl = "";
    }
    delete item.viewedBy;
    delete item.deletedFor;
    delete item.pinnedBy;
    delete item.starredBy;
    return item;
  });
  res.json({ isGroup: !!chat.group, messages: safeMessages });
};


const sendMessage = async (req, res) => {
  const me = req.user._id;
  const text =
    typeof req.body.message === "string" ? req.body.message.trim() : "";
  const mediaUrl =
    typeof req.body.mediaUrl === "string" ? req.body.mediaUrl : "";
  const mediaType = req.body.mediaType || "text";
  const mediaName =
    typeof req.body.mediaName === "string"
      ? req.body.mediaName.trim().slice(0, 255)
      : "";
  const viewOnce = req.body.viewOnce === true;
  const isForwarded = req.body.isForwarded === true;
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  if (!chat.group) await assertChatNotBlocked(me, req.params.chatId);
  const directSettings = chat.group
    ? null
    : await DirectChatSettings.findOne(
        directSettingsQuery(me, req.params.chatId),
      )
        .select("disappearingEnabled")
        .lean();
  assert(text.length <= 2000 && (text || mediaUrl), "Invalid message");
  assert(
    ["text", "image", "video", "audio", "file"].includes(mediaType),
    "Invalid attachment type",
  );
  assert(!mediaUrl || mediaType !== "text", "Attachment type is required");
  assert(mediaUrl || mediaType === "text", "Attachment URL is required");
  assert(
    !viewOnce || (mediaUrl && ["image", "video"].includes(mediaType)),
    "View once is only available for photos and videos",
  );
  let replyTo;
  if (req.body.replyTo !== undefined && req.body.replyTo !== null) {
    assert(isObjectId(req.body.replyTo), "Invalid reply message");
    replyTo = await Message.findOne({
      _id: req.body.replyTo,
      ...chat.query,
      deletedAt: null,
      deletedFor: { $ne: me },
    }).select("_id");
    assert(replyTo, "Reply message is unavailable");
  }
  const doc = await Message.create({
    senderId: me,
    message: text,
    mediaUrl,
    mediaType,
    mediaName,
    autoDeleteOnRead: !!directSettings?.disappearingEnabled,
    viewOnce,
    isForwarded,
    ...(replyTo ? { replyTo: replyTo._id } : {}),
    ...(chat.group
      ? { groupId: chat.group._id }
      : { receiverId: req.params.chatId }),
  });
  await doc.populate("senderId", "fullName");
  await doc.populate({
    path: "replyTo",
    select: "message mediaType mediaName deletedAt senderId",
    populate: { path: "senderId", select: "fullName" },
  });
  const payload = doc.toObject();
  if (viewOnce) {
    payload.mediaUrl = "";
    payload.viewOnceOpened = false;
  }
  delete payload.viewedBy;
  delete payload.deletedFor;
  delete payload.pinnedBy;
  delete payload.starredBy;
  payload.isPinned = false;
  payload.isStarred = false;
  await emitChatMessage(req.app.get("io"), chat, me, payload);
  if (!chat.group) {
    void User.findById(req.params.chatId)
      .select("+pushToken")
      .lean()
      .then((receiver) => {
        if (receiver?.pushToken)
          void sendPush(receiver, {
            fullName:
              payload.senderId?.fullName || req.user.fullName || "Chatzio",
          });
      })
      .catch((error) =>
        console.error("Could not load push notification recipient:", error),
      );
  }
  res.status(201).json(payload);
};


const clearChatHistory = async (req, res) => {
  const me = req.user._id;
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);
  const result = await Message.updateMany(
    {
      $and: [chat.query, { deletedFor: { $ne: me } }],
    },
    { $addToSet: { deletedFor: me } },
  );
  await User.updateOne(
    { _id: me },
    { $pull: { unreadChats: req.params.chatId } },
  );
  req.app
    .get("io")
    .to(String(me))
    .emit("chatHistoryCleared", {
      chatId: String(req.params.chatId),
    });
  res.json({ clearedCount: result.modifiedCount });
};


const updateReaction = async (req, res) => {
  const { chatId, messageId } = req.params;
  const me = req.user._id;
  const { emoji } = req.body;
  assert(
    isObjectId(messageId) &&
      (emoji === null ||
        (typeof emoji === "string" && !!emoji.trim() && emoji.length <= 16)),
    "Invalid reaction",
  );

  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);
  const messageQuery = {
    _id: messageId,
    ...chat.query,
    deletedAt: null,
    deletedFor: { $ne: me },
  };
  const message = await Message.findOne(messageQuery);
  assert(message, "Message not found", 404);

  const existing = (message.reactions || []).find(
    (reaction) => String(reaction.userId) === String(me),
  );
  const nextEmoji = nextReaction(existing, emoji);
  let changed = false;
  if (nextEmoji === null && existing) {
    const result = await Message.updateOne(
      {
        ...messageQuery,
        reactions: {
          $elemMatch: { userId: me, emoji: existing.emoji },
        },
      },
      { $pull: { reactions: { userId: me } } },
    );
    changed = result.modifiedCount > 0;
  } else if (typeof nextEmoji === "string" && existing) {
    const result = await Message.updateOne(
      {
        ...messageQuery,
        reactions: {
          $elemMatch: { userId: me, emoji: existing.emoji },
        },
      },
      { $set: { "reactions.$.emoji": nextEmoji } },
    );
    changed = result.modifiedCount > 0;
  } else if (typeof nextEmoji === "string") {
    const result = await Message.updateOne(
      {
        ...messageQuery,
        reactions: { $not: { $elemMatch: { userId: me } } },
      },
      { $push: { reactions: { userId: me, emoji: nextEmoji } } },
    );
    changed = result.modifiedCount > 0;
  }
  const updatedMessage = await Message.findOne(messageQuery);
  assert(updatedMessage, "Message not found", 404);

  const reactions = updatedMessage.reactions.map((reaction) => ({
    userId: String(reaction.userId),
    emoji: reaction.emoji,
  }));
  if (changed)
    req.app
      .get("io")
      .to(chat.members)
      .emit("messageReactionsUpdated", {
        chatId: String(chatId),
        messageId: String(updatedMessage._id),
        reactions,
      });
  res.json({ messageId: String(updatedMessage._id), reactions });
};


const updateMessageFlag = async (req, res) => {
  const { chatId, messageId } = req.params;
  const me = req.user._id;
  const { flag, enabled } = req.body;
  assert(
    isObjectId(messageId) &&
      ["pin", "star"].includes(flag) &&
      typeof enabled === "boolean",
    "Invalid message flag",
  );

  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);
  const query = {
    _id: messageId,
    ...chat.query,
    deletedAt: null,
    deletedFor: { $ne: me },
  };
  const field = flag === "pin" ? "pinnedBy" : "starredBy";
  const update = enabled
    ? { $addToSet: { [field]: me } }
    : { $pull: { [field]: me } };
  const result = await Message.updateOne(query, update);
  assert(result.matchedCount, "Message not found", 404);

  req.app
    .get("io")
    .to(String(me))
    .emit("messageFlagUpdated", {
      chatId: String(chatId),
      messageId,
      userId: String(me),
      flag,
      enabled,
    });
  res.json({ messageId, flag, enabled });
};


const openViewOnce = async (req, res) => {
  const { chatId, messageId } = req.params;
  const me = req.user._id;
  assert(isObjectId(messageId), "Invalid message id");

  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);

  const message = await Message.findOneAndUpdate(
    {
      _id: messageId,
      ...chat.query,
      viewOnce: true,
      deletedAt: null,
      deletedFor: { $ne: me },
      senderId: { $ne: me },
      viewedBy: { $ne: me },
    },
    { $addToSet: { viewedBy: me } },
    { new: true },
  ).select("mediaUrl mediaType senderId");

  if (!message) {
    const existing = await Message.findOne({
      _id: messageId,
      ...chat.query,
    }).select("viewOnce mediaType senderId viewedBy deletedAt deletedFor");
    assert(existing, "Message not found", 404);
    assert(
      !(existing.deletedFor || []).some(
        (userId) => String(userId) === String(me),
      ),
      "Message not found",
      404,
    );
    assert(!existing.deletedAt, "This message was deleted", 410);
    assert(
      existing.viewOnce && ["image", "video"].includes(existing.mediaType),
      "This message is not a view-once photo or video",
    );
    assert(
      String(existing.senderId) !== String(me),
      "You cannot open your own view-once media",
      403,
    );
    assert(
      !(existing.viewedBy || []).some(
        (viewerId) => String(viewerId) === String(me),
      ),
      "This media has already been opened",
      410,
    );
    fail("This media could not be opened", 409);
  }

  req.app
    .get("io")
    .to(String(message.senderId))
    .emit("viewOnceOpened", {
      chatId: String(chatId),
      messageId: String(message._id),
    });
  res
    .set("Cache-Control", "private, no-store")
    .json({ mediaUrl: message.mediaUrl, mediaType: message.mediaType });
};


const deleteMessage = async (req, res) => {
  const { chatId, messageId } = req.params;
  const me = req.user._id;
  const { scope } = req.body;
  assert(
    isObjectId(messageId) && ["me", "everyone"].includes(scope),
    "Invalid message or delete scope",
  );

  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);

  const query = { _id: messageId, ...chat.query };
  const message = await Message.findOne(query).select("senderId deletedAt");
  assert(message, "Message not found", 404);

  const messageIdString = String(message._id);
  if (scope === "everyone") {
    assert(
      String(message.senderId) === String(me),
      "Only the sender can delete for everyone",
      403,
    );

    if (!message.deletedAt) {
      message.deletedAt = new Date();
      message.deletedBy = me;
      await message.save();
    }
    req.app
      .get("io")
      .to(chat.members)
      .emit("messageDeleted", {
        chatId: String(chatId),
        messageId: messageIdString,
        scope,
      });
  } else {
    await Message.updateOne(query, { $addToSet: { deletedFor: me } });
    req.app
      .get("io")
      .to(String(me))
      .emit("messageDeleted", {
        chatId: String(chatId),
        messageId: messageIdString,
        scope,
        userId: String(me),
      });
  }

  res.json({ messageId: messageIdString, scope });
};


module.exports = { getMessages, sendMessage, clearChatHistory, updateReaction, updateMessageFlag, openViewOnce, deleteMessage };
