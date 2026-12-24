// File upload handling with multer. Files are saved in backend/uploads.
//   upload                      - any file (study materials, unchanged)
//   upload.documentUpload()     - assignments: only PDF/DOC/DOCX/PPT/PPTX/images, content is verified
const multer = require('multer');
const { HttpError } = require('../utils/httpError');
const { UPLOAD_DIR, ALLOWED_LABEL, isAllowedDocument, checkSignature, makeStoredName, removeFile } = require('../utils/files');

const maxMb = Number(process.env.MAX_UPLOAD_MB) || 20;
const limits = { fileSize: maxMb * 1024 * 1024 };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, makeStoredName(file.originalname)),
});

const upload = multer({ storage, limits });

const documentsOnly = multer({
  storage,
  limits,
  fileFilter: (req, file, cb) =>
    isAllowedDocument(file.originalname, file.mimetype)
      ? cb(null, true)
      : cb(new HttpError(400, `This file type is not allowed. Allowed: ${ALLOWED_LABEL}.`)),
});

// Runs after the file is saved: checks the real content, deletes the file if it is fake.
function verifyContent(req, res, next) {
  if (!req.file) return next();
  const problem = checkSignature(req.file.path, req.file.originalname);
  if (problem) {
    removeFile(req.file.filename);
    return next(new HttpError(400, problem));
  }
  next();
}

// Use in routes:  router.post('/', ...upload.documentUpload('file'), controller)
upload.documentUpload = (field = 'file') => [documentsOnly.single(field), verifyContent];

module.exports = upload;
