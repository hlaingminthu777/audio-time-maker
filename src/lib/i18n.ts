import type { ImportErrorReason, Language } from '../types';

export interface Translations {
  appName: string;
  languageLabel: string;
  langShortEn: string;
  switchToEnglish: string;
  switchToMyanmar: string;
  defaultAudioName: string;
  help: string;
  installApp: string;
  installIOSButton: string;
  installIOSTitle: string;
  installIOSStep1: string;
  installIOSStep2: string;
  close: string;
  cancel: string;
  confirm: string;
  continueAction: string;
  goBack: string;

  // Save & PWA indicators
  saved: string;
  saving: string;
  notSaved: string;
  offlineBanner: string;
  updateAvailable: string;
  updateNow: string;
  updating: string;
  audioNotSavedWarning: string;
  deleteSavedSession: string;
  deleteSavedSessionConfirmTitle: string;
  deleteSavedSessionConfirmBody: string;
  savedSessionDeleted: string;

  // Empty state
  emptyTitle: string;
  emptySubtitle: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  chooseAudioFile: string;
  changeAudioFile: string;
  supportedFormatsHint: string;
  openLastSession: string;
  privacyNote: string;

  // Audio player
  playerTitle: string;
  play: string;
  pause: string;
  stop: string;
  skipBack5: string;
  skipBack2: string;
  skipForward2: string;
  skipForward5: string;
  speedLabel: string;
  seekBarLabel: string;
  currentTimeLabel: string;
  durationLabel: string;
  longAudioWarning: string;
  audioLoadError: string;
  audioDurationError: string;
  audioPlayError: string;
  previewingNotice: string;
  stopPreview: string;

  // Capture controls
  captureTitle: string;
  modeLabel: string;
  precise: string;
  quickTap: string;
  preciseHint: string;
  quickTapHint: string;
  autoResume: string;
  start: string;
  end: string;
  startButtonHint: string;
  endButtonHint: string;
  pausedPressAgain: string;
  markStartFirst: string;
  endAfterStartError: string;
  startRecorded: (time: string) => string;
  startReplaced: (oldTime: string, newTime: string) => string;
  endRecorded: (startTime: string, endTime: string) => string;
  openRowBadge: string;
  endRoundingLabel: string;
  roundingFloor: string;
  roundingCeil: string;
  roundingFloorHint: string;
  roundingCeilHint: string;

  // Segment table & actions
  segmentsTitle: string;
  completedCount: (count: number) => string;
  noSegmentsYet: string;
  noSegmentsSubtext: string;
  colNumber: string;
  colStart: string;
  colEnd: string;
  colActions: string;
  preview: string;
  edit: string;
  delete: string;
  undo: string;
  clearAll: string;
  importFile: string;
  generate: string;
  saveChanges: string;
  nudgeMinus1: string;
  nudgePlus1: string;
  setFromCurrentTime: string;
  overlapWarningShort: string;
  overlapWarningBanner: (count: number) => string;
  rowDeleted: string;
  undoApplied: string;
  clearedAllRows: string;
  clearAllConfirmTitle: string;
  clearAllConfirmBody: (count: number) => string;
  moreActions: string;
  editRowTitle: (rowNum: number) => string;
  editStartLabel: string;
  editEndLabel: string;
  editInvalidTime: string;
  editBeyondDuration: (maxTime: string) => string;
  rowUpdated: string;

  // Export panel
  exportTitle: string;
  exportFilenameLabel: string;
  exportPreviewLabel: string;
  copy: string;
  copiedSuccess: string;
  copyFallbackHint: string;
  selectAllText: string;
  downloadTsv: string;
  downloadCsv: string;
  downloadXlsx: string;
  shareFile: string;
  excelSheetsNote: string;
  xlsxBuilding: string;
  exportError: string;
  downloadedSuccess: (filename: string) => string;
  sharedSuccess: string;

  // Generate pre-checks
  openRowConfirmTitle: string;
  openRowConfirmBody: string;
  generateWithoutOpenRow: string;
  overlapConfirmTitle: string;
  overlapConfirmBody: (count: number) => string;

  // Import modal
  importTitle: string;
  importDescription: string;
  importChooseFile: string;
  importReplaceConfirmTitle: string;
  importReplaceConfirmBody: (existingCount: number, incomingCount: number) => string;
  importReplaceAction: string;
  importErrorsTitle: (badCount: number, validCount: number) => string;
  importAllFailedTitle: string;
  importValidOnly: (validCount: number) => string;
  importSuccess: (count: number) => string;
  importRowLabel: (rowNumber: number) => string;
  importErrorReason: (reason: ImportErrorReason) => string;
  importReadError: string;

  // Resume / Replace / Reattach dialogs
  resumeTitle: string;
  resumeBody: (audioName: string, rowCount: number, savedTime: string) => string;
  resume: string;
  discard: string;
  discardConfirmTitle: string;
  discardConfirmBody: string;
  discardConfirmAction: string;
  replaceAudioTitle: string;
  replaceAudioBody: (currentAudio: string, rowCount: number) => string;
  exportFirst: string;
  replaceSession: string;
  reattachTitle: string;
  reattachBody: (audioName: string, sizeText: string, rowCount: number) => string;
  reattachButton: string;
  reattachMismatchWarning: (expectedName: string, expectedSize: string, actualName: string, actualSize: string) => string;
  reattachUseAnyway: string;
  reattachChooseAnother: string;

  // Help modal
  helpTitle: string;
  helpModesTitle: string;
  helpPreciseDesc: string;
  helpQuickDesc: string;
  helpShortcutsTitle: string;
  shortcutSpace: string;
  shortcutS: string;
  shortcutE: string;
  shortcutArrows: string;
  shortcutShiftArrows: string;
  shortcutUndo: string;
  helpTipsTitle: string;
  helpTip1: string;
  helpTip2: string;
  helpTip3: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    appName: 'Audio Time Marker',
    languageLabel: 'Language',
    langShortEn: 'EN',
    switchToEnglish: 'English',
    switchToMyanmar: 'မြန်မာ',
    defaultAudioName: 'Audio',
    help: 'Help',
    installApp: 'Install app',
    installIOSButton: 'Install app',
    installIOSTitle: 'Install on iPhone or iPad',
    installIOSStep1: '1. Tap the Share button in Safari.',
    installIOSStep2: '2. Scroll down and tap Add to Home Screen.',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    continueAction: 'Continue',
    goBack: 'Go back',

    saved: 'Saved',
    saving: 'Saving...',
    notSaved: 'Not saved',
    offlineBanner: 'Offline mode — everything works on your device.',
    updateAvailable: 'Update available',
    updateNow: 'Update',
    updating: 'Saving and updating...',
    audioNotSavedWarning:
      'Could not save the audio file in browser storage (quota or private browsing). Your marked rows will still try to save, and you can continue working.',
    deleteSavedSession: 'Delete saved session',
    deleteSavedSessionConfirmTitle: 'Delete saved session?',
    deleteSavedSessionConfirmBody:
      'This removes the saved audio and marked rows from this browser. Your current exported files are not affected.',
    savedSessionDeleted: 'Saved session deleted.',

    emptyTitle: 'Mark audio segments cleanly and offline',
    emptySubtitle:
      'Open a local audio file, tap Start and End while listening, and export exact M:SS timestamps for your educational app.',
    step1Title: '1. Choose audio',
    step1Desc: 'Open an MP3, M4A, WAV, AAC, or OGG file directly from your device. Audio never leaves your browser.',
    step2Title: '2. Mark Start and End',
    step2Desc: 'Listen in Precise or Quick Tap mode, preview each segment, and fine-tune times to the second.',
    step3Title: '3. Generate and export',
    step3Desc: 'Copy TSV or download exact TSV, CSV, or text-formatted XLSX files ready for your educational app.',
    chooseAudioFile: 'Choose audio file',
    changeAudioFile: 'Open another audio',
    supportedFormatsHint: 'MP3, M4A, WAV, AAC, OGG · Up to 30 min recommended · Stays on your device',
    openLastSession: 'Open last session',
    privacyNote: 'Your audio stays on this device and is never uploaded.',

    playerTitle: 'Audio Player',
    play: 'Play',
    pause: 'Pause',
    stop: 'Stop',
    skipBack5: '-5s',
    skipBack2: '-2s',
    skipForward2: '+2s',
    skipForward5: '+5s',
    speedLabel: 'Speed',
    seekBarLabel: 'Audio seek bar',
    currentTimeLabel: 'Current time',
    durationLabel: 'Duration',
    longAudioWarning:
      'This audio is longer than 30 minutes. You can still mark it — minutes will stay in M:SS format without rolling into hours.',
    audioLoadError:
      'This browser could not play the selected audio file. Please try another format such as MP3, WAV, or M4A.',
    audioDurationError:
      'Could not read a valid finite duration for this audio file. Please choose a different file.',
    audioPlayError: 'Playback could not start. Tap Play again to allow audio playback.',
    previewingNotice: 'Previewing segment',
    stopPreview: 'Stop preview',

    captureTitle: 'Mark Segment',
    modeLabel: 'Marking mode',
    precise: 'Precise',
    quickTap: 'Quick Tap',
    preciseHint: 'Pause first, then press Start or End. Pressing while playing pauses the audio.',
    quickTapHint: 'Records the current time immediately without pausing or resuming playback.',
    autoResume: 'Auto-resume after marking',
    start: 'Start',
    end: 'End',
    startButtonHint: 'Shortcut: S',
    endButtonHint: 'Shortcut: E',
    pausedPressAgain: 'Paused. Press again to mark.',
    markStartFirst: 'Mark a Start first.',
    endAfterStartError: 'End must be at least 1 second after Start.',
    startRecorded: (time) => `Start marked at ${time}.`,
    startReplaced: (oldTime, newTime) => `Open Start updated from ${oldTime} to ${newTime}.`,
    endRecorded: (startTime, endTime) => `Segment saved: ${startTime} – ${endTime}.`,
    openRowBadge: 'Open segment',
    endRoundingLabel: 'End time rounding',
    roundingFloor: 'Match player (round down)',
    roundingCeil: 'Keep full speech (round up)',
    roundingFloorHint: 'Uses whole seconds shown by the player.',
    roundingCeilHint: 'Rounds End up to the next second so trailing syllables are not cut off.',

    segmentsTitle: 'Marked Segments',
    completedCount: (count) =>
      count === 1 ? '1 completed segment' : `${count} completed segments`,
    noSegmentsYet: 'No segments marked yet',
    noSegmentsSubtext: 'Press Start to mark the beginning of a segment, then press End.',
    colNumber: '#',
    colStart: 'Start',
    colEnd: 'End',
    colActions: 'Actions',
    preview: 'Preview',
    edit: 'Edit',
    delete: 'Delete',
    undo: 'Undo',
    clearAll: 'Clear all',
    importFile: 'Import file',
    generate: 'Generate',
    saveChanges: 'Save',
    nudgeMinus1: '-1s',
    nudgePlus1: '+1s',
    setFromCurrentTime: 'Set from current time',
    overlapWarningShort: 'Overlap',
    overlapWarningBanner: (count) =>
      count === 1
        ? '1 row starts earlier than the previous row ends. Review if unintended.'
        : `${count} rows start earlier than the previous row ends. Review if unintended.`,
    rowDeleted: 'Segment deleted.',
    undoApplied: 'Last change undone.',
    clearedAllRows: 'All segments cleared.',
    clearAllConfirmTitle: 'Clear all segments?',
    clearAllConfirmBody: (count) =>
      `Remove all ${count} marked rows? You can still undo this right after clearing.`,
    moreActions: 'Row actions',
    editRowTitle: (rowNum) => `Edit segment #${rowNum}`,
    editStartLabel: 'Start (M:SS)',
    editEndLabel: 'End (M:SS)',
    editInvalidTime: 'Enter time as M:SS (for example 0:05 or 12:30) with seconds 00–59.',
    editBeyondDuration: (maxTime) => `Time must be within the audio length (0:00 – ${maxTime}).`,
    rowUpdated: 'Segment updated.',

    exportTitle: 'Export Output',
    exportFilenameLabel: 'File name',
    exportPreviewLabel: 'Tab-separated preview (read-only)',
    copy: 'Copy',
    copiedSuccess: 'Copied TSV to clipboard.',
    copyFallbackHint:
      'Clipboard access was blocked. Select all text in the box below and copy manually.',
    selectAllText: 'Select all text',
    downloadTsv: 'Download .tsv',
    downloadCsv: 'Download .csv',
    downloadXlsx: 'Download .xlsx',
    shareFile: 'Share file',
    excelSheetsNote:
      'For Excel, use XLSX. Excel or Google Sheets may convert times in CSV or pasted text. In Google Sheets, set both columns to Plain text before pasting.',
    xlsxBuilding: 'Preparing XLSX...',
    exportError: 'Could not prepare the export file. Please try again.',
    downloadedSuccess: (filename) => `Started download: ${filename}`,
    sharedSuccess: 'Shared file.',

    openRowConfirmTitle: 'Unfinished segment',
    openRowConfirmBody:
      'One segment has a Start time without an End time. Do you want to go back and finish it, or generate without the unfinished row?',
    generateWithoutOpenRow: 'Generate without the unfinished row',
    overlapConfirmTitle: 'Overlapping segments detected',
    overlapConfirmBody: (count) =>
      `${count} segment(s) start earlier than the previous segment ends. You can still continue to generate.`,

    importTitle: 'Import Segments',
    importDescription:
      'Import a .tsv, .csv, or .xlsx file with Start and End headers to continue or fix earlier work.',
    importChooseFile: 'Choose .tsv, .csv, or .xlsx file',
    importReplaceConfirmTitle: 'Replace existing segments?',
    importReplaceConfirmBody: (existingCount, incomingCount) =>
      `You currently have ${existingCount} marked row(s). Importing will replace them with ${incomingCount} imported row(s). Undo will remain available.`,
    importReplaceAction: 'Replace rows',
    importErrorsTitle: (badCount, validCount) =>
      `Found ${badCount} invalid row(s) and ${validCount} valid row(s).`,
    importAllFailedTitle: 'No valid rows could be imported.',
    importValidOnly: (validCount) => `Import ${validCount} valid row(s)`,
    importSuccess: (count) => `Imported ${count} segment(s).`,
    importRowLabel: (rowNumber) => `Row ${rowNumber}`,
    importErrorReason: (reason) => {
      switch (reason) {
        case 'empty_file':
          return 'The selected file is empty.';
        case 'missing_headers':
          return 'Missing required "Start" and "End" column headers.';
        case 'missing_value':
          return 'Missing Start or End value.';
        case 'xlsx_non_text':
          return 'Cell is formatted as a number or date in Excel, not Plain Text. Export or format cells as Text (M:SS).';
        case 'has_hours':
          return 'Time includes hours (such as 0:14:00). Only M:SS is accepted.';
        case 'has_ampm':
          return 'Time includes AM/PM. Only M:SS is accepted.';
        case 'invalid_format':
          return 'Invalid time format. Use M:SS or MM:SS (for example 3:24).';
        case 'invalid_seconds':
          return 'Seconds must be between 00 and 59.';
        case 'end_not_after_start':
          return 'End time must be after Start time.';
        case 'beyond_duration':
          return 'Time exceeds the audio duration (beyond 1 second tolerance).';
      }
    },
    importReadError: 'Could not read the selected file. Please check the file format and try again.',

    resumeTitle: 'Unexported work found',
    resumeBody: (audioName, rowCount, savedTime) =>
      `You have an unexported session for "${audioName}" (${rowCount} row(s), last saved ${savedTime}).`,
    resume: 'Resume',
    discard: 'Discard',
    discardConfirmTitle: 'Discard saved work?',
    discardConfirmBody:
      'Are you sure you want to permanently discard the saved audio and marked segments?',
    discardConfirmAction: 'Yes, discard',
    replaceAudioTitle: 'Unexported changes in current session',
    replaceAudioBody: (currentAudio, rowCount) =>
      `You have unexported work for "${currentAudio}" (${rowCount} row(s)). What would you like to do?`,
    exportFirst: 'Export first',
    replaceSession: 'Replace',
    reattachTitle: 'Re-select audio file',
    reattachBody: (audioName, sizeText, rowCount) =>
      `Your ${rowCount} marked row(s) were restored, but the audio file "${audioName}" (${sizeText}) could not be kept in storage. Please select the same audio file to continue.`,
    reattachButton: 'Select audio file',
    reattachMismatchWarning: (expectedName, expectedSize, actualName, actualSize) =>
      `Selected file "${actualName}" (${actualSize}) does not match expected "${expectedName}" (${expectedSize}).`,
    reattachUseAnyway: 'Use this file anyway',
    reattachChooseAnother: 'Choose another file',

    helpTitle: 'How to use Audio Time Marker',
    helpModesTitle: 'Marking Modes',
    helpPreciseDesc:
      'Precise (default): Pause where you want, then press Start or End. If audio is playing, pressing Start or End pauses it first so you never mark by mistake. With Auto-resume on, playback continues after each mark.',
    helpQuickDesc:
      'Quick Tap: Records the exact current time immediately on a single tap without changing play or pause state.',
    helpShortcutsTitle: 'Keyboard Shortcuts',
    shortcutSpace: 'Space — Play / Pause',
    shortcutS: 'S — Mark Start (works on Myanmar keyboard too)',
    shortcutE: 'E — Mark End (works on Myanmar keyboard too)',
    shortcutArrows: 'Left / Right Arrow — Skip -2s / +2s',
    shortcutShiftArrows: 'Shift + Left / Right Arrow — Skip -5s / +5s',
    shortcutUndo: 'Ctrl + Z / Cmd + Z — Undo',
    helpTipsTitle: 'Export Tips',
    helpTip1: 'Timestamps always export as M:SS (e.g. 0:05, 12:30, 30:00) with English headers Start and End.',
    helpTip2: 'Use XLSX for Microsoft Excel so times stay as text and are never converted to dates.',
    helpTip3: 'Your work is automatically saved on this device and works fully offline after loading once.',
  },

  my: {
    appName: 'Audio Time Marker',
    languageLabel: 'ဘာသာစကား',
    langShortEn: 'EN',
    switchToEnglish: 'English',
    switchToMyanmar: 'မြန်မာ',
    defaultAudioName: 'အသံဖိုင်',
    help: 'အကူအညီ',
    installApp: 'App ထည့်သွင်းရန်',
    installIOSButton: 'App ထည့်သွင်းရန်',
    installIOSTitle: 'iPhone သို့မဟုတ် iPad တွင် ထည့်သွင်းရန်',
    installIOSStep1: '၁။ Safari အောက်ခြေရှိ Share ခလုတ်ကို နှိပ်ပါ။',
    installIOSStep2: '၂။ အောက်သို့ ဆွဲချပြီး Add to Home Screen ကို နှိပ်ပါ။',
    close: 'ပိတ်ရန်',
    cancel: 'မလုပ်တော့ပါ',
    confirm: 'အတည်ပြုရန်',
    continueAction: 'ဆက်လုပ်ရန်',
    goBack: 'နောက်ပြန်သွားရန်',

    saved: 'သိမ်းဆည်းပြီး',
    saving: 'သိမ်းနေသည်...',
    notSaved: 'မသိမ်းရသေးပါ',
    offlineBanner: 'အင်တာနက်မရှိဘဲ အသုံးပြုနေပါသည် — စက်တွင်း၌သာ အလုပ်လုပ်ပါသည်။',
    updateAvailable: 'ဗားရှင်းအသစ် ရရှိနိုင်ပါပြီ',
    updateNow: 'အသစ်တင်ရန်',
    updating: 'သိမ်းဆည်းပြီး အသစ်တင်နေသည်...',
    audioNotSavedWarning:
      'ဘရောက်ဇာ သိုလှောင်မှုတွင် အသံဖိုင်ကို မသိမ်းနိုင်ပါ (နေရာမလောက်ခြင်း သို့မဟုတ် Private Mode ကြောင့် ဖြစ်နိုင်သည်)။ မှတ်ထားသော အချိန်များကို သိမ်းရန် ကြိုးစားမည်ဖြစ်ပြီး ဆက်လက်အသုံးပြုနိုင်ပါသည်။',
    deleteSavedSession: 'သိမ်းထားသော လက်စကို ဖျက်ရန်',
    deleteSavedSessionConfirmTitle: 'သိမ်းထားသော လက်စကို ဖျက်မလား?',
    deleteSavedSessionConfirmBody:
      'ဤဘရောက်ဇာတွင် သိမ်းထားသော အသံဖိုင်နှင့် မှတ်ထားသော အချိန်များကို ဖျက်ပါမည်။ ထုတ်ပြီးသား ဖိုင်များကို မထိခိုက်ပါ။',
    savedSessionDeleted: 'သိမ်းထားသော လက်စကို ဖျက်ပြီးပါပြီ။',

    emptyTitle: 'အသံအပိုင်းအခြား အချိန်များကို အလွယ်တကူ မှတ်သားပါ',
    emptySubtitle:
      'စက်တွင်းရှိ အသံဖိုင်ကို ဖွင့်ပြီး နားထောင်ရင်း အစနှင့် အဆုံးအချိန်များကို မှတ်သားကာ ပညာရေး App အတွက် တိကျသော ဖိုင်ထုတ်နိုင်ပါသည်။',
    step1Title: '၁။ အသံဖိုင် ရွေးပါ',
    step1Desc: 'MP3, M4A, WAV, AAC သို့မဟုတ် OGG ဖိုင်ကို စက်တွင်းမှ ဖွင့်ပါ။ အသံဖိုင်ကို မည်သည့်ဆာဗာသို့မျှ မပို့ပါ။',
    step2Title: '၂။ အစနှင့် အဆုံး မှတ်ပါ',
    step2Desc: 'တိကျစွာ မှတ်ရန် သို့မဟုတ် အမြန် မှတ်ရန် စနစ်ဖြင့် မှတ်သားပြီး စမ်းနားထောင်၍ ပြင်ဆင်နိုင်ပါသည်။',
    step3Title: '၃။ ရလဒ် ထုတ်ယူပါ',
    step3Desc: 'TSV ကို ကူးယူခြင်း သို့မဟုတ် TSV, CSV, XLSX ဖိုင်အဖြစ် ဒေါင်းလုဒ်ဆွဲခြင်း ပြုလုပ်နိုင်ပါသည်။',
    chooseAudioFile: 'အသံဖိုင် ရွေးရန်',
    changeAudioFile: 'အခြား အသံဖိုင် ရွေးရန်',
    supportedFormatsHint: 'MP3, M4A, WAV, AAC, OGG · မိနစ် ၃၀ အထိ အသင့်တော်ဆုံး · စက်တွင်း၌သာ အလုပ်လုပ်သည်',
    openLastSession: 'နောက်ဆုံး လုပ်ထားသည်ကို ဖွင့်ရန်',
    privacyNote: 'အသံဖိုင်သည် သင့်စက်တွင်း၌သာ ရှိနေမည်ဖြစ်ပြီး အင်တာနက်သို့ မပို့ပါ။',

    playerTitle: 'အသံဖွင့်စက်',
    play: 'ဖွင့်ရန်',
    pause: 'ခဏရပ်ရန်',
    stop: 'ရပ်ရန်',
    skipBack5: '-5s',
    skipBack2: '-2s',
    skipForward2: '+2s',
    skipForward5: '+5s',
    speedLabel: 'အမြန်နှုန်း',
    seekBarLabel: 'အသံအချိန် ရွှေ့ရန် ဘား',
    currentTimeLabel: 'လက်ရှိအချိန်',
    durationLabel: 'စုစုပေါင်းအချိန်',
    longAudioWarning:
      'ဤအသံဖိုင်သည် မိနစ် ၃၀ ထက် ကျော်လွန်နေပါသည်။ ဆက်လက်မှတ်သားနိုင်ပြီး အချိန်ကို နာရီသို့ မပြောင်းဘဲ M:SS ပုံစံဖြင့်သာ ပြသပါမည်။',
    audioLoadError:
      'ဤဘရောက်ဇာသည် ရွေးချယ်ထားသော အသံဖိုင်ကို မဖွင့်နိုင်ပါ။ MP3, WAV သို့မဟုတ် M4A ဖိုင်ဖြင့် စမ်းကြည့်ပါ။',
    audioDurationError:
      'ဤအသံဖိုင်၏ စုစုပေါင်းအချိန်ကို ဖတ်၍မရပါ။ အခြားအသံဖိုင်တစ်ခုကို ရွေးချယ်ပါ။',
    audioPlayError: 'အသံဖွင့်၍ မရသေးပါ။ ဖွင့်ရန် ခလုတ်ကို ထပ်နှိပ်ပါ။',
    previewingNotice: 'အပိုင်းကို စမ်းနားထောင်နေသည်',
    stopPreview: 'စမ်းနားထောင်မှု ရပ်ရန်',

    captureTitle: 'အချိန် မှတ်သားရန်',
    modeLabel: 'မှတ်သားပုံ စနစ်',
    precise: 'တိကျစွာ မှတ်ရန်',
    quickTap: 'အမြန် မှတ်ရန်',
    preciseHint: 'အသံကို အရင်ခဏရပ်ပြီးမှ အစ သို့မဟုတ် အဆုံး မှတ်ပါ။ ဖွင့်နေစဉ်နှိပ်ပါက အသံကိုသာ ရပ်ပေးပါမည်။',
    quickTapHint: 'အသံဖွင့်နေသည်ဖြစ်စေ၊ ရပ်ထားသည်ဖြစ်စေ နှိပ်လိုက်သည်နှင့် လက်ရှိအချိန်ကို ချက်ချင်း မှတ်ပါမည်။',
    autoResume: 'မှတ်ပြီးလျှင် အလိုအလျောက် ဆက်ဖွင့်ရန်',
    start: 'အစ မှတ်ရန်',
    end: 'အဆုံး မှတ်ရန်',
    startButtonHint: 'ကီးဘုတ်: S',
    endButtonHint: 'ကီးဘုတ်: E',
    pausedPressAgain: 'အသံကို ရပ်ထားပါပြီ။ မှတ်ရန် ထပ်နှိပ်ပါ။',
    markStartFirst: 'အရင်ဆုံး အစကို မှတ်ပါ။',
    endAfterStartError: 'အဆုံးအချိန်သည် အစအချိန်ထက် အနည်းဆုံး ၁ စက္ကန့် နောက်ကျရပါမည်။',
    startRecorded: (time) => `အစအချိန် ${time} ကို မှတ်ပြီးပါပြီ။`,
    startReplaced: (oldTime, newTime) => `ဖွင့်ထားသော အစအချိန်ကို ${oldTime} မှ ${newTime} သို့ ပြောင်းပြီးပါပြီ။`,
    endRecorded: (startTime, endTime) => `အပိုင်း မှတ်ပြီးပါပြီ: ${startTime} – ${endTime}`,
    openRowBadge: 'အဆုံးမမှတ်ရသေး',
    endRoundingLabel: 'အဆုံးအချိန် စက္ကန့်ညှိပုံ',
    roundingFloor: 'အသံဖွင့်စက်အတိုင်း (အောက်သို့ယူရန်)',
    roundingCeil: 'စကားသံအပြည့် ယူရန် (အပေါ်သို့ယူရန်)',
    roundingFloorHint: 'အသံဖွင့်စက်တွင် ပြသည့် စက္ကန့်အတိုင်း ယူပါမည်။',
    roundingCeilHint: 'နောက်ဆုံးအသံ မပြတ်စေရန် နောက်တစ်စက္ကန့်သို့ တင်၍ ယူပါမည်။',

    segmentsTitle: 'မှတ်သားထားသော အချိန်များ',
    completedCount: (count) => `ပြီးစီးသော အပိုင်း ${count} ခု`,
    noSegmentsYet: 'မှတ်သားထားသော အချိန် မရှိသေးပါ',
    noSegmentsSubtext: 'အစ မှတ်ရန် ခလုတ်ကို နှိပ်ပြီးနောက် အဆုံး မှတ်ရန် ခလုတ်ကို နှိပ်ပါ။',
    colNumber: '#',
    colStart: 'အစ',
    colEnd: 'အဆုံး',
    colActions: 'လုပ်ဆောင်ချက်',
    preview: 'စမ်းနားထောင်ရန်',
    edit: 'ပြင်ရန်',
    delete: 'ဖျက်ရန်',
    undo: 'နောက်ပြန်ပြင်ရန်',
    clearAll: 'အားလုံး ဖျက်ရန်',
    importFile: 'ဖိုင် ပြန်သွင်းရန်',
    generate: 'ရလဒ် ထုတ်ရန်',
    saveChanges: 'သိမ်းရန်',
    nudgeMinus1: '-1s',
    nudgePlus1: '+1s',
    setFromCurrentTime: 'လက်ရှိအချိန်ကို ထည့်ရန်',
    overlapWarningShort: 'အချိန်ထပ်နေ',
    overlapWarningBanner: (count) =>
      `အပိုင်း ${count} ခုသည် ရှေ့အပိုင်း၏ အဆုံးအချိန်ထက် စော၍ စတင်နေပါသည်။ လိုအပ်ပါက စစ်ဆေးပါ။`,
    rowDeleted: 'အပိုင်းကို ဖျက်ပြီးပါပြီ။',
    undoApplied: 'နောက်ဆုံးပြင်ဆင်မှုကို ပြန်ပြောင်းပြီးပါပြီ။',
    clearedAllRows: 'မှတ်ထားသည်များ အားလုံး ဖျက်ပြီးပါပြီ။',
    clearAllConfirmTitle: 'မှတ်ထားသည်များ အားလုံး ဖျက်မလား?',
    clearAllConfirmBody: (count) =>
      `မှတ်ထားသော အပိုင်း ${count} ခုလုံးကို ဖျက်ပါမည်။ ဖျက်ပြီးချက်ချင်း နောက်ပြန်ပြင်ရန် နှိပ်၍ ပြန်ယူနိုင်ပါသည်။`,
    moreActions: 'လုပ်ဆောင်ချက်များ',
    editRowTitle: (rowNum) => `အပိုင်း #${rowNum} ကို ပြင်ရန်`,
    editStartLabel: 'အစ (M:SS)',
    editEndLabel: 'အဆုံး (M:SS)',
    editInvalidTime: 'အချိန်ကို M:SS ပုံစံဖြင့် ထည့်ပါ (ဥပမာ 0:05 သို့မဟုတ် 12:30)။ စက္ကန့်သည် 00–59 ဖြစ်ရမည်။',
    editBeyondDuration: (maxTime) => `အချိန်သည် အသံဖိုင်အရှည် (0:00 – ${maxTime}) အတွင်း ဖြစ်ရပါမည်။`,
    rowUpdated: 'အပိုင်းကို ပြင်ဆင်ပြီးပါပြီ။',

    exportTitle: 'ရလဒ် ထုတ်ယူရန်',
    exportFilenameLabel: 'ဖိုင်အမည်',
    exportPreviewLabel: 'Tab ခြားထားသော စာသား အစမ်းကြည့်ရန်',
    copy: 'ကူးယူရန်',
    copiedSuccess: 'TSV စာသားကို ကူးယူပြီးပါပြီ။',
    copyFallbackHint:
      'အလိုအလျောက် ကူးယူ၍ မရပါ။ အောက်ပါအကွက်ထဲမှ စာသားအားလုံးကို ရွေးပြီး ကိုယ်တိုင်ကူးယူပါ။',
    selectAllText: 'စာသားအားလုံး ရွေးရန်',
    downloadTsv: '.tsv ဒေါင်းလုဒ်ဆွဲရန်',
    downloadCsv: '.csv ဒေါင်းလုဒ်ဆွဲရန်',
    downloadXlsx: '.xlsx ဒေါင်းလုဒ်ဆွဲရန်',
    shareFile: 'ဖိုင် မျှဝေရန်',
    excelSheetsNote:
      'Excel အတွက် XLSX ကို အသုံးပြုပါ။ CSV သို့မဟုတ် ကူးထည့်သောစာသားများကို Excel နှင့် Google Sheets က အချိန်/ရက်စွဲအဖြစ် ပြောင်းသွားနိုင်ပါသည်။ Google Sheets တွင် ကူးမထည့်မီ ကော်လံနှစ်ခုလုံးကို Plain text ပြောင်းထားပါ။',
    xlsxBuilding: 'XLSX ဖိုင် ပြင်ဆင်နေသည်...',
    exportError: 'ဖိုင်ထုတ်ရာတွင် အမှားဖြစ်ပွားပါသည်။ ထပ်မံကြိုးစားပါ။',
    downloadedSuccess: (filename) => `ဒေါင်းလုဒ် စတင်ပြီးပါပြီ: ${filename}`,
    sharedSuccess: 'ဖိုင်ကို မျှဝေပြီးပါပြီ။',

    openRowConfirmTitle: 'အဆုံးမမှတ်ရသေးသော အပိုင်းရှိနေသည်',
    openRowConfirmBody:
      'အစအချိန် မှတ်ထားပြီး အဆုံးအချိန် မမှတ်ရသေးသော အပိုင်းတစ်ခု ရှိနေပါသည်။ နောက်ပြန်သွား၍ ပြီးအောင်မှတ်မလား သို့မဟုတ် ထိုအပိုင်းမပါဘဲ ရလဒ်ထုတ်မလား?',
    generateWithoutOpenRow: 'မပြီးသေးသော အပိုင်းမပါဘဲ ထုတ်ရန်',
    overlapConfirmTitle: 'အချိန်ထပ်နေသော အပိုင်းများ ရှိနေသည်',
    overlapConfirmBody: (count) =>
      `အပိုင်း ${count} ခုသည် ရှေ့အပိုင်း၏ အဆုံးအချိန်ထက် စော၍ စတင်နေပါသည်။ ဆက်လက်၍ ရလဒ်ထုတ်နိုင်ပါသည်။`,

    importTitle: 'ဖိုင် ပြန်သွင်းရန်',
    importDescription:
      'အရင်လုပ်ထားသည်ကို ဆက်လုပ်ရန် သို့မဟုတ် ပြင်ဆင်ရန် Start နှင့် End ခေါင်းစဉ်ပါသော .tsv, .csv သို့မဟုတ် .xlsx ဖိုင်ကို ရွေးပါ။',
    importChooseFile: '.tsv, .csv သို့မဟုတ် .xlsx ဖိုင် ရွေးရန်',
    importReplaceConfirmTitle: 'လက်ရှိ မှတ်ထားသည်များကို အစားထိုးမလား?',
    importReplaceConfirmBody: (existingCount, incomingCount) =>
      `လက်ရှိတွင် အပိုင်း ${existingCount} ခု ရှိနေပါသည်။ ဖိုင်အသစ်မှ အပိုင်း ${incomingCount} ခုဖြင့် အစားထိုးပါမည်။ နောက်ပြန်ပြင်ရန်ဖြင့် ပြန်ယူနိုင်ပါသည်။`,
    importReplaceAction: 'အစားထိုးရန်',
    importErrorsTitle: (badCount, validCount) =>
      `အမှားပါသော အတန်း ${badCount} ခု နှင့် မှန်ကန်သော အတန်း ${validCount} ခု တွေ့ရှိပါသည်။`,
    importAllFailedTitle: 'သွင်းယူနိုင်သော မှန်ကန်သည့် အတန်း မရှိပါ။',
    importValidOnly: (validCount) => `မှန်ကန်သော အတန်း ${validCount} ခုကိုသာ သွင်းရန်`,
    importSuccess: (count) => `အပိုင်း ${count} ခုကို ပြန်သွင်းပြီးပါပြီ။`,
    importRowLabel: (rowNumber) => `အတန်း ${rowNumber}`,
    importErrorReason: (reason) => {
      switch (reason) {
        case 'empty_file':
          return 'ရွေးထားသော ဖိုင်ထဲတွင် အချက်အလက် မရှိပါ။';
        case 'missing_headers':
          return '"Start" နှင့် "End" ခေါင်းစဉ်များ မပါဝင်ပါ။';
        case 'missing_value':
          return 'အစ သို့မဟုတ် အဆုံး အချိန် မပါဝင်ပါ။';
        case 'xlsx_non_text':
          return 'Excel အကွက်သည် စာသား (Plain Text) မဟုတ်ဘဲ နံပါတ် သို့မဟုတ် ရက်စွဲဖြစ်နေပါသည်။';
        case 'has_hours':
          return 'နာရီပါဝင်နေပါသည် (ဥပမာ 0:14:00)။ M:SS ပုံစံကိုသာ လက်ခံပါသည်။';
        case 'has_ampm':
          return 'AM/PM ပါဝင်နေပါသည်။ M:SS ပုံစံကိုသာ လက်ခံပါသည်။';
        case 'invalid_format':
          return 'အချိန်ပုံစံ မမှန်ပါ။ M:SS သို့မဟုတ် MM:SS (ဥပမာ 3:24) ဖြစ်ရပါမည်။';
        case 'invalid_seconds':
          return 'စက္ကန့်သည် 00 မှ 59 အတွင်း ဖြစ်ရပါမည်။';
        case 'end_not_after_start':
          return 'အဆုံးအချိန်သည် အစအချိန်ထက် နောက်ကျရပါမည်။';
        case 'beyond_duration':
          return 'အချိန်သည် အသံဖိုင်အရှည်ထက် ကျော်လွန်နေပါသည် (၁ စက္ကန့်ထက်ပို၍ ကျော်လွန်နေသည်)။';
      }
    },
    importReadError: 'ရွေးထားသော ဖိုင်ကို ဖတ်၍မရပါ။ ဖိုင်ပုံစံကို စစ်ဆေးပြီး ထပ်ကြိုးစားပါ။',

    resumeTitle: 'မထုတ်ရသေးသော လက်စ တွေ့ရှိပါသည်',
    resumeBody: (audioName, rowCount, savedTime) =>
      `"${audioName}" အတွက် မထုတ်ရသေးသော လက်စ (${rowCount} ခု၊ နောက်ဆုံးသိမ်းချိန် ${savedTime}) ရှိနေပါသည်။`,
    resume: 'လက်စ ဆက်လုပ်ရန်',
    discard: 'ဖျက်ပြီး အသစ်စရန်',
    discardConfirmTitle: 'သိမ်းထားသော လက်စကို ဖျက်မလား?',
    discardConfirmBody:
      'သိမ်းထားသော အသံဖိုင်နှင့် မှတ်ထားသော အချိန်များကို အပြီးဖျက်ရန် သေချာပါသလား?',
    discardConfirmAction: 'ဟုတ်ကဲ့၊ ဖျက်ပါမည်',
    replaceAudioTitle: 'မထုတ်ရသေးသော အချိန်များ ရှိနေပါသည်',
    replaceAudioBody: (currentAudio, rowCount) =>
      `"${currentAudio}" အတွက် မထုတ်ရသေးသော အပိုင်း ${rowCount} ခု ရှိနေပါသည်။ မည်သို့လုပ်ဆောင်မလဲ?`,
    exportFirst: 'အရင် ရလဒ်ထုတ်ရန်',
    replaceSession: 'အသစ်ဖြင့် အစားထိုးရန်',
    reattachTitle: 'အသံဖိုင်ကို ပြန်ရွေးပေးပါ',
    reattachBody: (audioName, sizeText, rowCount) =>
      `မှတ်ထားသော အပိုင်း ${rowCount} ခုကို ပြန်ရရှိသော်လည်း အသံဖိုင် "${audioName}" (${sizeText}) ကို သိုလှောင်မှုတွင် မတွေ့ပါ။ ဆက်လုပ်ရန် ထိုအသံဖိုင်ကို ပြန်ရွေးပေးပါ။`,
    reattachButton: 'အသံဖိုင် ရွေးရန်',
    reattachMismatchWarning: (expectedName, expectedSize, actualName, actualSize) =>
      `ရွေးထားသောဖိုင် "${actualName}" (${actualSize}) သည် မူလဖိုင် "${expectedName}" (${expectedSize}) နှင့် မတူညီပါ။`,
    reattachUseAnyway: 'ဤဖိုင်ဖြင့် ဆက်သုံးရန်',
    reattachChooseAnother: 'အခြားဖိုင် ရွေးရန်',

    helpTitle: 'အသုံးပြုနည်း လမ်းညွှန်',
    helpModesTitle: 'မှတ်သားပုံ စနစ် ၂ မျိုး',
    helpPreciseDesc:
      'တိကျစွာ မှတ်ရန် (မူလစနစ်): လိုချင်သောနေရာတွင် အသံကို ရပ်ပြီးမှ အစ သို့မဟုတ် အဆုံး မှတ်ပါ။ အသံဖွင့်နေစဉ် နှိပ်မိပါက မမှတ်သေးဘဲ အသံကိုသာ ခဏရပ်ပေးပါမည်။ အလိုအလျောက် ဆက်ဖွင့်ရန် ဖွင့်ထားပါက မှတ်ပြီးသည်နှင့် အသံပြန်ပွင့်ပါမည်။',
    helpQuickDesc:
      'အမြန် မှတ်ရန်: အသံဖွင့်နေသည်ဖြစ်စေ၊ ရပ်ထားသည်ဖြစ်စေ တစ်ချက်နှိပ်ရုံဖြင့် လက်ရှိအချိန်ကို ချက်ချင်း မှတ်သားပေးပါမည်။',
    helpShortcutsTitle: 'ကီးဘုတ် ဖြတ်လမ်းများ',
    shortcutSpace: 'Space — ဖွင့်ရန် / ခဏရပ်ရန်',
    shortcutS: 'S — အစ မှတ်ရန် (မြန်မာကီးဘုတ်ဖြင့်လည်း အလုပ်လုပ်သည်)',
    shortcutE: 'E — အဆုံး မှတ်ရန် (မြန်မာကီးဘုတ်ဖြင့်လည်း အလုပ်လုပ်သည်)',
    shortcutArrows: 'ဘယ် / ညာ မြှား — -2s / +2s ရွှေ့ရန်',
    shortcutShiftArrows: 'Shift + ဘယ် / ညာ မြှား — -5s / +5s ရွှေ့ရန်',
    shortcutUndo: 'Ctrl + Z / Cmd + Z — နောက်ပြန်ပြင်ရန်',
    helpTipsTitle: 'ဖိုင်ထုတ်ရာတွင် သိထားရန်',
    helpTip1: 'အချိန်များသည် အမြဲတမ်း M:SS (ဥပမာ 0:05, 12:30, 30:00) နှင့် အင်္ဂလိပ်ခေါင်းစဉ် Start, End ဖြင့်သာ ထွက်ပါမည်။',
    helpTip2: 'Microsoft Excel တွင် ဖွင့်ရန် XLSX ကို သုံးပါ။ စာသားအဖြစ်သာ ရှိနေပြီး ရက်စွဲမပြောင်းသွားပါ။',
    helpTip3: 'လုပ်လက်စများကို စက်တွင်း၌ အလိုအလျောက် သိမ်းဆည်းပေးပြီး တစ်ကြိမ်ဖွင့်ပြီးနောက် အင်တာနက်မရှိဘဲ သုံးနိုင်ပါသည်။',
  },
};

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatSavedTimestamp(timestamp: number, language: Language): string {
  try {
    return new Intl.DateTimeFormat(language === 'my' ? 'my-MM' : 'en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}
