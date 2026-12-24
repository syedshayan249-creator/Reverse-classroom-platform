// One place that turns every error into a clean JSON reply: { message, errors? }
const { HttpError } = require('../utils/httpError');

function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, errors: err.details });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'The file is too large.' });
  if (err.name === 'MulterError') return res.status(400).json({ message: `Upload error: ${err.message}` });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON in request.' });
  if (err.code === 11000) return res.status(409).json({ message: 'This record already exists.' });
  if (['MongoServerSelectionError', 'MongoNetworkError', 'MongoNotConnectedError'].includes(err.name) || err.code === 'ECONNREFUSED') {
    console.error('Database problem:', err.message);
    return res.status(503).json({ message: 'Cannot connect to the database. Check that MongoDB is running and MONGODB_URI in backend/.env is correct.' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
}

module.exports = { notFound, errorHandler };
