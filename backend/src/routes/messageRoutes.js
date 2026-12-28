const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { pinRateLimit } = require("../middleware/rateLimit");
const { requireChatUnlocked } = require("../middleware/chatLock");
const messageController = require("../controllers/messageController");

router.use(auth);
router.get("/chats", messageController.getChats);
router.get("/lists", messageController.getChatLists);
router.get("/media", messageController.getChatMedia);
router.post("/lists", messageController.createChatList);
router.patch("/:chatId/archive", messageController.updateChatArchive);
router.patch("/:chatId/preferences", messageController.updateChatPreference);
router.post("/:chatId/lock", messageController.lockChat);
router.post("/:chatId/unlock", pinRateLimit, messageController.unlockChat);
router.use("/:chatId", requireChatUnlocked);
router.patch("/:chatId/disappearing", messageController.updateDisappearingMode);
router.post(
  "/:chatId/disappearing/respond",
  messageController.respondToDisappearingRequest,
);
router.post("/:chatId/delivered", messageController.markMessagesDelivered);
router.post("/:chatId/seen", messageController.markMessagesSeen);
router.post("/:chatId/:messageId/view-once", messageController.openViewOnce);
router.post("/:chatId/:messageId/reactions", messageController.updateReaction);
router.post("/:chatId/:messageId/flags", messageController.updateMessageFlag);
router.delete("/:chatId/history", messageController.clearChatHistory);
router.delete("/:chatId/:messageId", messageController.deleteMessage);
router.get("/:chatId", messageController.getMessages);
router.post("/:chatId", messageController.sendMessage);
module.exports = router;
