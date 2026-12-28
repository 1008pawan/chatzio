const { default: mongoose } = require("mongoose");
const { Schema, model } = require("../config/database");

const userSchema = new Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    password: {
      type: String,
      required: true,
    },
    profilePhoto: {
      type: String,
      default: "",
    },
    gender: {
      type: String,
      required: true,
      enum: ["male", "female", "other"],
    },
    statusMessage: {
      type: String,
      default: "",
      maxlength: 160,
      trim: true,
    },
    pushToken: {
      type: String,
      default: null,
      maxlength: 512,
      trim: true,
      select: false,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: null,
    },
    groups: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "group",
    },
    blockedUsers: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "User",
      default: [],
    },
    archivedChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    pinnedChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    favoriteChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    mutedChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    unreadChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    lockedChats: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    chatLockPinHash: {
      type: String,
      select: false,
    },
    chatLists: [
      {
        name: { type: String, required: true, trim: true, maxlength: 40 },
        chatIds: {
          type: [mongoose.Schema.Types.ObjectId],
          default: [],
        },
      },
    ],
  },
  { timestamps: true },
);

userSchema.index({ username: 1 });

module.exports = model("User", userSchema);
