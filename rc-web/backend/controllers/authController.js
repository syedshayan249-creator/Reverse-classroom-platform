// Login + registration (converted from LoginFrame.java and RegisterDialog.java)
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { isEmpty, isValidEmail } = require('../utils/validators');

const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, role } = req.body || {};
  const errors = [];
  if (isEmpty(fullName)) errors.push('Full name is required.');
  else if (String(fullName).trim().length > 100) errors.push('Full name is too long (max 100 characters).');
  if (!isValidEmail(email)) errors.push('Please enter a valid email address.');
  if (typeof password !== 'string' || password.length < 6) errors.push('Password must be at least 6 characters.');
  const cleanRole = String(role || '').toUpperCase();
  if (!['STUDENT', 'TEACHER'].includes(cleanRole)) errors.push('Role must be Student or Teacher.');
  if (errors.length) throw new HttpError(400, errors[0], errors);

  if (await userModel.emailExists(email.trim())) throw new HttpError(409, 'This email is already registered.');
  await userModel.create(String(fullName).trim(), email.trim(), password, cleanRole);
  res.status(201).json({ message: 'Account created! You can now log in.' });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (isEmpty(email) || isEmpty(password)) throw new HttpError(400, 'Please enter your email and password.');

  const user = await userModel.findByCredentials(String(email).trim(), String(password));
  if (!user) throw new HttpError(401, 'Wrong email or password.');

  const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
  res.json({ token, user });
});

// Lets the React app confirm a saved token is still valid when the page is reloaded.
const me = (req, res) => {
  const { id, fullName, email, role } = req.user;
  res.json({ user: { id, fullName, email, role } });
};

module.exports = { register, login, me };
