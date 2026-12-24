// File rules checked in the browser BEFORE uploading (the server checks them again - it never trusts the browser).
export const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'jpg', 'jpeg', 'png', 'gif', 'webp'];
export const ACCEPT = ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',');
export const MAX_MB = 20; // keep in sync with MAX_UPLOAD_MB in backend/.env

// Returns an error message, or '' if the file is fine.
export function validateFile(file) {
  if (!file) return '';
  const ext = file.name.includes('.') ? file.name.split('.').pop().toLowerCase() : '';
  if (!ALLOWED_EXTENSIONS.includes(ext)) return 'This file type is not allowed. Allowed: PDF, DOC, DOCX, PPT, PPTX and images (JPG, PNG, GIF, WEBP).';
  if (file.size === 0) return 'The selected file is empty.';
  if (file.size > MAX_MB * 1024 * 1024) return `The file is too large (maximum ${MAX_MB} MB).`;
  return '';
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
