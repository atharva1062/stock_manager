// Shared date/time formatting utilities - All times in IST (India Standard Time, UTC+5:30)

const IST_OPTIONS_FULL = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
};

const IST_OPTIONS_DATE_ONLY = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
};

const IST_OPTIONS_SHORT = {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
};

/**
 * Format a date string to full IST date + time
 * e.g. "09 Jul 2026, 10:30 AM"
 */
export const formatDateTimeIST = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleString('en-IN', IST_OPTIONS_FULL);
  } catch {
    return dateStr;
  }
};

/**
 * Format a date string to IST date only (long month name)
 * e.g. "09 July 2026"
 */
export const formatDateIST = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', IST_OPTIONS_DATE_ONLY);
  } catch {
    return dateStr;
  }
};

/**
 * Format a date string to short IST date only
 * e.g. "09 Jul 2026"
 */
export const formatDateShortIST = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', IST_OPTIONS_SHORT);
  } catch {
    return dateStr;
  }
};

/**
 * Get today's date string formatted in IST for reports
 * e.g. "09 July 2026"
 */
export const todayIST = () => {
  return new Date().toLocaleDateString('en-IN', IST_OPTIONS_DATE_ONLY);
};
