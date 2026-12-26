const CallHistory = require("../models/callHistoryModel");
const { assert, assertObjectId } = require("../utils/validation");

const getCallHistory = async (req, res) => {
  const calls = await CallHistory.find({ userId: req.user._id })
    .sort({ startedAt: -1 })
    .populate("peerId", "fullName username profilePhoto")
    .populate("groupId", "groupsName profilePhoto")
    .lean();
  res.json(calls);
};

const deleteCallHistoryEntry = async (req, res) => {
  assertObjectId(req.params.id, "call history id");
  const deleted = await CallHistory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });
  assert(deleted, "Call history entry not found", 404);
  res.json({ message: "Call history entry deleted" });
};

module.exports = { getCallHistory, deleteCallHistoryEntry };
