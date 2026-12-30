const SINGLE_LINE_CONTROL_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200D\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const MULTILINE_CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200D\u202A-\u202E\u2066-\u2069\uFEFF]/g;

const DEFAULT_SINGLE_LINE_MAX = 160;
const DEFAULT_MULTILINE_MAX = 400;

/**
 * Strips control/zero-width/bidi characters, collapses repeated whitespace,
 * trims edges, and caps length for single-line user input.
 */
export function sanitizeSingleLine(
  value: string,
  maxLength: number = DEFAULT_SINGLE_LINE_MAX,
): string {
  const safeMax = Math.max(0, Math.floor(maxLength));
  const cleaned = value
    .replace(/[\r\n\t]+/g, " ")
    .replace(SINGLE_LINE_CONTROL_RE, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > safeMax ? cleaned.slice(0, safeMax).trim() : cleaned;
}

/**
 * Strips unsafe control/bidi characters while preserving intentional line breaks,
 * collapses duplicate spaces per line, limits consecutive blank lines, and caps length.
 */
export function sanitizeMultiline(
  value: string,
  maxLength: number = DEFAULT_MULTILINE_MAX,
): string {
  const safeMax = Math.max(0, Math.floor(maxLength));
  const normalised = value
    .replace(/\r\n?/g, "\n")
    .replace(MULTILINE_CONTROL_RE, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return normalised.length > safeMax
    ? normalised.slice(0, safeMax).trim()
    : normalised;
}

export function sanitizeEmail(value: string): string {
  return value
    .replace(SINGLE_LINE_CONTROL_RE, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .slice(0, 160);
}

export function sanitizeClientName(value: string): string {
  return sanitizeSingleLine(value, 100);
}

export function sanitizeClientNotes(value: string): string {
  return sanitizeMultiline(value, 300);
}

export function sanitizeBusinessName(value: string): string {
  return sanitizeSingleLine(value, 80);
}

export function sanitizeDescription(value: string, maxLength = 400): string {
  return sanitizeMultiline(value, maxLength);
}
