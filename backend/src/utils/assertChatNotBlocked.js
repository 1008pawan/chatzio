const User = require("../models/userModel");
const { assert } = require("./validation");
const isChatBlocked = require("./isChatBlocked");

const assertChatNotBlocked = async (userId, peerId) => {
  const users = await User.find({ _id: { $in: [userId, peerId] } })
    .select("_id blockedUsers")
    .lean();
  const user = users.find((item) => String(item._id) === String(userId));
  const peer = users.find((item) => String(item._id) === String(peerId));
  assert(!isChatBlocked(user, peer, userId, peerId), "This chat is blocked", 403);
};

module.exports = assertChatNotBlocked;
