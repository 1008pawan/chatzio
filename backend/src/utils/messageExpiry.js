const getMessageExpiryAt = (seenAt) =>
  new Date(seenAt.getTime() + 2 * 60 * 1000);

module.exports = getMessageExpiryAt;
