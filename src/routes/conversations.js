const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getConversations } = require('../controllers/chatController');

router.get('/', authGuard, getConversations);

module.exports = router;
