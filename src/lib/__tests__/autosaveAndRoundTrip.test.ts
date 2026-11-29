import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SegmentRow, StoredAudio, StoredSession } from '../../types';
import { createXLSXBlob, generateCSV, generateTSV } from '../export';
import { parseDelimitedText, parseXLSXArrayBuffer } from '../import';
import {
  canAttachStoredAudio,
  doesReattachFileMatch,
  getStartupSessionAction,
  normalizeRestoredRowsAndOpenId,
} from '../session';

/**
 * In-memory mock of `idb`'s openDB to deterministically test IndexedDB autosave,
 * FIFO write ordering, QuotaExceededError handling, and openDB failure recovery.
 */
interface MockDBControls {
  stores: {
    audio: Map<string, StoredAudio>;
    session: Map<string, StoredSession>;
  };
  failOpenCount: number;
  audioPutError: Error | null;
  sessionPutError: Error | null;
  putDelayQueue: number[];
  reset: () => void;
}

const mockControls: MockDBControls = vi.hoisted(() => ({
  stores: {
    audio: new Map<string, StoredAudio>(),
    session: new Map<string, StoredSession>(),
  },
  failOpenCount: 0,
  audioPutError: null,
  sessionPutError: null,
  putDelayQueue: [],
  reset() {
    this.stores.audio.clear();
    this.stores.session.clear();
    this.failOpenCount = 0;
    this.audioPutError = null;
    this.sessionPutError = null;
    this.putDelayQueue = [];
  },
}));

vi.mock('idb', () => {
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  return {
    openDB: vi.fn(async () => {
      if (mockControls.failOpenCount > 0) {
        mockControls.failOpenCount -= 1;
        throw new Error('IndexedDB temporarily unavailable');
      }

      return {
        async put(storeName: 'audio' | 'session', value: unknown, key: string) {
          const delay = mockControls.putDelayQueue.shift() ?? 0;
          if (delay > 0) {
            await sleep(delay);
          }
          if (storeName === 'audio' && mockControls.audioPutError) {
            throw mockControls.audioPutError;
          }
          if (storeName === 'session' && mockControls.sessionPutError) {
            throw mockControls.sessionPutError;
          }
          if (storeName === 'audio') {
            mockControls.stores.audio.set(key, value as StoredAudio);
          } else {
            mockControls.stores.session.set(key, value as StoredSession);
          }
        },
        async get(storeName: 'audio' | 'session', key: string) {
          return mockControls.stores[storeName].get(key);
        },
        async delete(storeName: 'audio' | 'session', key: string) {
          mockControls.stores[storeName].delete(key);
        },
        transaction() {
          return {
            objectStore(storeName: 'audio' | 'session') {
              return {
                async delete(key: string) {
                  mockControls.stores[storeName].delete(key);
                },
              };
            },
            done: Promise.resolve(),
          };
        },
      };
    }),
  };
});

import {
  clearSavedWorkspace,
  deleteAudioFromDB,
  loadSavedWorkspace,
  resetStorageInternalsForTest,
  saveAudioToDB,
  saveSessionToDB,
} from '../storage';

function makeSession(overrides: Partial<StoredSession> = {}): StoredSession {
  return {
    audioMeta: {
      name: 'lesson-01.mp3',
      type: 'audio/mpeg',
      size: 2048,
      durationMs: 180_000,
    },
    rows: [
      { id: 'r1', startMs: 0, endMs: 14_300 },
      { id: 'r2', startMs: 15_000, endMs: 32_800 },
    ],
    openRowId: null,
    playbackPositionMs: 32_800,
    playbackRate: 1,
    mode: 'precise',
    autoResume: true,
    endRounding: 'floor',
    exportFilename: 'lesson-01',
    hasUnexportedWork: true,
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function makeStoredAudio(overrides: Partial<StoredAudio> = {}): StoredAudio {
  return {
    buffer: new Uint8Array([1, 2, 3, 4]).buffer,
    name: 'lesson-01.mp3',
    type: 'audio/mpeg',
    size: 2048,
    durationMs: 180_000,
    savedAt: 1_700_000_000_000,
    ...overrides,
  };
}

describe('Autosave & Resume Lifecycle', () => {
  beforeEach(() => {
    mockControls.reset();
    resetStorageInternalsForTest();
  });

  it('refresh with an open row: restores sorted rows and preserves openRowId by ID', async () => {
    const session = makeSession({
      rows: [
        { id: 'later-closed', startMs: 45_000, endMs: 60_000 },
        { id: 'open-back-seek', startMs: 20_000, endMs: null },
        { id: 'first-closed', startMs: 0, endMs: 14_000 },
      ],
      openRowId: 'open-back-seek',
      playbackPositionMs: 20_400,
      hasUnexportedWork: true,
    });

    await saveAudioToDB(makeStoredAudio());
    const saved = await saveSessionToDB(session);
    expect(saved.ok).toBe(true);

    // Simulate reload
    const loaded = await loadSavedWorkspace();
    expect(getStartupSessionAction(loaded.session)).toBe('prompt_resume');
    expect(canAttachStoredAudio(loaded.session!, loaded.audio)).toBe(true);

    const normalized = normalizeRestoredRowsAndOpenId(
      loaded.session!.rows,
      loaded.session!.openRowId
    );
    expect(normalized.rows.map((r) => r.id)).toEqual([
      'first-closed',
      'open-back-seek',
      'later-closed',
    ]);
    expect(normalized.openRowId).toBe('open-back-seek');
    expect(loaded.session!.playbackPositionMs).toBe(20_400);
  });

  it('normalizeRestoredRowsAndOpenId recovers open row if openRowId was missing or stale', () => {
    const recovered = normalizeRestoredRowsAndOpenId(
      [
        { id: 'r1', startMs: 0, endMs: 5_000 },
        { id: 'r2', startMs: 10_000, endMs: null },
      ],
      null
    );
    expect(recovered.openRowId).toBe('r2');

    const clearedStale = normalizeRestoredRowsAndOpenId(
      [{ id: 'r1', startMs: 0, endMs: 5_000 }],
      'r1'
    );
    expect(clearedStale.openRowId).toBeNull();
  });

  it('refresh right after a capture: FIFO serialization ensures capture write wins over slower prior pause write', async () => {
    const beforeCapture = makeSession({
      rows: [{ id: 'r1', startMs: 0, endMs: 10_000 }],
      openRowId: null,
      playbackPositionMs: 12_500,
    });
    const afterCapture = makeSession({
      rows: [
        { id: 'r1', startMs: 0, endMs: 10_000 },
        { id: 'r2', startMs: 12_500, endMs: null },
      ],
      openRowId: 'r2',
      playbackPositionMs: 12_500,
    });

    // First write takes 40ms, second write takes 0ms. Without FIFO chaining, the first would overwrite the second.
    mockControls.putDelayQueue.push(40, 0);

    const p1 = saveSessionToDB(beforeCapture);
    const p2 = saveSessionToDB(afterCapture);
    await Promise.all([p1, p2]);

    const loaded = await loadSavedWorkspace();
    expect(loaded.session?.rows).toHaveLength(2);
    expect(loaded.session?.openRowId).toBe('r2');
  });

  it('clearSavedWorkspace executes after in-flight session writes so discard is never resurrected', async () => {
    mockControls.putDelayQueue.push(30);
    const pSave = saveSessionToDB(makeSession());
    const pClear = clearSavedWorkspace();
    await Promise.all([pSave, pClear]);

    const loaded = await loadSavedWorkspace();
    expect(loaded.session).toBeNull();
    expect(loaded.audio).toBeNull();
  });

  it('refresh after export: offers Open last session instead of forcing Resume dialog', async () => {
    await saveAudioToDB(makeStoredAudio());
    await saveSessionToDB(
      makeSession({
        hasUnexportedWork: false,
      })
    );

    const loaded = await loadSavedWorkspace();
    expect(getStartupSessionAction(loaded.session)).toBe('offer_open_last');
    expect(loaded.session?.rows).toHaveLength(2);
  });

  it('edit after export: flips hasUnexportedWork back to true and prompts Resume on refresh', async () => {
    await saveAudioToDB(makeStoredAudio());
    await saveSessionToDB(makeSession({ hasUnexportedWork: false }));

    const afterExport = await loadSavedWorkspace();
    expect(getStartupSessionAction(afterExport.session)).toBe('offer_open_last');

    // Simulate user editing a row or switching rounding after export
    await saveSessionToDB(
      makeSession({
        rows: [
          { id: 'r1', startMs: 0, endMs: 16_000 },
          { id: 'r2', startMs: 17_000, endMs: 32_800 },
        ],
        endRounding: 'ceil',
        hasUnexportedWork: true,
      })
    );

    const afterEdit = await loadSavedWorkspace();
    expect(getStartupSessionAction(afterEdit.session)).toBe('prompt_resume');
    expect(afterEdit.session?.endRounding).toBe('ceil');
    expect(afterEdit.session?.rows[0].endMs).toBe(16_000);
  });

  it('IndexedDB quota failure on audio store: saves rows, removes stale audio, and requires matching file reattach', async () => {
    // Earlier file was stored in IndexedDB
    await saveAudioToDB(
      makeStoredAudio({ name: 'old-audio.mp3', size: 1024, durationMs: 60_000 })
    );

    // Quota error occurs when saving the new larger audio file
    const quotaErr = new Error('The quota has been exceeded.');
    quotaErr.name = 'QuotaExceededError';
    mockControls.audioPutError = quotaErr;

    const newMeta = {
      name: 'big-lecture.mp3',
      type: 'audio/mpeg',
      size: 45_000_000,
      durationMs: 1_800_000,
    };

    const audioWrite = await saveAudioToDB(
      makeStoredAudio({ ...newMeta, buffer: new Uint8Array([9, 8, 7]).buffer })
    );
    expect(audioWrite.ok).toBe(false);
    expect(audioWrite.error).toContain('quota');

    // App clears stale audio from earlier session so it can never be mismatched
    await deleteAudioFromDB();

    // Session rows still save independently in the session store
    const sessionWrite = await saveSessionToDB(
      makeSession({
        audioMeta: newMeta,
        rows: [{ id: 'r1', startMs: 5_000, endMs: 25_000 }],
        hasUnexportedWork: true,
      })
    );
    expect(sessionWrite.ok).toBe(true);

    const loaded = await loadSavedWorkspace();
    expect(loaded.session?.audioMeta?.name).toBe('big-lecture.mp3');
    expect(loaded.audio).toBeNull();
    expect(canAttachStoredAudio(loaded.session!, loaded.audio)).toBe(false);

    // Reattach file matching check
    expect(
      doesReattachFileMatch(loaded.session!.audioMeta!, {
        name: 'big-lecture.mp3',
        size: 45_000_000,
      })
    ).toBe(true);
    expect(
      doesReattachFileMatch(loaded.session!.audioMeta!, {
        name: 'other.mp3',
        size: 45_000_000,
      })
    ).toBe(false);
    expect(
      doesReattachFileMatch(loaded.session!.audioMeta!, {
        name: 'big-lecture.mp3',
        size: 1234,
      })
    ).toBe(false);
  });

  it('recovers after a transient openDB failure without poisoning subsequent writes', async () => {
    mockControls.failOpenCount = 1;

    const firstAttempt = await saveSessionToDB(makeSession());
    expect(firstAttempt.ok).toBe(false);

    const secondAttempt = await saveSessionToDB(makeSession());
    expect(secondAttempt.ok).toBe(true);

    const loaded = await loadSavedWorkspace();
    expect(loaded.session?.rows).toHaveLength(2);
  });
});

describe('XLSX Text Cells & Full TSV / CSV / XLSX Round-Trip', () => {
  const sampleRows: SegmentRow[] = [
    // Unsorted order + open row to verify sorting & open-row exclusion
    { id: 'c', startMs: 727_100, endMs: 1_800_000 }, // 12:07 -> 30:00
    { id: 'a', startMs: 0, endMs: 5_400 }, // 0:00 -> 0:05 (floor) or 0:06 (ceil)
    { id: 'open', startMs: 1_900_000, endMs: null }, // excluded from export
    { id: 'b', startMs: 14_900, endMs: 204_200 }, // 0:14 -> 3:24 (floor) or 3:25 (ceil)
    { id: 'd', startMs: 3_600_000, endMs: 3_903_000 }, // 60:00 -> 65:03 (no HH:MM:SS rollover)
  ];

  const durationMs = 4_000_000;

  it('every XLSX cell (headers and timestamps) is stored strictly as Text (t="s", z="@") in sheet "Time"', async () => {
    const XLSX = await import('xlsx');
    const blob = await createXLSXBlob(sampleRows, 'floor');
    const buffer = await blob.arrayBuffer();

    const wb = XLSX.read(buffer, { type: 'array', cellNF: true });
    expect(wb.SheetNames).toEqual(['Time']);

    const sheet = wb.Sheets['Time'];
    expect(sheet['!ref']).toBe('A1:B5');

    const expectedCells: Array<[string, string]> = [
      ['A1', 'Start'],
      ['B1', 'End'],
      ['A2', '0:00'],
      ['B2', '0:05'],
      ['A3', '0:14'],
      ['B3', '3:24'],
      ['A4', '12:07'],
      ['B4', '30:00'],
      ['A5', '60:00'],
      ['B5', '65:03'],
    ];

    for (const [addr, expectedValue] of expectedCells) {
      const cell = sheet[addr];
      expect(cell, `Cell ${addr} should exist`).toBeDefined();
      expect(cell.t, `Cell ${addr} must have string type 's'`).toBe('s');
      expect(cell.z, `Cell ${addr} must have Text number format '@'`).toBe('@');
      expect(cell.v, `Cell ${addr} value mismatch`).toBe(expectedValue);
    }
  });

  it.each(['floor', 'ceil'] as const)(
    'TSV, CSV, and XLSX round-trip with identical values under endRounding="%s"',
    async (rounding) => {
      const tsvOriginal = generateTSV(sampleRows, rounding);
      const csvOriginal = generateCSV(sampleRows, rounding);
      const xlsxBlob = await createXLSXBlob(sampleRows, rounding);
      const xlsxBuffer = await xlsxBlob.arrayBuffer();

      const fromTsv = parseDelimitedText(tsvOriginal, '\t', durationMs);
      const fromCsv = parseDelimitedText(csvOriginal, ',', durationMs);
      const fromXlsx = await parseXLSXArrayBuffer(xlsxBuffer, durationMs);

      expect(fromTsv.headerError).toBeUndefined();
      expect(fromCsv.headerError).toBeUndefined();
      expect(fromXlsx.headerError).toBeUndefined();
      expect(fromTsv.errors).toEqual([]);
      expect(fromCsv.errors).toEqual([]);
      expect(fromXlsx.errors).toEqual([]);

      // All three formats parse to the exact same rows
      expect(fromTsv.validRows).toEqual(fromCsv.validRows);
      expect(fromXlsx.validRows).toEqual(fromTsv.validRows);
      expect(fromTsv.validRows).toHaveLength(4);

      // Re-exporting imported rows reproduces exact original TSV and CSV
      const reimportedAsRows: SegmentRow[] = fromXlsx.validRows.map((r, idx) => ({
        id: `re-${idx}`,
        startMs: r.startMs,
        endMs: r.endMs,
      }));

      expect(generateTSV(reimportedAsRows, rounding)).toBe(tsvOriginal);
      expect(generateCSV(reimportedAsRows, rounding)).toBe(csvOriginal);

      // And re-exported XLSX round-trips identically as well
      const xlsxAgainBlob = await createXLSXBlob(reimportedAsRows, rounding);
      const xlsxAgainParsed = await parseXLSXArrayBuffer(
        await xlsxAgainBlob.arrayBuffer(),
        durationMs
      );
      expect(xlsxAgainParsed.errors).toEqual([]);
      expect(xlsxAgainParsed.validRows).toEqual(fromTsv.validRows);
    }
  );

  it('prefers the "Time" sheet when importing a multi-sheet XLSX workbook', async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    const notesSheet = XLSX.utils.aoa_to_sheet([['Notes'], ['Ignore this tab']]);
    XLSX.utils.book_append_sheet(wb, notesSheet, 'Instructions');

    const timeSheet: Record<string, unknown> = {
      A1: { t: 's', v: 'Start', z: '@' },
      B1: { t: 's', v: 'End', z: '@' },
      A2: { t: 's', v: '0:05', z: '@' },
      B2: { t: 's', v: '1:10', z: '@' },
      '!ref': 'A1:B2',
    };
    XLSX.utils.book_append_sheet(wb, timeSheet as import('xlsx').WorkSheet, 'Time');

    const buf: ArrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const parsed = await parseXLSXArrayBuffer(buf, 120_000);

    expect(parsed.headerError).toBeUndefined();
    expect(parsed.errors).toEqual([]);
    expect(parsed.validRows).toEqual([
      { startMs: 5_000, endMs: 70_000, startText: '0:05', endText: '1:10' },
    ]);
  });

  it('strictly rejects XLSX rows where Excel converted timestamps into numeric/time serials', async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const sheet: Record<string, unknown> = {
      A1: { t: 's', v: 'Start', z: '@' },
      B1: { t: 's', v: 'End', z: '@' },
      A2: { t: 'n', v: 0.000162037, w: '0:00:14' }, // Excel time serial number
      B2: { t: 's', v: '0:30', z: '@' },
      '!ref': 'A1:B2',
    };
    XLSX.utils.book_append_sheet(wb, sheet as import('xlsx').WorkSheet, 'Time');

    const buf: ArrayBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const parsed = await parseXLSXArrayBuffer(buf, 120_000);

    expect(parsed.validRows).toEqual([]);
    expect(parsed.errors).toHaveLength(1);
    expect(parsed.errors[0].reason).toBe('xlsx_non_text');
  });
});
