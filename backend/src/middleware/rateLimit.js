const { rateLimit } = require("express-rate-limit");

const createRateLimit = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({
        message: "Too many requests. Please try again later.",
      }),
  });

const apiRateLimit = createRateLimit(300);
const authRateLimit = createRateLimit(10);
const pinRateLimit = createRateLimit(10);
const uploadRateLimit = createRateLimit(30);
const profileUploadRateLimit = createRateLimit(5);

module.exports = {
  apiRateLimit,
  authRateLimit,
  pinRateLimit,
  uploadRateLimit,
  profileUploadRateLimit,
};
