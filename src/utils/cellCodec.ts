import type { CellValue } from '../shared/types/query.js';

export function displayValue(v: CellValue): string {
  if (v === null) return 'NULL';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v);
}

export function isNullDisplay(input: string): boolean {
  return input.trim().toUpperCase() === 'NULL';
}

/**
 * Parse user input back to a CellValue.
 * - "NULL" (case-insensitive) => null
 * - "true"/"false" => boolean
 * - integer/float numbers => number
 * - otherwise string
 */
export function parseInput(input: string, original: CellValue): CellValue {
  const raw = input;
  const trimmed = raw.trim();
  if (trimmed.toUpperCase() === 'NULL') return null;

  // Preserve string type when original was string (except explicit NULL).
  if (typeof original === 'string') return raw;

  if (trimmed.toLowerCase() === 'true') return true;
  if (trimmed.toLowerCase() === 'false') return false;

  if (trimmed !== '' && /^-?\d+(\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }

  // For numbers/booleans original, fall back to string only when not parseable.
  if (typeof original === 'number') {
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : raw;
  }
  if (typeof original === 'boolean') {
    if (trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toLowerCase() === 'false') return false;
    return raw;
  }

  // original was null or unknown: try to infer
  if (trimmed === '') return '';
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) return n;
  }
  if (trimmed.toLowerCase() === 'true') return true;
  if (trimmed.toLowerCase() === 'false') return false;
  return raw;
}

export function valueEquals(a: CellValue, b: CellValue): boolean {
  return a === b;
}
