import type { EndRoundingMode, ImportErrorReason } from '../types';

export function toMs(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) return 0;
  return Math.round(seconds * 1000);
}

export function getExportedStartSec(startMs: number): number {
  if (!Number.isFinite(startMs) || startMs <= 0) return 0;
  return Math.floor(startMs / 1000);
}

export function getExportedEndSec(endMs: number, rounding: EndRoundingMode): number {
  if (!Number.isFinite(endMs) || endMs <= 0) return 0;
  return rounding === 'ceil' ? Math.ceil(endMs / 1000) : Math.floor(endMs / 1000);
}

/**
 * Rule (Section 4):
 * The exported End second must be greater than the exported Start second:
 * require floor(endMs/1000) > floor(startMs/1000).
 */
export function isValidSegmentOrder(startMs: number, endMs: number): boolean {
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return false;
  return Math.floor(Math.max(0, endMs) / 1000) > Math.floor(Math.max(0, startMs) / 1000);
}

/**
 * Exact output format: M:SS
 * - No leading zero on minutes
 * - Two-digit seconds
 * - Never roll minutes over into hours (e.g. 65:03)
 * - Always ASCII digits 0-9
 */
export function formatSeconds(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatStartMs(startMs: number): string {
  return formatSeconds(getExportedStartSec(startMs));
}

export function formatEndMs(endMs: number, rounding: EndRoundingMode): string {
  return formatSeconds(getExportedEndSec(endMs, rounding));
}

export function formatDurationMs(durationMs: number): string {
  return formatSeconds(Math.floor(Math.max(0, durationMs) / 1000));
}

export type ParseTimeResult =
  | { ok: true; seconds: number; ms: number; normalized: string }
  | { ok: false; reason: Exclude<ImportErrorReason, 'missing_headers' | 'empty_file' | 'xlsx_non_text' | 'end_not_after_start' | 'beyond_duration'> };

/**
 * Strictly parse M:SS or MM:SS (ASCII digits 0-9, seconds 00-59).
 * Rejects empty strings, H:MM:SS, AM/PM, decimals, negative values, or non-standard text.
 */
export function parseTimeStrict(raw: string): ParseTimeResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: 'missing_value' };
  }

  if (/\b(?:am|pm)\b|[ap]\.m\.|[ap]m$/i.test(trimmed)) {
    return { ok: false, reason: 'has_ampm' };
  }

  const colonCount = (trimmed.match(/:/g) ?? []).length;
  if (colonCount >= 2) {
    return { ok: false, reason: 'has_hours' };
  }

  const match = /^(\d+):(\d{2})$/.exec(trimmed);
  if (!match) {
    return { ok: false, reason: 'invalid_format' };
  }

  const minutes = Number.parseInt(match[1], 10);
  const seconds = Number.parseInt(match[2], 10);

  if (!Number.isSafeInteger(minutes) || !Number.isSafeInteger(seconds)) {
    return { ok: false, reason: 'invalid_format' };
  }

  if (seconds < 0 || seconds > 59) {
    return { ok: false, reason: 'invalid_seconds' };
  }

  const totalSeconds = minutes * 60 + seconds;
  return {
    ok: true,
    seconds: totalSeconds,
    ms: totalSeconds * 1000,
    normalized: formatSeconds(totalSeconds),
  };
}

export function stripFileExtension(filename: string): string {
  const trimmed = filename.trim();
  if (!trimmed) return '';
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0) return trimmed;
  return trimmed.slice(0, lastDot);
}

/**
 * Remove characters invalid in Windows/macOS/Linux file names.
 */
export function sanitizeFilename(raw: string, fallback = 'audio-time-marks'): string {
  const cleaned = raw
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\s]+|[.\s]+$/g, '');
  return cleaned || fallback;
}

export function clampMs(ms: number, durationMs: number): number {
  const max = Number.isFinite(durationMs) && durationMs > 0 ? Math.round(durationMs) : 0;
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  if (max > 0 && ms > max) return max;
  return Math.round(ms);
}
