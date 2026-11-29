import React, { useRef, useState } from 'react';
import { AlertTriangle, FileAudio } from 'lucide-react';
import { formatFileSize, formatSavedTimestamp, type Translations } from '../lib/i18n';
import { doesReattachFileMatch } from '../lib/session';
import type { Language, StoredSession } from '../types';
import { Modal } from './Modal';

interface ResumeDialogProps {
  open: boolean;
  t: Translations;
  language: Language;
  session: StoredSession | null;
  onResume: () => void;
  onDiscardConfirmed: () => void;
}

export const ResumeDialog: React.FC<ResumeDialogProps> = ({
  open,
  t,
  language,
  session,
  onResume,
  onDiscardConfirmed,
}) => {
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  if (!session) return null;

  const audioName = session.audioMeta?.name ?? t.defaultAudioName;
  const savedTime = formatSavedTimestamp(session.updatedAt, language);

  return (
    <Modal
      open={open}
      title={confirmingDiscard ? t.discardConfirmTitle : t.resumeTitle}
      disableBackdropClose
      maxWidthClass="max-w-md"
    >
      {confirmingDiscard ? (
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">{t.discardConfirmBody}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDiscard(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.goBack}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingDiscard(false);
                onDiscardConfirmed();
              }}
              className="min-h-[48px] rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              {t.discardConfirmAction}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="break-words text-sm text-[#10231A] [overflow-wrap:anywhere]">
            {t.resumeBody(audioName, session.rows.length, savedTime)}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setConfirmingDiscard(true)}
              className="min-h-[48px] rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
            >
              {t.discard}
            </button>
            <button
              type="button"
              data-initial-focus="true"
              onClick={onResume}
              className="min-h-[48px] rounded-xl bg-gradient-to-r from-[#15803D] to-[#166534] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:brightness-105"
            >
              {t.resume}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

interface ReattachAudioDialogProps {
  open: boolean;
  t: Translations;
  session: StoredSession | null;
  errorMessage?: string | null;
  onAttachFile: (file: File) => void;
  onDiscard: () => void;
}

export const ReattachAudioDialog: React.FC<ReattachAudioDialogProps> = ({
  open,
  t,
  session,
  errorMessage,
  onAttachFile,
  onDiscard,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mismatchedFile, setMismatchedFile] = useState<File | null>(null);
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  if (!session || !session.audioMeta) return null;

  const expected = session.audioMeta;

  const handlePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;

    if (doesReattachFileMatch(expected, file)) {
      setMismatchedFile(null);
      onAttachFile(file);
    } else {
      setMismatchedFile(file);
    }
  };

  return (
    <Modal
      open={open}
      title={confirmingDiscard ? t.discardConfirmTitle : t.reattachTitle}
      disableBackdropClose
      maxWidthClass="max-w-md"
    >
      {confirmingDiscard ? (
        <div className="space-y-4">
          <p className="text-sm text-[#10231A]">{t.discardConfirmBody}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDiscard(false)}
              className="min-h-[48px] rounded-xl border border-[#BBF7D0] bg-white px-4 py-2 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
            >
              {t.goBack}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingDiscard(false);
                setMismatchedFile(null);
                onDiscard();
              }}
              className="min-h-[48px] rounded-xl bg-red-700 px-5 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              {t.discardConfirmAction}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="break-words text-sm text-[#10231A] [overflow-wrap:anywhere]">
            {t.reattachBody(expected.name, formatFileSize(expected.size), session.rows.length)}
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg"
            onChange={handlePicked}
            className="hidden"
          />

          {errorMessage && (
            <div
              role="alert"
              className="break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {mismatchedFile && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">
                {t.reattachMismatchWarning(
                  expected.name,
                  formatFileSize(expected.size),
                  mismatchedFile.name,
                  formatFileSize(mismatchedFile.size)
                )}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {mismatchedFile ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    const f = mismatchedFile;
                    setMismatchedFile(null);
                    onAttachFile(f);
                  }}
                  className="min-h-[48px] w-full rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  {t.reattachUseAnyway}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMismatchedFile(null);
                    fileInputRef.current?.click();
                  }}
                  className="min-h-[48px] w-full rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2.5 text-sm font-semibold text-[#14532D] hover:bg-[#DCFCE7]"
                >
                  {t.reattachChooseAnother}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#15803D] to-[#166534] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-105"
              >
                <FileAudio className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.reattachButton}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmingDiscard(true)}
              className="min-h-[48px] w-full rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              {t.discard}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

interface ReplaceAudioDialogProps {
  open: boolean;
  t: Translations;
  currentAudioName: string;
  rowCount: number;
  hasCompletedRows: boolean;
  onExportFirst: () => void;
  onReplace: () => void;
  onCancel: () => void;
}

export const ReplaceAudioDialog: React.FC<ReplaceAudioDialogProps> = ({
  open,
  t,
  currentAudioName,
  rowCount,
  hasCompletedRows,
  onExportFirst,
  onReplace,
  onCancel,
}) => {
  return (
    <Modal
      open={open}
      title={t.replaceAudioTitle}
      onClose={onCancel}
      closeLabel={t.close}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <p className="break-words text-sm text-[#10231A] [overflow-wrap:anywhere]">
          {t.replaceAudioBody(currentAudioName, rowCount)}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={!hasCompletedRows}
            onClick={onExportFirst}
            className="min-h-[48px] w-full rounded-xl bg-gradient-to-r from-[#15803D] to-[#166534] px-4 py-2.5 text-sm font-semibold text-white hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {t.exportFirst}
          </button>
          <button
            type="button"
            onClick={onReplace}
            className="min-h-[48px] w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100"
          >
            {t.replaceSession}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] w-full rounded-xl border border-[#BBF7D0] bg-white px-4 py-2.5 text-sm font-semibold text-[#10231A] hover:bg-[#F0FDF4]"
          >
            {t.cancel}
          </button>
        </div>
      </div>
    </Modal>
  );
};
