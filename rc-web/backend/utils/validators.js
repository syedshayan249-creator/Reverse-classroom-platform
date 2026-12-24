// Input checks (converted from Validator.java).
const { HttpError } = require('./httpError');

const isEmpty = (s) => s === undefined || s === null || String(s).trim() === '';

const isValidEmail = (s) => typeof s === 'string' && /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(s.trim());

// Returns "YYYY-MM-DD" if the text is a real calendar date, otherwise null.
function parseDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.trim())) return null;
  const [y, m, d] = s.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const real = dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  return real ? s.trim() : null;
}

// Returns a positive whole number or null.
function parsePositiveInt(v) {
  const s = String(v ?? '').trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n > 0 ? n : null;
}

// Reads a numeric id from the URL (e.g. /quizzes/:id) or throws 400.
function parseId(value) {
  const n = parsePositiveInt(value);
  if (n === null) throw new HttpError(400, 'Invalid id.');
  return n;
}

module.exports = { isEmpty, isValidEmail, parseDate, parsePositiveInt, parseId };
