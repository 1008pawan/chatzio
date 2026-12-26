const User = require("../models/userModel");
const { hash, verify, sign } = require("../middleware/auth");
const { assert, assertObjectId } = require("../utils/validation");

const addUser = async (req, res) => {
  const { fullName, username, password, gender, profilePhoto } = req.body;
  assert(
    typeof password === "string" &&
      password.length >= 8 &&
      typeof username === "string",
    "Username and 8+ character password required",
  );
  assert(!(await User.exists({ username })), "Username already taken", 409);
  const hashedPassword = hash(password);
  await User.create({
    fullName,
    username,
    gender,
    profilePhoto,
    password: hashedPassword,
  });
  res.status(201).json({ message: "Account created" });
};

const authenticate = async (req, res) => {
  const { username, password } = req.body;
  assert(
    typeof username === "string" && typeof password === "string",
    "Invalid input",
  );
  const user = (await User.find({ username })).find((u) =>
    verify(password, u.password),
  );
  assert(user, "Invalid credentials", 401);
  if (!user.password.startsWith("scrypt:")) {
    user.password = hash(password);
    await user.save();
  }
  res.json({ token: sign(user) });
};

const getAllUsers = async (req, res) =>
  res.json(await User.find({ _id: { $ne: req.user._id } }).select("-password"));

const getUserById = async (req, res) => {
  assertObjectId(req.params.id, "user id");
  const user = await User.findById(req.params.id).select("-password");
  assert(user, "User not found", 404);
  res.json(user);
};

const updateUser = async (req, res) => {
  assert(req.params.id === req.user._id, "Not allowed", 403);
  const { fullName, profilePhoto, statusMessage } = req.body;
  assert(
    typeof statusMessage !== "string" || statusMessage.length <= 160,
    "Status is too long",
  );
  res.json(
    await User.findByIdAndUpdate(
      req.user._id,
      { fullName, profilePhoto, statusMessage },
      { new: true, runValidators: true },
    ).select("-password"),
  );
};

const deleteUser = async (req, res) => {
  assert(req.params.id === req.user._id, "Not allowed", 403);
  await User.findByIdAndDelete(req.user._id);
  res.json({ message: "Deleted" });
};

module.exports = {
  addUser,
  authenticate,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
};
