const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");
const ffmpegPath = require("ffmpeg-static");
const sharp = require("sharp");
const {
  prepareMediaUpload,
  uploadToCloudinary,
} = require("../src/utils/mediaUpload");

const createTempDirectory = () =>
  fs.mkdtemp(path.join(os.tmpdir(), "chatzio-media-test-"));

test("compresses supported images to a smaller WebP file", async () => {
  const directory = await createTempDirectory();
  const sourcePath = path.join(directory, "photo.png");
  let compressedPath;
  try {
    await sharp({
      create: {
        width: 1200,
        height: 1200,
        channels: 3,
        background: { r: 20, g: 130, b: 220 },
      },
    })
      .png()
      .toFile(sourcePath);
    const source = await fs.stat(sourcePath);
    const prepared = await prepareMediaUpload({
      path: sourcePath,
      originalname: "photo.png",
      mimetype: "image/png",
      size: source.size,
    });
    compressedPath = prepared.path;

    assert.equal(prepared.compressed, true);
    assert.equal(prepared.fileName, "photo.webp");
    assert.equal(prepared.mimeType, "image/webp");
    assert.ok(prepared.size < source.size);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
    if (compressedPath && compressedPath !== sourcePath)
      await fs.rm(compressedPath, { force: true });
  }
});

test("transcodes supported videos to a smaller MP4 file", async () => {
  const directory = await createTempDirectory();
  const sourcePath = path.join(directory, "video.mp4");
  let compressedPath;
  try {
    const generated = spawnSync(
      ffmpegPath,
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "testsrc2=duration=3:size=1280x720:rate=24",
        "-c:v",
        "libx264",
        "-preset",
        "ultrafast",
        "-crf",
        "0",
        "-pix_fmt",
        "yuv420p",
        sourcePath,
      ],
      { encoding: "utf8", timeout: 60_000 },
    );
    assert.equal(generated.status, 0, generated.stderr);

    const source = await fs.stat(sourcePath);
    const prepared = await prepareMediaUpload({
      path: sourcePath,
      originalname: "video.mov",
      mimetype: "video/quicktime",
      size: source.size,
    });
    compressedPath = prepared.path;

    assert.equal(prepared.compressed, true);
    assert.equal(prepared.fileName, "video.mp4");
    assert.equal(prepared.mimeType, "video/mp4");
    assert.ok(prepared.size < source.size);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
    if (compressedPath && compressedPath !== sourcePath)
      await fs.rm(compressedPath, { force: true });
  }
});

test("transcodes supported audio to a smaller MP3 file", async () => {
  const directory = await createTempDirectory();
  const sourcePath = path.join(directory, "voice.wav");
  let compressedPath;
  try {
    const generated = spawnSync(
      ffmpegPath,
      [
        "-y",
        "-f",
        "lavfi",
        "-i",
        "sine=frequency=1000:duration=6",
        "-c:a",
        "pcm_s16le",
        sourcePath,
      ],
      { encoding: "utf8", timeout: 60_000 },
    );
    assert.equal(generated.status, 0, generated.stderr);

    const source = await fs.stat(sourcePath);
    const prepared = await prepareMediaUpload({
      path: sourcePath,
      originalname: "voice.wav",
      mimetype: "audio/wav",
      size: source.size,
    });
    compressedPath = prepared.path;

    assert.equal(prepared.compressed, true);
    assert.equal(prepared.fileName, "voice.mp3");
    assert.equal(prepared.mimeType, "audio/mpeg");
    assert.ok(prepared.size < source.size);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
    if (compressedPath && compressedPath !== sourcePath)
      await fs.rm(compressedPath, { force: true });
  }
});

test("preserves documents instead of changing their file format", async () => {
  const directory = await createTempDirectory();
  const sourcePath = path.join(directory, "document.pdf");
  try {
    await fs.writeFile(sourcePath, crypto.randomBytes(512));
    const source = await fs.stat(sourcePath);
    const prepared = await prepareMediaUpload({
      path: sourcePath,
      originalname: "document.pdf",
      mimetype: "application/pdf",
      size: source.size,
    });

    assert.equal(prepared.path, sourcePath);
    assert.equal(prepared.fileName, "document.pdf");
    assert.equal(prepared.compressed, false);
    assert.equal(prepared.size, source.size);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test("uploads the processed file using its Cloudinary resource type", async () => {
  const directory = await createTempDirectory();
  const filePath = path.join(directory, "photo.webp");
  const originalFetch = global.fetch;
  try {
    await fs.writeFile(filePath, Buffer.from("compressed image"));
    global.fetch = async (url, options) => {
      assert.equal(new URL(url).pathname.endsWith("/image/upload"), true);
      assert.equal(options.method, "POST");
      assert.equal(options.body.get("file").type, "image/webp");
      assert.equal(options.body.get("upload_preset"), "MERN_2:00");
      return {
        ok: true,
        json: async () => ({ secure_url: "https://example.test/photo.webp" }),
      };
    };

    assert.equal(
      await uploadToCloudinary({
        path: filePath,
        fileName: "photo.webp",
        mimeType: "image/webp",
      }),
      "https://example.test/photo.webp",
    );
  } finally {
    global.fetch = originalFetch;
    await fs.rm(directory, { recursive: true, force: true });
  }
});
