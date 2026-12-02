const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User.model');
const connectDB = require('../config/conn');

const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').toLowerCase().trim();
const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
const name = process.argv[4] || process.env.ADMIN_NAME || 'Store Admin';

if (!email || !password) {
  console.error('Usage: npm run admin:create -- <email> <password> [name]');
  process.exit(1);
}

const run = async () => {
  await connectDB();

  let user = await User.findOne({ email });
  const hashedPassword = await bcrypt.hash(password, 10);

  if (user) {
    user.role = 'admin';
    user.password = hashedPassword;
    if (process.argv[4] || process.env.ADMIN_NAME) user.name = name;
    await user.save();
    console.log(`Promoted ${email} to admin.`);
  } else {
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
      authProviders: []
    });
    console.log(`Created admin account ${email}.`);
  }

  console.log('You can now sign in and open /dashboard.');
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Unable to create admin:', error.message);
  await mongoose.disconnect().catch(() => null);
  process.exit(1);
});
