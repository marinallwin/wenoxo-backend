const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const { register, login } = require('../controllers/authController');

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { message: 'Too many requests', status: 429 } });

router.post('/register', limiter, register);
router.post('/login', limiter, login);

module.exports = router;
