import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import * as quizService from '../services/quizService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';

// Converted from TeacherQuizPanel.java and StudentQuizPanel.java
export default function Quizzes() {
  const { user } = useAuth();
  const isTeacher = user.role === 'TEACHER';
  const location = useLocation();
  const { data: quizzes, loading, error, reload } = useFetch(quizService.list);
  const [notice, setNotice] = useState(location.state?.message ? { type: 'success', text: location.state.message } : null);

  const handleDelete = async (q) => {
    if (!window.confirm(`Delete "${q.title}" and all its results?`)) return;
    try {
      await quizService.remove(q.id);
      setNotice({ type: 'success', text: 'Quiz deleted.' });
      reload();
    } catch (e) { setNotice({ type: 'error', text: e.message }); }
  };

  return (
    <>
      <PageHeader title="Quizzes"
        subtitle={isTeacher ? 'Create multiple-choice quizzes for your students' : 'Attempt quizzes and see your score instantly'}>
        {isTeacher && <Link className="btn btn-success" to="/quizzes/new">+ Create Quiz</Link>}
      </PageHeader>

      <Alert type={notice?.type} onClose={() => setNotice(null)}>{notice?.text}</Alert>
      <Alert type="error">{error}</Alert>

      <div className="card">
        {loading && !quizzes ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Title</th><th>Description</th><th>Questions</th>
                  {isTeacher ? <th>Created</th> : <th>Status</th>}<th>Actions</th></tr>
              </thead>
              <tbody>
                {quizzes?.length === 0 && <tr><td colSpan="6" className="empty">No quizzes yet.</td></tr>}
                {quizzes?.map((q) => (
                  <tr key={q.id}>
                    <td>{q.id}</td><td><strong>{q.title}</strong></td><td>{q.description}</td><td>{q.questionCount}</td>
                    {isTeacher ? <td>{q.created}</td>
                      : <td><span className={`badge ${q.attempted ? 'badge-green' : 'badge-gray'}`}>{q.status}</span></td>}
                    <td className="actions">
                      {isTeacher
                        ? <button className="btn btn-danger btn-sm" onClick={() => handleDelete(q)}>Delete</button>
                        : q.attempted
                          ? <button className="btn btn-sm" disabled>Completed</button>
                          : q.questionCount === 0
                            ? <button className="btn btn-sm" disabled>No questions</button>
                            : <Link className="btn btn-primary btn-sm" to={`/quizzes/${q.id}/take`}>Attempt Quiz</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
