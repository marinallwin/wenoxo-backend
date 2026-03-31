const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  contentEncrypted: { type: String, default: '' },
  type: { type: String, enum: ['text', 'image', 'file', 'audio'], default: 'text' },
  fileUrl: { type: String },
  fileName: { type: String },
  status: { type: String, enum: ['sent', 'delivered', 'read'], default: 'sent', index: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model('Message', messageSchema);
