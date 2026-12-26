const mongoose = require("mongoose");

require("dotenv").config();

const url = process.env.DB_URL;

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

mongoose
  .connect(url)

  .then(async () => {
    console.log("Connected to mongoDB");
    await removeMessageExpiryIndex();
  })
  .catch((err) => {
    console.error("MongoDB connection or message-retention migration failed:", err);
  });

module.exports = mongoose;
