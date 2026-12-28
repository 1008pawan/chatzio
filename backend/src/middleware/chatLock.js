const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const AppError = require("../utils/AppError");

const createUnlockToken = (userId, chatId) =>
  jwt.sign(
    {
      userId: String(userId),
      chatId: String(chatId),
      purpose: "chat-unlock",
    },
    process.env.JWT_SECRET,
    { expiresIn: "30m" },
  );

const requireChatUnlocked = async (req, _res, next) => {
  try {
    const locked = await User.exists({
      _id: req.user._id,
      lockedChats: req.params.chatId,
    });
    if (!locked) return next();

    const token = req.get("x-chat-unlock-token");
    if (!token) return next(new AppError(423, "Chat is locked"));

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      if (
        error?.name === "JsonWebTokenError" ||
        error?.name === "TokenExpiredError"
      )
        return next(new AppError(423, "Chat is locked"));
      return next(error);
    }

    if (
      payload.purpose !== "chat-unlock" ||
      payload.userId !== String(req.user._id) ||
      payload.chatId !== String(req.params.chatId)
    )
      return next(new AppError(423, "Chat is locked"));

    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = { createUnlockToken, requireChatUnlocked };
