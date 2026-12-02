const { OrderItem_post, OrderItem_get } = require('../controller/orderItem.controller');

const router=require('express').Router();

router.post('/',OrderItem_post)
router.get('/',OrderItem_get)

module.exports=router;