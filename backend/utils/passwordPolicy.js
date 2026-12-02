const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 72;

const passwordPolicyError = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return `Password must be no more than ${MAX_PASSWORD_BYTES} bytes.`;
  }

  return null;
};

module.exports = { passwordPolicyError };
