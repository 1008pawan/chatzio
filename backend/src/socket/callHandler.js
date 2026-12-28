const { randomUUID } = require("crypto");
const User = require("../models/userModel");
const Group = require("../models/groupModel");
const CallHistory = require("../models/callHistoryModel");
const { isObjectId } = require("../utils/validation");
const buildCallHistory = require("../utils/buildCallHistory");
const assertChatNotBlocked = require("../utils/assertChatNotBlocked");

const MAX_CALL_PARTICIPANTS = 5;
const CALL_RING_TIMEOUT_MS = 45_000;

const reply = (ack, data) => {
  if (typeof ack === "function") ack(data);
};

const callRoom = (callId) => `call:${callId}`;

const loadCallMembers = async (chatId, callerId) => {
  if (!isObjectId(String(chatId))) return null;

  const group = await Group.findById(chatId)
    .select("members createdBy groupsName")
    .lean();
  let memberIds;
  let chatName;

  if (group) {
    memberIds = [
      ...new Set([...group.members, group.createdBy].map(String)),
    ];
    if (!memberIds.includes(String(callerId))) return null;
    chatName = group.groupsName;
  } else {
    if (String(chatId) === String(callerId)) return null;
    const recipient = await User.findById(chatId).select("_id").lean();
    if (!recipient) return null;
    await assertChatNotBlocked(callerId, recipient._id);
    memberIds = [String(callerId), String(recipient._id)];
  }

  const users = await User.find({ _id: { $in: memberIds } })
    .select("fullName")
    .lean();
  const members = new Map(
    users.map((user) => [
      String(user._id),
      { userId: String(user._id), name: user.fullName || "Chatzio user" },
    ]),
  );
  if (!members.has(String(callerId))) return null;
  return { members, chatName, isGroup: !!group };
};

const createCallHandler = (io) => {
  const activeCalls = new Map();
  const callsByChat = new Map();
  const startingCalls = new Set();

  const finishCall = async (call, reason) => {
    if (call.ended) return false;
    call.ended = true;
    if (call.timeout) clearTimeout(call.timeout);
    activeCalls.delete(call.callId);
    callsByChat.delete(String(call.chatId));

    let historySaved = true;
    try {
      await CallHistory.insertMany(buildCallHistory(call, new Date()));
    } catch (error) {
      historySaved = false;
      console.error("Could not save call history:", error);
    }

    io.to(callRoom(call.callId)).emit("call:ended", {
      callId: call.callId,
      reason,
      historySaved,
    });
    for (const userId of call.members.keys()) {
      if (!call.participants.has(userId))
        io.to(userId).emit("call:ended", {
          callId: call.callId,
          reason,
          historySaved,
        });
    }
    return historySaved;
  };

  return (socket) => {
    const userId = socket.user._id;

    socket.on("call:start", async ({ chatId, mode } = {}, ack) => {
      let reserved = false;
      try {
        if (mode !== "voice" && mode !== "video")
          return reply(ack, { ok: false, error: "Invalid call type" });
        const chatKey = String(chatId);
        if (callsByChat.has(chatKey) || startingCalls.has(chatKey))
          return reply(ack, { ok: false, error: "A call is already active" });

        startingCalls.add(chatKey);
        reserved = true;
        const chat = await loadCallMembers(chatId, userId);
        if (!chat)
          return reply(ack, {
            ok: false,
            error: "You cannot call this chat",
          });

        const callId = randomUUID();
        const caller = chat.members.get(String(userId));
        const call = {
          callId,
          chatId: chatKey,
          chatName: chat.chatName,
          isGroup: chat.isGroup,
          callerId: String(userId),
          mode,
          startedAt: new Date(),
          connectedAt: null,
          members: chat.members,
          participants: new Map([[String(userId), { socketId: socket.id }]]),
          joined: new Set([String(userId)]),
          declined: new Set(),
        };
        activeCalls.set(callId, call);
        callsByChat.set(chatKey, callId);
        socket.join(callRoom(callId));
        call.timeout = setTimeout(
          () => void finishCall(call, "No one answered"),
          CALL_RING_TIMEOUT_MS,
        );

        for (const [memberId] of chat.members) {
          if (memberId !== String(userId))
            io.to(memberId).emit("call:incoming", {
              callId,
              chatId: chatKey,
              chatName: chat.chatName,
              callerId: String(userId),
              callerName: caller.name,
              mode,
            });
        }
        reply(ack, {
          ok: true,
          callId,
          callerName: caller.name,
          participants: [{ userId: String(userId), name: caller.name }],
        });
      } catch (error) {
        console.error("Could not start call:", error);
        reply(ack, {
          ok: false,
          error:
            error.statusCode === 403
              ? error.message
              : "Call could not be started",
        });
      } finally {
        if (reserved) startingCalls.delete(String(chatId));
      }
    });

    socket.on("call:join", async ({ callId } = {}, ack) => {
      const call = activeCalls.get(callId);
      const participantId = String(userId);
      if (!call || !call.members.has(participantId))
        return reply(ack, {
          ok: false,
          error: "This call is no longer available",
        });
      if (!call.isGroup) {
        const peerId = [...call.members.keys()].find(
          (memberId) => memberId !== participantId,
        );
        try {
          await assertChatNotBlocked(call.callerId, peerId);
        } catch (error) {
          if (error.statusCode !== 403)
            console.error("Could not verify call access:", error);
          return reply(ack, {
            ok: false,
            error:
              error.statusCode === 403
                ? error.message
                : "Call access could not be verified",
          });
        }
      }
      const existing = call.participants.get(participantId);
      if (existing && existing.socketId !== socket.id)
        return reply(ack, {
          ok: false,
          error: "You already joined this call",
        });
      if (call.participants.size >= MAX_CALL_PARTICIPANTS && !existing)
        return reply(ack, {
          ok: false,
          error: "This call is full (5 people maximum)",
        });

      const isNewParticipant = !existing;
      call.participants.set(participantId, { socketId: socket.id });
      call.joined.add(participantId);
      if (participantId !== call.callerId && !call.connectedAt)
        call.connectedAt = new Date();
      if (call.participants.size > 1 && call.timeout) {
        clearTimeout(call.timeout);
        call.timeout = null;
      }
      socket.join(callRoom(call.callId));
      if (isNewParticipant)
        socket.to(callRoom(call.callId)).emit("call:peer-joined", {
          callId: call.callId,
          userId: participantId,
          name: call.members.get(participantId).name,
        });
      reply(ack, {
        ok: true,
        callId: call.callId,
        chatId: call.chatId,
        chatName: call.chatName,
        callerId: call.callerId,
        callerName: call.members.get(call.callerId).name,
        mode: call.mode,
        participants: [...call.participants.keys()].map((id) => ({
          userId: id,
          name: call.members.get(id).name,
        })),
      });
    });

    socket.on("call:decline", async ({ callId, reason } = {}, ack) => {
      const call = activeCalls.get(callId);
      const participantId = String(userId);
      if (!call || !call.members.has(participantId))
        return reply(ack, {
          ok: false,
          error: "This call is no longer available",
        });
      call.declined.add(participantId);
      io.to(call.callerId).emit("call:declined", {
        callId,
        userId: participantId,
        name: call.members.get(participantId).name,
        reason: reason === "busy" ? "busy" : "declined",
      });
      const historySaved =
        call.members.size === 2
          ? await finishCall(call, "Call declined")
          : undefined;
      reply(ack, { ok: true, historySaved });
    });

    socket.on("call:signal", ({ callId, targetId, signal } = {}, ack) => {
      const call = activeCalls.get(callId);
      const senderId = String(userId);
      const recipientId = String(targetId);
      if (
        !call ||
        !call.participants.has(senderId) ||
        !call.participants.has(recipientId) ||
        !["offer", "answer", "ice"].includes(signal?.type)
      )
        return reply(ack, { ok: false, error: "Invalid call signal" });
      io.to(recipientId).emit("call:signal", {
        callId,
        fromId: senderId,
        signal,
      });
      reply(ack, { ok: true });
    });

    socket.on("call:leave", async ({ callId } = {}, ack) => {
      const call = activeCalls.get(callId);
      const participantId = String(userId);
      if (
        !call ||
        call.participants.get(participantId)?.socketId !== socket.id
      )
        return reply(ack, { ok: false, error: "You are not in this call" });
      call.participants.delete(participantId);
      socket.leave(callRoom(callId));
      io.to(callRoom(callId)).emit("call:peer-left", {
        callId,
        userId: participantId,
      });
      const historySaved = !call.participants.size
        ? await finishCall(call, "Call ended")
        : undefined;
      reply(ack, { ok: true, historySaved });
    });

    socket.on("call:end", async ({ callId } = {}, ack) => {
      const call = activeCalls.get(callId);
      if (
        !call ||
        call.callerId !== String(userId) ||
        call.participants.get(String(userId))?.socketId !== socket.id
      )
        return reply(ack, {
          ok: false,
          error: "Only the caller can end this call",
        });
      const historySaved = await finishCall(call, "Call ended by the caller");
      reply(ack, { ok: true, historySaved });
    });

    socket.on("disconnect", async () => {
      for (const call of activeCalls.values()) {
        if (call.participants.get(String(userId))?.socketId !== socket.id)
          continue;
        call.participants.delete(String(userId));
        io.to(callRoom(call.callId)).emit("call:peer-left", {
          callId: call.callId,
          userId: String(userId),
        });
        if (!call.participants.size) await finishCall(call, "Call ended");
      }
    });
  };
};

module.exports = createCallHandler;
