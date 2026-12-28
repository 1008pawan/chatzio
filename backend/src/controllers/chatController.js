const mongoose = require("mongoose");
const { verify } = require("../middleware/auth");
const { createUnlockToken } = require("../middleware/chatLock");
const Message = require("../models/messageModel");
const Group = require("../models/groupModel");
const User = require("../models/userModel");
const DirectChatSettings = require("../models/directChatSettingsModel");
const { assert } = require("../utils/validation");
const { memberOf, summarizeLastMessage, findChat, isObjectId } = require("./messageControllerHelpers");

const getChats = async (req, res) => {
  const me = req.user._id;
  const [users, currentUser, directSettings, groups] = await Promise.all([
    User.find({ _id: { $ne: me } })
      .select(
        "fullName profilePhoto statusMessage isOnline lastSeen blockedUsers",
      )
      .lean(),
    User.findById(me)
      .select(
        "blockedUsers archivedChats pinnedChats favoriteChats mutedChats unreadChats lockedChats chatLists +chatLockPinHash",
      )
      .lean(),
    DirectChatSettings.find({
      $or: [{ participantA: me }, { participantB: me }],
    })
      .select(
        "participantA participantB disappearingEnabled disappearingRequestBy",
      )
      .lean(),
    Group.find(memberOf(me))
      .populate("members", "fullName username profilePhoto")
      .populate("createdBy", "fullName username profilePhoto")
      .lean(),
  ]);
  const meId = currentUser?._id || new mongoose.Types.ObjectId(me);
  const blockedByMe = new Set(
    (currentUser?.blockedUsers || []).map((userId) => String(userId)),
  );
  const archivedChatIds = new Set(
    (currentUser?.archivedChats || []).map((chatId) => String(chatId)),
  );
  const pinnedChatIds = new Set(
    (currentUser?.pinnedChats || []).map((chatId) => String(chatId)),
  );
  const favoriteChatIds = new Set(
    (currentUser?.favoriteChats || []).map((chatId) => String(chatId)),
  );
  const mutedChatIds = new Set(
    (currentUser?.mutedChats || []).map((chatId) => String(chatId)),
  );
  const unreadChatIds = new Set(
    (currentUser?.unreadChats || []).map((chatId) => String(chatId)),
  );
  const lockedChatIds = new Set(
    (currentUser?.lockedChats || []).map((chatId) => String(chatId)),
  );
  const listNamesByChatId = new Map();
  for (const list of currentUser?.chatLists || []) {
    for (const chatId of list.chatIds || []) {
      const key = String(chatId);
      const names = listNamesByChatId.get(key) || [];
      names.push(list.name);
      listNamesByChatId.set(key, names);
    }
  }
  const disappearingByPeer = new Map(
    directSettings.map((settings) => [
      String(
        String(settings.participantA) === String(me)
          ? settings.participantB
          : settings.participantA,
      ),
      settings.disappearingEnabled,
    ]),
  );
  const disappearingRequestByPeer = new Map(
    directSettings.map((settings) => [
      String(
        String(settings.participantA) === String(me)
          ? settings.participantB
          : settings.participantA,
      ),
      settings.disappearingRequestBy
        ? String(settings.disappearingRequestBy)
        : null,
    ]),
  );

  const messageSummaryFields = {
    _id: "$_id",
    message: "$message",
    mediaType: "$mediaType",
    mediaName: "$mediaName",
    viewOnce: "$viewOnce",
    deletedAt: "$deletedAt",
    createdAt: "$createdAt",
  };
  const groupIds = groups.map((group) => group._id);
  const [directLatest, groupLatest] = await Promise.all([
    Message.aggregate([
      {
        $match: {
          groupId: null,
          deletedFor: { $ne: meId },
          $or: [{ senderId: meId }, { receiverId: meId }],
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [{ $eq: ["$senderId", meId] }, "$receiverId", "$senderId"],
          },
          last: { $first: messageSummaryFields },
        },
      },
    ]),
    groupIds.length
      ? Message.aggregate([
          {
            $match: {
              groupId: { $in: groupIds },
              deletedFor: { $ne: meId },
            },
          },
          { $sort: { createdAt: -1 } },
          {
            $group: {
              _id: "$groupId",
              last: { $first: messageSummaryFields },
            },
          },
        ])
      : Promise.resolve([]),
  ]);
  const directLastByPeer = new Map(
    directLatest.map(({ _id, last }) => [
      String(_id),
      summarizeLastMessage(last),
    ]),
  );
  const groupLastById = new Map(
    groupLatest.map(({ _id, last }) => [
      String(_id),
      summarizeLastMessage(last),
    ]),
  );
  const chats = [
    ...users.map((u) => ({
      _id: u._id,
      name: u.fullName,
      photo: u.profilePhoto,
      statusMessage: u.statusMessage,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
      isBlockedByMe: blockedByMe.has(String(u._id)),
      isBlocked:
        blockedByMe.has(String(u._id)) ||
        (u.blockedUsers || []).some((userId) => String(userId) === String(me)),
      disappearingEnabled: disappearingByPeer.get(String(u._id)) || false,
        disappearingRequestBy:
          disappearingRequestByPeer.get(String(u._id)) || null,
      isArchived: archivedChatIds.has(String(u._id)),
      isPinned: pinnedChatIds.has(String(u._id)),
      isFavorite: favoriteChatIds.has(String(u._id)),
      isMuted: mutedChatIds.has(String(u._id)),
      isUnread: unreadChatIds.has(String(u._id)),
      isLocked: lockedChatIds.has(String(u._id)),
      hasChatLockPin: Boolean(currentUser?.chatLockPinHash),
      listNames: listNamesByChatId.get(String(u._id)) || [],
      last: lockedChatIds.has(String(u._id))
        ? null
        : directLastByPeer.get(String(u._id)) || null,
    })),
    ...groups.map((g) => {
      const memberDocs = new Map();
      for (const member of [...g.members, g.createdBy]) {
        if (!member) continue;
        const memberId = String(member._id || member);
        memberDocs.set(memberId, {
          _id: memberId,
          fullName: member.fullName || "Unknown member",
          username: member.username || "",
          photo: member.profilePhoto || "",
        });
      }
      const members = [...memberDocs.values()];
      return {
        _id: g._id,
        name: g.groupsName,
        photo: g.profilePhoto,
        isGroup: true,
        isArchived: archivedChatIds.has(String(g._id)),
        isPinned: pinnedChatIds.has(String(g._id)),
        isFavorite: favoriteChatIds.has(String(g._id)),
        isMuted: mutedChatIds.has(String(g._id)),
        isUnread: unreadChatIds.has(String(g._id)),
        isLocked: lockedChatIds.has(String(g._id)),
        hasChatLockPin: Boolean(currentUser?.chatLockPinHash),
        listNames: listNamesByChatId.get(String(g._id)) || [],
        members,
        memberCount: members.length,
        last: lockedChatIds.has(String(g._id))
          ? null
          : groupLastById.get(String(g._id)) || null,
      };
    }),
  ];
  res.json(
    chats.sort((a, b) => (b.last?.createdAt || 0) - (a.last?.createdAt || 0)),
  );
};


const updateChatArchive = async (req, res) => {
  const me = req.user._id;
  const { archived } = req.body;
  assert(typeof archived === "boolean", "Invalid archive status");
  const chat = await findChat(req.params.chatId, me);
  assert(chat, "Chat not found", 404);

  await User.updateOne(
    { _id: me },
    archived
      ? { $addToSet: { archivedChats: req.params.chatId } }
      : { $pull: { archivedChats: req.params.chatId } },
  );
  req.app
    .get("io")
    .to(String(me))
    .emit("chatArchiveUpdated", {
      chatId: String(req.params.chatId),
      isArchived: archived,
    });
  res.json({ chatId: String(req.params.chatId), isArchived: archived });
};


const updateChatPreference = async (req, res) => {
  const chatId = req.params.chatId;
  const me = req.user._id;
  const { key, enabled, listName } = req.body;
  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);
  assert(typeof enabled === "boolean", "Invalid preference status");

  const preferenceFields = {
    pin: "pinnedChats",
    favorite: "favoriteChats",
    mute: "mutedChats",
    unread: "unreadChats",
  };
  const field = Object.prototype.hasOwnProperty.call(preferenceFields, key)
    ? preferenceFields[key]
    : null;
  if (field) {
    await User.updateOne(
      { _id: me },
      enabled
        ? { $addToSet: { [field]: chatId } }
        : { $pull: { [field]: chatId } },
    );
  } else if (key === "list") {
    assert(
      typeof listName === "string" &&
        listName.trim().length > 0 &&
        listName.trim().length <= 40,
      "Invalid list name",
    );
    const user = await User.findById(me).select("chatLists");
    const list = user?.chatLists.find(
      (item) => item.name.toLowerCase() === listName.trim().toLowerCase(),
    );
    assert(list, "Chat list not found", 404);
    const chatIdString = String(chatId);
    const hasChat = list.chatIds.some((item) => String(item) === chatIdString);
    if (enabled && !hasChat) list.chatIds.push(chatId);
    if (!enabled && hasChat)
      list.chatIds = list.chatIds.filter(
        (item) => String(item) !== chatIdString,
      );
    await user.save();
  } else {
    assert(false, "Invalid chat preference");
  }

  req.app
    .get("io")
    .to(String(me))
    .emit("chatPreferenceUpdated", {
      chatId: String(chatId),
      key,
      enabled,
      listName: typeof listName === "string" ? listName.trim() : undefined,
    });
  res.json({ chatId: String(chatId), key, enabled, listName });
};


const getChatLists = async (req, res) => {
  const user = await User.findById(req.user._id).select("chatLists").lean();
  res.json(
    (user?.chatLists || []).map((list) => ({
      name: list.name,
      chatIds: (list.chatIds || []).map(String),
    })),
  );
};


const getChatMedia = async (req, res) => {
  const me = req.user._id;
  const [user, groups] = await Promise.all([
    User.findById(me).select("lockedChats").lean(),
    Group.find(memberOf(me)).select("_id").lean(),
  ]);
  const lockedIds = user?.lockedChats || [];
  const availableGroupIds = groups
    .map((group) => group._id)
    .filter(
      (groupId) =>
        !lockedIds.some((lockedId) => String(lockedId) === String(groupId)),
    );
  const media = await Message.find({
    $and: [
      {
        deletedAt: null,
        deletedFor: { $ne: me },
        viewOnce: { $ne: true },
        mediaType: { $in: ["image", "video"] },
      },
      {
        $or: [
          {
            groupId: null,
            $or: [
              { senderId: me, receiverId: { $nin: lockedIds } },
              { receiverId: me, senderId: { $nin: lockedIds } },
            ],
          },
          ...(availableGroupIds.length
            ? [{ groupId: { $in: availableGroupIds } }]
            : []),
        ],
      },
    ],
  })
    .select(
      "_id senderId receiverId groupId mediaUrl mediaType mediaName createdAt",
    )
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("senderId", "fullName")
    .populate("groupId", "groupsName")
    .lean();
  res.json(
    media.map((item) => ({
      ...item,
      chatId: String(
        item.groupId?._id ||
          (String(item.senderId?._id || item.senderId) === String(me)
            ? item.receiverId
            : item.senderId?._id || item.senderId),
      ),
    })),
  );
};


const createChatList = async (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const chatId = req.body.chatId;
  assert(name.length > 0 && name.length <= 40, "Invalid list name");
  assert(isObjectId(chatId), "Invalid chat id");
  const chat = await findChat(chatId, req.user._id);
  assert(chat, "Chat not found", 404);

  const user = await User.findById(req.user._id).select("chatLists");
  assert(user, "User not found", 404);
  let list = user.chatLists.find(
    (item) => item.name.toLowerCase() === name.toLowerCase(),
  );
  if (!list) {
    assert(user.chatLists.length < 20, "You can create up to 20 lists");
    user.chatLists.push({ name, chatIds: [chatId] });
    list = user.chatLists[user.chatLists.length - 1];
  } else if (!list.chatIds.some((item) => String(item) === String(chatId))) {
    list.chatIds.push(chatId);
  }
  await user.save();

  const result = {
    name: list.name,
    chatIds: (list.chatIds || []).map(String),
  };
  req.app.get("io").to(String(req.user._id)).emit("chatListUpdated", result);
  res.status(201).json(result);
};


const lockChat = async (req, res) => {
  const chatId = req.params.chatId;
  const me = req.user._id;
  const { locked } = req.body;
  assert(locked === true, "Invalid lock status");
  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);
  const user = await User.findById(me).select("+chatLockPinHash");
  assert(user?.chatLockPinHash, "Set a chat lock PIN first");

  await User.updateOne({ _id: me }, { $addToSet: { lockedChats: chatId } });
  req.app
    .get("io")
    .to(String(me))
    .emit("chatLockUpdated", {
      chatId: String(chatId),
      isLocked: locked,
    });
  res.json({ chatId: String(chatId), isLocked: locked });
};


const unlockChat = async (req, res) => {
  const chatId = req.params.chatId;
  const me = req.user._id;
  const chat = await findChat(chatId, me);
  assert(chat, "Chat not found", 404);
  const user = await User.findById(me)
    .select("lockedChats +chatLockPinHash")
    .lean();
  assert(user?.chatLockPinHash, "Chat lock PIN is not configured");
  assert(
    typeof req.body.pin === "string" &&
      verify(req.body.pin, user.chatLockPinHash),
    "Incorrect PIN",
    401,
  );
  assert(
    (user.lockedChats || []).some(
      (lockedId) => String(lockedId) === String(chatId),
    ),
    "Chat is not locked",
  );

  const permanent = req.body.permanent === true;
  if (permanent) {
    await User.updateOne({ _id: me }, { $pull: { lockedChats: chatId } });
    req.app
      .get("io")
      .to(String(me))
      .emit("chatLockUpdated", {
        chatId: String(chatId),
        isLocked: false,
      });
  }
  res.json({
    chatId: String(chatId),
    isLocked: !permanent,
    token: createUnlockToken(me, chatId),
  });
};


module.exports = { getChats, updateChatArchive, updateChatPreference, getChatLists, getChatMedia, createChatList, lockChat, unlockChat };
