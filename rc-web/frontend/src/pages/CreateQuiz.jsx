import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as quizService from '../services/quizService.js';
import PageHeader from '../components/PageHeader.jsx';
import Alert from '../components/Alert.jsx';

const EMPTY_Q = { text: '', optionA: '', optionB: '', optionC: '', optionD: '', correct: 'A' };

// Converted from CreateQuizDialog.java: add MCQ questions one by one, then save the whole quiz.
export default function CreateQuiz() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [current, setCurrent] = useState(EMPTY_Q);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const setField = (f) => (e) => setCurrent({ ...current, [f]: e.target.value });

  const addQuestion = () => {
    setError('');
    if (!current.text.trim()) return setError('Please type the question.');
    if (['optionA', 'optionB', 'optionC', 'optionD'].some((k) => !current[k].trim())) return setError('Please fill in all four options.');
    setQuestions([...questions, { ...current }]);
    setCurrent(EMPTY_Q);
  };

  const removeQuestion = (index) => setQuestions(questions.filter((_, i) => i !== index));

  const saveQuiz = async () => {
    setError('');
    if (!title.trim()) return setError('Please enter a quiz title.');
    if (questions.length === 0) return setError('Add at least one question.');
    setBusy(true);
    try {
      const res = await quizService.create({ title: title.trim(), description: description.trim(), questions });
      navigate('/quizzes', { state: { message: res.message } });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Create Quiz" subtitle="Add your questions, then save the quiz">
        <Link className="btn btn-ghost" to="/quizzes">Cancel</Link>
        <button className="btn btn-primary" onClick={saveQuiz} disabled={busy}>{busy ? 'Saving...' : 'Save Quiz'}</button>
      </PageHeader>
      <Alert type="error" onClose={() => setError('')}>{error}</Alert>

      <div className="grid-2">
        <div className="card pad form">
          <h3>Quiz details</h3>
          <label>Quiz title <input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Description <input value={description} onChange={(e) => setDescription(e.target.value)} /></label>

          <h3>New question</h3>
          <label>Question <textarea rows="2" value={current.text} onChange={setField('text')} /></label>
          {['A', 'B', 'C', 'D'].map((l) => (
            <label key={l}>Option {l} <input value={current[`option${l}`]} onChange={setField(`option${l}`)} /></label>
          ))}
          <label>Correct answer
            <select value={current.correct} onChange={setField('correct')}>
              {['A', 'B', 'C', 'D'].map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-success" onClick={addQuestion}>Add Question</button>
        </div>

        <div className="card pad">
          <h3>Questions added so far ({questions.length})</h3>
          {questions.length === 0 && <p className="muted">No questions yet.</p>}
          <ol className="q-list">
            {questions.map((q, i) => (
              <li key={i}>
                <div><strong>{q.text}</strong></div>
                <div className="muted small">Correct: {q.correct}</div>
                <button className="btn btn-danger btn-sm" onClick={() => removeQuestion(i)}>Remove</button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
