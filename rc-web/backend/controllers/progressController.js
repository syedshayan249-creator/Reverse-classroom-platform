// Progress tracking (converted from TeacherProgressPanel.java and StudentProgressPanel.java)
const progressModel = require('../models/progressModel');
const quizModel = require('../models/quizModel');
const assignmentModel = require('../models/assignmentModel');
const { asyncHandler } = require('../utils/httpError');

// Overall progress = (quizzes taken + assignments submitted) out of everything available, in percent.
function format(r) {
  const taken = Number(r.quizzesTaken), totalQ = Number(r.totalQuizzes);
  const sub = Number(r.assignmentsSubmitted), totalA = Number(r.totalAssignments);
  const total = totalQ + totalA;
  return {
    studentId: r.studentId, fullName: r.fullName, email: r.email,
    quizzesTaken: taken, totalQuizzes: totalQ,
    assignmentsSubmitted: sub, totalAssignments: totalA,
    avgQuizPercent: Math.round(Number(r.avgQuizPercent) * 10) / 10,
    overallProgress: total === 0 ? 0 : Math.floor(((taken + sub) * 100) / total),
  };
}

const allStudents = asyncHandler(async (req, res) => {
  res.json((await progressModel.getProgress(null)).map(format));
});

const mine = asyncHandler(async (req, res) => {
  const rows = await progressModel.getProgress(req.user.id);
  const summary = rows.length
    ? format(rows[0])
    : { quizzesTaken: 0, totalQuizzes: 0, assignmentsSubmitted: 0, totalAssignments: 0, avgQuizPercent: 0, overallProgress: 0 };
  const quizResults = (await quizModel.studentResults(req.user.id)).map((r) => ({ ...r, percentage: Number(r.percentage) }));
  const assignments = await assignmentModel.listForStudent(req.user.id);
  res.json({ summary, quizResults, assignments });
});

module.exports = { allStudents, mine };
