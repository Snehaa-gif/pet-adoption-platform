// All settings read from environment variables in one place.
const isProduction = process.env.NODE_ENV === "production";

const settings = {
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/pawhaven",
  // Lets one MongoDB cluster hold several projects: data goes in this database
  dbName: process.env.DB_NAME || "pawhaven",
  jwtSecret: process.env.JWT_SECRET || (isProduction ? "" : "dev-only-secret-change-me"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  // Front-end address(es), comma separated: used for CORS and for links in emails
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((url) => url.trim().replace(/\/$/, ""))
    .filter(Boolean),
  // Fill an empty database with demo shelters, pets and accounts (set SEED_DEMO=false to turn off)
  seedDemo: process.env.SEED_DEMO !== "false",
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 30,
};

settings.clientUrl = settings.clientUrls[0];

if (isProduction && !settings.jwtSecret) {
  throw new Error("JWT_SECRET must be set in production");
}

module.exports = settings;
