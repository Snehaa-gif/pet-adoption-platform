require("dotenv").config({ quiet: true });
const settings = require("./config/settings");
const connectDB = require("./config/db");
const seedDemoData = require("./utils/seed");
const app = require("./app");

async function start() {
  await connectDB();
  if (settings.seedDemo) await seedDemoData();
  app.listen(settings.port, () => console.log(`PawHaven API running on port ${settings.port}`));
}

start().catch((err) => {
  console.error("Could not start the server:", err.message);
  process.exit(1);
});
