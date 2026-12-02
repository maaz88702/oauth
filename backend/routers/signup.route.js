const router = require('express').Router();
const {signup_post, signup_delete, signup_patch}=require('../controller/signup.controller')


router.post('/',signup_post)
router.delete('/:id',signup_delete)
router.patch('/:id',signup_patch)

module.exports = router;