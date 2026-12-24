// Protects routes. The React app sends:  Authorization: Bearer <token>
const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/httpError');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, 'Please log in first.'));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role, fullName, email }
    next();
  } catch (e) {
    next(new HttpError(401, 'Your session has expired. Please log in again.'));
  }
}

// Usage: requireRole('TEACHER')  -> only teachers may call the route.
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : next(new HttpError(403, 'You do not have permission to do this.'));

module.exports = { authenticate, requireRole };
