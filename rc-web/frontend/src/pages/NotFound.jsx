import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth-form-wrap" style={{ minHeight: '100vh' }}>
      <div className="auth-form" style={{ textAlign: 'center' }}>
        <h1>404</h1>
        <p className="muted">This page does not exist.</p>
        <Link className="btn btn-primary" to="/materials">Go to dashboard</Link>
      </div>
    </div>
  );
}
