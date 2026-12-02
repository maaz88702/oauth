const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const { genToken } = require('../config/jwt');

const login_post = async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return res.status(400).json({ message: 'Email and password are required', success: false });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user || !user.password) {
      return res.status(401).json({ message: 'Invalid email or password', success: false });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password', success: false });
    }

    const token = genToken(user._id, user.email, user.role, user.authVersion);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      message: 'Login successful',
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token
    });
  } catch (error) {
    return res.status(500).json({ message: error.message, success: false });
  }
};

const googleLogin = (req, res) => res.redirect('/auth/google');

module.exports = { login_post, googleLogin };
