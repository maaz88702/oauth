const router = require('express').Router();
const { cart_get, cart_post, cart_delete, cart_patch } = require('../controller/cart.controller');

router.get('/', cart_get);
router.post('/', cart_post);
router.patch('/:id', cart_patch);
router.delete('/:id', cart_delete);

module.exports = router;
