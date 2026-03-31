const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getPayments, createPayment } = require('../controllers/paymentController');

router.get('/', authGuard, getPayments);
router.post('/', authGuard, createPayment);

module.exports = router;
