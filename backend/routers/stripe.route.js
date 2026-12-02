const router = require('express').Router();
const { getProducts, createCheckoutSession, getSession } = require('../controller/stripe.controller');

router.get('/products', getProducts);
router.post('/create-checkout-session', createCheckoutSession);
router.get('/session/:id', getSession);

module.exports = router;
