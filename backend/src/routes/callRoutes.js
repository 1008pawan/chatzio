const router = require("express").Router();
const { auth } = require("../middleware/auth");
const callController = require("../controllers/callController");

router.use(auth);
router.get("/", callController.getCallHistory);
router.delete("/:id", callController.deleteCallHistoryEntry);

module.exports = router;
