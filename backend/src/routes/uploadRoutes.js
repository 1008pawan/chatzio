const router = require("express").Router();
const { auth } = require("../middleware/auth");
const {
  uploadRateLimit,
  profileUploadRateLimit,
} = require("../middleware/rateLimit");
const {
  uploadFile,
  uploadProfilePhoto,
} = require("../middleware/uploadFile");
const {
  uploadMedia,
  uploadProfilePhoto: saveProfilePhoto,
} = require("../controllers/uploadController");

router.post(
  "/profile-photo",
  profileUploadRateLimit,
  uploadProfilePhoto.single("file"),
  saveProfilePhoto,
);
router.post("/", auth, uploadRateLimit, uploadFile.single("file"), uploadMedia);

module.exports = router;
