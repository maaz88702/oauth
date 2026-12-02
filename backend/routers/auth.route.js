const router = require('express').Router();
const { passport, isGoogleConfigured } = require('../config/passport');
const { genToken } = require('../config/jwt');

const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
const notConfigured = (req, res) =>
  res.status(501).json({ success: false, message: 'Google OAuth is not configured' });

const logout = (req, res) => {
  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  };

  res.clearCookie('token', cookieOptions);
  res.clearCookie('sid', cookieOptions);

  return res.status(200).json({ success: true, message: 'Logged out successfully' });
};

router.post('/logout', logout);
router.get('/google', isGoogleConfigured ? passport.authenticate('google', { scope: ['profile', 'email'] }) : notConfigured);

router.get(
  '/google/callback',
  isGoogleConfigured
    ? passport.authenticate('google', { failureRedirect: `${clientUrl}/login?error=google`, session: true })
    : notConfigured,
  (req, res) => {
    try {
        const token = genToken(req.user._id, req.user.email, req.user.role, req.user.authVersion);

      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      return res.redirect(clientUrl);
    } catch (error) {
      return res.redirect(`${clientUrl}/login?error=token`);
    }
  }
);

module.exports = router;
