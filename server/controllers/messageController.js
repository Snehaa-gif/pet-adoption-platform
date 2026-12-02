const mongoose = require("mongoose");
const { Conversation, Message } = require("../models/Conversation");
const User = require("../models/User");
const Pet = require("../models/Pet");
const AppError = require("../utils/AppError");
const { found, sameId } = require("../utils/helpers");

async function loadConversation(req) {
  const conversation = found(await Conversation.findById(req.params.id), "Conversation");
  if (!conversation.participants.some((p) => sameId(p, req.user))) throw new AppError("This isn't your conversation", 403);
  return conversation;
}

// GET /api/conversations   (my threads, newest first, with the other person and unread count)
async function listConversations(req, res) {
  const conversations = await Conversation.find({ participants: req.user._id })
    .sort({ lastMessageAt: -1 })
    .populate("participants", "name role city")
    .populate("pet", "name media species")
    .lean();
  const unread = await Message.aggregate([
    { $match: { conversation: { $in: conversations.map((c) => c._id) }, sender: { $ne: req.user._id }, readAt: null } },
    { $group: { _id: "$conversation", n: { $sum: 1 } } },
  ]);
  const unreadBy = Object.fromEntries(unread.map((u) => [String(u._id), u.n]));
  res.json({
    success: true,
    conversations: conversations.map((c) => ({
      ...c,
      other: c.participants.find((p) => !sameId(p, req.user)),
      unread: unreadBy[String(c._id)] || 0,
    })),
  });
}

// POST /api/conversations  { recipientId, petId?, body }   (start or continue a thread)
async function startConversation(req, res) {
  const { recipientId, petId, body } = req.body;
  if (!mongoose.isValidObjectId(recipientId)) throw new AppError("Choose who to message");
  if (sameId(recipientId, req.user)) throw new AppError("You can't message yourself");
  if (!body?.trim()) throw new AppError("Write a message");
  found(await User.exists({ _id: recipientId }), "Recipient");
  if (petId) found(await Pet.exists({ _id: petId }), "Pet");

  let conversation = await Conversation.findOne({ participants: { $all: [req.user._id, recipientId], $size: 2 }, pet: petId || null });
  if (!conversation) conversation = await Conversation.create({ participants: [req.user._id, recipientId], pet: petId || null });

  const message = await Message.create({ conversation: conversation._id, sender: req.user._id, body: body.trim() });
  conversation.lastMessage = message.body.slice(0, 120);
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();
  res.status(201).json({ success: true, conversationId: conversation._id, message });
}

// GET /api/conversations/:id/messages?after=<iso date>   (marks the other person's messages as read)
async function getMessages(req, res) {
  const conversation = await loadConversation(req);
  const filter = { conversation: conversation._id };
  if (req.query.after) filter.createdAt = { $gt: new Date(req.query.after) };
  const messages = await Message.find(filter).sort({ createdAt: 1 }).limit(500);
  await Message.updateMany({ conversation: conversation._id, sender: { $ne: req.user._id }, readAt: null }, { readAt: new Date() });
  await conversation.populate([{ path: "participants", select: "name role city phone email" }, { path: "pet", select: "name media species status" }]);
  res.json({ success: true, conversation, messages });
}

// POST /api/conversations/:id/messages  { body }
async function sendMessage(req, res) {
  const conversation = await loadConversation(req);
  if (!req.body.body?.trim()) throw new AppError("Write a message");
  const message = await Message.create({ conversation: conversation._id, sender: req.user._id, body: req.body.body.trim() });
  conversation.lastMessage = message.body.slice(0, 120);
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();
  res.status(201).json({ success: true, message });
}

module.exports = { listConversations, startConversation, getMessages, sendMessage };
