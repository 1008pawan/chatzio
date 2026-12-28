const Message = require("../models/messageModel");
const emitDirectChatEvent = require("./emitDirectChatEvent");

const expireMessages = async (io) => {
  const now = new Date();
  const dueMessages = await Message.find({
    deleteAt: { $lte: now },
    autoDeleteOnRead: true,
  })
    .select("_id senderId receiverId")
    .limit(100)
    .lean();

  for (const message of dueMessages) {
    const expired = await Message.findOneAndDelete({
      _id: message._id,
      deleteAt: { $lte: now },
      autoDeleteOnRead: true,
    });
    if (!expired) continue;
    emitDirectChatEvent(
      io,
      expired.senderId,
      expired.receiverId,
      "messageExpired",
      { messageId: String(expired._id) },
    );
  }
};

module.exports = expireMessages;
