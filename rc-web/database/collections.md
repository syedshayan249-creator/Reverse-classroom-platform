# Database: local document database (NoSQL)

There is **no SQL, no database server and no schema script**. By default the data is stored in the file
`backend/data/db.json` (built-in engine: `backend/config/localStore.js`). The same collections also work unchanged in a real
MongoDB server (`DB_MODE=mongodb` in `backend/.env`). When the backend starts it creates the rules (unique indexes) and the two
demo accounts (see `backend/config/initData.js`).

Every document has a simple numeric `id` (1, 2, 3 …) generated from the `counters` collection.

| Collection | Document shape | Replaces MySQL table |
|---|---|---|
| `users` | `{ id, fullName, email, password (SHA-256), role: "TEACHER"/"STUDENT", createdAt }` | Users |
| `materials` | `{ id, teacherId, title, description, filePath, uploadedAt }` | StudyMaterials |
| `quizzes` | `{ id, teacherId, title, description, createdAt, questions: [ { id, text, optionA, optionB, optionC, optionD, correct } ] }` | Quizzes **+ Questions** (questions are embedded) |
| `assignments` | `{ id, teacherId, title, description, dueDate "YYYY-MM-DD", maxMarks, createdAt, attachmentPath }` (`attachmentPath` = stored file name of the teacher's attachment, `null` if none; older assignments simply have no such field) | Assignments |
| `submissions` | `{ id, assignmentId, studentId, answerText, filePath (stored file name of the student's file or null), submittedAt, marks (null = not graded), feedback }` | Submissions |
| `results` | `{ id, quizId, studentId, score, total, attemptedAt }` | Results |
| `counters` | `{ _id: "users", seq: 7 }` | (AUTO_INCREMENT) |

## Rules that were foreign keys / constraints in MySQL
- `users.email` is **unique** (unique index).
- One quiz attempt per student: unique index on `results (quizId, studentId)`.
- One submission per student per assignment: unique index on `submissions (assignmentId, studentId)`.
- "ON DELETE CASCADE": deleting a quiz also deletes its results; deleting an assignment also deletes its submissions (done in `quizModel.js` / `assignmentModel.js`).
- Relations (`teacherId`, `studentId`, `quizId`, `assignmentId`) store the `id` of the other document; the models look names up when needed.

## Look at your data
Open `backend/data/db.json` in VS Code. (If you use MongoDB mode, use MongoDB Compass instead.)
