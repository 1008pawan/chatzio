const hasBlocked = (user, targetId) =>
  (user?.blockedUsers || []).some(
    (userId) => String(userId) === String(targetId),
  );

const isChatBlocked = (user, peer, userId, peerId) =>
  hasBlocked(user, peerId) || hasBlocked(peer, userId);

module.exports = isChatBlocked;
