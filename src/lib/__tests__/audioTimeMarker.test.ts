import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  captureEnd,
  captureStart,
  deleteRow,
  editRow,
  getOverlapRowIds,
  sortRowsByStart,
} from '../capture';
import { createXLSXBlob, generateCSV, generateTSV } from '../export';
import { parseDelimitedText, parseXLSXArrayBuffer } from '../import';
import {
  formatEndMs,
  formatSeconds,
  formatStartMs,
  getExportedEndSec,
  getExportedStartSec,
  isValidSegmentOrder,
  parseTimeStrict,
  sanitizeFilename,
  toMs,
} from '../time';

describe('time formatting, rounding, and parsing', () => {
  it('formats M:SS accurately without rolling minutes into hours', () => {
    expect(formatSeconds(0)).toBe('0:00');
    expect(formatSeconds(5)).toBe('0:05');
    expect(formatSeconds(204)).toBe('3:24');
    expect(formatSeconds(727)).toBe('12:07');
    expect(formatSeconds(1800)).toBe('30:00');
    expect(formatSeconds(3605)).toBe('60:05');
    expect(formatSeconds(5432)).toBe('90:32');
  });

  it('stores integer ms and applies floor for Start and floor/ceil for End', () => {
    expect(toMs(3.4567)).toBe(3457);
    expect(getExportedStartSec(3999)).toBe(3);
    expect(formatStartMs(3999)).toBe('0:03');

    expect(getExportedEndSec(5200, 'floor')).toBe(5);
    expect(formatEndMs(5200, 'floor')).toBe('0:05');

    expect(getExportedEndSec(5200, 'ceil')).toBe(6);
    expect(formatEndMs(5200, 'ceil')).toBe('0:06');
    expect(getExportedEndSec(5000, 'ceil')).toBe(5);
  });

  it('enforces floor(endMs/1000) > floor(startMs/1000)', () => {
    expect(isValidSegmentOrder(1200, 1999)).toBe(false);
    expect(isValidSegmentOrder(1999, 2000)).toBe(true);
    expect(isValidSegmentOrder(5000, 4999)).toBe(false);
    expect(isValidSegmentOrder(0, 1000)).toBe(true);
  });

  it('strictly parses M:SS and MM:SS and rejects malformed values', () => {
    expect(parseTimeStrict(' 03:24 ')).toEqual({
      ok: true,
      seconds: 204,
      ms: 204000,
      normalized: '3:24',
    });
    expect(parseTimeStrict('00:05')).toEqual({
      ok: true,
      seconds: 5,
      ms: 5000,
      normalized: '0:05',
    });
    expect(parseTimeStrict('30:00')).toEqual({
      ok: true,
      seconds: 1800,
      ms: 1800000,
      normalized: '30:00',
    });

    expect(parseTimeStrict('')).toEqual({ ok: false, reason: 'missing_value' });
    expect(parseTimeStrict('0:14:00')).toEqual({ ok: false, reason: 'has_hours' });
    expect(parseTimeStrict('3:24 AM')).toEqual({ ok: false, reason: 'has_ampm' });
    expect(parseTimeStrict('3:60')).toEqual({ ok: false, reason: 'invalid_seconds' });
    expect(parseTimeStrict('3:4')).toEqual({ ok: false, reason: 'invalid_format' });
    expect(parseTimeStrict('3:24.5')).toEqual({ ok: false, reason: 'invalid_format' });
  });

  it('sanitizes invalid filename characters', () => {
    expect(sanitizeFilename('Lesson 01: Audio? *test*')).toBe('Lesson 01 Audio test');
    expect(sanitizeFilename('   ...  ')).toBe('audio-time-marks');
  });
});

describe('capture rules, sorting, overlap, edit, and delete', () => {
  it('Precise mode never records while playing (only pauses)', () => {
    const startRes = captureStart(
      { rows: [], openRowId: null },
      {
        currentTimeMs: 5400,
        durationMs: 60000,
        isPlaying: true,
        mode: 'precise',
        autoResume: true,
      }
    );
    expect(startRes.type).toBe('pause_only');
    expect(startRes.state.rows).toHaveLength(0);

    const endRes = captureEnd(
      { rows: [{ id: 'r1', startMs: 1000, endMs: null }], openRowId: 'r1' },
      {
        currentTimeMs: 8000,
        durationMs: 60000,
        isPlaying: true,
        mode: 'precise',
        autoResume: true,
      }
    );
    expect(endRes.type).toBe('pause_only');
    expect(endRes.state.openRowId).toBe('r1');
  });

  it('Quick Tap mode records immediately while playing without auto-resume state changes', () => {
    const startRes = captureStart(
      { rows: [], openRowId: null },
      {
        currentTimeMs: 4200,
        durationMs: 60000,
        isPlaying: true,
        mode: 'quick',
        autoResume: true,
        idGenerator: () => 'row-1',
      }
    );
    expect(startRes.type).toBe('created_start');
    if (startRes.type === 'created_start') {
      expect(startRes.shouldAutoResume).toBe(false);
      expect(startRes.state.openRowId).toBe('row-1');
    }

    const endRes = captureEnd(startRes.state, {
      currentTimeMs: 9100,
      durationMs: 60000,
      isPlaying: true,
      mode: 'quick',
      autoResume: true,
    });
    expect(endRes.type).toBe('closed_row');
    if (endRes.type === 'closed_row') {
      expect(endRes.shouldAutoResume).toBe(false);
      expect(endRes.state.openRowId).toBeNull();
      expect(endRes.state.rows[0]).toEqual({ id: 'row-1', startMs: 4200, endMs: 9100 });
    }
  });

  it('replaces open Start, rejects End without Start, rejects End not > Start, and tracks open row by ID across sorting', () => {
    // End with no open row
    const noOpen = captureEnd(
      { rows: [], openRowId: null },
      { currentTimeMs: 5000, durationMs: 60000, isPlaying: false, mode: 'precise', autoResume: true }
    );
    expect(noOpen.type).toBe('error_no_open_row');

    // Existing row at 20s-30s, then seek backward and open a new row at 5s
    const initialState = {
      rows: [{ id: 'later', startMs: 20000, endMs: 30000 }],
      openRowId: null,
    };

    const s1 = captureStart(initialState, {
      currentTimeMs: 5200,
      durationMs: 60000,
      isPlaying: false,
      mode: 'precise',
      autoResume: true,
      idGenerator: () => 'earlier',
    });
    expect(s1.type).toBe('created_start');
    expect(s1.state.rows.map((r) => r.id)).toEqual(['earlier', 'later']);
    expect(s1.state.openRowId).toBe('earlier');

    // Start while open replaces Start of 'earlier'
    const s2 = captureStart(s1.state, {
      currentTimeMs: 7400,
      durationMs: 60000,
      isPlaying: false,
      mode: 'precise',
      autoResume: true,
    });
    expect(s2.type).toBe('replaced_start');
    if (s2.type === 'replaced_start') {
      expect(s2.previousStartMs).toBe(5200);
      expect(s2.state.rows[0].startMs).toBe(7400);
    }

    // End in same second (7900ms -> floor 7 === floor 7) must be rejected and row kept open
    const badEnd = captureEnd(s2.state, {
      currentTimeMs: 7900,
      durationMs: 60000,
      isPlaying: false,
      mode: 'precise',
      autoResume: true,
    });
    expect(badEnd.type).toBe('error_end_not_after_start');
    expect(badEnd.state.openRowId).toBe('earlier');

    // Valid End closes 'earlier' by ID even though it's index 0
    const goodEnd = captureEnd(s2.state, {
      currentTimeMs: 12000,
      durationMs: 60000,
      isPlaying: false,
      mode: 'precise',
      autoResume: false,
    });
    expect(goodEnd.type).toBe('closed_row');
    expect(goodEnd.state.openRowId).toBeNull();
    expect(goodEnd.state.rows[0]).toEqual({ id: 'earlier', startMs: 7400, endMs: 12000 });
  });

  it('detects overlaps based on exported values and supports edit/delete', () => {
    const rows = sortRowsByStart([
      { id: 'a', startMs: 0, endMs: 10200 }, // floor 10, ceil 11
      { id: 'b', startMs: 10500, endMs: 20000 }, // start floor 10
    ]);

    expect(getOverlapRowIds(rows, 'floor').has('b')).toBe(false);
    expect(getOverlapRowIds(rows, 'ceil').has('b')).toBe(true);

    const badEdit = editRow(
      { rows, openRowId: null },
      { rowId: 'a', startMs: 12000, endMs: 12500, durationMs: 60000 }
    );
    expect(badEdit).toEqual({ ok: false, reason: 'end_not_after_start' });

    const goodEdit = editRow(
      { rows, openRowId: null },
      { rowId: 'a', startMs: 25000, endMs: 30000, durationMs: 60000 }
    );
    expect(goodEdit.ok).toBe(true);
    if (goodEdit.ok) {
      expect(goodEdit.state.rows.map((r) => r.id)).toEqual(['b', 'a']);
      const afterDel = deleteRow(goodEdit.state, 'b');
      expect(afterDel.rows.map((r) => r.id)).toEqual(['a']);
    }
  });
});

describe('import fixture and export formats (TSV, CSV, XLSX)', () => {
  it('imports the exact Section 8 TSV fixture and normalizes " 03:24" -> 3:24 and "03:47" -> 3:47', () => {
    const fixture = [
      'Start\tEnd',
      '0:14\t0:18',
      '3:18\t 03:24',
      '3:43\t03:47',
      '4:06\t4:12',
    ].join('\n');

    const res = parseDelimitedText(fixture, '\t', 300000);
    expect(res.headerError).toBeUndefined();
    expect(res.errors).toHaveLength(0);
    expect(res.validRows).toEqual([
      { startMs: 14000, endMs: 18000, startText: '0:14', endText: '0:18' },
      { startMs: 198000, endMs: 204000, startText: '3:18', endText: '3:24' },
      { startMs: 223000, endMs: 227000, startText: '3:43', endText: '3:47' },
      { startMs: 246000, endMs: 252000, startText: '4:06', endText: '4:12' },
    ]);
  });

  it('handles UTF-8 BOM, CRLF, quoted CSV values, blank lines, 1s tolerance, and lists bad rows', () => {
    const csv =
      '\uFEFF"Start","End"\r\n\r\n"0:14","0:18"\r\n"0:14:00","0:20"\r\n"0:20","0:25 AM"\r\n"0:30","0:25"\r\n"0:50","1:02"\r\n"0:55","1:01"\r\n';
    // Duration 60s -> tolerance allows up to 1:01 (61s), rejects 1:02 (62s)
    const res = parseDelimitedText(csv, ',', 60000);
    expect(res.headerError).toBeUndefined();
    expect(res.validRows.map((r) => [r.startText, r.endText])).toEqual([
      ['0:14', '0:18'],
      ['0:55', '1:01'],
    ]);
    expect(res.errors.map((e) => ({ row: e.rowNumber, reason: e.reason }))).toEqual([
      { row: 4, reason: 'has_hours' },
      { row: 5, reason: 'has_ampm' },
      { row: 6, reason: 'end_not_after_start' },
      { row: 7, reason: 'beyond_duration' },
    ]);
  });

  it('generates exact TSV (LF, no BOM) and CSV (CRLF, plain values, no BOM)', () => {
    const rows = [
      { id: '1', startMs: 14500, endMs: 18200 },
      { id: '2', startMs: 198000, endMs: 204000 },
      { id: 'open', startMs: 250000, endMs: null },
    ];

    const tsv = generateTSV(rows, 'floor');
    expect(tsv).toBe('Start\tEnd\n0:14\t0:18\n3:18\t3:24');
    expect(tsv.startsWith('\uFEFF')).toBe(false);

    const tsvCeil = generateTSV(rows, 'ceil');
    expect(tsvCeil).toBe('Start\tEnd\n0:14\t0:19\n3:18\t3:24');

    const csv = generateCSV(rows, 'floor');
    expect(csv).toBe('Start,End\r\n0:14,0:18\r\n3:18,3:24');
    expect(csv.includes('="')).toBe(false);
    expect(csv.includes("'0:14")).toBe(false);
  });

  it('generates XLSX with worksheet "Time" and text-only "@" cells, round-trips cleanly, and rejects numeric XLSX cells', async () => {
    const rows = [
      { id: '1', startMs: 14000, endMs: 18000 },
      { id: '2', startMs: 198000, endMs: 204000 },
    ];

    const blob = await createXLSXBlob(rows, 'floor');
    const arrayBuffer = await blob.arrayBuffer();

    // Verify internal workbook structure directly
    const wb = XLSX.read(arrayBuffer, { type: 'array', cellNF: true });
    expect(wb.SheetNames).toEqual(['Time']);
    const sheet = wb.Sheets['Time'];
    expect(sheet['A1'].t).toBe('s');
    expect(sheet['A1'].v).toBe('Start');
    expect(sheet['A1'].z).toBe('@');
    expect(sheet['A2'].t).toBe('s');
    expect(sheet['A2'].v).toBe('0:14');
    expect(sheet['A2'].z).toBe('@');
    expect(sheet['B3'].t).toBe('s');
    expect(sheet['B3'].v).toBe('3:24');
    expect(sheet['B3'].z).toBe('@');

    // Verify round-trip import
    const imported = await parseXLSXArrayBuffer(arrayBuffer, 300000);
    expect(imported.headerError).toBeUndefined();
    expect(imported.errors).toHaveLength(0);
    expect(imported.validRows.map((r) => [r.startText, r.endText])).toEqual([
      ['0:14', '0:18'],
      ['3:18', '3:24'],
    ]);

    // Verify numeric / Excel date-serial cell is strictly rejected
    const badWb = XLSX.utils.book_new();
    const badSheet = XLSX.utils.aoa_to_sheet([
      ['Start', 'End'],
      [0.00972222, '0:18'],
    ]);
    XLSX.utils.book_append_sheet(badWb, badSheet, 'Time');
    const badBuf: ArrayBuffer = XLSX.write(badWb, { bookType: 'xlsx', type: 'array' });
    const badImport = await parseXLSXArrayBuffer(badBuf, 300000);
    expect(badImport.validRows).toHaveLength(0);
    expect(badImport.errors).toEqual([
      {
        rowNumber: 2,
        rawStart: '0.00972222',
        rawEnd: '0:18',
        reason: 'xlsx_non_text',
      },
    ]);
  });

  it('rejects files missing Start/End headers and supports ceil-rounded End clamping at audio length', () => {
    const missingHeaders = parseDelimitedText('Begin\tFinish\n0:01\t0:05', '\t', 60000);
    expect(missingHeaders.headerError).toBe('missing_headers');
    expect(missingHeaders.validRows).toHaveLength(0);

    // Audio duration 18.2s -> ceil exported End is 0:19; clamping 19000ms to 18200ms keeps ceil === 19s and valid order
    const edited = editRow(
      { rows: [{ id: 'r1', startMs: 15000, endMs: 18200 }], openRowId: null },
      { rowId: 'r1', startMs: 16000, endMs: 19000, durationMs: 18200 }
    );
    expect(edited.ok).toBe(true);
    if (edited.ok) {
      expect(edited.state.rows[0].endMs).toBe(18200);
      expect(formatEndMs(edited.state.rows[0].endMs!, 'ceil')).toBe('0:19');
      expect(formatEndMs(edited.state.rows[0].endMs!, 'floor')).toBe('0:18');
    }
  });
});
