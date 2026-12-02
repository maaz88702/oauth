const router=require("express").Router();
const { category_get, category_post } = require("../controller/category.controller");


router.get('/',category_get)
router.post('/',category_post)

module.exports = router;