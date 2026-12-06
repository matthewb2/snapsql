/**
 * Extract SQL to execute:
 * - if there is a selection, return it
 * - otherwise return the statement around the cursor (split by semicolons)
 */
export function extractSql(text: string, selectionStart: number, selectionEnd: number): string {
  const selected = text.slice(selectionStart, selectionEnd).trim();
  if (selected) return selected;

  // Find statement boundaries around cursor.
  const before = text.lastIndexOf(';', Math.max(0, selectionStart - 1));
  const after = text.indexOf(';', selectionStart);
  const start = before >= 0 ? before + 1 : 0;
  const end = after >= 0 ? after : text.length;
  const stmt = text.slice(start, end).trim();
  if (stmt) return stmt;
  // fallback: whole text
  return text.trim();
}
