const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");
require("dotenv").config();

const scrypt = (p, salt) => crypto.scryptSync(p, salt, 64).toString("hex");

const hash = (p) => {
  const s = crypto.randomBytes(16).toString("hex");
  return `scrypt:${s}:${scrypt(p, s)}`;
};

// purane plain-text passwords bhi match honge; login par hash ho jayenge
const verify = (p, stored) => {
  if (!stored.startsWith("scrypt:")) return p === stored;
  const [, s, h] = stored.split(":");
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(scrypt(p, s)));
};

const sign = ({ _id, fullName, username }) =>
  jwt.sign({ _id, fullName, username }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });

const check = (token) => jwt.verify(token, process.env.JWT_SECRET);

const auth = (req, res, next) => {
  try {
    req.user = check((req.headers.authorization || "").split(" ")[1]);
  } catch {
    return next(new AppError(401, "Please login again"));
  }
  return next();
};

module.exports = { hash, verify, sign, check, auth };