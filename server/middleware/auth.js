const jwt = require("jsonwebtoken");
const settings = require("../config/settings");
const User = require("../models/User");
const AppError = require("../utils/AppError");

// Read "Authorization: Bearer <token>" and load the user
async function readUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, settings.jwtSecret);
    return await User.findById(payload.id);
  } catch {
    return null;
  }
}

// Only logged-in users
async function protect(req, res, next) {
  const user = await readUser(req);
  if (!user) throw new AppError("Please log in to continue", 401);
  req.user = user;
  next();
}

// Logged-in user if there is one, otherwise carry on as a guest
async function optionalAuth(req, res, next) {
  req.user = await readUser(req);
  next();
}

// Only users with one of these roles, e.g. requireRole("shelter", "foster")
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(`Only ${roles.join(" or ")} accounts can do this`, 403);
    }
    next();
  };
}

function signToken(user) {
  return jwt.sign({ id: user._id.toString() }, settings.jwtSecret, { expiresIn: settings.jwtExpiresIn });
}

module.exports = { protect, optionalAuth, requireRole, signToken };
