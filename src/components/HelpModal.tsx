import React from 'react';
import { Keyboard, Trash2 } from 'lucide-react';
import type { Translations } from '../lib/i18n';
import { Modal } from './Modal';

interface HelpModalProps {
  open: boolean;
  t: Translations;
  hasSavedSession: boolean;
  onClose: () => void;
  onRequestDeleteSavedSession: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({
  open,
  t,
  hasSavedSession,
  onClose,
  onRequestDeleteSavedSession,
}) => {
  return (
    <Modal open={open} title={t.helpTitle} onClose={onClose} closeLabel={t.close} maxWidthClass="max-w-xl">
      <div className="space-y-5 text-sm text-[#10231A]">
        <div>
          <h3 className="text-base font-bold text-[#14532D]">{t.helpModesTitle}</h3>
          <div className="mt-2 space-y-2.5 rounded-xl bg-[#F0FDF4] p-3.5 text-[#10231A]">
            <p>{t.helpPreciseDesc}</p>
            <p>{t.helpQuickDesc}</p>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
            <h3 className="text-base font-bold text-[#14532D]">{t.helpShortcutsTitle}</h3>
          </div>
          <ul className="mt-2 space-y-1.5 rounded-xl border border-[#DCFCE7] bg-white p-3.5 text-[#365344]">
            <li>{t.shortcutSpace}</li>
            <li>{t.shortcutS}</li>
            <li>{t.shortcutE}</li>
            <li>{t.shortcutArrows}</li>
            <li>{t.shortcutShiftArrows}</li>
            <li>{t.shortcutUndo}</li>
          </ul>
        </div>

        <div>
          <h3 className="text-base font-bold text-[#14532D]">{t.helpTipsTitle}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[#365344]">
            <li>{t.helpTip1}</li>
            <li>{t.helpTip2}</li>
            <li>{t.helpTip3}</li>
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCFCE7] pt-4">
          {hasSavedSession ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDeleteSavedSession();
              }}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.deleteSavedSession}</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
          >
            {t.close}
          </button>
        </div>
      </div>
    </Modal>
  );
};
