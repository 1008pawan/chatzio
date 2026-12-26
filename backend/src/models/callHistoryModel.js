const mongoose = require("mongoose");

const callHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    callId: { type: String, required: true },
    chatId: { type: mongoose.Schema.Types.ObjectId, required: true },
    peerId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: "group" },
    isGroup: { type: Boolean, default: false },
    callerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    direction: { type: String, enum: ["incoming", "outgoing"], required: true },
    mode: { type: String, enum: ["voice", "video"], required: true },
    status: {
      type: String,
      enum: ["completed", "missed", "declined"],
      required: true,
    },
    startedAt: { type: Date, required: true },
    durationSeconds: { type: Number, default: 0 },
  },
  { timestamps: true },
);

callHistorySchema.index({ userId: 1, startedAt: -1 });
callHistorySchema.index({ userId: 1, callId: 1 }, { unique: true });

module.exports = mongoose.model("CallHistory", callHistorySchema);
