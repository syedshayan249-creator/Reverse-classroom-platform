import useFetch from '../hooks/useFetch.js';
import * as quizService from '../services/quizService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';

// Converted from TeacherResultsPanel.java
export default function QuizResults() {
  const { data, loading, error } = useFetch(quizService.allResults);
  return (
    <>
      <PageHeader title="Quiz Results" subtitle="See how your students performed in each quiz" />
      <Alert type="error">{error}</Alert>
      <div className="card">
        {loading && !data ? <Loading /> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Email</th><th>Quiz</th><th>Score</th><th>Total</th><th>Percentage</th><th>Date</th></tr></thead>
              <tbody>
                {data?.length === 0 && <tr><td colSpan="7" className="empty">No quiz attempts yet.</td></tr>}
                {data?.map((r, i) => (
                  <tr key={i}>
                    <td><strong>{r.student}</strong></td><td>{r.email}</td><td>{r.quiz}</td><td>{r.score}</td><td>{r.total}</td>
                    <td>{r.percentage}%</td><td>{r.attemptedAt}</td>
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
