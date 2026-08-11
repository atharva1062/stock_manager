// Shared date/time utilities — All times displayed in IST (Asia/Kolkata, UTC+5:30)
// SQLite CURRENT_TIMESTAMP returns UTC without 'Z' suffix.
// We append 'Z' explicitly so JavaScript treats it as UTC before converting to IST.

const toUTC = (dateStr) => {
  if (!dateStr) return new Date();
  // If already has timezone info (Z or +), parse as-is
  if (typeof dateStr === 'string' && !dateStr.includes('Z') && !dateStr.includes('+')) {
    // SQLite format: '2026-07-09 11:30:00' — add T and Z to make it UTC
    return new Date(dateStr.replace(' ', 'T') + 'Z');
  }
  return new Date(dateStr);
};

const IST_FULL = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
};

const IST_DATE_LONG = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
};

const IST_DATE_SHORT = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
};

/** Full date + time in IST — e.g. "09 Jul 2026, 10:30 AM" */
export const formatDateTimeIST = (dateStr) => {
  try { return toUTC(dateStr).toLocaleString('en-IN', IST_FULL); }
  catch { return String(dateStr); }
};

/** Long date in IST — e.g. "09 July 2026" */
export const formatDateIST = (dateStr) => {
  try { return toUTC(dateStr).toLocaleDateString('en-IN', IST_DATE_LONG); }
  catch { return String(dateStr); }
};

/** Short date in IST — e.g. "09 Jul 2026" */
export const formatDateShortIST = (dateStr) => {
  try { return toUTC(dateStr).toLocaleDateString('en-IN', IST_DATE_SHORT); }
  catch { return String(dateStr); }
};

/** Today's date in IST for report headers — e.g. "09 July 2026" */
export const todayIST = () => {
  return new Date().toLocaleDateString('en-IN', IST_DATE_LONG);
};
