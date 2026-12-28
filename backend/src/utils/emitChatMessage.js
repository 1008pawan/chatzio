const User = require("../models/userModel");

const emitChatMessage = async (io, chat, senderId, payload) => {
  const memberIds = [...new Set(chat.members.map(String))];
  const users = await User.find({ _id: { $in: memberIds } })
    .select("lockedChats")
    .lean();
  const recipientIds = users
    .filter((user) => {
      const chatId = chat.group
        ? chat.group._id
        : String(user._id) === String(senderId)
          ? memberIds.find((memberId) => memberId !== String(senderId))
          : senderId;
      return !(user.lockedChats || []).some(
        (lockedId) => String(lockedId) === String(chatId),
      );
    })
    .map((user) => String(user._id));

  if (recipientIds.length)
    io.to(recipientIds).emit("receiveMessage", payload);
};

module.exports = emitChatMessage;
