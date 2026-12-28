const { spawn } = require("child_process");
const crypto = require("crypto");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const ffmpegPath = require("ffmpeg-static");
const sharp = require("sharp");
const AppError = require("./AppError");

const processedDirectory = path.join(os.tmpdir(), "chatzio-processed");
const supportedImageTypes = new Set([
  "image/avif",
  "image/jpeg",
  "image/png",
  "image/tiff",
  "image/webp",
]);

const safeFileName = (name) =>
  path
    .basename(name || "upload")
    .replace(/[\r\n]/g, "")
    .slice(0, 180);

const outputName = (name, extension) =>
  `${path.parse(safeFileName(name)).name || "upload"}.${extension}`;

const createOutputPath = async (extension) => {
  await fs.mkdir(processedDirectory, { recursive: true });
  return path.join(processedDirectory, `${crypto.randomUUID()}.${extension}`);
};

const runFfmpeg = (args) =>
  new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new AppError(503, "Media compression is unavailable"));
      return;
    }

    const child = spawn(ffmpegPath, args, {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    const timeout = setTimeout(() => child.kill("SIGKILL"), 120_000);

    child.stderr.on("data", (chunk) => {
      stderr = `${stderr}${chunk}`.slice(-4000);
    });
    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("close", (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        resolve();
        return;
      }
      console.error("Media transcode failed:", stderr);
      reject(new AppError(422, "This media file could not be compressed"));
    });
  });

const keepOnlyIfSmaller = async ({
  file,
  outputPath,
  fileName,
  mimeType,
}) => {
  const output = await fs.stat(outputPath);
  if (output.size >= file.size) {
    await fs.rm(outputPath, { force: true });
    return {
      path: file.path,
      fileName: safeFileName(file.originalname),
      mimeType: file.mimetype,
      size: file.size,
      compressed: false,
    };
  }
  return {
    path: outputPath,
    fileName,
    mimeType,
    size: output.size,
    compressed: true,
  };
};

const compressImage = async (file) => {
  if (!supportedImageTypes.has(file.mimetype)) {
    return {
      path: file.path,
      fileName: safeFileName(file.originalname),
      mimeType: file.mimetype,
      size: file.size,
      compressed: false,
    };
  }

  const outputPath = await createOutputPath("webp");
  try {
    await sharp(file.path, { limitInputPixels: 100_000_000 })
      .rotate()
      .resize({
        width: 1920,
        height: 1920,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 80, effort: 4 })
      .toFile(outputPath);
    return await keepOnlyIfSmaller({
      file,
      outputPath,
      fileName: outputName(file.originalname, "webp"),
      mimeType: "image/webp",
    });
  } catch (error) {
    await fs.rm(outputPath, { force: true });
    if (error instanceof AppError) throw error;
    throw new AppError(400, "This image file is invalid or unsupported");
  }
};

const compressVideo = async (file) => {
  const outputPath = await createOutputPath("mp4");
  try {
    await runFfmpeg([
      "-y",
      "-i",
      file.path,
      "-vf",
      "scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "28",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-movflags",
      "+faststart",
      outputPath,
    ]);
    return await keepOnlyIfSmaller({
      file,
      outputPath,
      fileName: outputName(file.originalname, "mp4"),
      mimeType: "video/mp4",
    });
  } catch (error) {
    await fs.rm(outputPath, { force: true });
    throw error;
  }
};

const compressAudio = async (file) => {
  const outputPath = await createOutputPath("mp3");
  try {
    await runFfmpeg([
      "-y",
      "-i",
      file.path,
      "-vn",
      "-map_metadata",
      "-1",
      "-codec:a",
      "libmp3lame",
      "-q:a",
      "5",
      outputPath,
    ]);
    return await keepOnlyIfSmaller({
      file,
      outputPath,
      fileName: outputName(file.originalname, "mp3"),
      mimeType: "audio/mpeg",
    });
  } catch (error) {
    await fs.rm(outputPath, { force: true });
    throw error;
  }
};

const prepareMediaUpload = (file) => {
  if (file.mimetype.startsWith("image/")) return compressImage(file);
  if (file.mimetype.startsWith("video/")) return compressVideo(file);
  if (file.mimetype.startsWith("audio/")) return compressAudio(file);

  return Promise.resolve({
    path: file.path,
    fileName: safeFileName(file.originalname),
    mimeType: file.mimetype,
    size: file.size,
    compressed: false,
  });
};

const uploadToCloudinary = async (media) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || "db6fbsnho";
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || "MERN_2:00";
  const resourceType = media.mimeType.startsWith("image/")
    ? "image"
    : media.mimeType.startsWith("video/") ||
        media.mimeType.startsWith("audio/")
      ? "video"
      : "raw";
  const form = new FormData();
  form.append(
    "file",
    new Blob([await fs.readFile(media.path)], { type: media.mimeType }),
    media.fileName,
  );
  form.append("upload_preset", uploadPreset);

  let response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(120_000),
      },
    );
  } catch (error) {
    console.error("Cloudinary upload request failed:", error);
    if (error.name === "TimeoutError")
      throw new AppError(504, "Media storage request timed out");
    throw new AppError(502, "Media storage is temporarily unavailable");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new AppError(502, "Media storage returned an invalid response");
  }
  if (!response.ok || !result?.secure_url) {
    console.error(
      "Cloudinary rejected a media upload:",
      result?.error?.message,
    );
    throw new AppError(502, "Media storage could not save this file");
  }
  return result.secure_url;
};

module.exports = { prepareMediaUpload, uploadToCloudinary };
