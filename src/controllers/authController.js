const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

const signToken = (user) =>
  jwt.sign({ id: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

const validatePassword = (password) =>
  password.length >= 6 && /[A-Z]/.test(password) && /[0-9]/.test(password);

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ message: 'All fields required', status: 400 });
  if (name.length < 2 || name.length > 50)
    return res.status(400).json({ message: 'Name must be 2–50 characters', status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ message: 'Invalid email format', status: 400 });
  if (!validatePassword(password))
    return res.status(400).json({
      message: 'Password must be at least 6 characters with one uppercase letter and one number',
      status: 400,
    });

  const exists = await User.findOne({ email }).lean();
  if (exists) return res.status(409).json({ message: 'Email already in use', status: 409 });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  const token = signToken(user);

  res.status(201).json({ user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password required', status: 400 });

  const user = await User.findOne({ email }).lean();
  if (!user) return res.status(401).json({ message: 'Invalid credentials', status: 401 });

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ message: 'Invalid credentials', status: 401 });

  const token = signToken(user);
  res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role }, token });
});
