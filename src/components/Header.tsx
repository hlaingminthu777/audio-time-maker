import React, { useState } from 'react';
import { CircleHelp, Download, Check, AlertTriangle, Loader2 } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import type { Language, SaveStatus } from '../types';
import { Modal } from './Modal';

interface HeaderProps {
  t: Translations;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  saveStatus: SaveStatus;
  hasSession: boolean;
  onOpenHelp: () => void;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  t,
  language,
  onLanguageChange,
  saveStatus,
  hasSession,
  onOpenHelp,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallClick,
}) => {
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <>
      <header className="bg-gradient-to-r from-[#14532D] to-[#15803D] text-white shadow-sm">
        <div className="app-header-inner mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:gap-x-4 sm:px-6 sm:py-3">
          {/* Brand */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <img
              src="./logo.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-xl shadow-sm ring-1 ring-white/25"
            />
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-white sm:text-xl">
                {t.appName}
              </h1>
              {hasSession && (
                <div
                  className="flex items-center gap-1.5 text-xs font-medium text-[#DCFCE7]"
                  aria-live="polite"
                >
                  {saveStatus === 'saved' && (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.saved}</span>
                    </>
                  )}
                  {saveStatus === 'saving' && (
                    <>
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
                      <span>{t.saving}</span>
                    </>
                  )}
                  {saveStatus === 'error' && (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FDE68A]" aria-hidden="true" />
                      <span className="text-[#FDE68A]">{t.notSaved}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right controls */}
          <div className="flex flex-wrap items-center gap-2">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.installApp}</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.installIOSButton}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white/12 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/22"
            >
              <CircleHelp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.help}</span>
            </button>

            {/* Language Segmented Switch */}
            <div
              role="group"
              aria-label={t.languageLabel}
              className="inline-flex rounded-xl bg-[#0F3D22]/60 p-1 ring-1 ring-white/20"
            >
              <button
                type="button"
                onClick={() => onLanguageChange('en')}
                aria-pressed={language === 'en'}
                className={`min-h-[48px] min-w-[48px] whitespace-nowrap rounded-lg px-3 py-1 text-sm font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-white text-[#14532D] shadow-xs'
                    : 'text-[#DCFCE7] hover:text-white'
                }`}
              >
                {t.langShortEn}
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange('my')}
                aria-pressed={language === 'my'}
                className={`min-h-[48px] min-w-[48px] whitespace-nowrap rounded-lg px-3 py-1 text-sm font-semibold transition-colors ${
                  language === 'my'
                    ? 'bg-white text-[#14532D] shadow-xs'
                    : 'text-[#DCFCE7] hover:text-white'
                }`}
              >
                {t.switchToMyanmar}
              </button>
            </div>
          </div>
        </div>
      </header>

      <Modal
        open={showIOSGuide}
        title={t.installIOSTitle}
        onClose={() => setShowIOSGuide(false)}
        closeLabel={t.close}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-3 text-sm text-[#10231A]">
          <p>{t.installIOSStep1}</p>
          <p>{t.installIOSStep2}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="min-h-[48px] w-full rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534]"
            >
              {t.close}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
