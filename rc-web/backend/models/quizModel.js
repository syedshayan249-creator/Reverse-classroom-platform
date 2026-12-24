// Collection "quizzes":  { id, teacherId, title, description, createdAt,
//                          questions: [ { id, text, optionA, optionB, optionC, optionD, correct } ] }
// Questions are stored INSIDE the quiz document, so a quiz is saved all-or-nothing in one step.
// Collection "results":  { id, quizId, studentId, score, total, attemptedAt }
const { collection, nextId } = require('../config/db');
const userModel = require('./userModel');
const { formatDate, formatDateTime } = require('../utils/dates');

async function createQuiz(teacherId, title, description, questions) {
  const quizzes = await collection('quizzes');
  const id = await nextId('quizzes');
  await quizzes.insertOne({
    id, teacherId, title, description, createdAt: new Date(),
    questions: questions.map((q, i) => ({ id: i + 1, ...q })),
  });
  return id;
}

const summary = (q) => ({
  id: q.id, title: q.title, description: q.description || '',
  questionCount: q.questions.length, created: formatDate(q.createdAt),
});

async function listQuizzes() {
  const quizzes = await collection('quizzes');
  return (await quizzes.find({}, { projection: { _id: 0 } }).sort({ id: -1 }).toArray()).map(summary);
}

// Same list, plus this student's score (null score = not attempted yet).
async function listQuizzesForStudent(studentId) {
  const results = await (await collection('results')).find({ studentId }, { projection: { _id: 0 } }).toArray();
  const byQuiz = Object.fromEntries(results.map((r) => [r.quizId, r]));
  return (await listQuizzes()).map((q) => ({
    ...q, score: byQuiz[q.id] ? byQuiz[q.id].score : null, total: byQuiz[q.id] ? byQuiz[q.id].total : null,
  }));
}

async function getQuizById(id) {
  const quiz = await (await collection('quizzes')).findOne({ id }, { projection: { _id: 0, id: 1, title: 1 } });
  return quiz || null;
}

// Includes the correct answer - only use on the server for scoring, never send to students.
async function getQuestions(quizId) {
  const quiz = await (await collection('quizzes')).findOne({ id: quizId }, { projection: { _id: 0, questions: 1 } });
  return quiz ? quiz.questions : [];
}

async function deleteQuiz(id) {
  const deleted = (await (await collection('quizzes')).deleteOne({ id })).deletedCount > 0;
  if (deleted) await (await collection('results')).deleteMany({ quizId: id }); // like ON DELETE CASCADE
  return deleted;
}

async function hasAttempted(quizId, studentId) {
  return (await (await collection('results')).countDocuments({ quizId, studentId })) > 0;
}

async function saveResult(quizId, studentId, score, total) {
  const results = await collection('results');
  await results.insertOne({ id: await nextId('results'), quizId, studentId, score, total, attemptedAt: new Date() });
}

const percent = (r) => Math.round((r.score * 1000) / r.total) / 10; // one decimal, e.g. 66.7

async function allResults() {
  const results = await (await collection('results')).find({}, { projection: { _id: 0 } }).sort({ attemptedAt: -1, id: -1 }).toArray();
  const students = await userModel.namesByIds(results.map((r) => r.studentId));
  const quizzes = await (await collection('quizzes')).find(
    { id: { $in: [...new Set(results.map((r) => r.quizId))] } }, { projection: { _id: 0, id: 1, title: 1 } }).toArray();
  const titles = Object.fromEntries(quizzes.map((q) => [q.id, q.title]));
  return results.map((r) => ({
    student: students[r.studentId]?.fullName || '', email: students[r.studentId]?.email || '',
    quiz: titles[r.quizId] || '', score: r.score, total: r.total, percentage: percent(r),
    attemptedAt: formatDateTime(r.attemptedAt),
  }));
}

async function studentResults(studentId) {
  const results = await (await collection('results')).find({ studentId }, { projection: { _id: 0 } }).sort({ attemptedAt: -1, id: -1 }).toArray();
  const quizzes = await (await collection('quizzes')).find(
    { id: { $in: [...new Set(results.map((r) => r.quizId))] } }, { projection: { _id: 0, id: 1, title: 1 } }).toArray();
  const titles = Object.fromEntries(quizzes.map((q) => [q.id, q.title]));
  return results.map((r) => ({
    quiz: titles[r.quizId] || '', score: r.score, total: r.total, percentage: percent(r), attemptedAt: formatDateTime(r.attemptedAt),
  }));
}

module.exports = { createQuiz, listQuizzes, listQuizzesForStudent, getQuizById, getQuestions, deleteQuiz,
  hasAttempted, saveResult, allResults, studentResults };
