const router = require('express').Router();
const authGuard = require('../middleware/authGuard');
const { getPaymentsV1, createPaymentV1 } = require('../controllers/paymentController');

router.get('/', authGuard, getPaymentsV1);
router.post('/', authGuard, createPaymentV1);

module.exports = router;
