const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const { genToken } = require('../config/jwt');
const { passwordPolicyError } = require('../utils/passwordPolicy');

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

const signup_post = async (req, res) => {
  try {
    const { name, email, password, phone, gender, age, address } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }

    const passwordError = passwordPolicyError(password);
    if (passwordError) return res.status(400).json({ success: false, message: passwordError });

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      phone,
      gender,
      age,
      address,
      authProviders: []
    });

    const token = genToken(user._id, user.email, user.role, user.authVersion);
    res.cookie('token', token, cookieOptions);

    return res.status(201).json({
      success: true,
      message: 'New user created successfully',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const signup_delete = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, message: 'User deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

const signup_patch = async (req, res) => {
  try {
    const update = { ...req.body };

    if (update.password) {
      update.password = await bcrypt.hash(update.password, 10);
    }

    if (update.email) {
      update.email = update.email.toLowerCase().trim();
    }

    const updatedUser = await User.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });

    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    return res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { signup_post, signup_delete, signup_patch };
