const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
require("dotenv").config();
const connectDatabase = require("./config/database");
const { check } = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");
const { apiRateLimit } = require("./middleware/rateLimit");
const User = require("./models/userModel");
const createCallHandler = require("./socket/callHandler");
const expireMessages = require("./utils/expireMessages");

const app = express();
const server = http.createServer(app);
const origin = process.env.CLIENT_URL || "http://localhost:3000";
const io = new Server(server, { cors: { origin } });

io.use((socket, next) => {
  try {
    socket.user = check(socket.handshake.auth.token);
    next();
  } catch {
    next(new Error("unauthorized"));
  }
});
const registerCallHandler = createCallHandler(io);
let expiringMessages = false;
const expireDueMessages = async () => {
  if (expiringMessages) return;
  expiringMessages = true;
  try {
    await expireMessages(io);
  } catch (error) {
    console.error("Could not expire disappearing messages:", error);
  } finally {
    expiringMessages = false;
  }
};
io.on("connection", async (socket) => {
  const userId = socket.user._id;
  socket.join(userId);
  await User.findByIdAndUpdate(userId, {
    isOnline: true,
    lastSeen: new Date(),
  });
  io.emit("presenceChanged", { userId, isOnline: true, lastSeen: new Date() });
  registerCallHandler(socket);

  socket.on("disconnect", async () => {
    const lastSeen = new Date();
    await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
    io.emit("presenceChanged", { userId, isOnline: false, lastSeen });
  });
});
app.set("io", io);

app.use(cors({ origin }));
app.use("/user", apiRateLimit);
app.use("/message", apiRateLimit);
app.use("/group", apiRateLimit);
app.use("/status", apiRateLimit);
app.use("/call", apiRateLimit);
app.use("/upload", apiRateLimit);
app.use(express.json({ limit: "1mb" }));
app.use("/user", require("./routes/userRoutes"));
app.use("/message", require("./routes/messageRoutes"));
app.use("/group", require("./routes/groupRoutes"));
app.use("/status", require("./routes/statusRoutes"));
app.use("/call", require("./routes/callRoutes"));
app.use("/upload", require("./routes/uploadRoutes"));
// for default route
app.get("/", (req, res) => res.send("Chatzio API"));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const startServer = async () => {
  await connectDatabase();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORT, () => {
      server.off("error", reject);
      resolve();
    });
  });
  console.log("Server is running on port " + PORT);
  void expireDueMessages();
  setInterval(() => void expireDueMessages(), 1000);
};

void startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exitCode = 1;
});
