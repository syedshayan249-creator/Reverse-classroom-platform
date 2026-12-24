// Prepares the database on server start: indexes (rules like "email must be unique")
// and the two demo accounts. MongoDB creates the collections by itself - no schema script needed.
const { collection } = require('./db');
const userModel = require('../models/userModel');

async function ensureIndexes() {
  const users = await collection('users');
  await users.createIndex({ id: 1 }, { unique: true });
  await users.createIndex({ email: 1 }, { unique: true });
  for (const name of ['materials', 'quizzes', 'assignments', 'submissions', 'results']) {
    await (await collection(name)).createIndex({ id: 1 }, { unique: true });
  }
  // one attempt per student per quiz, one submission per student per assignment
  await (await collection('results')).createIndex({ quizId: 1, studentId: 1 }, { unique: true });
  await (await collection('submissions')).createIndex({ assignmentId: 1, studentId: 1 }, { unique: true });
}

// Adds the demo accounts only when there are no users at all.
async function seedDemoUsers() {
  const users = await collection('users');
  if ((await users.countDocuments({})) > 0) return false;
  await userModel.create('Demo Teacher', 'teacher@demo.com', 'teacher123', 'TEACHER');
  await userModel.create('Demo Student', 'student@demo.com', 'student123', 'STUDENT');
  return true;
}

module.exports = { ensureIndexes, seedDemoUsers };
