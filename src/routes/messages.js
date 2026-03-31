const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getMessages, sendMessage } = require('../controllers/chatController');

router.get('/:conversationId', authGuard, getMessages);
router.post('/', authGuard, sendMessage);

module.exports = router;
