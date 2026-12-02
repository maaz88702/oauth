const nodemailer = require('nodemailer');

const sendPasswordResetEmail = async (email, token) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM, FRONTEND_URL } = process.env;
  const port = Number(SMTP_PORT);

  if (!SMTP_HOST || !Number.isInteger(port) || port < 1 || port > 65535 || !SMTP_FROM || !FRONTEND_URL) {
    throw new Error('SMTP_HOST, SMTP_PORT, SMTP_FROM, and FRONTEND_URL must be configured.');
  }
  if (Boolean(SMTP_USER) !== Boolean(SMTP_PASSWORD)) {
    throw new Error('SMTP_USER and SMTP_PASSWORD must both be configured or both be empty.');
  }

  const resetUrl = new URL('/reset-password', FRONTEND_URL);
  if (process.env.NODE_ENV === 'production' && resetUrl.protocol !== 'https:') {
    throw new Error('FRONTEND_URL must use HTTPS in production.');
  }
  resetUrl.hash = new URLSearchParams({ token }).toString();

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465 && Boolean(SMTP_USER),
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
    ...(SMTP_USER ? { auth: { user: SMTP_USER, pass: SMTP_PASSWORD } } : {})
  });

  await transporter.sendMail({
    from: SMTP_FROM,
    to: email,
    subject: 'Reset your LUMA password',
    text: `Use this link to reset your password. It expires in 15 minutes:\n\n${resetUrl.toString()}\n\nIf you did not request a reset, you can ignore this email.`
  });
};

module.exports = { sendPasswordResetEmail };
