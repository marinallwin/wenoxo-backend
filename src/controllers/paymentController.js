const Payment = require('../models/Payment');
const { encrypt, decrypt } = require('../services/encryption');
const asyncHandler = require('../middleware/asyncHandler');

const safeDecrypt = (val) => {
  try { return val ? decrypt(val) : null; } catch { return null; }
};

// GET /api/payments (legacy)
exports.getPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.aggregate([
    { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'userInfo' } },
    { $unwind: { path: '$userInfo', preserveNullAndEmptyArrays: true } },
    { $sort: { createdAt: -1 } },
  ]);

  res.json({
    payments: payments.map((p) => ({
      id: p._id,
      user: p.userInfo ? { id: p.userInfo._id, name: p.userInfo.name, email: p.userInfo.email } : null,
      amount: p.amount,
      paymentMethod: safeDecrypt(p.paymentMethodEncrypted),
      transactionId: safeDecrypt(p.transactionIdEncrypted),
      date: p.createdAt,
      status: p.status,
      type: p.type,
    })),
  });
});

// POST /api/payments (legacy)
exports.createPayment = asyncHandler(async (req, res) => {
  const { amount, paymentMethod, transactionId, phone, card, status = 'pending', type } = req.body;
  if (!amount || !type)
    return res.status(400).json({ message: 'amount and type required', status: 400 });

  const payment = await Payment.create({
    userId: req.user.id,
    amount,
    paymentMethodEncrypted: paymentMethod ? encrypt(paymentMethod) : undefined,
    transactionIdEncrypted: transactionId ? encrypt(transactionId) : undefined,
    phoneEncrypted: phone ? encrypt(phone) : undefined,
    cardEncrypted: card ? encrypt(card) : undefined,
    status,
    type,
  });

  res.status(201).json({ id: payment._id, amount: payment.amount, status: payment.status, type: payment.type });
});

// GET /api/v1/payments
exports.getPaymentsV1 = asyncHandler(async (req, res) => {
  const payments = await Payment.aggregate([
    { $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'userInfo' } },
    { $unwind: { path: '$userInfo', preserveNullAndEmptyArrays: true } },
    { $sort: { createdAt: -1 } },
  ]);

  res.json({
    payments: payments.map((p) => ({
      id: p._id,
      user: p.userInfo ? p.userInfo.name : null,
      amount: p.amount,
      paymentMethod: safeDecrypt(p.paymentMethodEncrypted),
      transactionId: safeDecrypt(p.transactionIdEncrypted),
      createdAt: p.createdAt,
      status: p.status,
      type: p.type,
    })),
  });
});

// POST /api/v1/payments
exports.createPaymentV1 = asyncHandler(async (req, res) => {
  const { amount, paymentMethod, transactionId, phone, type = 'sent' } = req.body;

  if (!amount || amount <= 0)
    return res.status(400).json({ message: 'amount must be greater than 0', status: 400 });
  if (!paymentMethod || !paymentMethod.trim())
    return res.status(400).json({ message: 'paymentMethod is required', status: 400 });
  if (!transactionId || !/^[a-zA-Z0-9-_]+$/.test(transactionId))
    return res.status(400).json({ message: 'transactionId must be alphanumeric', status: 400 });

  const payment = await Payment.create({
    userId: req.user.id,
    amount,
    paymentMethodEncrypted: encrypt(paymentMethod),
    transactionIdEncrypted: encrypt(transactionId),
    phoneEncrypted: phone ? encrypt(phone) : undefined,
    status: 'pending',
    type,
  });

  res.status(201).json({
    payment: {
      id: payment._id,
      user: req.user.id,
      amount: payment.amount,
      paymentMethod,
      transactionId,
      createdAt: payment.createdAt,
      status: payment.status,
    },
  });
});
