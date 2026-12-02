// Every API endpoint, grouped by feature
const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const settings = require("../config/settings");
const { protect, optionalAuth, requireRole } = require("../middleware/auth");
const auth = require("../controllers/authController");
const users = require("../controllers/userController");
const pets = require("../controllers/petController");
const applications = require("../controllers/applicationController");
const reviews = require("../controllers/reviewController");
const messages = require("../controllers/messageController");
const visits = require("../controllers/visitController");
const media = require("../controllers/mediaController");
const AppError = require("../utils/AppError");

const router = express.Router();
const listers = requireRole("shelter", "foster");

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { success: false, message: "Too many attempts, please try again in 15 minutes" } });
const writeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { success: false, message: "Slow down a little and try again" } });

// Uploads are kept in memory and then stored in MongoDB; only images and videos are accepted
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: settings.maxUploadMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    /^(image|video)\//.test(file.mimetype) ? cb(null, true) : cb(new AppError("Only photos and videos can be uploaded")),
});

router.get("/health", (req, res) => res.json({ success: true, status: "ok" }));

// Accounts
router.post("/auth/register", authLimiter, auth.register);
router.post("/auth/login", authLimiter, auth.login);
router.get("/auth/me", protect, auth.me);

// My profile, favourites and dashboard numbers
router.patch("/users/me", protect, users.updateMe);
router.patch("/users/me/password", protect, authLimiter, users.changePassword);
router.get("/users/me/summary", protect, users.summary);
router.get("/users/me/favorites", protect, users.getFavorites);
router.post("/users/me/favorites/:petId", protect, users.addFavorite);
router.delete("/users/me/favorites/:petId", protect, users.removeFavorite);
// Shelters and foster parents
router.get("/users/shelters", users.listShelters);
router.get("/users/fosters", users.listFosters);
router.get("/users/:id", users.getProfile);

// Pets
router.get("/pets", pets.searchPets);
router.get("/pets/meta", pets.filterOptions);
router.get("/pets/mine", protect, listers, pets.myPets);
router.get("/pets/fostering", protect, listers, pets.fosteringPets);
router.post("/pets", protect, listers, writeLimiter, pets.createPet);
router.get("/pets/:id", optionalAuth, pets.getPet);
router.patch("/pets/:id", protect, listers, pets.updatePet);
router.delete("/pets/:id", protect, listers, pets.deletePet);
router.patch("/pets/:id/foster", protect, requireRole("shelter"), pets.assignFoster);
router.post("/pets/:id/updates", protect, listers, pets.addFosterUpdate);

// Photos and videos
router.post("/media", protect, listers, writeLimiter, upload.single("file"), media.upload);
router.get("/media/:id", media.stream);

// Adoption applications
router.post("/applications", protect, writeLimiter, applications.apply);
router.get("/applications/mine", protect, applications.myApplications);
router.get("/applications/received", protect, listers, applications.receivedApplications);
router.get("/applications/:id", protect, applications.getApplication);
router.patch("/applications/:id/status", protect, listers, applications.updateStatus);
router.patch("/applications/:id/respond", protect, applications.respond);
router.patch("/applications/:id/withdraw", protect, applications.withdraw);

// Reviews and ratings
router.get("/reviews", reviews.listReviews);
router.post("/reviews", protect, writeLimiter, reviews.saveReview);
router.delete("/reviews/:id", protect, reviews.deleteReview);

// Messages
router.get("/conversations", protect, messages.listConversations);
router.post("/conversations", protect, writeLimiter, messages.startConversation);
router.get("/conversations/:id/messages", protect, messages.getMessages);
router.post("/conversations/:id/messages", protect, writeLimiter, messages.sendMessage);

// Visits to meet a pet
router.post("/visits", protect, writeLimiter, visits.requestVisit);
router.get("/visits", protect, visits.listVisits);
router.patch("/visits/:id", protect, visits.updateVisit);

module.exports = router;
