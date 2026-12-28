const router = require("express").Router();
const { auth } = require("../middleware/auth");
const messageController = require("../controllers/messageController");

router.use(auth);
router.get("/chats", messageController.getChats);
router.post("/:chatId/:messageId/view-once", messageController.openViewOnce);
router.post("/:chatId/:messageId/reactions", messageController.updateReaction);
router.post("/:chatId/:messageId/flags", messageController.updateMessageFlag);
router.delete("/:chatId/history", messageController.clearChatHistory);
router.delete("/:chatId/:messageId", messageController.deleteMessage);
router.get("/:chatId", messageController.getMessages);
router.post("/:chatId", messageController.sendMessage);
module.exports = router;
