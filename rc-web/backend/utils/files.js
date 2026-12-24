// Helpers for uploaded files (converted from FileUtil.java).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---- Allowed document types for assignments (extension -> accepted browser MIME types) ----
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const ALLOWED_TYPES = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: [DOCX],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: [PPTX],
  jpg: ['image/jpeg'], jpeg: ['image/jpeg'],
  png: ['image/png'], gif: ['image/gif'], webp: ['image/webp'],
};
const ALLOWED_LABEL = 'PDF, DOC, DOCX, PPT, PPTX and images (JPG, PNG, GIF, WEBP)';

const extensionOf = (name) => path.extname(String(name || '')).slice(1).toLowerCase();

// First check (before saving): extension must be allowed and the browser's MIME type must fit.
// "application/octet-stream" is what some browsers send for Office files, so it is accepted here;
// the real content check below decides.
function isAllowedDocument(originalName, mimeType) {
  const mimes = ALLOWED_TYPES[extensionOf(originalName)];
  return !!mimes && (mimes.includes(mimeType) || mimeType === 'application/octet-stream');
}

// Second check (after saving): the first bytes of the file must really match its extension,
// so a renamed "virus.exe" -> "virus.pdf" is rejected. Returns '' if fine, otherwise the reason.
function checkSignature(filePath, originalName) {
  const ext = extensionOf(originalName);
  const buf = Buffer.alloc(1024);
  let n;
  try {
    const fd = fs.openSync(filePath, 'r');
    n = fs.readSync(fd, buf, 0, 1024, 0);
    fs.closeSync(fd);
  } catch {
    return 'The uploaded file could not be read.';
  }
  if (n === 0) return 'The file is empty.';
  const head = buf.subarray(0, n);
  const startsWith = (bytes) => bytes.every((b, i) => head[i] === b);
  let ok;
  switch (ext) {
    case 'pdf': ok = head.includes('%PDF-'); break;
    case 'doc': case 'ppt': ok = startsWith([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); break;
    case 'docx': case 'pptx': ok = startsWith([0x50, 0x4b, 0x03, 0x04]); break;
    case 'jpg': case 'jpeg': ok = startsWith([0xff, 0xd8, 0xff]); break;
    case 'png': ok = startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]); break;
    case 'gif': ok = head.subarray(0, 6).toString('latin1').startsWith('GIF8'); break;
    case 'webp': ok = head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP'; break;
    default: ok = false;
  }
  return ok ? '' : `The file content does not match its type (.${ext}). Please upload a real ${ext.toUpperCase()} file.`;
}

// Safe, unique name on disk: "<time>-<random>_<cleaned original name>". Users never choose the real path.
function makeStoredName(originalName) {
  const base = path.basename(String(originalName || 'file')).replace(/[^\w.\-]/g, '_').replace(/^\.+/, '').slice(-100) || 'file';
  return `${Date.now()}-${crypto.randomBytes(6).toString('hex')}_${base}`;
}

// The database stores only the stored file name. basename() blocks "../" tricks.
const fullPath = (stored) => path.join(UPLOAD_DIR, path.basename(String(stored)));

// "1732790000123-ab12cd34ef56_notes.pdf" (or the old "1732790000123_notes.pdf")  ->  "notes.pdf"
const displayName = (stored) => path.basename(String(stored || '')).replace(/^\d+(-[0-9a-f]{12})?_/, '');

const removeFile = (stored) => {
  if (stored) fs.unlink(fullPath(stored), () => {});
};

// Sends a stored file as a download. The client only ever sees the readable name, never the server path.
function sendStoredFile(res, stored) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.download(fullPath(stored), displayName(stored));
}

module.exports = { UPLOAD_DIR, ALLOWED_TYPES, ALLOWED_LABEL, isAllowedDocument, checkSignature, makeStoredName,
  fullPath, displayName, removeFile, sendStoredFile };
