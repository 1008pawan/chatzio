const chat = require("./chatController");
const disappearing = require("./disappearingMessageController");
const messages = require("./messageActionController");

module.exports = {
  getChats: chat.getChats,
  updateChatArchive: chat.updateChatArchive,
  updateChatPreference: chat.updateChatPreference,
  getChatLists: chat.getChatLists,
  getChatMedia: chat.getChatMedia,
  createChatList: chat.createChatList,
  lockChat: chat.lockChat,
  unlockChat: chat.unlockChat,
  updateDisappearingMode: disappearing.updateDisappearingMode,
  respondToDisappearingRequest: disappearing.respondToDisappearingRequest,
  markMessagesDelivered: disappearing.markMessagesDelivered,
  markMessagesSeen: disappearing.markMessagesSeen,
  getMessages: messages.getMessages,
  sendMessage: messages.sendMessage,
  clearChatHistory: messages.clearChatHistory,
  updateReaction: messages.updateReaction,
  updateMessageFlag: messages.updateMessageFlag,
  openViewOnce: messages.openViewOnce,
  deleteMessage: messages.deleteMessage,
};
