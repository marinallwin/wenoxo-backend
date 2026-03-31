const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');

exports.getUsers = asyncHandler(async (req, res) => {
  const { search } = req.query;

  const filter = { _id: { $ne: req.user.id } };
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).select('-passwordHash').lean();

  res.json({
    users: users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    })),
  });
});
