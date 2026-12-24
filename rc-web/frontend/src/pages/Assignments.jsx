import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import * as assignmentService from '../services/assignmentService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';
import Modal from '../components/Modal.jsx';
import FileInput from '../components/FileInput.jsx';

// Converted from TeacherAssignmentPanel.java and StudentAssignmentPanel.java
export default function Assignments() {
  const { user } = useAuth();
  const isTeacher = user.role === 'TEACHER';
  const { data: items, loading, error, reload } = useFetch(assignmentService.list);
  const [notice, setNotice] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(null); // the assignment being submitted

  const done = (text) => { setNotice({ type: 'success', text }); reload(); };

  const download = async (fn) => {
    try { await fn(); } catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  const handleDelete = async (a) => {
    if (!window.confirm(`Delete "${a.title}" and all its submissions?`)) return;
    try { await assignmentService.remove(a.id); done('Assignment deleted.'); }
    catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  return (
    <>
      <PageHeader title="Assignments"
        subtitle={isTeacher ? 'Create assignments and grade student submissions' : 'View assignments and submit your work'}>
        {isTeacher && <button className="btn btn-success" onClick={() => setShowCreate(true)}>+ New Assignment</button>}
      </PageHeader>

      <Alert type={notice?.type} onClose={() => setNotice(null)}>{notice?.text}</Alert>
      <Alert type="error">{error}</Alert>

      <div className="card">
        {loading && !items ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Title</th><th>Description</th><th>Due Date</th><th>Max Marks</th><th>Attachment</th>
                  {isTeacher ? <th>Submissions</th> : <><th>Status</th><th>My Submission</th><th>Marks</th><th>Feedback</th></>}
                  <th>Actions</th></tr>
              </thead>
              <tbody>
                {items?.length === 0 && <tr><td colSpan="11" className="empty">No assignments yet.</td></tr>}
                {items?.map((a) => (
                  <tr key={a.id}>
                    <td>{a.id}</td><td><strong>{a.title}</strong></td><td>{a.description}</td>
                    <td>{a.dueDate}{!isTeacher && a.overdue && <span className="badge badge-red">Overdue</span>}</td>
                    <td>{a.maxMarks}</td>
                    <td>
                      {a.hasAttachment ? (
                        <div className="file-cell">
                          <span className="name" title={a.attachmentName}>📎 {a.attachmentName}</span>
                          <button className="btn btn-ghost btn-sm" onClick={() => download(() => assignmentService.downloadAttachment(a.id, a.attachmentName))}>Download</button>
                        </div>
                      ) : <span className="muted">-</span>}
                    </td>
                    {isTeacher ? <td>{a.submissionCount}</td> : (
                      <>
                        <td><span className={`badge ${a.status === 'Graded' ? 'badge-green' : a.status === 'Submitted' ? 'badge-blue' : 'badge-gray'}`}>{a.status}</span></td>
                        <td>
                          {a.status === 'Not submitted' ? <span className="muted">-</span> : (
                            <div className="file-cell">
                              {a.hasSubmissionFile ? (
                                <>
                                  <span className="name" title={a.submissionFileName}>📎 {a.submissionFileName}</span>
                                  <button className="btn btn-ghost btn-sm" onClick={() => download(() => assignmentService.downloadMySubmission(a.id, a.submissionFileName))}>Download</button>
                                </>
                              ) : <span>Text answer only</span>}
                              <span className="muted small">Submitted {a.submittedAt}</span>
                            </div>
                          )}
                        </td>
                        <td>{a.marks === null ? '-' : `${a.marks} / ${a.maxMarks}`}</td>
                        <td>{a.feedback || '-'}</td>
                      </>
                    )}
                    <td className="actions">
                      {isTeacher ? (
                        <>
                          <Link className="btn btn-primary btn-sm" to={`/assignments/${a.id}/submissions`}>View Submissions</Link>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a)}>Delete</button>
                        </>
                      ) : (
                        <button className="btn btn-primary btn-sm" disabled={a.overdue || a.status === 'Graded'}
                          onClick={() => setSubmitting(a)}>
                          {a.status === 'Not submitted' ? 'Submit' : 'Resubmit'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && <CreateModal onClose={() => setShowCreate(false)} onDone={() => { setShowCreate(false); done('Assignment created.'); }} />}
      {submitting && <SubmitModal assignment={submitting} onClose={() => setSubmitting(null)}
        onDone={(message) => { setSubmitting(null); done(message); }} />}
    </>
  );
}

function CreateModal({ onClose, onDone }) {
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', maxMarks: '100' });
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (f) => (e) => setForm({ ...form, [f]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return setError('Please enter a title.');
    if (!form.dueDate) return setError('Please choose a due date.');
    if (!/^\d+$/.test(form.maxMarks) || Number(form.maxMarks) < 1) return setError('Maximum marks must be a positive whole number.');
    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => fd.append(key, typeof value === 'string' ? value.trim() : value));
    if (file) fd.append('file', file);
    setBusy(true);
    try { await assignmentService.create(fd); onDone(); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <Modal title="New Assignment" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <Alert type="error">{error}</Alert>
        <label>Title <input value={form.title} onChange={set('title')} autoFocus /></label>
        <label>Description <textarea rows="4" value={form.description} onChange={set('description')} /></label>
        <label>Due date <input type="date" value={form.dueDate} onChange={set('dueDate')} /></label>
        <label>Maximum marks <input type="number" min="1" value={form.maxMarks} onChange={set('maxMarks')} /></label>
        <FileInput label="Attachment (optional)" file={file} onChange={setFile} onError={setError}
          hint="PDF, DOC, DOCX, PPT, PPTX or image. Students can download it." />
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating...' : 'Create'}</button>
        </div>
      </form>
    </Modal>
  );
}

function SubmitModal({ assignment, onClose, onDone }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const alreadySubmitted = assignment.status !== 'Not submitted';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file && !assignment.hasSubmissionFile) return setError('Write an answer or choose a file.');
    const fd = new FormData();
    fd.append('answerText', text.trim());
    if (file) fd.append('file', file);
    setBusy(true);
    try {
      const res = await assignmentService.submit(assignment.id, fd);
      onDone(res.fileName ? `${res.message} File: ${res.fileName}` : res.message);
    } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <Modal title={`${alreadySubmitted ? 'Resubmit' : 'Submit'}: ${assignment.title}`} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <Alert type="error">{error}</Alert>
        {alreadySubmitted && (
          <Alert type="info">
            You already submitted{assignment.hasSubmissionFile ? ` "${assignment.submissionFileName}"` : ''}. You can change it until it is graded.
            {assignment.hasSubmissionFile && ' If you do not choose a new file, your current file is kept.'}
          </Alert>
        )}
        <label>Your answer <textarea rows="6" value={text} onChange={(e) => setText(e.target.value)} autoFocus /></label>
        <FileInput label={alreadySubmitted ? 'Replace your file (optional)' : 'Your file (optional)'} file={file} onChange={setFile} onError={setError}
          hint="PDF, DOC, DOCX, PPT, PPTX or image." />
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-success" disabled={busy}>{busy ? 'Submitting...' : 'Submit Assignment'}</button>
        </div>
      </form>
    </Modal>
  );
}
