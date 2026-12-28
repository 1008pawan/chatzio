const router = require("express").Router();
const { auth } = require("../middleware/auth");
const groupController = require("../controllers/groupController");

router.use(auth);
router.post("/creategroup", groupController.createGroup);
router.post("/:groupId/members", groupController.addMembers);
router.post("/:groupId/leave", groupController.leaveGroup);
module.exports = router;
