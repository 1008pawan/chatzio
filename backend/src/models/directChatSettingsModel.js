const mongoose = require("mongoose");

const directChatSettingsSchema = new mongoose.Schema(
  {
    participantA: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    participantB: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    disappearingEnabled: { type: Boolean, default: false },
    disappearingRequestBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

directChatSettingsSchema.index(
  { participantA: 1, participantB: 1 },
  { unique: true },
);

module.exports = mongoose.model(
  "DirectChatSettings",
  directChatSettingsSchema,
);
