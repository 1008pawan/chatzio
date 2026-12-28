const Group = require("../models/groupModel");
const User = require("../models/userModel");
const { isObjectId } = require("../utils/validation");

const memberOf = (me) => ({ $or: [{ members: me }, { createdBy: me }] });
const directPair = (a, b) => [String(a), String(b)].sort().map((id) => id);
const directSettingsQuery = (a, b) => {
  const [participantA, participantB] = directPair(a, b);
  return { participantA, participantB };
};
const direct = (a, b) => ({
  $or: [
    { senderId: a, receiverId: b },
    { senderId: b, receiverId: a },
  ],
});
const summarizeLastMessage = (message) => {
  if (!message) return null;
  if (message.deletedAt) {
    return {
      _id: message._id,
      message: "This message was deleted",
      mediaType: "text",
      createdAt: message.createdAt,
    };
  }
  const {
    _id,
    message: text,
    mediaType,
    mediaName,
    viewOnce,
    createdAt,
  } = message;
  return { _id, message: text, mediaType, mediaName, viewOnce, createdAt };
};
async function findChat(chatId, me) {
  if (!isObjectId(chatId)) return null;
  const group = await Group.findById(chatId);
  if (group) {
    const members = [
      ...new Set([...group.members, group.createdBy].map(String)),
    ];
    return members.includes(me)
      ? { group, members, query: { groupId: chatId } }
      : null;
  }
  if (!(await User.exists({ _id: chatId }))) return null;
  return { members: [me, chatId], query: direct(me, chatId) };
}

module.exports = {
  memberOf,
  directPair,
  directSettingsQuery,
  direct,
  summarizeLastMessage,
  findChat,
  isObjectId,
};
