const test = require("node:test");
const assert = require("node:assert/strict");
const isChatBlocked = require("../src/utils/isChatBlocked");

test("direct chats are blocked when either contact has blocked the other", () => {
  const me = "507f1f77bcf86cd799439011";
  const peerId = "507f1f77bcf86cd799439012";
  const user = { blockedUsers: [] };
  const peer = { blockedUsers: [] };

  assert.equal(isChatBlocked(user, peer, me, peerId), false);
  user.blockedUsers.push(peerId);
  assert.equal(isChatBlocked(user, peer, me, peerId), true);

  user.blockedUsers = [];
  peer.blockedUsers.push(me);
  assert.equal(isChatBlocked(user, peer, me, peerId), true);
});
