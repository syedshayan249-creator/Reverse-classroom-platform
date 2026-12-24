// Collection "users":  { id, fullName, email, password(SHA-256), role, createdAt }
const { collection, nextId } = require('../config/db');
const { hashPassword } = require('../utils/password');

async function emailExists(email) {
  const users = await collection('users');
  return (await users.countDocuments({ email: email.toLowerCase() })) > 0;
}

async function create(fullName, email, password, role) {
  const users = await collection('users');
  await users.insertOne({
    id: await nextId('users'), fullName, email: email.toLowerCase(),
    password: hashPassword(password), role, createdAt: new Date(),
  });
}

// Returns the user if email + password are right, otherwise null.
async function findByCredentials(email, password) {
  const users = await collection('users');
  const user = await users.findOne(
    { email: email.toLowerCase(), password: hashPassword(password) },
    { projection: { _id: 0, id: 1, fullName: 1, email: 1, role: 1 } });
  return user || null;
}

// Helper for other models: { 3: {fullName, email}, 5: {...} }
async function namesByIds(ids) {
  const users = await collection('users');
  const rows = await users.find({ id: { $in: [...new Set(ids)] } }, { projection: { _id: 0, id: 1, fullName: 1, email: 1 } }).toArray();
  return Object.fromEntries(rows.map((u) => [u.id, u]));
}

module.exports = { emailExists, create, findByCredentials, namesByIds };
