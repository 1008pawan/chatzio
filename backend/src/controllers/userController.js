const User = require("../models/userModel");
const { hash, verify, sign } = require("../middleware/auth");
const { assert, assertObjectId } = require("../utils/validation");

const addUser = async (req, res) => {
  const { fullName, username, password, gender, profilePhoto } = req.body;
  assert(
    typeof password === "string" &&
      password.length >= 8 &&
      typeof username === "string",
    "Username and 8+ character password required",
  );
  assert(!(await User.exists({ username })), "Username already taken", 409);
  const hashedPassword = hash(password);
  await User.create({
    fullName,
    username,
    gender,
    profilePhoto,
    password: hashedPassword,
  });
  res.status(201).json({ message: "Account created" });
};

const authenticate = async (req, res) => {
  const { username, password } = req.body;
  assert(
    typeof username === "string" && typeof password === "string",
    "Invalid input",
  );
  const user = (await User.find({ username })).find((u) =>
    verify(password, u.password),
  );
  assert(user, "Invalid credentials", 401);
  if (!user.password.startsWith("scrypt:")) {
    user.password = hash(password);
    await user.save();
  }
  res.json({ token: sign(user) });
};

const getAllUsers = async (req, res) =>
  res.json(
    await User.find({ _id: { $ne: req.user._id } }).select(
      "-password -blockedUsers -archivedChats -pinnedChats -favoriteChats -mutedChats -unreadChats -lockedChats -chatLockPinHash -chatLists",
    ),
  );

const getUserById = async (req, res) => {
  assertObjectId(req.params.id, "user id");
  const user = await User.findById(req.params.id).select(
    "-password -blockedUsers -archivedChats -pinnedChats -favoriteChats -mutedChats -unreadChats -lockedChats -chatLockPinHash -chatLists",
  );
  assert(user, "User not found", 404);
  res.json(user);
};

const updateUser = async (req, res) => {
  assert(req.params.id === req.user._id, "Not allowed", 403);
  const { fullName, profilePhoto, statusMessage } = req.body;
  assert(
    typeof statusMessage !== "string" || statusMessage.length <= 160,
    "Status is too long",
  );
  res.json(
    await User.findByIdAndUpdate(
      req.user._id,
      { fullName, profilePhoto, statusMessage },
      { new: true, runValidators: true },
    ).select(
      "-password -blockedUsers -archivedChats -pinnedChats -favoriteChats -mutedChats -unreadChats -lockedChats -chatLockPinHash -chatLists",
    ),
  );
};

const updatePushToken = async (req, res) => {
  const { pushToken } = req.body;
  assert(
    pushToken === null ||
      (typeof pushToken === "string" && pushToken.length <= 512),
    "Invalid push token",
  );
  const token = typeof pushToken === "string" ? pushToken.trim() || null : null;
  const result = await User.updateOne(
    { _id: req.user._id },
    { $set: { pushToken: token } },
  );
  assert(result.matchedCount, "User not found", 404);
  res.json({ registered: Boolean(token) });
};

const updateChatLockPin = async (req, res) => {
  const { pin, currentPin } = req.body;
  assert(
    typeof pin === "string" && /^\d{4,8}$/.test(pin),
    "PIN must contain 4 to 8 digits",
  );
  const user = await User.findById(req.user._id).select("+chatLockPinHash");
  assert(user, "User not found", 404);
  if (user.chatLockPinHash)
    assert(
      typeof currentPin === "string" &&
        verify(currentPin, user.chatLockPinHash),
      "Current PIN is incorrect",
      401,
    );
  user.chatLockPinHash = hash(pin);
  await user.save();
  res.json({ configured: true });
};

const deleteUser = async (req, res) => {
  assert(req.params.id === req.user._id, "Not allowed", 403);
  await User.findByIdAndDelete(req.user._id);
  res.json({ message: "Deleted" });
};

const updateBlockedUser = async (req, res) => {
  const peerId = assertObjectId(req.params.id, "user id");
  assert(String(peerId) !== String(req.user._id), "You cannot block yourself");
  assert(typeof req.body.blocked === "boolean", "Invalid block status");
  const peer = await User.findById(peerId).select("blockedUsers");
  assert(peer, "User not found", 404);

  await User.updateOne(
    { _id: req.user._id },
    req.body.blocked
      ? { $addToSet: { blockedUsers: peerId } }
      : { $pull: { blockedUsers: peerId } },
  );
  const meBlockedPeer = req.body.blocked;
  const peerBlockedMe = (peer.blockedUsers || []).some(
    (userId) => String(userId) === String(req.user._id),
  );
  res.json({
    blocked: meBlockedPeer,
    chatBlocked: meBlockedPeer || peerBlockedMe,
  });
};

module.exports = {
  addUser,
  authenticate,
  getAllUsers,
  getUserById,
  updateUser,
  updatePushToken,
  updateChatLockPin,
  deleteUser,
  updateBlockedUser,
};
