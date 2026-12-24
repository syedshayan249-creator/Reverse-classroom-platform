// Progress is calculated from the other collections (no extra data is stored).
const { collection } = require('../config/db');

// One entry per student. Pass studentId = null for every student (teacher view).
async function getProgress(studentId = null) {
  const filter = studentId === null ? { role: 'STUDENT' } : { role: 'STUDENT', id: studentId };
  const students = await (await collection('users')).find(filter, { projection: { _id: 0 } }).sort({ fullName: 1 }).toArray();

  const own = studentId === null ? {} : { studentId };
  const results = await (await collection('results')).find(own, { projection: { _id: 0 } }).toArray();
  const subs = await (await collection('submissions')).find(own, { projection: { _id: 0 } }).toArray();
  const totalQuizzes = await (await collection('quizzes')).countDocuments({});
  const totalAssignments = await (await collection('assignments')).countDocuments({});

  return students.map((u) => {
    const mine = results.filter((r) => r.studentId === u.id);
    const avg = mine.length ? mine.reduce((sum, r) => sum + (r.score * 100) / r.total, 0) / mine.length : 0;
    return {
      studentId: u.id, fullName: u.fullName, email: u.email,
      quizzesTaken: mine.length, totalQuizzes, avgQuizPercent: avg,
      assignmentsSubmitted: subs.filter((s) => s.studentId === u.id).length, totalAssignments,
    };
  });
}

module.exports = { getProgress };
