const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE_RE = /^(\d{2})-(\d{2})-(\d{4})$/;

/**
 * Normalize a date string to strict ISO YYYY-MM-DD format for `<input type="date">` state.
 */
export function toIsoDateString(value?: string | null): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (ISO_DATE_RE.test(trimmed)) {
    return trimmed;
  }
  const dmyMatch = DMY_DATE_RE.exec(trimmed);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }
  return '';
}

/**
 * Format an ISO YYYY-MM-DD date string as DD-MM-YYYY for UI display only.
 */
export function formatDateDDMMYYYY(value?: string | null): string | null {
  const iso = toIsoDateString(value);
  if (!iso) return null;
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}
