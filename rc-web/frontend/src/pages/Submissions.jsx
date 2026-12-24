import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as assignmentService from '../services/assignmentService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';
import Modal from '../components/Modal.jsx';

// Converted from SubmissionsDialog.java: read answers, open files and grade.
export default function Submissions() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => assignmentService.submissions(id), [id]);
  const [notice, setNotice] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [grading, setGrading] = useState(null);

  const openFile = async (s) => {
    try { await assignmentService.downloadSubmissionFile(s.id, s.fileName); }
    catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  if (loading && !data) return <Loading />;
  const max = data?.assignment.maxMarks;

  return (
    <>
      <PageHeader title={data ? `Submissions: ${data.assignment.title}` : 'Submissions'} subtitle={max ? `Maximum marks: ${max}` : ''}>
        <Link className="btn btn-ghost" to="/assignments">‹ Back to assignments</Link>
      </PageHeader>
      <Alert type={notice?.type} onClose={() => setNotice(null)}>{notice?.text}</Alert>
      <Alert type="error">{error}</Alert>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Student</th><th>Submitted</th><th>Answer</th><th>Submitted File</th><th>Marks</th><th>Feedback</th><th>Actions</th></tr></thead>
            <tbody>
              {data?.submissions.length === 0 && <tr><td colSpan="8" className="empty">No submissions yet.</td></tr>}
              {data?.submissions.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td><td><strong>{s.student}</strong></td><td>{s.submittedAt}</td>
                  <td className="clip">{s.answerText || <span className="muted">-</span>}</td>
                  <td>{s.hasFile ? <span title={s.fileName}>📎 {s.fileName}</span> : <span className="muted">No file</span>}</td>
                  <td>{s.marks === null ? <span className="badge badge-gray">Not graded</span> : `${s.marks} / ${max}`}</td>
                  <td>{s.feedback || '-'}</td>
                  <td className="actions">
                    <button className="btn btn-dark btn-sm" onClick={() => setViewing(s)}>View Answer</button>
                    {s.hasFile && <button className="btn btn-primary btn-sm" onClick={() => openFile(s)}>Download Submission</button>}
                    <button className="btn btn-success btn-sm" onClick={() => setGrading(s)}>Grade</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <Modal title={`Answer by ${viewing.student}`} onClose={() => setViewing(null)}>
          <p className="answer-text">{viewing.answerText || '(no text answer)'}</p>
        </Modal>
      )}
      {grading && <GradeModal submission={grading} max={max} onClose={() => setGrading(null)}
        onDone={() => { setGrading(null); setNotice({ type: 'success', text: 'Grade saved.' }); reload(); }} />}
    </>
  );
}

function GradeModal({ submission, max, onClose, onDone }) {
  const [marks, setMarks] = useState(submission.marks ?? '');
  const [feedback, setFeedback] = useState(submission.feedback || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^\d+$/.test(String(marks))) return setError('Marks must be a whole number.');
    if (Number(marks) > max) return setError(`Marks must be between 0 and ${max}.`);
    setBusy(true);
    try { await assignmentService.grade(submission.id, Number(marks), feedback.trim()); onDone(); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <Modal title={`Grade: ${submission.student}`} onClose={onClose}>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <Alert type="error">{error}</Alert>
        <label>Marks (0-{max}) <input type="number" min="0" max={max} value={marks} onChange={(e) => setMarks(e.target.value)} autoFocus /></label>
        <label>Feedback <textarea rows="3" value={feedback} onChange={(e) => setFeedback(e.target.value)} /></label>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save Grade'}</button>
        </div>
      </form>
    </Modal>
  );
}
