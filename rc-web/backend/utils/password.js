// SHA-256 hashing, identical to PasswordUtil.java, so existing database rows keep working.
const crypto = require('crypto');

const hashPassword = (password) => crypto.createHash('sha256').update(String(password), 'utf8').digest('hex');

module.exports = { hashPassword };
