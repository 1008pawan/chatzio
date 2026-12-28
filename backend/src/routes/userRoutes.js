const router = require("express").Router();
const { auth } = require("../middleware/auth");
const userController = require("../controllers/userController");

router.post("/add", userController.addUser);
router.post("/authenticate", userController.authenticate);

router.use(auth);
router.get("/getall", userController.getAllUsers);
router.get("/getbyid/:id", userController.getUserById);
router.put("/update/:id", userController.updateUser);
router.patch("/block/:id", userController.updateBlockedUser);
router.delete("/delete/:id", userController.deleteUser);
module.exports = router;
