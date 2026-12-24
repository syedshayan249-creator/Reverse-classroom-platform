# Reverse Classroom Platform – React + Node.js + local database

A web version of the original Java Swing application. Teachers upload materials, create MCQ quizzes and assignments,
grade submissions and monitor progress. Students read materials, attempt quizzes (automatic scoring), submit
assignments and track their progress.

```
project/
├── database/collections.md      the collections (NoSQL documents) stored in the local database
├── backend/                     Node.js + Express REST API
│   ├── config/db.js             chooses the database (local file by default, MongoDB optional)
│   ├── config/localStore.js     the built-in local database (saves to backend/data/db.json)
│   ├── config/initData.js       creates indexes + demo accounts on first start
│   ├── controllers/             request handling + validation + business logic
│   ├── models/                  all database code (one file per feature)
│   ├── routes/                  URL → controller mapping, role protection
│   ├── middleware/              auth (JWT), file upload (multer), error handler
│   ├── utils/                   validators, SHA-256 password hash, dates, file helpers
│   ├── scripts/initDb.js        optional manual setup (npm run db:init)
│   ├── server.js  package.json  .env.example
└── frontend/                    React (Vite) single-page app
    ├── src/pages/               one file per screen
    ├── src/components/          Layout (sidebar), Modal, Alert, ProgressBar, ProtectedRoute ...
    ├── src/services/            API calls (api.js + one small file per feature)
    ├── src/context/             AuthContext (who is logged in)
    ├── src/App.jsx  main.jsx  index.css
    └── package.json  vite.config.js
```

## 1. Requirements
- **Node.js 18+** (https://nodejs.org) – check with `node -v`
- **VS Code**

That is all. **No database software is needed**: the app has a built-in local database that stores everything in the
file `backend/data/db.json` on your computer.

## 2. Database
Nothing to install or create. The first time the backend starts it creates `backend/data/db.json` and adds the two demo accounts.
- **Back up / move your data:** copy `backend/data/db.json` (uploaded files are in `backend/uploads/`).
- **Reset everything:** stop the backend, delete `backend/data/db.json`, start it again.
- **Look at your data:** open `db.json` in VS Code (it is plain readable JSON; passwords are stored hashed).
- See `database/collections.md` for the structure.

*Optional – real MongoDB:* if you prefer a MongoDB server (local install or Atlas), set `DB_MODE=mongodb` and `MONGODB_URI=...`
in `backend/.env` and restart. The app works the same.

## 3. Backend
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `backend/.env` and set a long random **JWT_SECRET** (keep `DB_MODE=local`). Then:
```bash
npm run dev                 # development (auto-restart)   |   npm start  = normal start
```
You should see `API running on http://localhost:5000`, `Demo accounts created ...` (first start only) and `Database ready (local database file: ...)`.
Quick check: open http://localhost:5000/api/health in a browser → `{"status":"ok"}`.

## 4. Frontend (open a second terminal in VS Code)
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. Vite forwards every `/api/...` request to the backend on port 5000, so no extra setup is needed.

## 5. Demo accounts
| Role    | Email            | Password   |
|---------|------------------|------------|
| Teacher | teacher@demo.com | teacher123 |
| Student | student@demo.com | student123 |

You can also register new accounts on the Register page.

## 6. Testing the main features (manual checklist)
1. **Register / login** – register a student; try a wrong password (error shown); log in as teacher.
2. **Materials (teacher)** – *Study Materials → + Upload Material*, pick any file → it appears in the table. Log in as student → **Download** works.
3. **Quiz (teacher)** – *Quizzes → + Create Quiz*, enter a title, add 3 questions (choose the correct option for each), **Save Quiz**.
4. **Quiz (student)** – *Quizzes → Attempt Quiz*, answer, **Submit Quiz** → score is calculated automatically (e.g. 2 / 3 = 66%). Status shows `Score: 2/3`; a second attempt is refused.
5. **Assignment (teacher)** – *Assignments → + New Assignment* (due date in the future, e.g. 100 marks).
6. **Assignment (student)** – **Submit**: write text and/or attach a file. Resubmitting is allowed until it is graded; after the due date it is blocked.
7. **Grading (teacher)** – *View Submissions* → **View Answer / Open File / Grade**. Marks above the maximum are rejected.
8. **Results & progress** – teacher: *Quiz Results* and *Student Progress* (progress bars). Student: *My Progress* (tiles, overall bar, quiz scores, assignment marks).
9. **Security** – log in as student and type `/results` in the address bar → you are redirected (teacher-only page).

### API quick test with curl (optional)
```bash
curl -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" \
     -d '{"email":"teacher@demo.com","password":"teacher123"}'          # returns a token
curl http://localhost:5000/api/quizzes -H "Authorization: Bearer <token>"
```

## 6b. File upload & download (assignments)
- **Teacher:** *Assignments → + New Assignment → Attachment (optional)* → **Choose File**. The name is shown with **Replace** / **Remove** buttons before you press Create. Students see the file in the **Attachment** column with a **Download** button.
- **Student:** *Assignments → Submit* → **Choose File** → **Submit Assignment**. The file name and submit time appear in the **My Submission** column (with a Download button) and the status shows **Submitted** → **Graded**. You can resubmit or replace the file until it is graded; if you resubmit without choosing a new file, your current file is kept.
- **Teacher review:** *View Submissions* shows each student's file name and a **Download Submission** button next to **View Answer** and **Grade**.
- **Allowed types:** PDF, DOC, DOCX, PPT, PPTX, JPG, PNG, GIF, WEBP. **Max size:** `MAX_UPLOAD_MB` in `backend/.env` (default 20 MB; also set `MAX_MB` in `frontend/src/utils/fileRules.js` if you change it).
- **Security:** only logged-in users can download; teacher-only routes need the teacher role; students can only download their *own* submission. The server re-checks the extension, the MIME type and the real file content (so a renamed `.exe` is refused), stores files under a unique generated name in `backend/uploads/`, never reveals server paths to the browser, and deletes files that were replaced, rejected or belonged to a deleted assignment.
- Study materials are unchanged (they still accept any file type).

## 7. REST API reference
All routes except register/login need the header `Authorization: Bearer <token>`.

| Method & URL | Who | Purpose |
|---|---|---|
| POST `/api/auth/register` · `/api/auth/login` · GET `/api/auth/me` | all | account |
| GET `/api/materials` · GET `/:id/download` | all | list / download |
| POST `/api/materials` (multipart: title, description, file) · DELETE `/:id` | teacher | upload / delete |
| GET `/api/quizzes` | all | teacher: all quizzes · student: with own score/status |
| POST `/api/quizzes` · DELETE `/api/quizzes/:id` | teacher | create (with questions) / delete |
| GET `/api/quizzes/:id/questions` | student | questions **without** correct answers |
| POST `/api/quizzes/:id/attempt` `{answers:{questionId:"A"}}` | student | server calculates the score |
| GET `/api/results` · GET `/api/results/mine` | teacher · student | quiz results |
| GET `/api/assignments` | all | teacher list · student list with status/marks |
| POST `/api/assignments` (multipart: title, description, dueDate, maxMarks, optional `file`) · DELETE `/:id` | teacher | create (with optional attachment) / delete (also deletes its files) |
| GET `/api/assignments/:id/attachment` | all logged-in | download the file the teacher attached |
| POST `/api/assignments/:id/submit` (multipart: answerText, optional `file`) | student | submit / resubmit |
| GET `/api/assignments/:id/my-submission/file` | student | download my own submitted file |
| GET `/api/assignments/:id/submissions` | teacher | all submissions |
| PUT `/api/assignments/submissions/:sid/grade` `{marks,feedback}` · GET `/submissions/:sid/file` | teacher | grade / download file |
| GET `/api/progress` · GET `/api/progress/me` | teacher · student | progress |

## 8. How the Java project maps to the new one
| Java (Swing + MySQL) | Web version (React + Node.js + local JSON database; MongoDB optional) |
|---|---|
| `db/DBConnection.java` + MySQL | `backend/config/db.js` + `backend/config/localStore.js` (local file database; MongoDB optional) |
| `schema.sql` (7 tables) | collections, see `database/collections.md` (Questions are embedded in Quizzes) |
| `dao/BaseDAO, UserDAO, MaterialDAO, QuizDAO, AssignmentDAO, ProgressDAO` | `backend/models/*.js` (same operations, using the configured local or MongoDB database) |
| `model/User, Question` | plain JavaScript objects (no class needed for these data records) |
| `util/Validator.java` | `backend/utils/validators.js` **and** checks in the React forms |
| `util/PasswordUtil.java` (SHA-256) | `backend/utils/password.js` (same hash) |
| `util/FileUtil.java` (copy to `uploads/`, open file) | `backend/utils/files.js`, multer upload, **Download** button |
| `util/Session.java` | JWT token + `frontend/src/context/AuthContext.jsx` |
| `util/Theme, FormPanel, ProgressRenderer` | `index.css`, `Modal`, `ProgressBar` components |
| `LoginFrame`, `RegisterDialog` | `pages/Login.jsx`, `pages/Register.jsx` + `authController.js` |
| `BaseDashboard`, `TeacherDashboard`, `StudentDashboard`, `PagePanel` | `components/Layout.jsx` (role-based sidebar), `App.jsx` routes |
| `MaterialsPanel` | `pages/Materials.jsx` + `materialController.js` |
| `TeacherQuizPanel`, `CreateQuizDialog` | `pages/Quizzes.jsx`, `pages/CreateQuiz.jsx` |
| `StudentQuizPanel`, `AttemptQuizDialog` | `pages/Quizzes.jsx`, `pages/TakeQuiz.jsx` (score now computed on the server) |
| `TeacherAssignmentPanel`, `SubmissionsDialog` | `pages/Assignments.jsx`, `pages/Submissions.jsx` |
| `StudentAssignmentPanel` | `pages/Assignments.jsx` (student view) |
| `TeacherResultsPanel` | `pages/QuizResults.jsx` |
| `TeacherProgressPanel`, `StudentProgressPanel` | `pages/Progress.jsx` + `progressController.js` |
| `Main.java` | `backend/server.js` + `frontend/src/main.jsx` |

Every Java class was converted; none was dropped.

### Behaviour that is intentionally slightly different (web necessities)
- **Quiz scoring** happens on the server, and students never receive the correct answers (in Swing both lived in the same program).
- **Opening files**: Swing opened a local file; in the browser the button is **Download**.
- **Login** returns a token (JWT) because a website has no in-memory `Session`; role checks are enforced by the API, not just hidden in the UI.
- Small additions: students also see the teacher's feedback, the due date uses a date picker, and deleted materials also delete the stored file.
- Same rules as before: one attempt per quiz, one submission per assignment (resubmission allowed until graded, blocked after the due date), marks 0–max, passwords ≥ 6 characters, SHA-256 hashing.

## 9. Troubleshooting
| Problem | Fix |
|---|---|
| `Database setup FAILED: Cannot read the database file` | `backend/data/db.json` is damaged. Restore your backup, or delete it to start fresh (demo accounts are re-created). |
| `JWT_SECRET is missing` | You forgot to copy `.env.example` to `.env`. |
| Login page says "Cannot reach the server" | Backend is not running on port 5000. Start it with `npm run dev`. |
| No demo accounts | They are created only when there are no users. Register a new account, or delete `backend/data/db.json` and restart. |
| Port already in use | Change `PORT` in `backend/.env` **and** the proxy `target` in `frontend/vite.config.js`. |
| `ECONNREFUSED 127.0.0.1:27017` | You set `DB_MODE=mongodb` but MongoDB is not running. Set `DB_MODE=local` (or start MongoDB). |

**Good to know:** the local database is meant for a single running backend (a demo or semester project). For many users or
online hosting, switch to `DB_MODE=mongodb` with MongoDB Atlas.

## 10. Production build (optional)
`cd frontend && npm run build` creates `frontend/dist`. Host it on any static server and set `VITE_API_URL` to your API address
(and `CLIENT_URL` in the backend `.env`). Use MongoDB Atlas for the database when hosting online.
