const router = require("express").Router();
const { auth } = require("../middleware/auth");
const { authRateLimit, pinRateLimit } = require("../middleware/rateLimit");
const userController = require("../controllers/userController");

router.post("/add", authRateLimit, userController.addUser);
router.post("/authenticate", authRateLimit, userController.authenticate);

router.use(auth);
router.get("/getall", userController.getAllUsers);
router.get("/getbyid/:id", userController.getUserById);
router.put("/update/:id", userController.updateUser);
router.put("/push-token", userController.updatePushToken);
router.put(
  "/chat-lock-pin",
  pinRateLimit,
  userController.updateChatLockPin,
);
router.patch("/block/:id", userController.updateBlockedUser);
router.delete("/delete/:id", userController.deleteUser);
module.exports = router;
