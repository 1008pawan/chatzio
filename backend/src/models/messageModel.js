const mongoose = require("mongoose");
const id = (ref) => ({ type: mongoose.Schema.Types.ObjectId, ref });

const messageSchema = new mongoose.Schema(
  {
    senderId: { ...id("User"), required: true },
    receiverId: id("User"), // direct chat
    groupId: id("group"), // group chat
    message: { type: String, default: "", trim: true, maxlength: 2000 },
    mediaUrl: { type: String, default: "" },
    mediaType: {
      type: String,
      enum: ["text", "image", "video", "audio", "file"],
      default: "text",
    },
    mediaName: { type: String, default: "", trim: true, maxlength: 255 },
    replyTo: id("Message"),
    isForwarded: { type: Boolean, default: false },
    reactions: [
      {
        userId: id("User"),
        emoji: { type: String, required: true, maxlength: 16 },
      },
    ],
    pinnedBy: [{ ...id("User") }],
    starredBy: [{ ...id("User") }],
    viewOnce: { type: Boolean, default: false },
    viewedBy: [{ ...id("User") }],
    deletedAt: { type: Date, default: null },
    deletedBy: id("User"),
    deletedFor: [{ ...id("User") }],
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Message", messageSchema);
