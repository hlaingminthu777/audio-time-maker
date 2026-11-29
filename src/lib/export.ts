import type { EndRoundingMode, ExportRow, SegmentRow } from '../types';
import { sortRowsByStart } from './capture';
import { formatSeconds, getExportedEndSec, getExportedStartSec } from './time';

export function getCompletedExportRows(
  rows: SegmentRow[],
  rounding: EndRoundingMode
): ExportRow[] {
  const sorted = sortRowsByStart(rows);
  const completed: ExportRow[] = [];
  for (const row of sorted) {
    if (row.endMs === null) continue;
    const startSec = getExportedStartSec(row.startMs);
    const endSec = getExportedEndSec(row.endMs, rounding);
    completed.push({
      id: row.id,
      startSec,
      endSec,
      start: formatSeconds(startSec),
      end: formatSeconds(endSec),
    });
  }
  return completed;
}

/**
 * TSV rules:
 * - First row: Start<TAB>End in English
 * - Two columns only
 * - One real tab character between columns
 * - \n line endings
 * - UTF-8 without BOM
 */
export function generateTSV(rows: SegmentRow[], rounding: EndRoundingMode): string {
  const exported = getCompletedExportRows(rows, rounding);
  const lines = ['Start\tEnd', ...exported.map((r) => `${r.start}\t${r.end}`)];
  return lines.join('\n');
}

/**
 * CSV rules:
 * - First row: Start,End in English
 * - Two columns only
 * - Comma separated, \r\n line endings
 * - UTF-8 without BOM
 * - Plain values such as 0:14 (no ="0:14", no leading apostrophes)
 */
export function generateCSV(rows: SegmentRow[], rounding: EndRoundingMode): string {
  const exported = getCompletedExportRows(rows, rounding);
  const lines = ['Start,End', ...exported.map((r) => `${r.start},${r.end}`)];
  return lines.join('\r\n');
}

export function createTSVBlob(tsvText: string): Blob {
  return new Blob([tsvText], { type: 'text/tab-separated-values;charset=utf-8' });
}

export function createCSVBlob(csvText: string): Blob {
  return new Blob([csvText], { type: 'text/csv;charset=utf-8' });
}

/**
 * XLSX rules:
 * - Lazy-load SheetJS from official tarball package
 * - One worksheet named "Time"
 * - Every cell MUST be a string cell (t: 's') with Text number format (z: '@')
 * - Never an Excel date or time serial number
 */
export async function createXLSXBlob(
  rows: SegmentRow[],
  rounding: EndRoundingMode
): Promise<Blob> {
  const XLSX = await import('xlsx');
  const exported = getCompletedExportRows(rows, rounding);

  const worksheet: Record<string, unknown> = {};
  worksheet['A1'] = { t: 's', v: 'Start', z: '@' };
  worksheet['B1'] = { t: 's', v: 'End', z: '@' };

  exported.forEach((row, index) => {
    const excelRow = index + 2;
    worksheet[`A${excelRow}`] = { t: 's', v: row.start, z: '@' };
    worksheet[`B${excelRow}`] = { t: 's', v: row.end, z: '@' };
  });

  const lastRow = exported.length + 1;
  worksheet['!ref'] = `A1:B${lastRow}`;
  worksheet['!cols'] = [{ wch: 12 }, { wch: 12 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet as import('xlsx').WorkSheet, 'Time');

  const out: ArrayBuffer = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  });

  return new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
