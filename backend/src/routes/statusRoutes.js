const router = require("express").Router();
const { auth } = require("../middleware/auth");
const statusController = require("../controllers/statusController");

router.use(auth);
router.get("/", statusController.getStatuses);
router.post("/", statusController.createStatus);
router.delete("/:statusId", statusController.deleteStatus);

module.exports = router;
