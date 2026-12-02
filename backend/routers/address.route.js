const router=require("express").Router();
const { address_post, address_get }=require('../controller/address.controller')

router.post('/',address_post)
router.get('/',address_get)


module.exports = router;