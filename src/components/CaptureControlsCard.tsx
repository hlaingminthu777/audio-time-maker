import React from 'react';
import { AlertCircle, CheckCircle2, Info, Undo2 } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { CaptureMode, EndRoundingMode } from '../types';

export interface CaptureFeedback {
  id: number;
  tone: 'success' | 'info' | 'warning' | 'error';
  text: string;
  canUndo?: boolean;
}

interface CaptureControlsCardProps {
  t: Translations;
  mode: CaptureMode;
  onModeChange: (mode: CaptureMode) => void;
  autoResume: boolean;
  onAutoResumeChange: (value: boolean) => void;
  endRounding: EndRoundingMode;
  onEndRoundingChange: (value: EndRoundingMode) => void;
  hasOpenRow: boolean;
  openRowStartText: string | null;
  disabled: boolean;
  onMarkStart: () => void;
  onMarkEnd: () => void;
  lastPulse: { kind: 'start' | 'end'; key: number } | null;
  feedback: CaptureFeedback | null;
  onUndo: () => void;
}

/** Distinct "begin segment" icon */
export const StartMarkerIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 4v16"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M10 6.5L19 12l-9 5.5V6.5z"
      fill="currentColor"
    />
  </svg>
);

/** Distinct "end segment" icon */
export const EndMarkerIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="5"
      y="6.5"
      width="9"
      height="11"
      rx="2"
      fill="currentColor"
    />
    <path
      d="M19 4v16"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

export const CaptureControlsCard: React.FC<CaptureControlsCardProps> = ({
  t,
  mode,
  onModeChange,
  autoResume,
  onAutoResumeChange,
  endRounding,
  onEndRoundingChange,
  hasOpenRow,
  openRowStartText,
  disabled,
  onMarkStart,
  onMarkEnd,
  lastPulse,
  feedback,
  onUndo,
}) => {
  return (
    <section
      aria-label={t.captureTitle}
      className="min-w-0 rounded-2xl border border-[#BBF7D0] bg-white p-3 shadow-sm sm:p-5"
    >
      {/* Mode Segmented Control */}
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="text-xs font-semibold text-[#365344]">{t.modeLabel}</span>
          {hasOpenRow && openRowStartText && (
            <span className="tabular-time text-xs font-semibold text-[#0F766E]">
              {t.openRowBadge}: {openRowStartText} – ...
            </span>
          )}
        </div>
        <div
          role="group"
          aria-label={t.modeLabel}
          className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F0FDF4] p-1"
        >
          <button
            type="button"
            onClick={() => onModeChange('precise')}
            aria-pressed={mode === 'precise'}
            className={`min-h-[48px] rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors ${
              mode === 'precise'
                ? 'bg-[#14532D] text-white shadow-xs'
                : 'text-[#14532D] hover:bg-[#DCFCE7]'
            }`}
          >
            {t.precise}
          </button>
          <button
            type="button"
            onClick={() => onModeChange('quick')}
            aria-pressed={mode === 'quick'}
            className={`min-h-[48px] rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors ${
              mode === 'quick'
                ? 'bg-[#14532D] text-white shadow-xs'
                : 'text-[#14532D] hover:bg-[#DCFCE7]'
            }`}
          >
            {t.quickTap}
          </button>
        </div>
        <p className="mt-2 text-xs text-[#4B6B5A]">
          {mode === 'precise' ? t.preciseHint : t.quickTapHint}
        </p>
      </div>

      {/* Auto-resume checkbox (Precise mode) */}
      {mode === 'precise' && (
        <label className="mt-3 flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl bg-[#F8FEFA] px-3 py-2 text-sm font-medium text-[#10231A] ring-1 ring-[#DCFCE7]">
          <input
            type="checkbox"
            checked={autoResume}
            onChange={(e) => onAutoResumeChange(e.target.checked)}
            className="h-5 w-5 shrink-0 rounded accent-[#15803D]"
          />
          <span>{t.autoResume}</span>
        </label>
      )}

      {/* Primary Giant Start / End Buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
        <button
          key={lastPulse?.kind === 'start' ? `start-${lastPulse.key}` : 'start'}
          type="button"
          disabled={disabled}
          onClick={onMarkStart}
          className={`capture-primary-btn flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#15803D] to-[#166534] px-2.5 py-3 text-center text-white shadow-md transition-transform hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 ${
            lastPulse?.kind === 'start' ? 'capture-pop' : ''
          }`}
        >
          <StartMarkerIcon className="h-6 w-6 shrink-0" />
          <span className="min-w-0 break-words text-base font-bold">{t.start}</span>
          <span className="hidden text-[11px] font-medium text-[#DCFCE7] sm:inline">
            {t.startButtonHint}
          </span>
        </button>

        <button
          key={lastPulse?.kind === 'end' ? `end-${lastPulse.key}` : 'end'}
          type="button"
          disabled={disabled}
          onClick={onMarkEnd}
          className={`capture-primary-btn flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-b from-[#0F766E] to-[#115E59] px-2.5 py-3 text-center text-white shadow-md transition-transform hover:brightness-105 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 sm:px-3 ${
            lastPulse?.kind === 'end' ? 'capture-pop' : ''
          }`}
        >
          <EndMarkerIcon className="h-6 w-6 shrink-0" />
          <span className="min-w-0 break-words text-base font-bold">{t.end}</span>
          <span className="hidden text-[11px] font-medium text-[#CCFBF1] sm:inline">
            {t.endButtonHint}
          </span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
            feedback.tone === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : feedback.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : feedback.tone === 'info'
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]'
                  : 'border-[#86EFAC] bg-[#DCFCE7]/70 text-[#14532D]'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            {feedback.tone === 'error' || feedback.tone === 'warning' ? (
              <AlertCircle className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : feedback.tone === 'info' ? (
              <Info className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 break-words">{feedback.text}</span>
          </div>
          {feedback.canUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-[#14532D] ring-1 ring-[#BBF7D0] transition-colors hover:bg-[#F0FDF4]"
            >
              <Undo2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.undo}</span>
            </button>
          )}
        </div>
      )}

      {/* End time rounding setting */}
      <div className="mt-4 border-t border-[#DCFCE7] pt-3">
        <span className="block text-xs font-semibold text-[#365344]">{t.endRoundingLabel}</span>
        <div
          role="group"
          aria-label={t.endRoundingLabel}
          className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2"
        >
          <button
            type="button"
            onClick={() => onEndRoundingChange('floor')}
            aria-pressed={endRounding === 'floor'}
            className={`min-h-[48px] rounded-xl border px-3 py-2 text-left text-xs font-semibold break-words transition-colors ${
              endRounding === 'floor'
                ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D]'
                : 'border-[#DCFCE7] bg-white text-[#365344] hover:bg-[#F8FEFA]'
            }`}
          >
            {t.roundingFloor}
          </button>
          <button
            type="button"
            onClick={() => onEndRoundingChange('ceil')}
            aria-pressed={endRounding === 'ceil'}
            className={`min-h-[48px] rounded-xl border px-3 py-2 text-left text-xs font-semibold break-words transition-colors ${
              endRounding === 'ceil'
                ? 'border-[#15803D] bg-[#F0FDF4] text-[#14532D]'
                : 'border-[#DCFCE7] bg-white text-[#365344] hover:bg-[#F8FEFA]'
            }`}
          >
            {t.roundingCeil}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-[#4B6B5A]">
          {endRounding === 'floor' ? t.roundingFloorHint : t.roundingCeilHint}
        </p>
      </div>
    </section>
  );
};
