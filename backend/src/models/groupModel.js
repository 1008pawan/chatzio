const mongoose = require("mongoose");

const groupSchema = new mongoose.Schema({
  groupsName: { type: String, required: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  profilePhoto: { type: String },
  createdAt: { type: Date, default: Date.now },
});

groupSchema.index({ members: 1 });
groupSchema.index({ createdBy: 1 });

module.exports = mongoose.model("group", groupSchema);
