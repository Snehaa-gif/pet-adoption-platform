const User = require("../models/User");
const AppError = require("../utils/AppError");
const notifications = require("../utils/notifications");
const { signToken } = require("../middleware/auth");

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// POST /api/auth/register
async function register(req, res) {
  const { name, email, password, role = "adopter", city, phone } = req.body;
  if (!name || !email || !password) throw new AppError("Name, email and password are required");
  if (!PASSWORD_RULE.test(password)) throw new AppError("Password needs at least 8 characters, including a letter and a number");
  if (!User.ROLES.includes(role)) throw new AppError("Choose adopter, shelter or foster");

  const user = await User.create({ name, email, password, role, city, phone });
  notifications.welcome(user);
  res.status(201).json({ success: true, token: signToken(user), user: user.toPublic() });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError("Email and password are required");
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  if (!user || !(await user.comparePassword(password))) throw new AppError("Wrong email or password", 401);
  res.json({ success: true, token: signToken(user), user: user.toPublic() });
}

// GET /api/auth/me
async function me(req, res) {
  const user = req.user;
  res.json({
    success: true,
    user: {
      ...user.toPublic(),
      favorites: user.favorites,
      notifyNewListings: user.notifyNewListings,
      notifyApplicationUpdates: user.notifyApplicationUpdates,
      preferredSpecies: user.preferredSpecies,
    },
  });
}

module.exports = { register, login, me, PASSWORD_RULE };
