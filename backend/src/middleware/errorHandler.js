const AppError = require("../utils/AppError");

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  let statusCode = 500;
  let message = "Server error";

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error?.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  } else if (error?.name === "ValidationError") {
    statusCode = 400;
    message = "Invalid request data";
  } else if (error?.name === "CastError") {
    statusCode = 400;
    message = "Invalid id";
  } else if (
    error?.name === "JsonWebTokenError" ||
    error?.name === "TokenExpiredError"
  ) {
    statusCode = 401;
    message = "Please login again";
  } else if (error?.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON body";
  } else if (error?.type === "entity.too.large") {
    statusCode = 413;
    message = "Request body is too large";
  } else if (error?.name === "MulterError") {
    statusCode = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Files must be 50 MB or smaller"
        : "File upload failed";
  }

  if (statusCode >= 500) console.error(error);
  return res.status(statusCode).json({ message });
};

module.exports = errorHandler;
