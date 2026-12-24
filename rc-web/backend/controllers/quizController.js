// Quizzes (converted from TeacherQuizPanel, CreateQuizDialog, StudentQuizPanel, AttemptQuizDialog,
// TeacherResultsPanel). The automatic score calculation now happens HERE on the server,
// so students cannot cheat by editing the browser code.
const quizModel = require('../models/quizModel');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { isEmpty, parseId } = require('../utils/validators');

const num = (v) => (v === null || v === undefined ? v : Number(v));
const formatResult = (r) => ({ ...r, percentage: num(r.percentage) });

const list = asyncHandler(async (req, res) => {
  if (req.user.role === 'TEACHER') return res.json(await quizModel.listQuizzes());
  const rows = await quizModel.listQuizzesForStudent(req.user.id);
  res.json(rows.map(({ score, total, ...q }) => ({
    ...q,
    attempted: score !== null,
    status: score !== null ? `Score: ${score}/${total}` : 'Not attempted',
  })));
});

const create = asyncHandler(async (req, res) => {
  const { title, description, questions } = req.body || {};
  if (isEmpty(title)) throw new HttpError(400, 'Please enter a quiz title.');
  if (String(title).trim().length > 150) throw new HttpError(400, 'Title is too long (max 150 characters).');
  if (!Array.isArray(questions) || questions.length === 0) throw new HttpError(400, 'Add at least one question.');

  const clean = questions.map((q, i) => {
    const n = i + 1;
    if (!q || isEmpty(q.text)) throw new HttpError(400, `Question ${n}: please type the question.`);
    const opts = [q.optionA, q.optionB, q.optionC, q.optionD];
    if (opts.some(isEmpty)) throw new HttpError(400, `Question ${n}: please fill in all four options.`);
    if (opts.some((o) => String(o).trim().length > 255)) throw new HttpError(400, `Question ${n}: options are limited to 255 characters.`);
    const correct = String(q.correct || '').toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(correct)) throw new HttpError(400, `Question ${n}: choose the correct answer (A-D).`);
    return { text: String(q.text).trim(), optionA: String(q.optionA).trim(), optionB: String(q.optionB).trim(),
      optionC: String(q.optionC).trim(), optionD: String(q.optionD).trim(), correct };
  });

  const id = await quizModel.createQuiz(req.user.id, String(title).trim(), String(description || '').trim(), clean);
  res.status(201).json({ message: `Quiz saved with ${clean.length} question(s).`, id });
});

const remove = asyncHandler(async (req, res) => {
  if (!(await quizModel.deleteQuiz(parseId(req.params.id)))) throw new HttpError(404, 'Quiz not found.');
  res.json({ message: 'Quiz deleted.' });
});

// Student opens a quiz: send the questions WITHOUT the correct answers.
const getQuestions = asyncHandler(async (req, res) => {
  const quizId = parseId(req.params.id);
  const quiz = await quizModel.getQuizById(quizId);
  if (!quiz) throw new HttpError(404, 'Quiz not found.');
  if (await quizModel.hasAttempted(quizId, req.user.id)) throw new HttpError(409, 'You have already attempted this quiz.');
  const questions = await quizModel.getQuestions(quizId);
  if (questions.length === 0) throw new HttpError(400, 'This quiz has no questions yet.');
  res.json({ id: quiz.id, title: quiz.title, questions: questions.map(({ correct, ...q }) => q) });
});

// Student submits answers: { answers: { "<questionId>": "A", ... } }
const attempt = asyncHandler(async (req, res) => {
  const quizId = parseId(req.params.id);
  const answers = req.body && req.body.answers;
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) throw new HttpError(400, 'Answers are missing.');
  if (!(await quizModel.getQuizById(quizId))) throw new HttpError(404, 'Quiz not found.');
  if (await quizModel.hasAttempted(quizId, req.user.id)) throw new HttpError(409, 'You have already attempted this quiz.');

  const questions = await quizModel.getQuestions(quizId);
  if (questions.length === 0) throw new HttpError(400, 'This quiz has no questions yet.');

  // Automatic score calculation: 1 mark for every correct answer
  let score = 0;
  for (const q of questions) if (String(answers[q.id] || '').toUpperCase() === q.correct) score++;

  await quizModel.saveResult(quizId, req.user.id, score, questions.length);
  res.status(201).json({ score, total: questions.length, percentage: Math.floor((score * 100) / questions.length) });
});

const allResults = asyncHandler(async (req, res) => {
  res.json((await quizModel.allResults()).map(formatResult));
});

const myResults = asyncHandler(async (req, res) => {
  res.json((await quizModel.studentResults(req.user.id)).map(formatResult));
});

module.exports = { list, create, remove, getQuestions, attempt, allResults, myResults };
