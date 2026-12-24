export default function ProgressBar({ value }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="progress" title={`${v}%`}>
      <div className="progress-fill" style={{ width: `${v}%` }} />
      <span className={`progress-text ${v >= 55 ? 'on-fill' : ''}`}>{v}%</span>
    </div>
  );
}
