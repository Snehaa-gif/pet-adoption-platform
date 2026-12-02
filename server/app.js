const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const settings = require("./config/settings");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errors");

const app = express();

app.set("trust proxy", 1); // behind Render's proxy: needed for rate limiting by IP
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // photos are shown on the front-end's domain
app.use(
  cors({
    origin(origin, callback) {
      // Allow the front-end, local development and tools without an Origin header (Postman, curl)
      const allowed = !origin || settings.clientUrls.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin);
      callback(null, allowed);
    },
  })
);
app.use(express.json({ limit: "200kb" }));
if (!settings.isProduction) app.use(morgan("dev"));

app.get("/", (req, res) => res.json({ success: true, name: "PawHaven API", docs: "See README.md for every endpoint", health: "/api/health" }));
app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
