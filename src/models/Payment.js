const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  amount: { type: Number, required: true },
  paymentMethodEncrypted: { type: String },
  transactionIdEncrypted: { type: String },
  phoneEncrypted: { type: String },
  cardEncrypted: { type: String },
  status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'pending', index: true },
  type: { type: String, enum: ['sent', 'received'], required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model('Payment', paymentSchema);
