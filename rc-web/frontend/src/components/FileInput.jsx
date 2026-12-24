import { useRef } from 'react';
import { ACCEPT, formatSize, validateFile } from '../utils/fileRules.js';

// "Choose File" button. After choosing, shows the file name with Replace / Remove buttons.
//   file     : the selected File object (or null)
//   onChange : called with the new File, or null when removed
//   onError  : called with a message when the chosen file is not allowed
export default function FileInput({ label, file, onChange, onError, hint }) {
  const inputRef = useRef(null);

  const handlePick = (e) => {
    const picked = e.target.files[0] || null;
    e.target.value = ''; // lets the user pick the same file again after removing it
    if (!picked) return;
    const problem = validateFile(picked);
    if (problem) { onError && onError(problem); return; }
    onError && onError('');
    onChange(picked);
  };

  return (
    <div className="file-field">
      <span className="file-label">{label}</span>
      <input ref={inputRef} type="file" accept={ACCEPT} onChange={handlePick} hidden />
      <div className="file-picker">
        {file ? (
          <>
            <span className="file-name" title={file.name}>📎 {file.name} <span className="muted small">({formatSize(file.size)})</span></span>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => inputRef.current.click()}>Replace</button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => onChange(null)}>Remove</button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => inputRef.current.click()}>Choose File</button>
            <span className="muted small">No file chosen</span>
          </>
        )}
      </div>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}
