import type { CaptureMode, EndRoundingMode, SegmentRow } from '../types';
import { clampMs, getExportedEndSec, getExportedStartSec, isValidSegmentOrder } from './time';

export interface CaptureState {
  rows: SegmentRow[];
  openRowId: string | null;
}

export type CaptureActionOutcome =
  | {
      type: 'pause_only';
      state: CaptureState;
    }
  | {
      type: 'created_start';
      state: CaptureState;
      rowId: string;
      capturedMs: number;
      shouldAutoResume: boolean;
    }
  | {
      type: 'replaced_start';
      state: CaptureState;
      rowId: string;
      previousStartMs: number;
      capturedMs: number;
      shouldAutoResume: boolean;
    }
  | {
      type: 'closed_row';
      state: CaptureState;
      rowId: string;
      capturedMs: number;
      shouldAutoResume: boolean;
    }
  | {
      type: 'error_no_open_row';
      state: CaptureState;
    }
  | {
      type: 'error_end_not_after_start';
      state: CaptureState;
    };

export type EditRowOutcome =
  | {
      ok: true;
      state: CaptureState;
      rowId: string;
    }
  | {
      ok: false;
      reason: 'not_found' | 'end_not_after_start';
    };

let fallbackCounter = 0;

export function createRowId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  fallbackCounter += 1;
  return `row-${Date.now()}-${fallbackCounter}`;
}

export function sortRowsByStart(rows: SegmentRow[]): SegmentRow[] {
  return [...rows].sort((a, b) => {
    if (a.startMs !== b.startMs) return a.startMs - b.startMs;
    const aEnd = a.endMs ?? Number.MAX_SAFE_INTEGER;
    const bEnd = b.endMs ?? Number.MAX_SAFE_INTEGER;
    if (aEnd !== bEnd) return aEnd - bEnd;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Returns IDs of rows whose exported Start second is strictly earlier than
 * the previous completed row's exported End second.
 */
export function getOverlapRowIds(
  rows: SegmentRow[],
  rounding: EndRoundingMode
): Set<string> {
  const sorted = sortRowsByStart(rows);
  const overlaps = new Set<string>();
  let prevEndSec: number | null = null;

  for (const row of sorted) {
    const startSec = getExportedStartSec(row.startMs);
    if (prevEndSec !== null && startSec < prevEndSec) {
      overlaps.add(row.id);
    }
    if (row.endMs !== null) {
      prevEndSec = getExportedEndSec(row.endMs, rounding);
    }
  }

  return overlaps;
}

export function captureStart(
  state: CaptureState,
  params: {
    currentTimeMs: number;
    durationMs: number;
    isPlaying: boolean;
    mode: CaptureMode;
    autoResume: boolean;
    idGenerator?: () => string;
  }
): CaptureActionOutcome {
  if (params.mode === 'precise' && params.isPlaying) {
    return {
      type: 'pause_only',
      state,
    };
  }

  const capturedMs = clampMs(params.currentTimeMs, params.durationMs);
  const shouldAutoResume = params.mode === 'precise' && params.autoResume;

  if (state.openRowId) {
    const openRow = state.rows.find((r) => r.id === state.openRowId);
    if (openRow) {
      const updated = sortRowsByStart(
        state.rows.map((r) =>
          r.id === openRow.id ? { ...r, startMs: capturedMs } : r
        )
      );
      return {
        type: 'replaced_start',
        state: {
          rows: updated,
          openRowId: openRow.id,
        },
        rowId: openRow.id,
        previousStartMs: openRow.startMs,
        capturedMs,
        shouldAutoResume,
      };
    }
  }

  const newId = (params.idGenerator ?? createRowId)();
  const nextRows = sortRowsByStart([
    ...state.rows,
    { id: newId, startMs: capturedMs, endMs: null },
  ]);

  return {
    type: 'created_start',
    state: {
      rows: nextRows,
      openRowId: newId,
    },
    rowId: newId,
    capturedMs,
    shouldAutoResume,
  };
}

export function captureEnd(
  state: CaptureState,
  params: {
    currentTimeMs: number;
    durationMs: number;
    isPlaying: boolean;
    mode: CaptureMode;
    autoResume: boolean;
  }
): CaptureActionOutcome {
  if (params.mode === 'precise' && params.isPlaying) {
    return {
      type: 'pause_only',
      state,
    };
  }

  if (!state.openRowId) {
    return {
      type: 'error_no_open_row',
      state,
    };
  }

  const openRow = state.rows.find((r) => r.id === state.openRowId);
  if (!openRow) {
    return {
      type: 'error_no_open_row',
      state: { ...state, openRowId: null },
    };
  }

  const capturedMs = clampMs(params.currentTimeMs, params.durationMs);
  if (!isValidSegmentOrder(openRow.startMs, capturedMs)) {
    return {
      type: 'error_end_not_after_start',
      state,
    };
  }

  const nextRows = sortRowsByStart(
    state.rows.map((r) =>
      r.id === openRow.id ? { ...r, endMs: capturedMs } : r
    )
  );

  return {
    type: 'closed_row',
    state: {
      rows: nextRows,
      openRowId: null,
    },
    rowId: openRow.id,
    capturedMs,
    shouldAutoResume: params.mode === 'precise' && params.autoResume,
  };
}

export function editRow(
  state: CaptureState,
  params: {
    rowId: string;
    startMs: number;
    endMs: number | null;
    durationMs: number;
  }
): EditRowOutcome {
  const existing = state.rows.find((r) => r.id === params.rowId);
  if (!existing) {
    return { ok: false, reason: 'not_found' };
  }

  const nextStartMs = clampMs(params.startMs, params.durationMs);
  const nextEndMs =
    params.endMs === null ? null : clampMs(params.endMs, params.durationMs);

  if (nextEndMs !== null && !isValidSegmentOrder(nextStartMs, nextEndMs)) {
    return { ok: false, reason: 'end_not_after_start' };
  }

  const nextRows = sortRowsByStart(
    state.rows.map((r) =>
      r.id === params.rowId ? { ...r, startMs: nextStartMs, endMs: nextEndMs } : r
    )
  );

  const nextOpenRowId =
    state.openRowId === params.rowId && nextEndMs !== null ? null : state.openRowId;

  return {
    ok: true,
    state: {
      rows: nextRows,
      openRowId: nextOpenRowId,
    },
    rowId: params.rowId,
  };
}

export function deleteRow(state: CaptureState, rowId: string): CaptureState {
  const nextRows = state.rows.filter((r) => r.id !== rowId);
  const nextOpenRowId = state.openRowId === rowId ? null : state.openRowId;
  return {
    rows: nextRows,
    openRowId: nextOpenRowId,
  };
}
