import type { ImportParseResult, ImportRowError } from '../types';
import { parseTimeStrict } from './time';

function parseCSVLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function parseTSVLine(line: string): string[] {
  return line.split('\t').map((cell) => {
    const trimmed = cell.trim();
    if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
      return trimmed.slice(1, -1).replace(/""/g, '"');
    }
    return cell;
  });
}

function findHeaderIndices(cells: string[]): { startIdx: number; endIdx: number } | null {
  let startIdx = -1;
  let endIdx = -1;

  cells.forEach((raw, idx) => {
    const cleaned = raw.trim().toLowerCase();
    if (cleaned === 'start' && startIdx === -1) startIdx = idx;
    if (cleaned === 'end' && endIdx === -1) endIdx = idx;
  });

  if (startIdx === -1 || endIdx === -1) {
    return null;
  }

  return { startIdx, endIdx };
}

function validateTextPair(
  rowNumber: number,
  rawStart: string,
  rawEnd: string,
  maxAllowedSec: number
):
  | { ok: true; startMs: number; endMs: number; startText: string; endText: string }
  | { ok: false; error: ImportRowError } {
  const parsedStart = parseTimeStrict(rawStart);
  if (!parsedStart.ok) {
    return {
      ok: false,
      error: {
        rowNumber,
        rawStart,
        rawEnd,
        reason: parsedStart.reason,
      },
    };
  }

  const parsedEnd = parseTimeStrict(rawEnd);
  if (!parsedEnd.ok) {
    return {
      ok: false,
      error: {
        rowNumber,
        rawStart,
        rawEnd,
        reason: parsedEnd.reason,
      },
    };
  }

  if (parsedEnd.seconds <= parsedStart.seconds) {
    return {
      ok: false,
      error: {
        rowNumber,
        rawStart,
        rawEnd,
        reason: 'end_not_after_start',
      },
    };
  }

  if (
    maxAllowedSec > 0 &&
    (parsedStart.seconds > maxAllowedSec || parsedEnd.seconds > maxAllowedSec)
  ) {
    return {
      ok: false,
      error: {
        rowNumber,
        rawStart,
        rawEnd,
        reason: 'beyond_duration',
      },
    };
  }

  return {
    ok: true,
    startMs: parsedStart.ms,
    endMs: parsedEnd.ms,
    startText: parsedStart.normalized,
    endText: parsedEnd.normalized,
  };
}

/**
 * Parse TSV or CSV strictly as plain text.
 * Handles UTF-8 BOM, CRLF/LF, quoted CSV values, and blank lines.
 * Allows 1 second tolerance beyond audio duration.
 */
export function parseDelimitedText(
  rawText: string,
  delimiter: '\t' | ',',
  durationMs: number
): ImportParseResult {
  const withoutBom = rawText.startsWith('\uFEFF') ? rawText.slice(1) : rawText;
  const rawLines = withoutBom.split(/\r\n|\n|\r/);
  const maxAllowedSec =
    Number.isFinite(durationMs) && durationMs > 0
      ? Math.floor(durationMs / 1000) + 1
      : 0;

  let headerIndices: { startIdx: number; endIdx: number } | null = null;
  let headerLineFound = false;

  const validRows: ImportParseResult['validRows'] = [];
  const errors: ImportRowError[] = [];

  for (let i = 0; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    if (line.trim() === '') continue;

    const rowNumber = i + 1;
    const cells = delimiter === ',' ? parseCSVLine(line) : parseTSVLine(line);

    if (!headerLineFound) {
      headerLineFound = true;
      headerIndices = findHeaderIndices(cells);
      if (!headerIndices) {
        return {
          headerError: 'missing_headers',
          validRows: [],
          errors: [],
        };
      }
      continue;
    }

    const rawStart = (cells[headerIndices!.startIdx] ?? '').trim();
    const rawEnd = (cells[headerIndices!.endIdx] ?? '').trim();

    if (rawStart === '' && rawEnd === '') {
      continue;
    }

    const check = validateTextPair(rowNumber, rawStart, rawEnd, maxAllowedSec);
    if (check.ok) {
      validRows.push({
        startMs: check.startMs,
        endMs: check.endMs,
        startText: check.startText,
        endText: check.endText,
      });
    } else {
      errors.push(check.error);
    }
  }

  if (!headerLineFound) {
    return {
      headerError: 'empty_file',
      validRows: [],
      errors: [],
    };
  }

  return {
    validRows,
    errors,
  };
}

/**
 * Parse XLSX strictly via lazy-loaded SheetJS.
 * Never guesses: rejects numeric/date/boolean cells. Only string cells ('s') are accepted.
 */
export async function parseXLSXArrayBuffer(
  buffer: ArrayBuffer,
  durationMs: number
): Promise<ImportParseResult> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    raw: true,
  });

  const targetSheetName = workbook.Sheets['Time'] ? 'Time' : workbook.SheetNames[0];
  if (!targetSheetName) {
    return { headerError: 'empty_file', validRows: [], errors: [] };
  }

  const sheet = workbook.Sheets[targetSheetName];
  if (!sheet || !sheet['!ref']) {
    return { headerError: 'empty_file', validRows: [], errors: [] };
  }

  const range = XLSX.utils.decode_range(sheet['!ref']);
  const maxAllowedSec =
    Number.isFinite(durationMs) && durationMs > 0
      ? Math.floor(durationMs / 1000) + 1
      : 0;

  let headerIndices: { startCol: number; endCol: number } | null = null;
  let headerRowFound = false;

  const validRows: ImportParseResult['validRows'] = [];
  const errors: ImportRowError[] = [];

  for (let r = range.s.r; r <= range.e.r; r += 1) {
    const rowNumber = r + 1;

    if (!headerRowFound) {
      const rowTexts: Array<{ col: number; text: string }> = [];
      let hasAnyValue = false;
      for (let c = range.s.c; c <= range.e.c; c += 1) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = sheet[addr] as import('xlsx').CellObject | undefined;
        if (cell && cell.v !== undefined && cell.v !== null && String(cell.v).trim() !== '') {
          hasAnyValue = true;
          rowTexts.push({ col: c, text: String(cell.v).trim() });
        }
      }
      if (!hasAnyValue) continue;

      headerRowFound = true;
      let startCol = -1;
      let endCol = -1;
      for (const item of rowTexts) {
        const lower = item.text.toLowerCase();
        if (lower === 'start' && startCol === -1) startCol = item.col;
        if (lower === 'end' && endCol === -1) endCol = item.col;
      }
      if (startCol === -1 || endCol === -1) {
        return { headerError: 'missing_headers', validRows: [], errors: [] };
      }
      headerIndices = { startCol, endCol };
      continue;
    }

    const startAddr = XLSX.utils.encode_cell({ r, c: headerIndices!.startCol });
    const endAddr = XLSX.utils.encode_cell({ r, c: headerIndices!.endCol });
    const startCell = sheet[startAddr] as import('xlsx').CellObject | undefined;
    const endCell = sheet[endAddr] as import('xlsx').CellObject | undefined;

    const startEmpty =
      !startCell ||
      startCell.v === undefined ||
      startCell.v === null ||
      (startCell.t === 's' && String(startCell.v).trim() === '');
    const endEmpty =
      !endCell ||
      endCell.v === undefined ||
      endCell.v === null ||
      (endCell.t === 's' && String(endCell.v).trim() === '');

    if (startEmpty && endEmpty) {
      continue;
    }

    if (startEmpty || endEmpty) {
      errors.push({
        rowNumber,
        rawStart: startCell?.w ?? (startCell?.v !== undefined ? String(startCell.v) : ''),
        rawEnd: endCell?.w ?? (endCell?.v !== undefined ? String(endCell.v) : ''),
        reason: 'missing_value',
      });
      continue;
    }

    // Reject numeric, date, boolean, or formula-numeric cells strictly
    if (startCell!.t !== 's' || endCell!.t !== 's') {
      errors.push({
        rowNumber,
        rawStart: startCell!.w ?? String(startCell!.v),
        rawEnd: endCell!.w ?? String(endCell!.v),
        reason: 'xlsx_non_text',
      });
      continue;
    }

    const rawStart = String(startCell!.v).trim();
    const rawEnd = String(endCell!.v).trim();

    const check = validateTextPair(rowNumber, rawStart, rawEnd, maxAllowedSec);
    if (check.ok) {
      validRows.push({
        startMs: check.startMs,
        endMs: check.endMs,
        startText: check.startText,
        endText: check.endText,
      });
    } else {
      errors.push(check.error);
    }
  }

  if (!headerRowFound) {
    return { headerError: 'empty_file', validRows: [], errors: [] };
  }

  return { validRows, errors };
}

export async function importSegmentsFromFile(
  file: File,
  durationMs: number
): Promise<ImportParseResult> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.xlsx')) {
    const buffer = await file.arrayBuffer();
    return parseXLSXArrayBuffer(buffer, durationMs);
  }

  const text = await file.text();
  if (lower.endsWith('.csv')) {
    return parseDelimitedText(text, ',', durationMs);
  }
  if (lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    return parseDelimitedText(text, '\t', durationMs);
  }

  // Fallback inspection: if first non-empty line has a tab, parse TSV, else CSV
  const firstLine = text.split(/\r\n|\n|\r/).find((l) => l.trim().length > 0) ?? '';
  const delimiter: '\t' | ',' = firstLine.includes('\t') ? '\t' : ',';
  return parseDelimitedText(text, delimiter, durationMs);
}
