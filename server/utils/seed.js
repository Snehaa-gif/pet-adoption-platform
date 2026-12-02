// Fills an empty database with demo accounts, pets, reviews, an application and a conversation,
// so the live site has something to explore. Runs only when there are no users yet.
// Demo logins (password for all: Demo@1234):
//   shelter@example.com, shelter2@example.com, foster@example.com, adopter@example.com
const User = require("../models/User");
const Pet = require("../models/Pet");
const Review = require("../models/Review");
const Application = require("../models/Application");
const { Conversation, Message } = require("../models/Conversation");

const DEMO_PASSWORD = "Demo@1234";
const img = (url) => ({ url, type: "image" });

async function seedDemoData() {
  if (await User.estimatedDocumentCount()) return;
  console.log("Empty database: adding demo data");

  const [shelter, shelter2, foster, adopter] = await User.create([
    { name: "Happy Tails Rescue", email: "shelter@example.com", password: DEMO_PASSWORD, role: "shelter", city: "Bengaluru", phone: "+91 80 4000 1234", address: "14 Indiranagar 2nd Stage, Bengaluru 560038", website: "https://example.com", bio: "A volunteer-run rescue rehoming street and surrendered dogs and cats since 2015. Every pet is vaccinated and vet-checked before adoption." },
    { name: "Second Chance Shelter", email: "shelter2@example.com", password: DEMO_PASSWORD, role: "shelter", city: "Mumbai", phone: "+91 22 5000 4321", address: "Plot 7, Andheri East, Mumbai 400069", bio: "We care for senior and special-needs pets and match them with patient, loving homes." },
    { name: "Ananya Rao", email: "foster@example.com", password: DEMO_PASSWORD, role: "foster", city: "Bengaluru", fosterCapacity: 2, bio: "Work from home, have a fenced garden and love fostering puppies until they find their family." },
    { name: "Rahul Mehta", email: "adopter@example.com", password: DEMO_PASSWORD, role: "adopter", city: "Bengaluru", preferredSpecies: ["dog"], notifyNewListings: false },
  ]);

  const base = { owner: shelter._id, city: "Bengaluru" };
  const pets = await Pet.create([
    { ...base, name: "Bruno", species: "dog", breed: "Labrador Retriever", ageMonths: 24, gender: "male", size: "large", color: "Black", vaccinated: true, neutered: true, goodWith: ["kids", "dogs"], adoptionFee: 1500, description: "Bruno is a gentle giant who loves fetch, long walks and belly rubs. House-trained and knows sit, stay and paw.", medicalHistory: "Fully vaccinated (DHPPi, rabies). Neutered March 2026. Dewormed every 3 months.", media: [img("https://images.dog.ceo/breeds/labrador/n02099712_4677.jpg")] },
    { ...base, name: "Daisy", species: "dog", breed: "Beagle", ageMonths: 8, gender: "female", size: "small", color: "Tricolour", vaccinated: true, goodWith: ["kids", "dogs", "cats"], adoptionFee: 1000, description: "Curious, cheerful puppy with a great nose. She'll need a family who enjoys play time and short training sessions.", medicalHistory: "First two vaccine rounds done, booster due next month.", media: [img("https://images.dog.ceo/breeds/beagle/n02088364_9318.jpg"), img("https://images.dog.ceo/breeds/beagle/n02088364_12405.jpg")] },
    { ...base, name: "Storm", species: "dog", breed: "Siberian Husky", ageMonths: 48, gender: "male", size: "large", color: "Grey and white", vaccinated: true, neutered: true, goodWith: ["dogs"], adoptionFee: 2000, description: "Energetic and talkative. Best with an active owner and an air-conditioned home.", medicalHistory: "Healthy. Treated for a skin allergy in 2025, now on a grain-free diet.", media: [img("https://images.dog.ceo/breeds/husky/n02110185_14061.jpg"), img("https://images.dog.ceo/breeds/husky/husky.jpg")] },
    { ...base, name: "Momo", species: "dog", breed: "Pug", ageMonths: 108, gender: "female", size: "small", color: "Fawn", vaccinated: true, neutered: true, goodWith: ["kids", "cats"], description: "A calm senior lady who loves naps on the sofa. Perfect for a quiet home.", medicalHistory: "Mild breathing issues typical of pugs; avoid heat. Dental cleaning done 2026.", media: [img("https://images.dog.ceo/breeds/pug/n02110958_14017.jpg"), img("https://images.dog.ceo/breeds/pug/n02110958_15352.jpg")] },
    { ...base, name: "Sunny", species: "dog", breed: "Golden Retriever", ageMonths: 5, gender: "male", size: "medium", color: "Golden", vaccinated: true, goodWith: ["kids", "dogs", "cats"], adoptionFee: 1500, description: "Fluffy, friendly and always smiling. Currently learning his name and toilet training with his foster mum.", medicalHistory: "Vaccines on schedule.", foster: foster._id, media: [img("https://images.dog.ceo/breeds/retriever-golden/n02099601_4651.jpg")] },
    { ...base, name: "Luna", species: "cat", breed: "Indian Shorthair", ageMonths: 14, gender: "female", size: "small", color: "Tabby", vaccinated: true, neutered: true, goodWith: ["cats"], description: "Shy at first, then a purring lap cat. Uses the litter box perfectly.", medicalHistory: "Spayed, vaccinated, FIV/FeLV negative.", media: [img("https://cdn2.thecatapi.com/images/MTY2ODEyNg.jpg")] },
    { ...base, name: "Mochi", species: "cat", breed: "Persian Mix", ageMonths: 36, gender: "male", size: "medium", color: "White", vaccinated: true, neutered: true, goodWith: ["kids", "cats"], adoptionFee: 800, description: "Fluffy and relaxed, needs brushing a few times a week.", medicalHistory: "Eye drops twice a week for tear staining.", media: [img("https://cdn2.thecatapi.com/images/MTc5OTc4Ng.jpg")] },
    { owner: shelter2._id, city: "Mumbai", name: "Coco", species: "dog", breed: "Shih Tzu", ageMonths: 60, gender: "female", size: "small", color: "Brown and white", vaccinated: true, neutered: true, goodWith: ["kids", "dogs", "cats"], description: "Affectionate lap dog surrendered when her family moved abroad. Great in apartments.", medicalHistory: "Healthy, regular grooming needed.", media: [img("https://images.dog.ceo/breeds/shihtzu/n02086240_9467.jpg"), img("https://images.dog.ceo/breeds/shihtzu/n02086240_3827.jpg")] },
    { owner: shelter2._id, city: "Mumbai", name: "Tiger", species: "cat", breed: "Indian Shorthair", ageMonths: 120, gender: "male", size: "medium", color: "Orange tabby", vaccinated: true, neutered: true, description: "Senior gentleman looking for a peaceful retirement home.", medicalHistory: "Early kidney disease, managed with a renal diet. Checked every 6 months.", media: [img("https://cdn2.thecatapi.com/images/dk2.jpg")] },
    { owner: shelter2._id, city: "Mumbai", name: "Pepper", species: "cat", breed: "Bombay Mix", ageMonths: 6, gender: "female", size: "small", color: "Black", vaccinated: false, goodWith: ["cats", "kids"], description: "Playful kitten who chases everything that moves.", medicalHistory: "First vaccine due this week.", media: [img("https://cdn2.thecatapi.com/images/bar.jpg")] },
    { owner: foster._id, foster: foster._id, city: "Bengaluru", name: "Biscuit", species: "dog", breed: "Indie", ageMonths: 18, gender: "male", size: "small", color: "Black and tan", vaccinated: true, neutered: true, goodWith: ["kids", "dogs"], description: "Rescued from a construction site, now a confident, loyal companion. I'm fostering him until he finds his family.", medicalHistory: "Healed leg fracture (2025), no limp now. Fully vaccinated.", media: [img("https://images.dog.ceo/breeds/mix/sophie_food.jpg")] },
  ]);

  const sunny = pets.find((p) => p.name === "Sunny");
  sunny.fosterUpdates.push(
    { author: shelter._id, note: "Placed in foster care with Ananya Rao.", health: "good" },
    { author: foster._id, note: "Settled in well! Eating 3 meals a day and sleeping through the night.", health: "good", weightKg: 6.5 },
    { author: foster._id, note: "Vet visit for his second vaccine. All good, slight tummy upset for a day.", health: "vet_visit", weightKg: 7.2 }
  );
  await sunny.save();

  // Reviews (and stored averages)
  const reviewData = [
    { author: adopter._id, targetType: "user", target: shelter._id, rating: 5, title: "So caring", comment: "They answered every question and followed up after the adoption. Highly recommend.", verified: true },
    { author: foster._id, targetType: "user", target: shelter._id, rating: 4, title: "Great to foster with", comment: "Supplies and vet visits were always arranged on time.", verified: false },
    { author: adopter._id, targetType: "user", target: shelter2._id, rating: 4, comment: "Lovely staff, the visit was easy to book.", verified: false },
    { author: adopter._id, targetType: "pet", target: pets[0]._id, rating: 5, comment: "Met Bruno on a visit. Such a sweet boy!", verified: true },
  ];
  await Review.create(reviewData);
  await User.updateOne({ _id: shelter._id }, { ratingAvg: 4.5, ratingCount: 2 });
  await User.updateOne({ _id: shelter2._id }, { ratingAvg: 4, ratingCount: 1 });
  await Pet.updateOne({ _id: pets[0]._id }, { ratingAvg: 5, ratingCount: 1 });

  // One application in progress and a conversation about it
  await Application.create({
    pet: pets[0]._id,
    applicant: adopter._id,
    owner: shelter._id,
    status: "info_requested",
    details: { homeType: "house", hasYard: true, hasChildren: true, otherPets: "None", experience: "Grew up with two Labradors.", reason: "We have a garden and work from home, and our kids have wanted a big friendly dog for years." },
    infoRequest: "Could you share a photo of your garden fence and tell us its height?",
    history: [
      { status: "submitted", by: adopter._id },
      { status: "under_review", by: shelter._id },
      { status: "info_requested", note: "Could you share a photo of your garden fence and tell us its height?", by: shelter._id },
    ],
  });
  const conversation = await Conversation.create({ participants: [adopter._id, shelter._id], pet: pets[0]._id });
  const thread = [
    { sender: adopter._id, body: "Hi! Is Bruno good with small children? Ours are 5 and 8." },
    { sender: shelter._id, body: "Hi Rahul, yes, Bruno has lived with a family with kids and is very gentle. Would you like to visit him this weekend?" },
  ];
  for (const [i, m] of thread.entries()) {
    await Message.create({ conversation: conversation._id, ...m, createdAt: new Date(Date.now() - (thread.length - i) * 3600 * 1000) });
  }
  conversation.lastMessage = thread.at(-1).body.slice(0, 120);
  conversation.lastMessageAt = new Date(Date.now() - 3600 * 1000);
  await conversation.save();

  console.log(`Demo data added: 4 accounts (password ${DEMO_PASSWORD}), ${pets.length} pets`);
}

module.exports = seedDemoData;
