import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  Share2,
  X,
} from 'lucide-react';
import {
  createCSVBlob,
  createTSVBlob,
  createXLSXBlob,
  generateCSV,
  generateTSV,
  triggerBlobDownload,
} from '../lib/export';
import type { Translations } from '../lib/i18n';
import { sanitizeFilename } from '../lib/time';
import type { EndRoundingMode, SegmentRow } from '../types';

interface ExportPanelProps {
  t: Translations;
  rows: SegmentRow[];
  endRounding: EndRoundingMode;
  filename: string;
  onFilenameChange: (name: string) => void;
  onClose: () => void;
  onExportCompleted: (message: string) => void;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  t,
  rows,
  endRounding,
  filename,
  onFilenameChange,
  onClose,
  onExportCompleted,
}) => {
  const previewRef = useRef<HTMLTextAreaElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFallback, setCopyFallback] = useState(false);
  const [isBuildingXlsx, setIsBuildingXlsx] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const tsvText = useMemo(() => generateTSV(rows, endRounding), [rows, endRounding]);
  const csvText = useMemo(() => generateCSV(rows, endRounding), [rows, endRounding]);
  const safeBaseName = useMemo(() => sanitizeFilename(filename), [filename]);

  // Clear stale Copy/Download confirmation when rows or rounding are edited after export
  useEffect(() => {
    setCopied(false);
    setCopyFallback(false);
    setStatusMessage(null);
  }, [tsvText]);

  const canShareTsv = useMemo(() => {
    try {
      if (
        typeof navigator === 'undefined' ||
        typeof navigator.canShare !== 'function' ||
        typeof File === 'undefined'
      ) {
        return false;
      }
      const testFile = new File([tsvText], `${safeBaseName}.tsv`, {
        type: 'text/tab-separated-values',
      });
      return navigator.canShare({ files: [testFile] });
    } catch {
      return false;
    }
  }, [safeBaseName, tsvText]);

  const handleCopy = async () => {
    setCopyFallback(false);
    setStatusMessage(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(tsvText);
        setCopied(true);
        setStatusMessage({ tone: 'success', text: t.copiedSuccess });
        onExportCompleted(t.copiedSuccess);
        window.setTimeout(() => setCopied(false), 2000);
        return;
      }
      throw new Error('Clipboard API unavailable');
    } catch {
      // Fallback: select all inside preview textarea so user can copy manually
      setCopyFallback(true);
      const el = previewRef.current;
      if (el) {
        el.focus();
        el.select();
        try {
          el.setSelectionRange(0, el.value.length);
        } catch {
          // Ignore selection range errors on older browsers
        }
      }
    }
  };

  const handleSelectAll = () => {
    const el = previewRef.current;
    if (!el) return;
    el.focus();
    el.select();
    try {
      el.setSelectionRange(0, el.value.length);
    } catch {
      // Ignore
    }
  };

  const handleDownloadTSV = () => {
    setStatusMessage(null);
    try {
      const fullName = `${safeBaseName}.tsv`;
      const blob = createTSVBlob(tsvText);
      triggerBlobDownload(blob, fullName);
      const msg = t.downloadedSuccess(fullName);
      setStatusMessage({ tone: 'success', text: msg });
      onExportCompleted(msg);
    } catch {
      setStatusMessage({ tone: 'error', text: t.exportError });
    }
  };

  const handleDownloadCSV = () => {
    setStatusMessage(null);
    try {
      const fullName = `${safeBaseName}.csv`;
      const blob = createCSVBlob(csvText);
      triggerBlobDownload(blob, fullName);
      const msg = t.downloadedSuccess(fullName);
      setStatusMessage({ tone: 'success', text: msg });
      onExportCompleted(msg);
    } catch {
      setStatusMessage({ tone: 'error', text: t.exportError });
    }
  };

  const handleDownloadXLSX = async () => {
    setStatusMessage(null);
    setIsBuildingXlsx(true);
    try {
      const fullName = `${safeBaseName}.xlsx`;
      const blob = await createXLSXBlob(rows, endRounding);
      triggerBlobDownload(blob, fullName);
      const msg = t.downloadedSuccess(fullName);
      setStatusMessage({ tone: 'success', text: msg });
      onExportCompleted(msg);
    } catch {
      setStatusMessage({ tone: 'error', text: t.exportError });
    } finally {
      setIsBuildingXlsx(false);
    }
  };

  const handleShare = async () => {
    setStatusMessage(null);
    try {
      const file = new File([tsvText], `${safeBaseName}.tsv`, {
        type: 'text/tab-separated-values',
      });
      await navigator.share({
        title: safeBaseName,
        files: [file],
      });
      setStatusMessage({ tone: 'success', text: t.sharedSuccess });
      onExportCompleted(t.sharedSuccess);
    } catch (err) {
      // AbortError means user cancelled the share sheet; do not show an error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setStatusMessage({ tone: 'error', text: t.exportError });
    }
  };

  return (
    <section
      aria-label={t.exportTitle}
      className="min-w-0 rounded-2xl border border-[#86EFAC] bg-white p-3 shadow-sm sm:p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#DCFCE7] pb-3">
        <h2 className="min-w-0 break-words text-lg font-bold text-[#14532D]">{t.exportTitle}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl text-[#14532D] hover:bg-[#F0FDF4]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Editable filename */}
      <div className="mt-4">
        <label
          htmlFor="export-filename-input"
          className="block text-xs font-semibold text-[#365344]"
        >
          {t.exportFilenameLabel}
        </label>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            id="export-filename-input"
            type="text"
            value={filename}
            onChange={(e) => onFilenameChange(e.target.value)}
            className="min-h-[48px] min-w-0 w-full rounded-xl border border-[#BBF7D0] bg-[#F8FEFA] px-3.5 py-2 text-base font-medium text-[#10231A] sm:text-sm"
          />
        </div>
        <p className="mt-1 break-words text-xs text-[#4B6B5A] [overflow-wrap:anywhere]">
          {safeBaseName}.tsv / .csv / .xlsx
        </p>
      </div>

      {/* Read-only real TSV preview */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="tsv-preview-textarea"
            className="block text-xs font-semibold text-[#365344]"
          >
            {t.exportPreviewLabel}
          </label>
          {copyFallback && (
            <button
              type="button"
              onClick={handleSelectAll}
              className="inline-flex min-h-[48px] items-center rounded-lg px-3 py-2 text-xs font-semibold text-[#15803D] underline hover:bg-[#F0FDF4]"
            >
              {t.selectAllText}
            </button>
          )}
        </div>
        <textarea
          ref={previewRef}
          id="tsv-preview-textarea"
          readOnly
          value={tsvText}
          onCopy={() => {
            setStatusMessage({ tone: 'success', text: t.copiedSuccess });
            onExportCompleted(t.copiedSuccess);
          }}
          rows={Math.min(10, Math.max(4, tsvText.split('\n').length + 1))}
          className="tabular-time mt-1.5 w-full rounded-xl border border-[#BBF7D0] bg-[#F8FEFA] p-3 font-mono text-base leading-relaxed text-[#10231A] sm:text-sm"
        />
      </div>

      {copyFallback && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
        >
          {t.copyFallbackHint}
        </div>
      )}

      {statusMessage && (
        <div
          role={statusMessage.tone === 'error' ? 'alert' : 'status'}
          className={`mt-3 break-words rounded-xl border px-3.5 py-2.5 text-xs font-semibold [overflow-wrap:anywhere] ${
            statusMessage.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-[#86EFAC] bg-[#F0FDF4] text-[#14532D]'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Export Action Buttons */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#15803D] to-[#166534] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-transform hover:brightness-105 active:scale-[0.98]"
        >
          {copied ? (
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{t.copy}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadTSV}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.downloadTsv}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadCSV}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t.downloadCsv}</span>
        </button>

        <button
          type="button"
          disabled={isBuildingXlsx}
          onClick={handleDownloadXLSX}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#0F766E]/30 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-[#0F766E] transition-colors hover:bg-teal-100 disabled:opacity-60"
        >
          {isBuildingXlsx ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          ) : (
            <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{isBuildingXlsx ? t.xlsxBuilding : t.downloadXlsx}</span>
        </button>

        {canShareTsv && (
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#BBF7D0] bg-white px-4 py-2.5 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#F0FDF4] sm:col-span-2"
          >
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.shareFile}</span>
          </button>
        )}
      </div>

      {/* Required Excel / Google Sheets note */}
      <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#F8FEFA] px-3.5 py-3 text-xs text-[#365344] ring-1 ring-[#DCFCE7]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
        <span>{t.excelSheetsNote}</span>
      </div>
    </section>
  );
};
