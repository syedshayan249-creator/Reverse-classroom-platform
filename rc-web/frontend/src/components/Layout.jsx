import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const TEACHER_MENU = [
  { to: '/materials', icon: '📚', label: 'Study Materials' },
  { to: '/quizzes', icon: '📝', label: 'Quizzes' },
  { to: '/assignments', icon: '📋', label: 'Assignments' },
  { to: '/results', icon: '🏆', label: 'Quiz Results' },
  { to: '/progress', icon: '📈', label: 'Student Progress' },
];
const STUDENT_MENU = [
  { to: '/materials', icon: '📚', label: 'Study Materials' },
  { to: '/quizzes', icon: '📝', label: 'Quizzes' },
  { to: '/assignments', icon: '📋', label: 'Assignments' },
  { to: '/progress', icon: '📈', label: 'My Progress' },
];

// Sidebar + page area (replaces BaseDashboard / TeacherDashboard / StudentDashboard).
// On phones the sidebar slides in when the ☰ button is pressed.
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menu = user.role === 'TEACHER' ? TEACHER_MENU : STUDENT_MENU;

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="shell">
      <header className="topbar">
        <button className="icon-btn light" onClick={() => setOpen(true)} aria-label="Open menu">☰</button>
        <strong>Reverse Classroom</strong>
      </header>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}

      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">🎓 Reverse Classroom</div>
        <div className="who">
          <div className="who-name">{user.fullName}</div>
          <div className="who-role">{user.role === 'TEACHER' ? 'Teacher' : 'Student'}</div>
        </div>
        <nav>
          {menu.map((m) => (
            <NavLink key={m.to} to={m.to} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <span aria-hidden="true">{m.icon}</span> {m.label}
            </NavLink>
          ))}
        </nav>
        <button className="btn btn-danger logout" onClick={handleLogout}>Logout</button>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
