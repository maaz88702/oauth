const router = require('express').Router();
const { login_post, googleLogin } = require("../controller/login.controller");

router.post('/',login_post)
router.get('/google', googleLogin)

module.exports = router;

