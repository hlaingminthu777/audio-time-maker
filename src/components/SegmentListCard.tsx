import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  FileUp,
  Pencil,
  Play,
  Sparkles,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { Translations } from '../lib/i18n';
import {
  clampMs,
  formatDurationMs,
  formatEndMs,
  formatSeconds,
  formatStartMs,
  getExportedEndSec,
  getExportedStartSec,
  isValidSegmentOrder,
  parseTimeStrict,
} from '../lib/time';
import type { EndRoundingMode, SegmentRow } from '../types';
import { Modal } from './Modal';

interface SegmentListCardProps {
  t: Translations;
  rows: SegmentRow[];
  openRowId: string | null;
  overlapRowIds: Set<string>;
  endRounding: EndRoundingMode;
  durationMs: number;
  previewingRowId: string | null;
  highlightedRow: { id: string; key: number } | null;
  canUndo: boolean;
  getExactCurrentTimeMs: () => number;
  onPreviewRow: (rowId: string, startSec: number, endSec: number) => void;
  onEditRow: (rowId: string, nextStartMs: number, nextEndMs: number | null) => boolean;
  onDeleteRow: (rowId: string) => void;
  onUndo: () => void;
  onRequestClearAll: () => void;
  onOpenImport: () => void;
  onGenerate: () => void;
  onEditModalOpenChange?: (open: boolean) => void;
  onBeforeEditOpen?: () => void;
}

export const SegmentListCard: React.FC<SegmentListCardProps> = ({
  t,
  rows,
  openRowId,
  overlapRowIds,
  endRounding,
  durationMs,
  previewingRowId,
  highlightedRow,
  canUndo,
  getExactCurrentTimeMs,
  onPreviewRow,
  onEditRow,
  onDeleteRow,
  onUndo,
  onRequestClearAll,
  onOpenImport,
  onGenerate,
  onEditModalOpenChange,
  onBeforeEditOpen,
}) => {
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Edit modal state
  const [editingRow, setEditingRow] = useState<{ row: SegmentRow; index: number } | null>(null);
  const [startInput, setStartInput] = useState('');
  const [endInput, setEndInput] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const completedCount = rows.filter((r) => r.endMs !== null).length;
  const maxStartSec = Math.floor(Math.max(0, durationMs) / 1000);
  const maxEndSec =
    endRounding === 'ceil'
      ? Math.ceil(Math.max(0, durationMs) / 1000)
      : maxStartSec;

  // Scroll ONLY inside the list container without moving the whole page
  useEffect(() => {
    if (!highlightedRow) return;
    const container = listContainerRef.current;
    const rowEl = rowRefs.current.get(highlightedRow.id);
    if (!container || !rowEl) return;

    const containerRect = container.getBoundingClientRect();
    const rowRect = rowEl.getBoundingClientRect();

    const offsetTop = rowRect.top - containerRect.top + container.scrollTop;
    const rowHeight = rowRect.height;
    const containerHeight = container.clientHeight;

    if (offsetTop < container.scrollTop) {
      container.scrollTop = Math.max(0, offsetTop - 8);
    } else if (offsetTop + rowHeight > container.scrollTop + containerHeight) {
      container.scrollTop = offsetTop + rowHeight - containerHeight + 8;
    }
  }, [highlightedRow]);

  const openEditor = (row: SegmentRow, index: number) => {
    onBeforeEditOpen?.();
    setEditingRow({ row, index });
    setStartInput(formatStartMs(row.startMs));
    setEndInput(row.endMs !== null ? formatEndMs(row.endMs, endRounding) : '');
    setEditError(null);
    onEditModalOpenChange?.(true);
  };

  const closeEditor = () => {
    setEditingRow(null);
    setEditError(null);
    onEditModalOpenChange?.(false);
  };

  const nudgeInput = (which: 'start' | 'end', deltaSec: number) => {
    const raw = which === 'start' ? startInput : endInput;
    const parsed = parseTimeStrict(raw);
    const baseSec = parsed.ok
      ? parsed.seconds
      : which === 'start'
        ? getExportedStartSec(editingRow?.row.startMs ?? 0)
        : editingRow?.row.endMs !== null && editingRow?.row.endMs !== undefined
          ? getExportedEndSec(editingRow.row.endMs, endRounding)
          : getExportedStartSec(editingRow?.row.startMs ?? 0) + 1;

    const upperBound = which === 'start' ? maxStartSec : maxEndSec;
    const nextSec = Math.max(0, Math.min(upperBound, baseSec + deltaSec));
    const formatted = formatSeconds(nextSec);
    if (which === 'start') {
      setStartInput(formatted);
    } else {
      setEndInput(formatted);
    }
    setEditError(null);
  };

  const setFromCurrent = (which: 'start' | 'end') => {
    const exactMs = clampMs(getExactCurrentTimeMs(), durationMs);
    const formatted =
      which === 'start'
        ? formatStartMs(exactMs)
        : formatEndMs(exactMs, endRounding);
    if (which === 'start') {
      setStartInput(formatted);
    } else {
      setEndInput(formatted);
    }
    setEditError(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;

    const parsedStart = parseTimeStrict(startInput);
    if (!parsedStart.ok) {
      setEditError(t.editInvalidTime);
      return;
    }

    if (durationMs > 0 && parsedStart.seconds > maxStartSec) {
      setEditError(t.editBeyondDuration(formatDurationMs(durationMs)));
      return;
    }

    const trimmedEnd = endInput.trim();
    let nextEndMs: number | null = null;

    if (trimmedEnd !== '') {
      const parsedEnd = parseTimeStrict(trimmedEnd);
      if (!parsedEnd.ok) {
        setEditError(t.editInvalidTime);
        return;
      }
      if (durationMs > 0 && parsedEnd.seconds > maxEndSec) {
        setEditError(t.editBeyondDuration(formatSeconds(maxEndSec)));
        return;
      }
      const clampedEndMs = clampMs(parsedEnd.ms, durationMs);
      if (!isValidSegmentOrder(parsedStart.ms, clampedEndMs)) {
        setEditError(t.endAfterStartError);
        return;
      }
      nextEndMs = clampedEndMs;
    } else if (editingRow.row.endMs !== null) {
      // Completed row must keep a valid End
      setEditError(t.editInvalidTime);
      return;
    }

    const ok = onEditRow(editingRow.row.id, parsedStart.ms, nextEndMs);
    if (ok) {
      closeEditor();
    } else {
      setEditError(t.endAfterStartError);
    }
  };

  return (
    <section
      aria-label={t.segmentsTitle}
      className="min-w-0 rounded-2xl border border-[#BBF7D0] bg-white p-3 shadow-sm sm:p-5"
    >
      {/* Header & Global Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCFCE7] pb-3.5">
        <div>
          <h2 className="text-lg font-bold text-[#10231A]">{t.segmentsTitle}</h2>
          <p className="tabular-time text-xs font-medium text-[#4B6B5A]">
            {t.completedCount(completedCount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-white px-3 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#F0FDF4] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Undo2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.undo}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
          >
            <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.importFile}</span>
          </button>

          <button
            type="button"
            disabled={rows.length === 0}
            onClick={onRequestClearAll}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.clearAll}</span>
          </button>

          <button
            type="button"
            disabled={completedCount === 0}
            onClick={onGenerate}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#15803D] to-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-transform hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.generate}</span>
          </button>
        </div>
      </div>

      {/* Overlap summary warning */}
      {overlapRowIds.size > 0 && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>{t.overlapWarningBanner(overlapRowIds.size)}</span>
        </div>
      )}

      {/* Segment Table */}
      {rows.length === 0 ? (
        <div className="my-6 rounded-2xl bg-[#F8FEFA] px-4 py-10 text-center">
          <p className="text-base font-semibold text-[#14532D]">{t.noSegmentsYet}</p>
          <p className="mt-1.5 text-sm text-[#4B6B5A]">{t.noSegmentsSubtext}</p>
        </div>
      ) : (
        <div
          ref={listContainerRef}
          className="mt-3 max-h-[420px] overflow-x-auto overflow-y-auto rounded-xl border border-[#DCFCE7] lg:max-h-[520px]"
        >
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#F0FDF4] text-xs font-semibold text-[#14532D]">
              <tr className="border-b border-[#BBF7D0]">
                <th scope="col" className="w-8 px-1.5 py-2.5 sm:w-10 sm:px-3 sm:py-3">
                  {t.colNumber}
                </th>
                <th scope="col" className="px-1.5 py-2.5 sm:px-3 sm:py-3">
                  {t.colStart}
                </th>
                <th scope="col" className="px-1.5 py-2.5 sm:px-3 sm:py-3">
                  {t.colEnd}
                </th>
                <th scope="col" className="px-1.5 py-2.5 text-right sm:px-3 sm:py-3">
                  {t.colActions}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCFCE7] text-sm">
              {rows.map((row, index) => {
                const isOpen = row.id === openRowId || row.endMs === null;
                const isOverlap = overlapRowIds.has(row.id);
                const isPreviewing = previewingRowId === row.id;
                const isFlashing = highlightedRow?.id === row.id;
                const isExpanded = expandedRowId === row.id;

                const startSec = getExportedStartSec(row.startMs);
                const endSec =
                  row.endMs !== null ? getExportedEndSec(row.endMs, endRounding) : null;
                const startText = formatSeconds(startSec);
                const endText = endSec !== null ? formatSeconds(endSec) : '...';

                return (
                  <React.Fragment key={row.id}>
                    <tr
                      ref={(el) => {
                        if (el) rowRefs.current.set(row.id, el);
                        else rowRefs.current.delete(row.id);
                      }}
                      className={`transition-colors ${
                        isFlashing ? 'row-flash' : ''
                      } ${
                        isPreviewing
                          ? 'bg-teal-50/80'
                          : isOverlap
                            ? 'bg-amber-50/75'
                            : isOpen
                              ? 'bg-[#F0FDF4]/85'
                              : 'bg-white hover:bg-[#F8FEFA]'
                      }`}
                    >
                      <td className="tabular-time px-1.5 py-2.5 text-xs font-semibold text-[#4B6B5A] sm:px-3">
                        {index + 1}
                      </td>
                      <td className="px-1.5 py-2.5 sm:px-3">
                        <div className="flex flex-col items-start gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-1.5">
                          <span className="tabular-time text-sm font-bold text-[#10231A] sm:text-base">
                            {startText}
                          </span>
                          {isOverlap && (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800"
                              title={t.overlapWarningShort}
                            >
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                              <span className="sr-only sm:not-sr-only">{t.overlapWarningShort}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-1.5 py-2.5 sm:px-3">
                        <span
                          className={`tabular-time text-sm font-bold sm:text-base ${
                            isOpen ? 'text-[#0F766E]' : 'text-[#10231A]'
                          }`}
                        >
                          {endText}
                        </span>
                      </td>
                      <td className="px-1.5 py-2 text-right sm:px-3">
                        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
                          {/* Preview Button */}
                          {!isOpen && endSec !== null && (
                            <button
                              type="button"
                              onClick={() => onPreviewRow(row.id, startSec, endSec)}
                              aria-label={`${t.preview} #${index + 1}`}
                              title={t.preview}
                              className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-colors sm:px-2.5 ${
                                isPreviewing
                                  ? 'bg-[#0F766E] text-white'
                                  : 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D] hover:bg-[#DCFCE7]'
                              }`}
                            >
                              {isPreviewing ? (
                                <Square className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                              ) : (
                                <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                              )}
                              <span className="compact-landscape-hide-label hidden whitespace-nowrap md:inline lg:hidden xl:inline">
                                {t.preview}
                              </span>
                            </button>
                          )}

                          {/* Desktop/Tablet Edit & Delete */}
                          <button
                            type="button"
                            onClick={() => openEditor(row, index)}
                            aria-label={`${t.edit} #${index + 1}`}
                            title={t.edit}
                            className="hidden min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#DCFCE7] bg-white px-2.5 py-2 text-xs font-semibold text-[#10231A] transition-colors hover:bg-[#F0FDF4] sm:inline-flex"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="compact-landscape-hide-label hidden whitespace-nowrap md:inline lg:hidden xl:inline">
                              {t.edit}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteRow(row.id)}
                            aria-label={`${t.delete} #${index + 1}`}
                            title={t.delete}
                            className="hidden min-h-[48px] min-w-[48px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-2.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 sm:inline-flex"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="compact-landscape-hide-label hidden whitespace-nowrap md:inline lg:hidden xl:inline">
                              {t.delete}
                            </span>
                          </button>

                          {/* Narrow screen expandable row actions toggle */}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRowId((prev) => (prev === row.id ? null : row.id))
                            }
                            aria-expanded={isExpanded}
                            aria-label={`${t.moreActions} #${index + 1}`}
                            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#DCFCE7] bg-white text-[#14532D] hover:bg-[#F0FDF4] sm:hidden"
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable secondary actions row on narrow screens (<640px) */}
                    {isExpanded && (
                      <tr className="bg-[#F8FEFA] sm:hidden">
                        <td colSpan={4} className="px-3 py-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {isOverlap && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                                {t.overlapWarningShort}
                              </span>
                            )}
                            <div className="ml-auto flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedRowId(null);
                                  openEditor(row, index);
                                }}
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-white px-3.5 py-2 text-xs font-semibold text-[#14532D]"
                              >
                                <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{t.edit}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedRowId(null);
                                  onDeleteRow(row.id);
                                }}
                                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700"
                              >
                                <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{t.delete}</span>
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Row Modal */}
      <Modal
        open={editingRow !== null}
        title={editingRow ? t.editRowTitle(editingRow.index + 1) : ''}
        onClose={closeEditor}
        closeLabel={t.close}
        maxWidthClass="max-w-md"
      >
        {editingRow && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            {/* Start editor */}
            <div className="rounded-xl bg-[#F8FEFA] p-3.5 ring-1 ring-[#DCFCE7]">
              <label
                htmlFor="edit-start-input"
                className="block text-xs font-semibold text-[#14532D]"
              >
                {t.editStartLabel}
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => nudgeInput('start', -1)}
                  className="tabular-time min-h-[48px] min-w-[48px] rounded-xl border border-[#BBF7D0] bg-white px-2.5 text-sm font-semibold text-[#14532D] hover:bg-[#F0FDF4]"
                >
                  {t.nudgeMinus1}
                </button>
                <input
                  id="edit-start-input"
                  type="text"
                  inputMode="numeric"
                  value={startInput}
                  onChange={(e) => {
                    setStartInput(e.target.value);
                    setEditError(null);
                  }}
                  placeholder="0:00"
                  className="tabular-time min-h-[48px] min-w-0 w-full rounded-xl border border-[#BBF7D0] bg-white px-3 text-center text-lg font-bold text-[#10231A]"
                />
                <button
                  type="button"
                  onClick={() => nudgeInput('start', 1)}
                  className="tabular-time min-h-[48px] min-w-[48px] shrink-0 rounded-xl border border-[#BBF7D0] bg-white px-2.5 text-sm font-semibold text-[#14532D] hover:bg-[#F0FDF4]"
                >
                  {t.nudgePlus1}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFromCurrent('start')}
                className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-white px-3 py-2 text-xs font-semibold text-[#15803D] hover:bg-[#F0FDF4]"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.setFromCurrentTime}</span>
              </button>
            </div>

            {/* End editor */}
            <div className="rounded-xl bg-[#F8FEFA] p-3.5 ring-1 ring-[#DCFCE7]">
              <label
                htmlFor="edit-end-input"
                className="block text-xs font-semibold text-[#0F766E]"
              >
                {t.editEndLabel}
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => nudgeInput('end', -1)}
                  className="tabular-time min-h-[48px] min-w-[48px] shrink-0 rounded-xl border border-[#BBF7D0] bg-white px-2.5 text-sm font-semibold text-[#0F766E] hover:bg-[#F0FDF4]"
                >
                  {t.nudgeMinus1}
                </button>
                <input
                  id="edit-end-input"
                  type="text"
                  inputMode="numeric"
                  value={endInput}
                  onChange={(e) => {
                    setEndInput(e.target.value);
                    setEditError(null);
                  }}
                  placeholder={editingRow.row.endMs === null ? '...' : '0:01'}
                  className="tabular-time min-h-[48px] min-w-0 w-full rounded-xl border border-[#BBF7D0] bg-white px-3 text-center text-lg font-bold text-[#10231A]"
                />
                <button
                  type="button"
                  onClick={() => nudgeInput('end', 1)}
                  className="tabular-time min-h-[48px] min-w-[48px] shrink-0 rounded-xl border border-[#BBF7D0] bg-white px-2.5 text-sm font-semibold text-[#0F766E] hover:bg-[#F0FDF4]"
                >
                  {t.nudgePlus1}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFromCurrent('end')}
                className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-white px-3 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#F0FDF4]"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.setFromCurrentTime}</span>
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {editError}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditor}
                className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                {t.saveChanges}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
};
