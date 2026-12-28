const nextReaction = (currentReaction, selectedEmoji) =>
  currentReaction?.emoji === selectedEmoji ? null : selectedEmoji;

module.exports = nextReaction;
