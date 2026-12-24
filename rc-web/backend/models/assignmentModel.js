// Collection "assignments":  { id, teacherId, title, description, dueDate("YYYY-MM-DD"), maxMarks, createdAt,
//                              attachmentPath (stored file name of the teacher's attachment, or null) }
// Collection "submissions":  { id, assignmentId, studentId, answerText, filePath, submittedAt, marks(null=not graded), feedback }
const { collection, nextId } = require('../config/db');
const userModel = require('./userModel');
const { formatDateTime, today } = require('../utils/dates');

const assignments = () => collection('assignments');
const submissions = () => collection('submissions');
const NO_ID = { projection: { _id: 0 } };

async function create(teacherId, title, description, dueDate, maxMarks, attachmentPath = null) {
  await (await assignments()).insertOne({ id: await nextId('assignments'), teacherId, title, description, dueDate, maxMarks,
    attachmentPath, createdAt: new Date() });
}

const sortedAssignments = async () => (await (await assignments()).find({}, NO_ID).sort({ dueDate: -1, id: -1 }).toArray());

async function listForTeacher() {
  const subs = await submissions();
  const list = await sortedAssignments();
  return Promise.all(list.map(async (a) => ({
    id: a.id, title: a.title, description: a.description || '', dueDate: a.dueDate, maxMarks: a.maxMarks,
    attachmentPath: a.attachmentPath || null,
    submissionCount: await subs.countDocuments({ assignmentId: a.id }),
  })));
}

async function listForStudent(studentId) {
  const mine = await (await submissions()).find({ studentId }, NO_ID).toArray();
  const byAssignment = Object.fromEntries(mine.map((s) => [s.assignmentId, s]));
  return (await sortedAssignments()).map((a) => {
    const s = byAssignment[a.id];
    return {
      id: a.id, title: a.title, description: a.description || '', dueDate: a.dueDate, maxMarks: a.maxMarks,
      attachmentPath: a.attachmentPath || null,
      status: !s ? 'Not submitted' : s.marks === null ? 'Submitted' : 'Graded',
      marks: s ? s.marks : null, feedback: s ? s.feedback || '' : '', overdue: a.dueDate < today(),
      submissionPath: s ? s.filePath || null : null, submittedAt: s ? formatDateTime(s.submittedAt) : '',
    };
  });
}

async function getById(id) {
  const a = await (await assignments()).findOne({ id }, NO_ID);
  return a ? { id: a.id, title: a.title, maxMarks: a.maxMarks, overdue: a.dueDate < today(), attachmentPath: a.attachmentPath || null } : null;
}

// Every stored file that belongs to an assignment (its attachment + all student files) - used for clean-up.
async function getFilesForAssignment(id) {
  const a = await (await assignments()).findOne({ id }, NO_ID);
  const subs = await (await submissions()).find({ assignmentId: id }, NO_ID).toArray();
  return [a && a.attachmentPath, ...subs.map((s) => s.filePath)].filter(Boolean);
}

async function remove(id) {
  const deleted = (await (await assignments()).deleteOne({ id })).deletedCount > 0;
  if (deleted) await (await submissions()).deleteMany({ assignmentId: id }); // like ON DELETE CASCADE
  return deleted;
}

// The student's existing submission (null if none): { id, marks (null = not graded), filePath }
async function getSubmissionState(assignmentId, studentId) {
  const s = await (await submissions()).findOne({ assignmentId, studentId }, NO_ID);
  return s ? { id: s.id, marks: s.marks ?? null, filePath: s.filePath || null } : null;
}

// Inserts a new submission, or updates the old one if the student resubmits.
// If no new file is given on a resubmission, the previous file is kept.
// Returns the stored name of an OLD file that was replaced (so the caller can delete it), or null.
async function submit(assignmentId, studentId, answerText, filePath) {
  const subs = await submissions();
  const existing = await subs.findOne({ assignmentId, studentId }, NO_ID);
  if (existing) {
    const newPath = filePath || existing.filePath || null;
    await subs.updateOne({ id: existing.id }, { $set: { answerText, filePath: newPath, submittedAt: new Date() } });
    return filePath && existing.filePath ? existing.filePath : null;
  }
  await subs.insertOne({ id: await nextId('submissions'), assignmentId, studentId, answerText, filePath,
    submittedAt: new Date(), marks: null, feedback: '' });
  return null;
}

async function getSubmissions(assignmentId) {
  const list = await (await submissions()).find({ assignmentId }, NO_ID).sort({ submittedAt: 1, id: 1 }).toArray();
  const students = await userModel.namesByIds(list.map((s) => s.studentId));
  return list.map((s) => ({
    id: s.id, student: students[s.studentId]?.fullName || '', submittedAt: formatDateTime(s.submittedAt),
    answerText: s.answerText || '', filePath: s.filePath || '', marks: s.marks ?? null, feedback: s.feedback || '',
  }));
}

async function getSubmissionById(id) {
  const s = await (await submissions()).findOne({ id }, NO_ID);
  if (!s) return null;
  const a = await (await assignments()).findOne({ id: s.assignmentId }, NO_ID);
  return { id: s.id, filePath: s.filePath || '', maxMarks: a ? a.maxMarks : 0 };
}

async function grade(submissionId, marks, feedback) {
  await (await submissions()).updateOne({ id: submissionId }, { $set: { marks, feedback } });
}

module.exports = { create, listForTeacher, listForStudent, getById, getFilesForAssignment, remove, getSubmissionState,
  submit, getSubmissions, getSubmissionById, grade };
