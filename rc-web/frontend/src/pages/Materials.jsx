import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import * as materialService from '../services/materialService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';
import Modal from '../components/Modal.jsx';

// Converted from MaterialsPanel.java. Teachers upload/delete, students view/download.
export default function Materials() {
  const { user } = useAuth();
  const isTeacher = user.role === 'TEACHER';
  const { data: materials, loading, error, reload } = useFetch(materialService.list);
  const [notice, setNotice] = useState(null);
  const [showUpload, setShowUpload] = useState(false);

  const handleDownload = async (m) => {
    try { await materialService.download(m.id, m.fileName); }
    catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  const handleDelete = async (m) => {
    if (!window.confirm(`Delete "${m.title}"?`)) return;
    try {
      await materialService.remove(m.id);
      setNotice({ type: 'success', text: 'Material deleted.' });
      reload();
    } catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  return (
    <>
      <PageHeader title="Study Materials"
        subtitle={isTeacher ? 'Upload lecture notes and study materials' : 'Browse lectures and notes shared by your teachers'}>
        {isTeacher && <button className="btn btn-success" onClick={() => setShowUpload(true)}>+ Upload Material</button>}
      </PageHeader>

      <Alert type={notice?.type} onClose={() => setNotice(null)}>{notice?.text}</Alert>
      <Alert type="error">{error}</Alert>

      <div className="card">
        {loading && !materials ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Title</th><th>Description</th><th>Teacher</th><th>Uploaded</th><th>File</th><th>Actions</th></tr></thead>
              <tbody>
                {materials?.length === 0 && <tr><td colSpan="7" className="empty">No study materials yet.</td></tr>}
                {materials?.map((m) => (
                  <tr key={m.id}>
                    <td>{m.id}</td><td><strong>{m.title}</strong></td><td>{m.description}</td>
                    <td>{m.teacher}</td><td>{m.uploadedAt}</td><td>{m.fileName}</td>
                    <td className="actions">
                      <button className="btn btn-primary btn-sm" onClick={() => handleDownload(m)}>Download</button>
                      {isTeacher && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m)}>Delete</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showUpload && (
        <UploadModal onClose={() => setShowUpload(false)}
          onDone={() => { setShowUpload(false); setNotice({ type: 'success', text: 'Material uploaded.' }); reload(); }} />
      )}
    </>
  );
}

function UploadModal({ onClose, onDone }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return setError('Please enter a title.');
    if (!file) return setError('Please choose a file.');
    const fd = new FormData();
    fd.append('title', title.trim());
    fd.append('description', description.trim());
    fd.append('file', file);
    setBusy(true);
    try { await materialService.upload(fd); onDone(); }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <Modal title="Upload Study Material" onClose={onClose}>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <Alert type="error">{error}</Alert>
        <label>Lecture title <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></label>
        <label>Description <textarea rows="3" value={description} onChange={(e) => setDescription(e.target.value)} /></label>
        <label>File <input type="file" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Uploading...' : 'Upload'}</button>
        </div>
      </form>
    </Modal>
  );
}
