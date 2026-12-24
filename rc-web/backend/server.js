// Starts the API server. Run with:  npm run dev
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { getDb, describe } = require('./config/db');
const { ensureIndexes, seedDemoUsers } = require('./config/initData');
const { notFound, errorHandler } = require('./middleware/errorHandler');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/materials', require('./routes/materialRoutes'));
app.use('/api/quizzes', require('./routes/quizRoutes'));
app.use('/api/results', require('./routes/resultRoutes'));
app.use('/api/assignments', require('./routes/assignmentRoutes'));
app.use('/api/progress', require('./routes/progressRoutes'));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  console.log(`API running on http://localhost:${PORT}`);
  try {
    await getDb();
    await ensureIndexes();
    if (await seedDemoUsers()) console.log('Demo accounts created (teacher@demo.com / student@demo.com).');
    console.log(`Database ready (${describe()})`);
  } catch (err) {
    console.error('Database setup FAILED:', err.message);
    console.error('Check DB_MODE / MONGODB_URI in backend/.env (or delete backend/data/db.json if it is damaged), then restart.');
  }
});
