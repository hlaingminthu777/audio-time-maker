export type Language = 'en' | 'my';

export type CaptureMode = 'precise' | 'quick';

export type EndRoundingMode = 'floor' | 'ceil';

export interface SegmentRow {
  id: string;
  startMs: number;
  endMs: number | null;
}

export interface AudioMeta {
  name: string;
  type: string;
  size: number;
  durationMs: number;
}

export interface ExportRow {
  id: string;
  startSec: number;
  endSec: number;
  start: string;
  end: string;
}

export interface UndoSnapshot {
  rows: SegmentRow[];
  openRowId: string | null;
}

export interface StoredSession {
  audioMeta: AudioMeta | null;
  rows: SegmentRow[];
  openRowId: string | null;
  playbackPositionMs: number;
  playbackRate: number;
  mode: CaptureMode;
  autoResume: boolean;
  endRounding: EndRoundingMode;
  exportFilename: string;
  hasUnexportedWork: boolean;
  updatedAt: number;
}

export interface StoredAudio {
  buffer: ArrayBuffer;
  name: string;
  type: string;
  size: number;
  durationMs: number;
  savedAt: number;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type ImportErrorReason =
  | 'missing_headers'
  | 'empty_file'
  | 'missing_value'
  | 'xlsx_non_text'
  | 'has_hours'
  | 'has_ampm'
  | 'invalid_format'
  | 'invalid_seconds'
  | 'end_not_after_start'
  | 'beyond_duration';

export interface ImportRowError {
  rowNumber: number;
  rawStart: string;
  rawEnd: string;
  reason: ImportErrorReason;
}

export interface ImportParseResult {
  headerError?: 'missing_headers' | 'empty_file';
  validRows: Array<{ startMs: number; endMs: number; startText: string; endText: string }>;
  errors: ImportRowError[];
}
