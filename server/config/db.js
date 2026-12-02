const mongoose = require("mongoose");
const settings = require("./settings");

async function connectDB() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(settings.mongoUri, { dbName: settings.dbName });
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}

module.exports = connectDB;
