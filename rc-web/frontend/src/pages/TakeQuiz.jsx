import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as quizService from '../services/quizService.js';
import Alert from '../components/Alert.jsx';
import Loading from '../components/Loading.jsx';

// Converted from AttemptQuizDialog.java: one question at a time, automatic score at the end.
export default function TakeQuiz() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: quiz, loading, error } = useFetch(() => quizService.getQuestions(id), [id]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { questionId: 'A' }
  const [result, setResult] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (error) return (
    <div className="card pad">
      <Alert type="error">{error}</Alert>
      <Link className="btn btn-primary" to="/quizzes">Back to quizzes</Link>
    </div>
  );

  if (result) return (
    <div className="card pad result-box">
      <h1>Quiz submitted!</h1>
      <div className="big-score">{result.score} / {result.total}</div>
      <p className="muted">That is {result.percentage}%</p>
      <button className="btn btn-primary" onClick={() => navigate('/quizzes')}>Back to quizzes</button>
    </div>
  );

  const questions = quiz.questions;
  const q = questions[index];
  const last = index === questions.length - 1;

  const submit = async () => {
    const unanswered = questions.filter((x) => !answers[x.id]).length;
    if (unanswered > 0 && !window.confirm(`${unanswered} question(s) are unanswered. Submit anyway?`)) return;
    setBusy(true);
    setSubmitError('');
    try { setResult(await quizService.attempt(id, answers)); }
    catch (e) { setSubmitError(e.message); setBusy(false); }
  };

  const leave = () => { if (window.confirm('Leave the quiz? Your answers will be lost.')) navigate('/quizzes'); };

  return (
    <div className="card pad quiz-box">
      <div className="quiz-top">
        <h2>{quiz.title}</h2>
        <button className="btn btn-ghost btn-sm" onClick={leave}>Cancel</button>
      </div>
      <div className="progress-line"><div style={{ width: `${((index + 1) * 100) / questions.length}%` }} /></div>
      <p className="muted">Question {index + 1} of {questions.length}</p>
      <Alert type="error">{submitError}</Alert>

      <h3 className="q-text">{q.text}</h3>
      {['A', 'B', 'C', 'D'].map((l) => (
        <label key={l} className={`option ${answers[q.id] === l ? 'selected' : ''}`}>
          <input type="radio" name={`q${q.id}`} checked={answers[q.id] === l}
            onChange={() => setAnswers({ ...answers, [q.id]: l })} />
          <span><strong>{l}.</strong> {q[`option${l}`]}</span>
        </label>
      ))}

      <div className="form-actions between">
        <button className="btn btn-dark" disabled={index === 0} onClick={() => setIndex(index - 1)}>‹ Previous</button>
        {last
          ? <button className="btn btn-success" onClick={submit} disabled={busy}>{busy ? 'Submitting...' : 'Submit Quiz'}</button>
          : <button className="btn btn-primary" onClick={() => setIndex(index + 1)}>Next ›</button>}
      </div>
    </div>
  );
}
