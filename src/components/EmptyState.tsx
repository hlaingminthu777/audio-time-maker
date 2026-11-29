import React from 'react';
import { FileAudio, History, ShieldCheck } from 'lucide-react';
import type { Translations } from '../lib/i18n';

interface EmptyStateProps {
  t: Translations;
  onChooseAudio: () => void;
  hasRestorableExportedSession: boolean;
  lastSessionName?: string;
  onOpenLastSession: () => void;
  errorMessage?: string | null;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  t,
  onChooseAudio,
  hasRestorableExportedSession,
  lastSessionName,
  onOpenLastSession,
  errorMessage,
}) => {
  return (
    <section className="mx-auto max-w-4xl px-3 py-6 sm:px-6 sm:py-12">
      <div className="rounded-3xl border border-[#BBF7D0] bg-white p-4 shadow-sm sm:p-10">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-xl font-bold text-[#10231A] sm:text-3xl">
            {t.emptyTitle}
          </h2>
          <p className="mt-3 text-sm text-[#365344] sm:text-base">{t.emptySubtitle}</p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm font-medium text-red-800"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={onChooseAudio}
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#15803D] to-[#166534] px-6 py-3.5 text-base font-semibold text-white shadow-sm transition-transform hover:brightness-105 active:scale-[0.98] sm:w-auto sm:px-7"
            >
              <FileAudio className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t.chooseAudioFile}</span>
            </button>

            {hasRestorableExportedSession && (
              <button
                type="button"
                onClick={onOpenLastSession}
                className="inline-flex min-h-[56px] w-full max-w-full items-center justify-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm font-semibold text-[#14532D] transition-colors hover:bg-[#DCFCE7] sm:w-auto sm:px-5"
              >
                <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                  {t.openLastSession}
                  {lastSessionName ? ` (${lastSessionName})` : ''}
                </span>
              </button>
            )}
          </div>

          <p className="mt-4 text-xs text-[#4B6B5A]">{t.supportedFormatsHint}</p>
        </div>

        <div className="mt-10 grid gap-5 border-t border-[#DCFCE7] pt-8 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#F0FDF4] p-5">
            <h3 className="text-base font-semibold text-[#14532D]">{t.step1Title}</h3>
            <p className="mt-2 text-sm text-[#365344]">{t.step1Desc}</p>
          </div>
          <div className="rounded-2xl bg-[#F0FDF4] p-5">
            <h3 className="text-base font-semibold text-[#14532D]">{t.step2Title}</h3>
            <p className="mt-2 text-sm text-[#365344]">{t.step2Desc}</p>
          </div>
          <div className="rounded-2xl bg-[#F0FDF4] p-5">
            <h3 className="text-base font-semibold text-[#14532D]">{t.step3Title}</h3>
            <p className="mt-2 text-sm text-[#365344]">{t.step3Desc}</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#4B6B5A]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
          <span>{t.privacyNote}</span>
        </div>
      </div>
    </section>
  );
};
