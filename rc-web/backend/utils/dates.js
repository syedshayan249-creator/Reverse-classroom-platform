// Turns stored dates into the same text the app showed before ("2026-11-29", "2026-11-29 14:05").
const pad = (n) => String(n).padStart(2, '0');
const formatDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formatDateTime = (d) => `${formatDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const today = () => formatDate(new Date());

module.exports = { formatDate, formatDateTime, today };
