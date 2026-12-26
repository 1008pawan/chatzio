const test = require("node:test");
const assert = require("node:assert/strict");
const AppError = require("../src/utils/AppError");
const { assertObjectId, assert: validate } = require("../src/utils/validation");
const errorHandler = require("../src/middleware/errorHandler");

test("validation helpers accept valid ids and return consistent client errors", () => {
  const id = "507f1f77bcf86cd799439011";

  assert.equal(assertObjectId(id, "user id"), id);
  assert.throws(
    () => assertObjectId("not-an-id", "user id"),
    (error) =>
      error instanceof AppError &&
      error.statusCode === 400 &&
      error.message === "Invalid user id",
  );
  assert.throws(
    () => validate(false, "Not allowed", 403),
    (error) => error instanceof AppError && error.statusCode === 403,
  );
});

test("error middleware maps application and persistence validation errors", () => {
  const responseFor = (error) => {
    const response = {
      statusCode: null,
      body: null,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    errorHandler(error, {}, response, (nextError) => {
      throw nextError;
    });
    return response;
  };

  const applicationError = responseFor(new AppError(404, "Missing"));
  assert.equal(applicationError.statusCode, 404);
  assert.deepEqual(applicationError.body, { message: "Missing" });

  const validationError = responseFor({ name: "ValidationError" });
  assert.equal(validationError.statusCode, 400);
  assert.deepEqual(validationError.body, { message: "Invalid request data" });

  const duplicateError = responseFor({ code: 11000 });
  assert.equal(duplicateError.statusCode, 409);
  assert.deepEqual(duplicateError.body, {
    message: "A record with this value already exists",
  });
});
