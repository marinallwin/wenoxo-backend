const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getUsers } = require('../controllers/userController');

router.get('/', authGuard, getUsers);

module.exports = router;
