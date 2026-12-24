import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Materials from './pages/Materials.jsx';
import Quizzes from './pages/Quizzes.jsx';
import CreateQuiz from './pages/CreateQuiz.jsx';
import TakeQuiz from './pages/TakeQuiz.jsx';
import Assignments from './pages/Assignments.jsx';
import Submissions from './pages/Submissions.jsx';
import QuizResults from './pages/QuizResults.jsx';
import Progress from './pages/Progress.jsx';
import NotFound from './pages/NotFound.jsx';

// All page URLs of the application live here (like the sidebar of the old Swing app).
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Everything inside this route needs a logged-in user and shows the sidebar layout */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/materials" element={<Materials />} />
        <Route path="/quizzes" element={<Quizzes />} />
        <Route path="/quizzes/new" element={<ProtectedRoute role="TEACHER"><CreateQuiz /></ProtectedRoute>} />
        <Route path="/quizzes/:id/take" element={<ProtectedRoute role="STUDENT"><TakeQuiz /></ProtectedRoute>} />
        <Route path="/assignments" element={<Assignments />} />
        <Route path="/assignments/:id/submissions" element={<ProtectedRoute role="TEACHER"><Submissions /></ProtectedRoute>} />
        <Route path="/results" element={<ProtectedRoute role="TEACHER"><QuizResults /></ProtectedRoute>} />
        <Route path="/progress" element={<Progress />} />
      </Route>

      <Route path="/" element={<Navigate to="/materials" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
