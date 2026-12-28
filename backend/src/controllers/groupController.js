const Group = require("../models/groupModel");
const Message = require("../models/messageModel");
const User = require("../models/userModel");
const { assert, isObjectId } = require("../utils/validation");

const createGroup = async (req, res) => {
  const { name, memberIds, profilePhoto } = req.body;
  assert(
    typeof name === "string" &&
      !!name.trim() &&
      Array.isArray(memberIds) &&
      memberIds.length > 0,
    "Group name and members required",
  );
  assert(
    memberIds.every((id) => typeof id === "string" && isObjectId(id)),
    "Invalid member ids",
  );
  const members = [...new Set([...memberIds, String(req.user._id)])];
  assert(members.length <= 500, "Max 500 members");
  const count = await User.countDocuments({ _id: { $in: members } });
  assert(count === members.length, "Invalid member ids");
  const group = await Group.create({
    groupsName: name.trim(),
    members,
    createdBy: req.user._id,
    profilePhoto,
  });
  req.app.get("io").to(members).emit("groupCreated");
  res.status(201).json({ group });
};

const addMembers = async (req, res) => {
  const { groupId } = req.params;
  const { memberIds } = req.body;
  assert(
    isObjectId(groupId) &&
      Array.isArray(memberIds) &&
      memberIds.length > 0 &&
      memberIds.every((id) => typeof id === "string" && isObjectId(id)),
    "Valid group and member ids required",
  );

  const group = await Group.findById(groupId);
  assert(group, "Group not found", 404);

  const actorId = String(req.user._id);
  const existingIds = new Set([
    ...(group.members || []).map(String),
    String(group.createdBy),
  ]);
  assert(existingIds.has(actorId), "Only group members can add people", 403);

  const requestedIds = [...new Set(memberIds)];
  const newIds = requestedIds.filter((id) => !existingIds.has(id));
  const allMemberIds = [...existingIds, ...newIds];
  assert(allMemberIds.length <= 500, "Max 500 members");

  const users = await User.find({ _id: { $in: newIds } })
    .select("_id fullName username profilePhoto")
    .lean();
  assert(users.length === newIds.length, "One or more users were not found");

  if (newIds.length) {
    group.members = allMemberIds;
    await group.save();
    req.app
      .get("io")
      .to(allMemberIds)
      .emit("groupUpdated", { groupId: String(group._id) });
  }

  res.json({
    message: newIds.length
      ? "Members added"
      : "All selected users are already members",
    memberCount: allMemberIds.length,
    members: users.map((user) => ({
      _id: String(user._id),
      fullName: user.fullName,
      username: user.username,
      photo: user.profilePhoto || "",
    })),
  });
};

const leaveGroup = async (req, res) => {
  const { groupId } = req.params;
  assert(isObjectId(groupId), "Invalid group id");
  const group = await Group.findById(groupId);
  assert(group, "Group not found", 404);

  const actorId = String(req.user._id);
  const memberIds = [
    ...new Set([...(group.members || []), group.createdBy].map(String)),
  ];
  assert(memberIds.includes(actorId), "You are not a group member", 403);
  const remainingIds = memberIds.filter((id) => id !== actorId);
  const user = await User.findById(actorId).select(
    "archivedChats pinnedChats favoriteChats mutedChats unreadChats lockedChats chatLists",
  );
  if (user) {
    for (const field of [
      "archivedChats",
      "pinnedChats",
      "favoriteChats",
      "mutedChats",
      "unreadChats",
      "lockedChats",
    ]) {
      user[field] = user[field].filter(
        (chatId) => String(chatId) !== String(group._id),
      );
    }
    for (const list of user.chatLists)
      list.chatIds = (list.chatIds || []).filter(
        (chatId) => String(chatId) !== String(group._id),
      );
    await user.save();
  }

  if (!remainingIds.length) {
    await Promise.all([
      Group.deleteOne({ _id: group._id }),
      Message.deleteMany({ groupId: group._id }),
    ]);
  } else {
    group.members = remainingIds;
    if (String(group.createdBy) === actorId) group.createdBy = remainingIds[0];
    await group.save();
    req.app
      .get("io")
      .to(remainingIds)
      .emit("groupUpdated", { groupId: String(group._id) });
  }

  req.app.get("io").to(actorId).emit("groupRemoved", {
    groupId: String(group._id),
  });
  res.json({ groupId: String(group._id), left: true });
};

module.exports = { createGroup, addMembers, leaveGroup };
