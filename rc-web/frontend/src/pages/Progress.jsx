import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import * as progressService from '../services/progressService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';
import ProgressBar from '../components/ProgressBar.jsx';

// Converted from TeacherProgressPanel.java (all students) and StudentProgressPanel.java (my progress)
export default function Progress() {
  const { user } = useAuth();
  return user.role === 'TEACHER' ? <TeacherProgress /> : <StudentProgress />;
}

function TeacherProgress() {
  const { data, loading, error } = useFetch(progressService.allStudents);
  return (
    <>
      <PageHeader title="Student Progress"
        subtitle="Overall progress = quizzes taken + assignments submitted out of everything available" />
      <Alert type="error">{error}</Alert>
      <div className="card">
        {loading && !data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Email</th><th>Quizzes Taken</th><th>Avg Quiz Score %</th><th>Assignments Submitted</th><th className="col-progress">Overall Progress</th></tr></thead>
              <tbody>
                {data?.length === 0 && <tr><td colSpan="6" className="empty">No students registered yet.</td></tr>}
                {data?.map((s) => (
                  <tr key={s.studentId}>
                    <td><strong>{s.fullName}</strong></td><td>{s.email}</td>
                    <td>{s.quizzesTaken} / {s.totalQuizzes}</td><td>{s.avgQuizPercent}</td>
                    <td>{s.assignmentsSubmitted} / {s.totalAssignments}</td>
                    <td><ProgressBar value={s.overallProgress} /></td>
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

function StudentProgress() {
  const { data, loading, error } = useFetch(progressService.mine);
  if (loading && !data) return <Loading />;
  const s = data?.summary;
  return (
    <>
      <PageHeader title="My Progress" subtitle="Track how you are doing across quizzes and assignments" />
      <Alert type="error">{error}</Alert>
      {s && (
        <>
          <div className="tiles">
            <Tile label="Quizzes completed" value={`${s.quizzesTaken} / ${s.totalQuizzes}`} />
            <Tile label="Average quiz score" value={`${Math.round(s.avgQuizPercent)}%`} />
            <Tile label="Assignments submitted" value={`${s.assignmentsSubmitted} / ${s.totalAssignments}`} />
          </div>
          <div className="card pad">
            <h3>Overall progress</h3>
            <ProgressBar value={s.overallProgress} />
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 className="card-title">Quiz scores</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Quiz</th><th>Score</th><th>Total</th><th>%</th><th>Date</th></tr></thead>
                  <tbody>
                    {data.quizResults.length === 0 && <tr><td colSpan="5" className="empty">No quizzes attempted yet.</td></tr>}
                    {data.quizResults.map((r, i) => (
                      <tr key={i}><td>{r.quiz}</td><td>{r.score}</td><td>{r.total}</td><td>{r.percentage}</td><td>{r.attemptedAt}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <h3 className="card-title">Assignment marks</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Assignment</th><th>Status</th><th>Marks</th><th>Max</th></tr></thead>
                  <tbody>
                    {data.assignments.length === 0 && <tr><td colSpan="4" className="empty">No assignments yet.</td></tr>}
                    {data.assignments.map((a) => (
                      <tr key={a.id}><td>{a.title}</td><td>{a.status}</td><td>{a.marks === null ? '-' : a.marks}</td><td>{a.maxMarks}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Tile({ label, value }) {
  return (
    <div className="tile">
      <div className="tile-value">{value}</div>
      <div className="muted">{label}</div>
    </div>
  );
}
