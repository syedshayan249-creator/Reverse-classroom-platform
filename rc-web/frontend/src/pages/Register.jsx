import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as authService from '../services/authService.js';
import Alert from '../components/Alert.jsx';

// Converted from RegisterDialog.java - same validation rules.
export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '', role: 'STUDENT' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.fullName.trim()) return setError('Full name is required.');
    if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await authService.register({ fullName: form.fullName, email: form.email, password: form.password, role: form.role });
      navigate('/login', { state: { registered: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-brand">
        <h1>🎓 Reverse Classroom</h1>
        <p>Create an account as a teacher or a student.</p>
      </div>
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <h2>Create account</h2>
          <Alert type="error">{error}</Alert>
          <label>Full name <input value={form.fullName} onChange={set('fullName')} autoFocus /></label>
          <label>Email <input type="email" value={form.email} onChange={set('email')} /></label>
          <label>Password <input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" /></label>
          <label>Confirm password <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></label>
          <label>I am a
            <select value={form.role} onChange={set('role')}>
              <option value="STUDENT">Student</option>
              <option value="TEACHER">Teacher</option>
            </select>
          </label>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating...' : 'Register'}</button>
          <Link className="btn btn-ghost btn-block" to="/login">Back to login</Link>
        </form>
      </div>
    </div>
  );
}
