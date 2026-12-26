const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    mediaUrl: {
      type: String,
      default: "",
    },
    mediaType: {
      type: String,
      enum: ["image", "video", "text", ""],
      default: "",
    },
    overlayText: {
      type: String,
      default: "",
      trim: true,
      maxlength: 200,
    },
    sticker: {
      type: String,
      default: "",
      maxlength: 8,
    },
    musicUrl: {
      type: String,
      default: "",
    },
    musicTitle: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
  },
  { timestamps: true },
);

statusSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Status", statusSchema);
