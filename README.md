# PawHaven - Pet Adoption Platform

A full-stack (MERN) platform where shelters and foster parents list pets for adoption, and adopters search, apply, message shelters, book visits and leave reviews.

- **Live site:** https://willowy-conkies-4a7ff4.netlify.app
- **API:** https://pawhaven-api-h2mi.onrender.com (the free server sleeps when idle, so the first request can take up to a minute)

**Demo accounts** (password for all: `Demo@1234`): `adopter@example.com`, `shelter@example.com`, `shelter2@example.com`, `foster@example.com`. The login page has one-click buttons for them.

## Features

**Pet listings**
- Shelters and foster parents create and manage a profile for each pet: name, type, breed, age, gender, size, colour, city, description, medical history, vaccinated / neutered, good with kids / dogs / cats, adoption fee
- Upload up to 12 photos and videos per pet (stored in MongoDB GridFS, videos stream with seeking), or add them by link; reorder and remove
- Status: available, adoption pending (while a meet-and-greet is planned) or adopted

**Search and filtering**
- Free-text search across name, breed, colour, city and description
- Filters: type, breed, age group (baby / young / adult / senior), size, gender, location, good with, vaccinated, neutered, in foster care, include adopted
- Sort by best match (relevance score), newest, nearest (your city first), youngest, oldest, name, top rated
- Filters live in the URL, so a search can be bookmarked or shared; results are paginated

**Application management**
- Adopters apply from the pet page (home type, yard, children, other pets, experience, reason)
- Shelters review: start review, ask for more information, schedule a meet-and-greet (date, place, note), approve or decline
- Adopters answer information requests and can withdraw; both sides see a progress bar and history
- Approving an application marks the pet adopted and declines the other open applications automatically
- Emails at every step (new application, status changes, answers)

**Connecting adopters with shelters**
- Messaging between adopters, shelters and foster parents, with unread counts and read receipts (new messages are checked every few seconds)
- Book a visit to meet a pet; the shelter confirms, declines or marks it done; the visitor can cancel
- Contact details (phone, email, address) for logged-in users; shelter and foster parent directory filtered by city

**Fostering**
- Sign up as a foster parent, list pets you are fostering, set how many pets you can take
- Shelters place a pet with a foster parent (who is emailed) and can end foster care
- Foster parents and shelters post progress updates (note, health, weight) shown as a timeline
- Foster parents can update the profile of pets in their care

**Reviews**
- Rate (1-5 stars) and review shelters, foster parents and pets; one review per person, editable
- Rating summary with a star breakdown; filter by stars or verified reviews, sort by newest / oldest / highest / lowest
- "Verified" badge when the reviewer applied to or visited that shelter or pet

**User features**
- Secure registration and login (bcrypt password hashing, JWT, rate limiting on login and sign-up)
- Three account types: adopter, shelter, foster parent, each with its own dashboard
- Profile settings, change password, favourite pets
- Email preferences: new listing alerts (optionally only for certain types of pet) and application updates

## Tech stack

- **Front end:** React 19, React Router, Tailwind CSS v4, Vite
- **Back end:** Node.js, Express 5, MongoDB with Mongoose, GridFS for photos and videos
- **Auth and security:** JWT, bcryptjs, helmet, CORS allow-list, express-rate-limit
- **Email:** Brevo email API, or any SMTP server through Nodemailer

## Project structure

```
server/
  server.js                 starts the API (connects to MongoDB, adds demo data to an empty database)
  app.js                    Express setup: security headers, CORS, JSON, routes, errors
  config/                   settings from environment variables, database connection
  models/                   User, Pet, Application, Review, Conversation + Message, Visit
  controllers/              auth, users, pets, applications, reviews, messages, visits, media
  routes/index.js           every endpoint
  middleware/               login check, roles, error handling
  utils/                    emails, photo/video storage, demo data, helpers
client/
  src/pages/                Home, Pets (search), PetDetails, Shelters, Profile, Login, Register, Messages
  src/pages/dashboard/      Overview, Our pets, Applications, Visits, Fostering, Favourites, Settings
  src/components/           pet card, pet form, gallery, reviews, contact form, navbar, shared UI
  src/context/              logged-in user, notifications
  src/lib/                  API calls, formatting
```

## API

All endpoints start with `/api`. Send the token from login as `Authorization: Bearer <token>`. Errors look like `{ "success": false, "message": "..." }`.

| Method | Endpoint | Who | What it does |
| --- | --- | --- | --- |
| POST | `/auth/register` | anyone | Create an account `{ name, email, password, role, city, phone }` |
| POST | `/auth/login` | anyone | Log in `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | logged in | Current user |
| PATCH | `/users/me` | logged in | Update profile and email preferences |
| PATCH | `/users/me/password` | logged in | Change password |
| GET | `/users/me/summary` | logged in | Dashboard numbers |
| GET / POST / DELETE | `/users/me/favorites[/:petId]` | logged in | List, add, remove favourites |
| GET | `/users/shelters?city=&q=&sort=` | anyone | Shelter directory |
| GET | `/users/fosters?city=` | anyone | Foster parent directory |
| GET | `/users/:id` | anyone | Shelter / foster profile with their pets |
| GET | `/pets` | anyone | Search (see filters above): `q, species, breed, size, gender, ageGroup, minAge, maxAge, city, goodWith, vaccinated, neutered, fostered, status, sort, near, page, limit` |
| GET | `/pets/meta` | anyone | Breeds and cities for the filters |
| GET | `/pets/:id` | anyone | Pet details |
| POST | `/pets` | shelter, foster | List a pet |
| PATCH / DELETE | `/pets/:id` | owner (foster parent can edit) | Update or remove |
| GET | `/pets/mine` | shelter, foster | My listings with open application counts |
| GET | `/pets/fostering` | shelter, foster | Pets in foster care I look after or placed |
| PATCH | `/pets/:id/foster` | shelter | Place with a foster parent `{ fosterId }` or end `{ fosterId: null }` |
| POST | `/pets/:id/updates` | foster parent, owner | Progress update `{ note, health, weightKg }` |
| POST | `/media` | shelter, foster | Upload a photo or video (multipart field `file`, max 30 MB) |
| GET | `/media/:id` | anyone | Stream a photo or video (supports Range) |
| POST | `/applications` | logged in | Apply `{ petId, details }` |
| GET | `/applications/mine` · `/applications/received` | logged in | My applications · applications for my pets |
| GET | `/applications/:id` | applicant, owner | One application with history |
| PATCH | `/applications/:id/status` | owner | `{ status: under_review / info_requested / meet_scheduled / approved / rejected, note, infoRequest, meeting }` |
| PATCH | `/applications/:id/respond` · `/withdraw` | applicant | Answer a question · withdraw |
| GET | `/reviews?targetType=user\|pet&target=&rating=&minRating=&verified=&sort=&page=` | anyone | Reviews with summary |
| POST | `/reviews` | logged in | Create or update my review `{ targetType, target, rating, title, comment }` |
| DELETE | `/reviews/:id` | author | Delete my review |
| GET / POST | `/conversations` | logged in | My conversations · start one `{ recipientId, petId, body }` |
| GET / POST | `/conversations/:id/messages` | participants | Read (marks as read) · send `{ body }` |
| POST | `/visits` | logged in | Request a visit `{ petId, requestedFor, note }` |
| GET | `/visits?as=visitor\|owner` | logged in | My visits |
| PATCH | `/visits/:id` | owner / visitor | Owner: confirmed / declined / completed; visitor: cancelled |

## Run locally

Needs Node.js 20+ and a MongoDB database (local or Atlas).

```bash
# API
cd server
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000 (demo data is added to an empty database)

# Website (new terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

Without `BREVO_API_KEY` or SMTP settings, emails are printed in the API console.

## Deployment

- **API on Render:** web service with root directory `server`, build `npm install`, start `npm start`. Environment variables: `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (the Netlify address), `BREVO_API_KEY` and `MAIL_FROM`, `NODE_ENV=production`. Data is stored in the `pawhaven` database (`DB_NAME`).
- **Website on Netlify:** `cd client && VITE_API_URL=<render address> npm run build`, then deploy the `dist` folder. `public/_redirects` sends every path to the React app.
