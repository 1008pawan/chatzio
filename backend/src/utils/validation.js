const mongoose = require("mongoose");
const AppError = require("./AppError");

const fail = (message, statusCode = 400) => {
  throw new AppError(statusCode, message);
};

const assert = (condition, message, statusCode = 400) => {
  if (!condition) fail(message, statusCode);
};

const isObjectId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

const assertObjectId = (value, label = "id") => {
  assert(isObjectId(value), `Invalid ${label}`);
  return value;
};

module.exports = { assert, fail, isObjectId, assertObjectId };
