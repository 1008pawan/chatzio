const mongoose = require("mongoose");

require("dotenv").config();

const removeMessageExpiryIndex = async () => {
  const collections = await mongoose.connection.db
    .listCollections({ name: "messages" }, { nameOnly: true })
    .toArray();
  if (!collections.length) return;

  const collection = mongoose.connection.collection("messages");
  const indexes = await collection.indexes();
  const expiryIndexes = indexes.filter(
    (index) =>
      index.key.createdAt === 1 &&
      typeof index.expireAfterSeconds === "number",
  );
  for (const index of expiryIndexes) {
    await collection.dropIndex(index.name);
    console.log("Removed automatic message expiry index:", index.name);
  }
};

const connectDatabase = async () => {
  if (!process.env.DB_URL) throw new Error("DB_URL is required");

  await mongoose.connect(process.env.DB_URL);
  console.log("Connected to MongoDB");
  try {
    await removeMessageExpiryIndex();
  } catch (error) {
    console.error("Message-retention index migration failed:", error);
  }
};

module.exports = connectDatabase;
