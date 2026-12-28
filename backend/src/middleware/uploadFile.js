const crypto = require("crypto");
const fs = require("fs");
const multer = require("multer");
const os = require("os");
const path = require("path");

const uploadDirectory = path.join(os.tmpdir(), "chatzio-uploads");
fs.mkdirSync(uploadDirectory, { recursive: true });

const createUpload = (maxFileSize) =>
  multer({
    storage: multer.diskStorage({
      destination: uploadDirectory,
      filename: (_req, _file, callback) =>
        callback(null, crypto.randomUUID()),
    }),
    limits: {
      fileSize: maxFileSize,
      files: 1,
    },
  });

module.exports = {
  uploadFile: createUpload(50 * 1024 * 1024),
  uploadProfilePhoto: createUpload(5 * 1024 * 1024),
};
