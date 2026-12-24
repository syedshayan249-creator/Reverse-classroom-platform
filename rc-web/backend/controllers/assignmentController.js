// Assignments (converted from TeacherAssignmentPanel, SubmissionsDialog, StudentAssignmentPanel)
const assignmentModel = require('../models/assignmentModel');
const { HttpError, asyncHandler } = require('../utils/httpError');
const { isEmpty, parseDate, parsePositiveInt, parseId } = require('../utils/validators');
const { fullPath, displayName, removeFile, sendStoredFile } = require('../utils/files');
const fs = require('fs');

// Never send server file names/paths to the browser - only a readable file name and a yes/no flag.
const fileInfo = (stored) => ({ has: !!stored, name: stored ? displayName(stored) : '' });

const list = asyncHandler(async (req, res) => {
  if (req.user.role === 'TEACHER') {
    const rows = await assignmentModel.listForTeacher();
    return res.json(rows.map(({ attachmentPath, ...a }) => ({
      ...a, hasAttachment: fileInfo(attachmentPath).has, attachmentName: fileInfo(attachmentPath).name,
    })));
  }
  const rows = await assignmentModel.listForStudent(req.user.id);
  res.json(rows.map(({ attachmentPath, submissionPath, ...a }) => ({
    ...a, overdue: !!a.overdue,
    hasAttachment: fileInfo(attachmentPath).has, attachmentName: fileInfo(attachmentPath).name,
    hasSubmissionFile: fileInfo(submissionPath).has, submissionFileName: fileInfo(submissionPath).name,
  })));
});

// Teacher creates an assignment (multipart form: title, description, dueDate, maxMarks + optional file)
const create = asyncHandler(async (req, res) => {
  try {
    const { title, description, dueDate, maxMarks } = req.body || {};
    if (isEmpty(title)) throw new HttpError(400, 'Please enter a title.');
    if (String(title).trim().length > 150) throw new HttpError(400, 'Title is too long (max 150 characters).');
    const due = parseDate(dueDate);
    if (!due) throw new HttpError(400, 'Due date must look like 2026-12-31.');
    const marks = parsePositiveInt(maxMarks);
    if (!marks) throw new HttpError(400, 'Maximum marks must be a positive whole number.');
    await assignmentModel.create(req.user.id, String(title).trim(), String(description || '').trim(), due, marks,
      req.file ? req.file.filename : null);
    res.status(201).json({ message: 'Assignment created.', attachmentName: req.file ? displayName(req.file.filename) : '' });
  } catch (err) {
    if (req.file) removeFile(req.file.filename); // do not keep files of assignments that were not saved
    throw err;
  }
});

const remove = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const files = await assignmentModel.getFilesForAssignment(id);
  if (!(await assignmentModel.remove(id))) throw new HttpError(404, 'Assignment not found.');
  files.forEach(removeFile); // delete the attachment and all submitted files from disk too
  res.json({ message: 'Assignment deleted.' });
});

// Student submits an answer (text and/or file) before the deadline. Resubmitting is allowed until graded.
const submit = asyncHandler(async (req, res) => {
  try {
    const id = parseId(req.params.id);
    const assignment = await assignmentModel.getById(id);
    if (!assignment) throw new HttpError(404, 'Assignment not found.');
    if (assignment.overdue) throw new HttpError(400, 'The deadline for this assignment has passed.');
    const existing = await assignmentModel.getSubmissionState(id, req.user.id);
    if (existing && existing.marks !== null) throw new HttpError(409, 'This assignment is already graded.');

    const text = String((req.body && req.body.answerText) || '').trim();
    if (!text && !req.file && !(existing && existing.filePath)) throw new HttpError(400, 'Write an answer or attach a file.');

    const replaced = await assignmentModel.submit(id, req.user.id, text, req.file ? req.file.filename : null);
    removeFile(replaced); // the old file was replaced by the new one
    const current = req.file ? req.file.filename : existing && existing.filePath;
    res.status(201).json({ message: 'Assignment submitted!', fileName: fileInfo(current).name });
  } catch (err) {
    if (req.file) removeFile(req.file.filename);
    throw err;
  }
});

// Teacher: all submissions for one assignment
const submissions = asyncHandler(async (req, res) => {
  const assignment = await assignmentModel.getById(parseId(req.params.id));
  if (!assignment) throw new HttpError(404, 'Assignment not found.');
  const rows = await assignmentModel.getSubmissions(assignment.id);
  res.json({
    assignment: { id: assignment.id, title: assignment.title, maxMarks: assignment.maxMarks },
    submissions: rows.map(({ filePath, ...s }) => ({ ...s, hasFile: filePath !== '', fileName: filePath ? displayName(filePath) : '' })),
  });
});

// Teacher: give marks + feedback
const grade = asyncHandler(async (req, res) => {
  const sub = await assignmentModel.getSubmissionById(parseId(req.params.submissionId));
  if (!sub) throw new HttpError(404, 'Submission not found.');
  const raw = String((req.body && req.body.marks) ?? '').trim();
  if (!/^\d+$/.test(raw)) throw new HttpError(400, 'Marks must be a whole number.');
  const marks = Number(raw);
  if (marks > sub.maxMarks) throw new HttpError(400, `Marks must be between 0 and ${sub.maxMarks}.`);
  await assignmentModel.grade(sub.id, marks, String((req.body && req.body.feedback) || '').trim());
  res.json({ message: 'Grade saved.' });
});

function sendIfExists(res, stored, missingMessage) {
  if (!stored) throw new HttpError(404, missingMessage);
  if (!fs.existsSync(fullPath(stored))) throw new HttpError(404, 'The file is no longer available on the server.');
  sendStoredFile(res, stored);
}

// Anyone logged in (students and teachers): the file the teacher attached to the assignment
const downloadAttachment = asyncHandler(async (req, res) => {
  const assignment = await assignmentModel.getById(parseId(req.params.id));
  if (!assignment) throw new HttpError(404, 'Assignment not found.');
  sendIfExists(res, assignment.attachmentPath, 'This assignment has no attached file.');
});

// Teacher: a student's submitted file
const downloadSubmissionFile = asyncHandler(async (req, res) => {
  const sub = await assignmentModel.getSubmissionById(parseId(req.params.submissionId));
  if (!sub) throw new HttpError(404, 'Submission not found.');
  sendIfExists(res, sub.filePath, 'This student did not attach a file.');
});

// Student: my own submitted file (a student can never reach another student's file)
const downloadMySubmissionFile = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!(await assignmentModel.getById(id))) throw new HttpError(404, 'Assignment not found.');
  const mine = await assignmentModel.getSubmissionState(id, req.user.id);
  sendIfExists(res, mine && mine.filePath, 'You have not submitted a file for this assignment.');
});

module.exports = { list, create, remove, submit, submissions, grade, downloadAttachment, downloadSubmissionFile,
  downloadMySubmissionFile };
