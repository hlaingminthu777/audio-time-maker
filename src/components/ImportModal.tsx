import React, { useRef, useState } from 'react';
import { AlertTriangle, FileUp } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { importSegmentsFromFile } from '../lib/import';
import type { ImportParseResult } from '../types';
import { Modal } from './Modal';

interface ImportModalProps {
  open: boolean;
  t: Translations;
  durationMs: number;
  existingRowCount: number;
  onClose: () => void;
  onConfirmImport: (rows: Array<{ startMs: number; endMs: number }>) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  open,
  t,
  durationMs,
  existingRowCount,
  onClose,
  onConfirmImport,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<ImportParseResult | null>(null);
  const [readError, setReadError] = useState<string | null>(null);
  const [needsReplaceConfirm, setNeedsReplaceConfirm] = useState(false);

  const resetState = () => {
    setResult(null);
    setReadError(null);
    setNeedsReplaceConfirm(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const finalizeRows = (validRows: ImportParseResult['validRows']) => {
    onConfirmImport(
      validRows.map((r) => ({
        startMs: r.startMs,
        endMs: r.endMs,
      }))
    );
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setReadError(null);
    setResult(null);
    setNeedsReplaceConfirm(false);

    try {
      const parsed = await importSegmentsFromFile(file, durationMs);
      if (parsed.headerError || parsed.errors.length > 0) {
        setResult(parsed);
        return;
      }

      if (parsed.validRows.length === 0) {
        setResult({ headerError: 'empty_file', validRows: [], errors: [] });
        return;
      }

      if (existingRowCount > 0) {
        setResult(parsed);
        setNeedsReplaceConfirm(true);
      } else {
        finalizeRows(parsed.validRows);
      }
    } catch {
      setReadError(t.importReadError);
    }
  };

  const proceedWithValidRows = () => {
    if (!result || result.validRows.length === 0) return;
    if (existingRowCount > 0 && !needsReplaceConfirm) {
      setNeedsReplaceConfirm(true);
      return;
    }
    finalizeRows(result.validRows);
  };

  return (
    <Modal
      open={open}
      title={needsReplaceConfirm ? t.importReplaceConfirmTitle : t.importTitle}
      onClose={handleClose}
      closeLabel={t.close}
      maxWidthClass="max-w-lg"
    >
      {needsReplaceConfirm && result ? (
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">
            {t.importReplaceConfirmBody(existingRowCount, result.validRows.length)}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.cancel}
            </button>
            <button
              type="button"
              onClick={() => finalizeRows(result.validRows)}
              className="min-h-[48px] rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
            >
              {t.importReplaceAction}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-[#365344]">{t.importDescription}</p>

          <div>
            <input
              ref={inputRef}
              type="file"
              accept=".tsv,.csv,.xlsx,text/tab-separated-values,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#86EFAC] bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7]"
            >
              <FileUp className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t.importChooseFile}</span>
            </button>
          </div>

          {readError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
            >
              {readError}
            </div>
          )}

          {result?.headerError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
            >
              {t.importErrorReason(result.headerError)}
            </div>
          )}

          {result && !result.headerError && result.errors.length > 0 && (
            <div className="space-y-3">
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm font-semibold text-amber-900"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                <span>
                  {result.validRows.length > 0
                    ? t.importErrorsTitle(result.errors.length, result.validRows.length)
                    : t.importAllFailedTitle}
                </span>
              </div>

              <ul className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-[#DCFCE7] bg-[#F8FEFA] p-3 text-xs">
                {result.errors.map((err, idx) => (
                  <li
                    key={`${err.rowNumber}-${idx}`}
                    className="break-words rounded-lg bg-white p-2.5 ring-1 ring-red-100 [overflow-wrap:anywhere]"
                  >
                    <div className="font-semibold text-red-800">
                      {t.importRowLabel(err.rowNumber)}
                      {(err.rawStart || err.rawEnd) && (
                        <span className="tabular-time ml-2 font-mono font-normal text-[#4B6B5A]">
                          ({err.rawStart || '""'} / {err.rawEnd || '""'})
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[#365344]">
                      {t.importErrorReason(err.reason)}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.cancel}
            </button>
            {result && !result.headerError && result.validRows.length > 0 && (
              <button
                type="button"
                onClick={proceedWithValidRows}
                className="min-h-[48px] rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                {t.importValidOnly(result.validRows.length)}
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};
