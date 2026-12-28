const fs = require("fs/promises");
const AppError = require("../utils/AppError");
const {
  prepareMediaUpload,
  uploadToCloudinary,
} = require("../utils/mediaUpload");

const storeUpload = async (file) => {
  if (!file) throw new AppError(400, "Choose a file to upload");
  if (!file.size) throw new AppError(400, "The uploaded file is empty");
  const temporaryFiles = new Set([file.path]);
  try {
    const media = await prepareMediaUpload(file);
    temporaryFiles.add(media.path);
    const mediaUrl = await uploadToCloudinary(media);
    return {
      secure_url: mediaUrl,
      mediaName: media.fileName,
      compressed: media.compressed,
      originalBytes: file.size,
      uploadedBytes: media.size,
    };
  } finally {
    await Promise.all(
      [...temporaryFiles].map(async (filePath) => {
        try {
          await fs.rm(filePath, { force: true });
        } catch (error) {
          console.error("Could not remove temporary upload:", error);
        }
      }),
    );
  }
};

const uploadMedia = async (req, res) =>
  res.status(201).json(await storeUpload(req.file));

const uploadProfilePhoto = async (req, res) => {
  if (!req.file) throw new AppError(400, "Choose a profile photo to upload");
  if (
    typeof req.file.mimetype !== "string" ||
    !req.file.mimetype.startsWith("image/")
  )
    throw new AppError(400, "Profile photos must be image files");
  res.status(201).json(await storeUpload(req.file));
};

module.exports = { uploadMedia, uploadProfilePhoto };
