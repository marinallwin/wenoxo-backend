const asyncHandler = require('../middleware/asyncHandler');

exports.uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded', status: 400 });
  const url = `http://localhost:${process.env.PORT || 5000}/uploads/${req.file.filename}`;
  res.json({ url });
});
