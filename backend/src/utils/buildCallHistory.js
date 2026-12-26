const buildCallHistory = (call, endedAt) => {
  const durationSeconds = call.connectedAt
    ? Math.floor(Math.max(0, endedAt - call.connectedAt) / 1000)
    : 0;

  return [...call.members.keys()].map((memberId) => {
    const isCaller = memberId === call.callerId;
    const status = isCaller
      ? call.joined.size > 1
        ? "completed"
        : "missed"
      : call.joined.has(memberId)
        ? "completed"
        : call.declined.has(memberId)
          ? "declined"
          : "missed";
    const peerId = call.isGroup
      ? undefined
      : [...call.members.keys()].find((id) => id !== memberId);

    return {
      userId: memberId,
      callId: call.callId,
      chatId: call.chatId,
      ...(call.isGroup ? { groupId: call.chatId } : { peerId }),
      isGroup: call.isGroup,
      callerId: call.callerId,
      participants: [...call.joined],
      direction: isCaller ? "outgoing" : "incoming",
      mode: call.mode,
      status,
      startedAt: call.startedAt,
      durationSeconds,
    };
  });
};

module.exports = buildCallHistory;
