const mongoose = require('mongoose');
const Message = require('../models/Message');
const { encrypt, decrypt } = require('../services/encryption');
const asyncHandler = require('../middleware/asyncHandler');

const safeDecrypt = (val) => {
  try { return val ? decrypt(val) : ''; } catch { return ''; }
};

const formatMessage = (m) => ({
  id: m._id,
  senderId: m.fromUserId,
  type: m.type,
  text: safeDecrypt(m.contentEncrypted),
  fileUrl: m.fileUrl || null,
  fileName: m.fileName || null,
  audioUrl: m.type === 'audio' ? m.fileUrl : null,
  timestamp: m.createdAt,
  status: m.status,
});

exports.getConversations = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);

  const conversations = await Message.aggregate([
    { $match: { $or: [{ fromUserId: userId }, { toUserId: userId }] } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: { $cond: [{ $eq: ['$fromUserId', userId] }, '$toUserId', '$fromUserId'] },
        lastMessage: { $first: '$contentEncrypted' },
        lastTime: { $first: '$createdAt' },
        unread: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$toUserId', userId] }, { $ne: ['$status', 'read'] }] },
              1,
              0,
            ],
          },
        },
      },
    },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'userInfo' } },
    { $unwind: '$userInfo' },
  ]);

  const result = conversations.map((c) => {
    const decrypted = safeDecrypt(c.lastMessage);
    return {
      id: c._id,
      userId: c._id,
      name: c.userInfo.name,
      lastMessage: decrypted.length > 60 ? decrypted.slice(0, 60) : decrypted,
      lastTime: c.lastTime,
      unread: c.unread,
    };
  });

  res.json({ conversations: result });
});

exports.getMessages = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user.id);
  const otherId = new mongoose.Types.ObjectId(req.params.conversationId);

  const messages = await Message.find({
    $or: [
      { fromUserId: userId, toUserId: otherId },
      { fromUserId: otherId, toUserId: userId },
    ],
  }).sort({ createdAt: 1 }).lean();

  res.json({ messages: messages.map(formatMessage) });
});

exports.sendMessage = asyncHandler(async (req, res) => {
  const { conversationId, type = 'text', text, fileUrl, fileName, audioUrl } = req.body;
  if (!conversationId)
    return res.status(400).json({ message: 'conversationId required', status: 400 });

  const message = await Message.create({
    fromUserId: req.user.id,
    toUserId: conversationId,
    contentEncrypted: text ? encrypt(text) : '',
    type,
    fileUrl: fileUrl || audioUrl || null,
    fileName: fileName || null,
    status: 'sent',
  });

  res.status(201).json({ message: formatMessage(message) });
});
