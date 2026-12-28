const Status = require("../models/statusModel");
const User = require("../models/userModel");
const { assert } = require("../utils/validation");

const createStatus = async (req, res) => {
  const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
  assert(
    text.length > 0 && text.length <= 500,
    "Status text must be between 1 and 500 characters",
  );

  const status = await Status.create({
    userId: req.user._id,
    text,
    mediaUrl: typeof req.body.mediaUrl === "string" ? req.body.mediaUrl : "",
    mediaType: typeof req.body.mediaType === "string" ? req.body.mediaType : "",
    overlayText:
      typeof req.body.overlayText === "string"
        ? req.body.overlayText.trim().slice(0, 200)
        : "",
    sticker:
      typeof req.body.sticker === "string" ? req.body.sticker.slice(0, 8) : "",
    musicUrl: typeof req.body.musicUrl === "string" ? req.body.musicUrl : "",
    musicTitle:
      typeof req.body.musicTitle === "string"
        ? req.body.musicTitle.trim().slice(0, 120)
        : "",
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  req.app
    .get("io")
    .emit("statusCreated", { statusId: status._id, userId: req.user._id });
  res
    .status(201)
    .json(
      await status.populate(
        "userId",
        "fullName profilePhoto statusMessage isOnline lastSeen",
      ),
    );
};

const getStatuses = async (req, res) => {
  const me = req.user._id;
  const activeAfter = new Date();
  const [users, statuses, mine] = await Promise.all([
    User.find({ _id: { $ne: me } })
      .select("fullName profilePhoto statusMessage isOnline lastSeen")
      .lean(),
    Status.find({
      userId: { $ne: me },
      expiresAt: { $gt: activeAfter },
    })
      .populate("userId", "fullName profilePhoto")
      .sort({ createdAt: -1 })
      .lean(),
    Status.find({ userId: me, expiresAt: { $gt: activeAfter } })
      .sort({ createdAt: -1 })
      .lean(),
  ]);
  res.json({ mine, statuses: statuses.filter((status) => status.userId), users });
};

const deleteStatus = async (req, res) => {
  const status = await Status.findOneAndDelete({
    _id: req.params.statusId,
    userId: req.user._id,
  });
  assert(status, "Status not found", 404);
  req.app
    .get("io")
    .emit("statusDeleted", { statusId: status._id, userId: req.user._id });
  res.json({ message: "Status deleted" });
};

module.exports = { createStatus, getStatuses, deleteStatus };
