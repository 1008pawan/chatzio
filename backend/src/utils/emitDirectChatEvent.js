const emitDirectChatEvent = (io, senderId, receiverId, event, payload) => {
  io.to(String(senderId)).emit(event, {
    ...payload,
    chatId: String(receiverId),
  });
  io.to(String(receiverId)).emit(event, {
    ...payload,
    chatId: String(senderId),
  });
};

module.exports = emitDirectChatEvent;
