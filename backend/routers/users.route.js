const router = require('express').Router();
const { getUsers, getCurrentUser } = require('../controller/users.controller');
const { auth } = require('../middleware/auth.middleware');

router.get('/me', auth, getCurrentUser);
router.get('/', auth, getUsers);

module.exports = router;
