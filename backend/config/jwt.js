const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || process.env.JWT;

  if (!secret) {
    throw new Error('JWT_SECRET is not defined. Add it to your .env file.');
  }

  return secret;
};

const genToken = (id, email, role, authVersion = 0) => {
  const payload = email ? { id, email } : { id };

  if (role) {
    payload.role = role;
  }
  payload.authVersion = Number(authVersion) || 0;

  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
};

const verifyToken = (token) => jwt.verify(token, getJwtSecret());

module.exports = { getJwtSecret, genToken, verifyToken };
