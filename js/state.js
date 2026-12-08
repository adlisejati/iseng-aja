import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  MAX_PRIORITIES,
  DEFAULT_FOLDER_ID,
  MAX_FOLDERS,
  FOLDER_ICONS,
  FOLDER_COLORS,
  COVER_POSITIONS,
  BG_OVERLAY_MIN,
  BG_OVERLAY_MAX,
  BG_OVERLAY_DEFAULT,
  CATEGORIES,
  DEFAULT_CATEGORIES,
  LEGACY_CATEGORY_DEFAULTS,
  CATEGORY_COLORS,
  MAX_CATEGORIES,
  RECURRENCE_OPTIONS,
  MAX_QUICK_NOTES,
  MAX_NOTE_CHECKLIST_ITEMS,
  STATUSES,
  DAY_STATUSES,
  THEMES,
  DEFAULT_ACCENT_KEY,
  ACCENTS,
  SORT_MODES,
  DUE_FILTERS,
  STATUS_FILTERS,
  MAX_SUBTASKS,
  PROFILE_ROLES,
  PROFILE_LINK_KEYS,
  AVATAR_SIZE,
  AVATAR_QUALITY,
  AVATAR_DATA_URL_PATTERN,
  MAX_AVATAR_SOURCE_BYTES,
  MAX_AVATAR_STORED_CHARS,
  MAX_WORKSPACE_IMG_WIDTH,
  MAX_WORKSPACE_IMG_HEIGHT,
  WORKSPACE_IMG_QUALITY,
  MAX_WORKSPACE_IMG_SOURCE_BYTES,
  MAX_WORKSPACE_IMG_STORED_CHARS,
  MAX_BACKUP_BYTES,
  MAX_BACKUP_TASKS,
  DEFAULT_SIDEBAR_ACCENT_TINT,
  MAX_SCHEDULE_ITEMS,
} from './constants.js?v=8';
import {
  generateId,
  sanitizeLinkURL,
  getTodayYMD,
  isValidYMD,
  parseYMD,
  getNextRecurrenceDueDate,
  getRecurrenceLabel,
  formatShortDueDate,
  normalizeHexColor,
  normalizeFolderColor,
  normalizeCategoryColor,
  normalizeTimeHHMM,
  parseTimeToMinutes,
  getLocalDayOfWeek,
} from './utils.js?v=8';

// =========================================
// DOM Cache & UI Hook Registry
// =========================================
export const dom = {};

export function initDom() {
  const byId = (id) => document.getElementById(id);
  Object.assign(dom, {
    appShell: byId('app-shell'),
    sidebar: byId('sidebar'),
    sidebarBackdrop: byId('sidebar-backdrop'),
    sidebarCollapseBtn: byId('sidebar-collapse-btn'),
    sidebarToggleBtn: byId('sidebar-toggle-btn'),
    openSearchBtn: byId('open-search-btn'),
    sidebarPages: byId('sidebar-pages'),
    sidebarAddFolderBtn: byId('sidebar-add-folder-btn'),
    sidebarFoldersList: byId('sidebar-folders-list'),
    sidebarFolderAddSlot: byId('sidebar-folder-add-slot'),
    sidebarTasksLabel: byId('sidebar-tasks-label'),
    sidebarTasksCount: byId('sidebar-tasks-count'),
    sidebarScheduleCount: byId('sidebar-schedule-count'),
    sidebarArchiveCount: byId('sidebar-archive-count'),
    sidebarProgressText: byId('sidebar-progress-text'),
    sidebarProgressFill: byId('sidebar-progress-fill'),
    sidebarPriorityText: byId('sidebar-priority-text'),
    openShortcutsBtn: byId('open-shortcuts-btn'),
    sidebarAvatarImg: byId('sidebar-avatar-img'),
    sidebarAvatarInitial: byId('sidebar-avatar-initial'),
    sidebarUserName: byId('sidebar-user-name'),

    workspaceBgLayer: byId('workspace-bg-layer'),
    workspaceBgImage: byId('workspace-bg-image'),
    workspaceBgScrim: byId('workspace-bg-scrim'),
    breadcrumbFolderWrap: byId('breadcrumb-folder-wrap'),
    breadcrumbFolderDot: byId('breadcrumb-folder-dot'),
    breadcrumbFolder: byId('breadcrumb-folder'),
    breadcrumbCurrent: byId('breadcrumb-current'),
    saveStatus: byId('save-status'),
    focusOpenBtn: byId('focus-open-btn'),
    focusMiniPill: byId('focus-mini-pill'),
    focusMiniTime: byId('focus-mini-time'),
    focusMiniLabel: byId('focus-mini-label'),
    themeSwitcherBtn: byId('theme-switcher-btn'),
    themeSwitcherLabel: byId('theme-switcher-label'),
    toggleCoverBtn: byId('toggle-cover-btn'),
    toggleWidthBtn: byId('toggle-width-btn'),
    pageScroller: byId('page-scroller'),

    coverBanner: byId('cover-banner'),
    changeCoverBtn: byId('change-cover-btn'),

    pageTasks: byId('page-tasks'),
    pageNotes: byId('page-notes'),
    pageSchedule: byId('page-schedule'),
    pageArchive: byId('page-archive'),
    pageProfile: byId('page-profile'),

    todayScheduleWidget: byId('today-schedule-widget'),
    scheduleSummaryBar: byId('schedule-summary-bar'),
    scheduleSundayToggle: byId('schedule-sunday-toggle'),
    scheduleAddBtn: byId('schedule-add-btn'),
    scheduleEmptyState: byId('schedule-empty-state'),
    scheduleEmptyAddBtn: byId('schedule-empty-add-btn'),
    scheduleDesktopGrid: byId('schedule-desktop-grid'),
    scheduleMobileTabs: byId('schedule-mobile-tabs'),
    scheduleMobileList: byId('schedule-mobile-list'),

    pageIconTasks: byId('page-icon-tasks'),
    pageTitleTasks: byId('page-title-tasks'),
    tasksActiveFolderBar: byId('tasks-active-folder-bar'),
    pageIconNotes: byId('page-icon-notes'),
    pageTitleNotes: byId('page-title-notes'),
    notesActiveFolderBar: byId('notes-active-folder-bar'),

    propDateBtn: byId('prop-date-btn'),
    propDate: byId('prop-date'),
    propProgressTrack: byId('prop-progress-track'),
    propProgressFill: byId('prop-progress-fill'),
    propProgressLabel: byId('prop-progress-label'),
    propPriorityQuota: byId('prop-priority-quota'),
    dayStatusBtn: byId('day-status-btn'),
    dayStatusText: byId('day-status-text'),

    calloutQuota: byId('callout-quota'),
    priorityList: byId('priority-list'),
    priorityAddSlot: byId('priority-add-slot'),
    priorityFullNote: byId('priority-full-note'),

    statsPanel: byId('stats-panel'),
    statsPanelToggle: byId('stats-panel-toggle'),
    statsToggleIcon: byId('stats-toggle-icon'),
    statsToggleLabel: byId('stats-toggle-label'),
    dashScopeBadge: byId('dash-scope-badge'),
    statsCompactStrip: byId('stats-compact-strip'),
    dashCompactBarFill: byId('dash-compact-bar-fill'),
    dashCompactPct: byId('dash-compact-pct'),
    dashCompactActiveBtn: byId('dash-compact-active-btn'),
    dashCompactActive: byId('dash-compact-active'),
    dashCompactOverdueBtn: byId('dash-compact-overdue-btn'),
    dashCompactOverdue: byId('dash-compact-overdue'),
    dashCompactFocusBtn: byId('dash-compact-focus-btn'),
    dashCompactFocus: byId('dash-compact-focus'),
    statsPanelBody: byId('stats-panel-body'),
    dashHeroRingSvg: byId('dash-hero-ring-svg'),
    dashHeroRingFill: byId('dash-hero-ring-fill'),
    dashHeroPct: byId('dash-hero-pct'),
    dashHeroRatio: byId('dash-hero-ratio'),
    dashHeroGreeting: byId('dash-hero-greeting'),
    dashHeroContext: byId('dash-hero-context'),
    dashRhythmDetail: byId('dash-rhythm-detail'),
    dashRhythmBars: byId('dash-rhythm-bars'),
    dashStatActiveCard: byId('dash-stat-active-card'),
    dashStatIncomplete: byId('dash-stat-incomplete'),
    dashStatIncompleteSub: byId('dash-stat-incomplete-sub'),
    dashStatOverdueCard: byId('dash-stat-overdue-card'),
    dashStatOverdue: byId('dash-stat-overdue'),
    dashStatOverdueSub: byId('dash-stat-overdue-sub'),
    dashStatFocusCard: byId('dash-stat-focus-card'),
    dashStatFocusMins: byId('dash-stat-focus-mins'),
    dashStatFocusSessions: byId('dash-stat-focus-sessions'),
    dashStackedLegend: byId('dash-stacked-legend'),
    dashStackedBar: byId('dash-stacked-bar'),
    dashSegDone: byId('dash-seg-done'),
    dashSegProgress: byId('dash-seg-progress'),
    dashSegTodo: byId('dash-seg-todo'),
    dashSegDoneCount: byId('dash-seg-done-count'),
    dashSegProgressCount: byId('dash-seg-progress-count'),
    dashSegTodoCount: byId('dash-seg-todo-count'),
    dashCatHint: byId('dash-cat-hint'),
    dashCatSummary: byId('dash-cat-summary'),

    viewTabs: document.querySelectorAll('.view-tab'),
    filterCategoryBtn: byId('filter-category-btn'),
    filterCategoryLabel: byId('filter-category-label'),
    sortTasksBtn: byId('sort-tasks-btn'),
    sortTasksLabel: byId('sort-tasks-label'),
    archiveDoneBtn: byId('archive-done-btn'),
    dueFilterChips: byId('due-filter-chips'),
    dueCountAll: byId('due-count-all'),
    dueCountToday: byId('due-count-today'),
    dueCountOverdue: byId('due-count-overdue'),
    statusFilterIndicator: byId('status-filter-indicator'),
    statusFilterIndicatorText: byId('status-filter-indicator-text'),
    overdueIndicator: byId('overdue-indicator'),
    overdueIndicatorText: byId('overdue-indicator-text'),
    quickAddBar: byId('quick-add-bar'),
    quickAddInput: byId('quick-add-input'),
    quickAddSubmitBtn: byId('quick-add-submit-btn'),
    quickAddChips: byId('quick-add-chips'),
    quickPriorityChip: byId('quick-priority-chip'),
    quickCategoryGroup: byId('quick-category-group'),
    quickRecurrenceChip: byId('quick-recurrence-chip'),
    quickRecurrenceLabel: byId('quick-recurrence-label'),
    quickFolderChip: byId('quick-folder-chip'),
    quickFolderDot: byId('quick-folder-dot'),
    quickFolderLabel: byId('quick-folder-label'),
    dbSearchInput: byId('db-search-input'),
    dbSearchClear: byId('db-search-clear'),
    toolbarNewBtn: byId('toolbar-new-btn'),

    viewList: byId('view-list'),
    dbTaskList: byId('db-task-list'),
    listEmptyState: byId('list-empty-state'),
    listEmptyIcon: byId('list-empty-icon'),
    listEmptyTitle: byId('list-empty-title'),
    listEmptyDesc: byId('list-empty-desc'),
    listEmptyQuickAddBtn: byId('list-empty-quick-add-btn'),
    listResetFilterBtn: byId('list-reset-filter-btn'),
    listGhostSlot: byId('list-ghost-slot'),

    viewBoard: byId('view-board'),
    boardEmptyState: byId('board-empty-state'),
    boardEmptyTitle: byId('board-empty-title'),
    boardEmptyDesc: byId('board-empty-desc'),
    boardColTodo: byId('board-col-todo'),
    boardColInProgress: byId('board-col-in-progress'),
    boardColDone: byId('board-col-done'),
    boardCountTodo: byId('board-count-todo'),
    boardCountInProgress: byId('board-count-in-progress'),
    boardCountDone: byId('board-count-done'),

    viewCalendar: byId('view-calendar'),
    calendarEmptyState: byId('calendar-empty-state'),
    calendarEmptyText: byId('calendar-empty-text'),
    calMonthLabel: byId('cal-month-label'),
    calPrevBtn: byId('cal-prev-btn'),
    calTodayBtn: byId('cal-today-btn'),
    calNextBtn: byId('cal-next-btn'),
    calGrid: byId('cal-grid'),

    inlineNotesEditor: byId('inline-notes-editor'),
    inlineNotesFolderPill: byId('inline-notes-folder-pill'),
    inlineNotePinBtn: byId('inline-note-pin-btn'),
    inlineNoteConvertBtn: byId('inline-note-convert-btn'),
    inlineNoteChecklist: byId('inline-note-checklist'),
    inlineNoteCheckAddSlot: byId('inline-note-check-add-slot'),
    openFullNotesBtn: byId('open-full-notes-btn'),
    notesAddBtn: byId('notes-add-btn'),
    notesCardsList: byId('notes-cards-list'),
    notesUpdatedAt: byId('notes-updated-at'),
    notesWordCount: byId('notes-word-count'),

    archiveSummary: byId('archive-summary'),
    clearArchiveBtn: byId('clear-archive-btn'),
    archiveList: byId('archive-list'),
    archiveEmpty: byId('archive-empty'),

    popover: byId('notion-popover'),

    profileAvatarImg: byId('profile-avatar-img'),
    profileAvatarInitial: byId('profile-avatar-initial'),
    avatarChangeBtn: byId('avatar-change-btn'),
    avatarRemoveBtn: byId('avatar-remove-btn'),
    avatarFileInput: byId('avatar-file-input'),
    coverFileInput: byId('cover-file-input'),
    bgFileInput: byId('bg-file-input'),
    profileName: byId('profile-name'),
    profileBio: byId('profile-bio'),
    profileProps: byId('profile-props'),
    profileRoleBtn: byId('profile-role-btn'),
    profileRoleText: byId('profile-role-text'),
    statDone: byId('stat-done'),
    statActive: byId('stat-active'),
    statRatio: byId('stat-ratio'),
    catBars: byId('profile-cat-bars'),
    profileThemeOptions: byId('profile-theme-options'),
    profileAccentOptions: byId('profile-accent-options'),
    profileSidebarTintToggle: byId('profile-sidebar-tint-toggle'),
    profileCoverControls: byId('profile-cover-controls'),
    profileBgControls: byId('profile-bg-controls'),
    profileCategoriesSection: byId('profile-categories-section'),
    profileCategoriesList: byId('profile-categories-list'),
    profileCategoryAddSlot: byId('profile-category-add-slot'),
    backupReminderBanner: byId('backup-reminder-banner'),
    exportBackupBtn: byId('export-backup-btn'),
    importBackupBtn: byId('import-backup-btn'),
    importFileInput: byId('import-file-input'),
    importConfirmBox: byId('import-confirm-box'),
    importConfirmSummary: byId('import-confirm-summary'),
    importConfirmMergeBtn: byId('import-confirm-merge-btn'),
    importConfirmReplaceBtn: byId('import-confirm-replace-btn'),
    importConfirmCancelBtn: byId('import-confirm-cancel-btn'),
    toastRegion: byId('toast-region'),

    peekBackdrop: byId('peek-backdrop'),
    peekDrawer: byId('peek-drawer'),
    peekFocusBtn: byId('peek-focus-btn'),
    peekDuplicateBtn: byId('peek-duplicate-btn'),
    peekDeleteBtn: byId('peek-delete-btn'),
    peekCloseBtn: byId('peek-close-btn'),
    peekTitle: byId('peek-title'),
    peekStatusBtn: byId('peek-status-btn'),
    peekCategoryBtn: byId('peek-category-btn'),
    peekFolderBtn: byId('peek-folder-btn'),
    peekDateBtn: byId('peek-date-btn'),
    peekRecurrenceBtn: byId('peek-recurrence-btn'),
    peekPriorityToggle: byId('peek-priority-toggle'),
    peekPriorityNote: byId('peek-priority-note'),
    peekSubtaskCount: byId('peek-subtask-count'),
    peekSubtaskProgress: byId('peek-subtask-progress'),
    peekSubtaskProgressFill: byId('peek-subtask-progress-fill'),
    peekSubtaskList: byId('peek-subtask-list'),
    peekSubtaskAddSlot: byId('peek-subtask-add-slot'),
    peekNotesEditor: byId('peek-notes-editor'),

    schedulePeekBackdrop: byId('schedule-peek-backdrop'),
    schedulePeekDrawer: byId('schedule-peek-drawer'),
    schedulePeekCrumbLabel: byId('schedule-peek-crumb-label'),
    schedulePeekEditBtn: byId('schedule-peek-edit-btn'),
    schedulePeekDeleteBtn: byId('schedule-peek-delete-btn'),
    schedulePeekCloseBtn: byId('schedule-peek-close-btn'),
    schedulePeekBody: byId('schedule-peek-body'),

    cmdOverlay: byId('cmd-overlay'),
    cmdInput: byId('cmd-input'),
    cmdResults: byId('cmd-results'),

    focusOverlay: byId('focus-overlay'),
    focusTodayBadge: byId('focus-today-badge'),
    focusSoundBtn: byId('focus-sound-btn'),
    focusSoundIcon: byId('focus-sound-icon'),
    focusSoundLabel: byId('focus-sound-label'),
    focusNotifyBtn: byId('focus-notify-btn'),
    focusNotifyIcon: byId('focus-notify-icon'),
    focusNotifyLabel: byId('focus-notify-label'),
    focusMinimizeBtn: byId('focus-minimize-btn'),
    focusMinimizeLabel: byId('focus-minimize-label'),
    focusTaskPickerBtn: byId('focus-task-picker-btn'),
    focusTaskPickerLabel: byId('focus-task-picker-label'),
    focusTaskContent: byId('focus-task-content'),
    focusCustomMinutes: byId('focus-custom-minutes'),
    focusCustomApplyBtn: byId('focus-custom-apply-btn'),
    focusTimerDisplay: byId('focus-timer-display'),
    focusProgressFill: byId('focus-progress-fill'),
    focusTimerStatus: byId('focus-timer-status'),
    focusStartPauseBtn: byId('focus-start-pause-btn'),
    focusResetBtn: byId('focus-reset-btn'),

    shortcutsOverlay: byId('shortcuts-overlay'),
    shortcutsCloseBtn: byId('shortcuts-close-btn'),
  });
}

export const hooks = {
  renderAll: () => {},
  renderDatabase: () => {},
  renderDashboardStats: () => {},
  renderNotes: () => {},
  renderSchedule: () => {},
  renderTodaySchedule: () => {},
  renderProfile: () => {},
  renderProfileCategories: () => {},
  renderProfileAppearance: () => {},
  syncAccentControlsUI: () => {},
  renderShellPreferences: () => {},
  applyCoverAndBackgroundPreferences: () => {},
  renderFocusMode: () => {},
  renderFocusMiniPill: () => {},
  openFocusMode: () => {},
  closeFocusMode: () => {},
  openPeekDrawer: () => {},
  closePeekDrawer: () => {},
  openSchedulePeekDrawer: () => {},
  openScheduleFormDrawer: () => {},
  closeSchedulePeekDrawer: () => {},
  openScheduleTimePopover: () => {},
  closePopover: () => {},
  openMediaPopover: () => {},
  closeCommandPalette: () => {},
  closeShortcutsModal: () => {},
  updateDocumentTitle: () => {},
  closeMobileSidebar: () => {},
  clearAllToasts: () => {},
  showToast: () => {},
  syncFocusTaskAfterImport: () => {},
  clearFocusTaskIfDeleted: () => {},
};

export function registerHooks(map) {
  Object.assign(hooks, map);
}

// =========================================
// Transient UI Runtime State
// =========================================
export const ui = {
  searchQuery: '',
  activePopover: null, // { type, triggerEl, taskId, folderId }
  draggedTaskId: null,
  dragSourceView: null, // 'list' | 'board' | 'calendar'
  saveIndicatorTimer: null,
  notesSaveTimer: null,
  cmdItems: [],
  cmdSelectedIndex: 0,
  calendarViewYear: new Date().getFullYear(),
  calendarViewMonth: new Date().getMonth(),
  backupGeneration: 0,
  activePeekTaskId: null,
  peekNotesTimer: null,
  peekCloseTimer: null,
  activeSchedulePeekId: null,
  schedulePeekCloseTimer: null,
  scheduleSelectedDay: getLocalDayOfWeek(),
  scheduleFormState: {
    open: false,
    mode: 'create',
    editingId: null,
    initialDay: null,
  },
  pendingBackupImport: null,
  cmdPreviousFocus: null,
  shortcutsPreviousFocus: null,
  focusPreviousFocus: null,
  inlineNotesFolderId: DEFAULT_FOLDER_ID,
  folderUiState: {
    creating: false,
    editingId: null,
    deletingId: null,
  },
  categoryUiState: {
    creating: false,
    editingId: null,
    deletingId: null,
  },
  quickAddDraft: {
    duePreset: null, // 'today' | 'tomorrow' | 'week' | null
    isPriority: false,
    category: 'Umum',
    categoryTouched: false,
    recurrence: 'none',
    folderId: DEFAULT_FOLDER_ID,
    folderTouched: false,
  },
};

// =========================================
// Undo Stack Manager
// =========================================
const undoStack = [];
let undoCounter = 0;

export function pushUndoEntry(undoFn) {
  if (typeof undoFn !== 'function') return null;
  undoCounter += 1;
  const entry = {
    id: undoCounter,
    generation: ui.backupGeneration,
    fn: undoFn,
  };
  undoStack.push(entry);
  while (undoStack.length > 20) {
    undoStack.shift();
  }
  return entry.id;
}

export function runUndoEntry(entryId) {
  const idx = undoStack.findIndex((e) => e.id === entryId);
  if (idx === -1) return false;
  const [entry] = undoStack.splice(idx, 1);
  if (entry.generation !== ui.backupGeneration) return false;
  entry.fn();
  return true;
}

export function clearUndoStack() {
  undoStack.length = 0;
}

// =========================================
// Normalizers & Starter Data
// =========================================
export function createDefaultProfile() {
  return {
    name: 'Pengguna',
    bio: '',
    avatar: null,
    role: 'Fokus',
    location: '',
    links: { github: '', linkedin: '', website: '' },
  };
}

export function normalizeProfile(raw) {
  const profile = createDefaultProfile();
  if (!raw || typeof raw !== 'object') return profile;

  if (typeof raw.name === 'string' && raw.name.trim()) {
    profile.name = raw.name.replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  if (typeof raw.bio === 'string') {
    profile.bio = raw.bio.replace(/\s+/g, ' ').trim().slice(0, 160);
  }
  if (
    typeof raw.avatar === 'string' &&
    raw.avatar.length <= MAX_AVATAR_STORED_CHARS &&
    AVATAR_DATA_URL_PATTERN.test(raw.avatar)
  ) {
    profile.avatar = raw.avatar;
  }
  if (PROFILE_ROLES.includes(raw.role)) {
    profile.role = raw.role;
  }
  if (typeof raw.location === 'string') {
    profile.location = raw.location.replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  PROFILE_LINK_KEYS.forEach((key) => {
    const safe = sanitizeLinkURL(raw.links && raw.links[key]);
    profile.links[key] = safe || '';
  });
  return profile;
}

export function normalizeFocusStats(raw) {
  const result = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return result;
  Object.keys(raw).forEach((dateKey) => {
    if (!isValidYMD(dateKey)) return;
    const entry = raw[dateKey];
    if (!entry || typeof entry !== 'object') return;
    const minutes = Number.isFinite(entry.minutes) ? Math.max(0, Math.min(1440, Math.round(entry.minutes))) : 0;
    const sessions = Number.isFinite(entry.sessions) ? Math.max(0, Math.min(200, Math.round(entry.sessions))) : 0;
    if (minutes > 0 || sessions > 0) {
      result[dateKey] = { minutes, sessions };
    }
  });
  return result;
}

export function normalizeDailyFocusLog(rawLog, focusStats = {}) {
  const result = {};
  if (rawLog && typeof rawLog === 'object' && !Array.isArray(rawLog)) {
    Object.keys(rawLog).forEach((dateKey) => {
      if (!isValidYMD(dateKey)) return;
      const rawMins = rawLog[dateKey];
      const mins = Number.isFinite(rawMins) ? Math.max(0, Math.min(1440, Math.round(rawMins))) : 0;
      if (mins > 0) {
        result[dateKey] = mins;
      }
    });
  }
  if (focusStats && typeof focusStats === 'object' && !Array.isArray(focusStats)) {
    Object.entries(focusStats).forEach(([dateKey, entry]) => {
      if (!isValidYMD(dateKey) || !entry || typeof entry !== 'object') return;
      const statMins = Number.isFinite(entry.minutes) ? Math.max(0, Math.min(1440, Math.round(entry.minutes))) : 0;
      if (statMins > 0) {
        result[dateKey] = Math.max(result[dateKey] || 0, statMins);
      }
    });
  }
  return result;
}

export function normalizeSubtasks(raw) {
  if (!Array.isArray(raw)) return [];
  const result = [];
  raw.forEach((item) => {
    if (!item || typeof item !== 'object' || typeof item.text !== 'string') return;
    const text = item.text.trim().slice(0, 180);
    if (!text) return;
    result.push({
      id: typeof item.id === 'string' && item.id ? item.id : generateId(),
      text,
      done: Boolean(item.done),
    });
  });
  return result.slice(0, MAX_SUBTASKS);
}

export function createDefaultFolder() {
  return {
    id: DEFAULT_FOLDER_ID,
    name: 'Umum',
    icon: 'folder',
    color: 'slate',
  };
}

export function normalizeFolders(rawFolders) {
  const validIconKeys = new Set(FOLDER_ICONS.map((i) => i.key));
  const seenIds = new Set();
  const result = [];

  if (Array.isArray(rawFolders)) {
    rawFolders.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
      if (!id || id === 'all' || seenIds.has(id)) return;
      const rawName = typeof item.name === 'string' ? item.name.replace(/\s+/g, ' ').trim().slice(0, 32) : '';
      if (!rawName && id !== DEFAULT_FOLDER_ID) return;
      seenIds.add(id);
      result.push({
        id,
        name: id === DEFAULT_FOLDER_ID ? (rawName || 'Umum') : rawName,
        icon: validIconKeys.has(item.icon) ? item.icon : 'folder',
        color: normalizeFolderColor(item.color, 'slate'),
      });
    });
  }

  if (!seenIds.has(DEFAULT_FOLDER_ID)) {
    result.unshift(createDefaultFolder());
  }
  return result.slice(0, MAX_FOLDERS);
}

export function normalizeFolderNotes(rawFolderNotes, legacyNotes, legacyUpdatedAt, validFolderIds) {
  const result = {};
  const fallbackTime = typeof legacyUpdatedAt === 'number' && Number.isFinite(legacyUpdatedAt) ? legacyUpdatedAt : Date.now();
  if (rawFolderNotes && typeof rawFolderNotes === 'object' && !Array.isArray(rawFolderNotes)) {
    Object.keys(rawFolderNotes).forEach((fid) => {
      if (!validFolderIds.has(fid)) return;
      const entry = rawFolderNotes[fid];
      if (typeof entry === 'string') {
        result[fid] = { content: entry, updatedAt: fallbackTime };
      } else if (entry && typeof entry === 'object') {
        result[fid] = {
          content: typeof entry.content === 'string' ? entry.content : '',
          updatedAt: typeof entry.updatedAt === 'number' && Number.isFinite(entry.updatedAt) ? entry.updatedAt : fallbackTime,
        };
      }
    });
  }

  if (!result[DEFAULT_FOLDER_ID]) {
    const legacyContent = typeof legacyNotes === 'string' ? legacyNotes : '';
    result[DEFAULT_FOLDER_ID] = {
      content: legacyContent,
      updatedAt: fallbackTime,
    };
  }
  return result;
}

export function normalizeWorkspaceImageDataUrl(value) {
  if (
    typeof value === 'string' &&
    value.length <= MAX_WORKSPACE_IMG_STORED_CHARS &&
    AVATAR_DATA_URL_PATTERN.test(value)
  ) {
    return value;
  }
  return null;
}

export function clampBgOverlayOpacity(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return BG_OVERLAY_DEFAULT;
  return Math.max(BG_OVERLAY_MIN, Math.min(BG_OVERLAY_MAX, Math.round(num)));
}

export function createDefaultCategories() {
  return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
}

export function normalizeCategories(rawCategories, rawTasks) {
  const seenIds = new Set();
  const seenNamesLower = new Set();
  const result = [];

  if (Array.isArray(rawCategories) && rawCategories.length > 0) {
    rawCategories.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const name = typeof item.name === 'string' ? item.name.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
      if (!name) return;
      const lower = name.toLowerCase();
      if (seenNamesLower.has(lower)) return;
      let id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
      if (!id || seenIds.has(id)) {
        id = `cat_${generateId().slice(0, 10)}`;
      }
      seenIds.add(id);
      seenNamesLower.add(lower);
      result.push({
        id,
        name,
        color: normalizeCategoryColor(item.color, 'slate'),
      });
    });
  }

  if (result.length === 0) {
    createDefaultCategories().forEach((c) => {
      seenIds.add(c.id);
      seenNamesLower.add(c.name.toLowerCase());
      result.push(c);
    });
  }

  const knownDefaults = [...DEFAULT_CATEGORIES, ...LEGACY_CATEGORY_DEFAULTS];
  if (Array.isArray(rawTasks)) {
    rawTasks.forEach((t) => {
      if (!t || typeof t !== 'object' || typeof t.category !== 'string') return;
      const name = t.category.replace(/\s+/g, ' ').trim().slice(0, 24);
      if (!name) return;
      const lower = name.toLowerCase();
      if (!seenNamesLower.has(lower) && result.length < MAX_CATEGORIES) {
        const matchedDefault = knownDefaults.find((d) => d.name.toLowerCase() === lower);
        const id = matchedDefault && !seenIds.has(matchedDefault.id)
          ? matchedDefault.id
          : `cat_${generateId().slice(0, 10)}`;
        seenIds.add(id);
        seenNamesLower.add(lower);
        result.push({
          id,
          name: matchedDefault ? matchedDefault.name : name,
          color: matchedDefault ? matchedDefault.color : 'slate',
        });
      }
    });
  }

  return result.slice(0, MAX_CATEGORIES);
}

export function normalizeNoteChecklist(raw) {
  if (!Array.isArray(raw)) return [];
  const result = [];
  raw.forEach((item) => {
    if (!item || typeof item !== 'object' || typeof item.text !== 'string') return;
    const text = item.text.replace(/\s+/g, ' ').trim().slice(0, 180);
    if (!text) return;
    result.push({
      id: typeof item.id === 'string' && item.id ? item.id : generateId(),
      text,
      done: Boolean(item.done),
    });
  });
  return result.slice(0, MAX_NOTE_CHECKLIST_ITEMS);
}

export function normalizeQuickNotes(rawQuickNotes, rawFolderNotes, legacyNotes, legacyUpdatedAt, validFolderIds) {
  const result = [];
  const seenIds = new Set();
  const fallbackTime = typeof legacyUpdatedAt === 'number' && Number.isFinite(legacyUpdatedAt) ? legacyUpdatedAt : Date.now();

  if (Array.isArray(rawQuickNotes)) {
    rawQuickNotes.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      let id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
      if (!id || seenIds.has(id)) {
        id = `note_${generateId().slice(0, 12)}`;
      }
      seenIds.add(id);
      const createdAt = typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : fallbackTime;
      const updatedAt = typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt) ? item.updatedAt : createdAt;
      const pinned = Boolean(item.pinned);
      result.push({
        id,
        folderId: typeof item.folderId === 'string' && validFolderIds.has(item.folderId) ? item.folderId : DEFAULT_FOLDER_ID,
        title: typeof item.title === 'string' ? item.title.replace(/\s+/g, ' ').trim().slice(0, 80) : '',
        content: typeof item.content === 'string' ? item.content : '',
        pinned,
        pinnedAt: pinned && typeof item.pinnedAt === 'number' && Number.isFinite(item.pinnedAt) ? item.pinnedAt : (pinned ? updatedAt : 0),
        checklist: normalizeNoteChecklist(item.checklist),
        createdAt,
        updatedAt,
      });
    });
    return result.slice(0, MAX_QUICK_NOTES);
  }

  // Migrate legacy v1/v2/v3 folderNotes / notes into quickNotes using deterministic IDs
  const folderNotesMap = normalizeFolderNotes(rawFolderNotes, legacyNotes, legacyUpdatedAt, validFolderIds);
  Object.keys(folderNotesMap).forEach((fid) => {
    const entry = folderNotesMap[fid];
    if (!entry || !entry.content || !entry.content.trim()) return;
    result.push({
      id: `note-legacy-${fid}`,
      folderId: fid,
      title: '',
      content: entry.content,
      pinned: false,
      pinnedAt: 0,
      checklist: [],
      createdAt: entry.updatedAt || fallbackTime,
      updatedAt: entry.updatedAt || fallbackTime,
    });
  });

  return result.slice(0, MAX_QUICK_NOTES);
}

export function syncLegacyNotesFromQuickNotes(targetState = state) {
  const folderNotes = {};
  const validFolders = Array.isArray(targetState.folders) ? targetState.folders : [createDefaultFolder()];
  validFolders.forEach((f) => {
    const folderCards = (targetState.quickNotes || []).filter((n) => n.folderId === f.id);
    if (folderCards.length > 0) {
      const sorted = folderCards.slice().sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
      const latestTs = sorted.reduce((mx, n) => Math.max(mx, n.updatedAt || 0), 0) || Date.now();
      folderNotes[f.id] = {
        content: sorted[0].content || '',
        updatedAt: latestTs,
      };
    } else {
      folderNotes[f.id] = { content: '', updatedAt: Date.now() };
    }
  });
  targetState.folderNotes = folderNotes;
  const def = folderNotes[DEFAULT_FOLDER_ID] || { content: '', updatedAt: Date.now() };
  targetState.notes = def.content;
  targetState.notesUpdatedAt = def.updatedAt;
}

export function normalizeClassSchedule(rawSchedule, validFolderIds) {
  if (!Array.isArray(rawSchedule)) return [];
  const seenIds = new Set();
  const result = [];

  rawSchedule.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const courseName =
      typeof item.courseName === 'string'
        ? item.courseName.replace(/\s+/g, ' ').trim().slice(0, 80)
        : '';
    if (!courseName) return;

    const rawDay = Number.parseInt(item.day, 10);
    if (!Number.isFinite(rawDay) || rawDay < 1 || rawDay > 7) return;

    const startTime = normalizeTimeHHMM(String(item.startTime || ''));
    const endTime = normalizeTimeHHMM(String(item.endTime || ''));
    if (!startTime || !endTime) return;
    const startMins = parseTimeToMinutes(startTime);
    const endMins = parseTimeToMinutes(endTime);
    if (startMins === null || endMins === null || endMins <= startMins) return;

    let id = typeof item.id === 'string' ? item.id.trim().slice(0, 64) : '';
    if (!id || seenIds.has(id)) {
      id = `cls_${generateId().slice(0, 12)}`;
    }
    seenIds.add(id);

    let credits = null;
    if (item.credits !== null && item.credits !== undefined && item.credits !== '') {
      const parsedCredits = Number(item.credits);
      if (Number.isFinite(parsedCredits) && parsedCredits > 0 && parsedCredits <= 24) {
        credits = Math.round(parsedCredits * 10) / 10;
      }
    }

    const folderId =
      typeof item.folderId === 'string' && validFolderIds.has(item.folderId) ? item.folderId : null;

    result.push({
      id,
      courseName,
      day: rawDay,
      startTime,
      endTime,
      room: typeof item.room === 'string' ? item.room.replace(/\s+/g, ' ').trim().slice(0, 200) : '',
      lecturer:
        typeof item.lecturer === 'string'
          ? item.lecturer.replace(/\s+/g, ' ').trim().slice(0, 80)
          : '',
      credits,
      color: normalizeCategoryColor(item.color, 'ocean'),
      folderId,
      notes: typeof item.notes === 'string' ? item.notes.slice(0, 2000) : '',
      createdAt: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : Date.now(),
    });
  });

  result.sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    const sA = parseTimeToMinutes(a.startTime) ?? 0;
    const sB = parseTimeToMinutes(b.startTime) ?? 0;
    if (sA !== sB) return sA - sB;
    const eA = parseTimeToMinutes(a.endTime) ?? 0;
    const eB = parseTimeToMinutes(b.endTime) ?? 0;
    return eA - eB;
  });

  return result.slice(0, MAX_SCHEDULE_ITEMS);
}

export function normalizeStateObject(parsed) {
  const folders = normalizeFolders(parsed.folders);
  const validFolderIds = new Set(folders.map((f) => f.id));
  const activeFolderId =
    typeof parsed.activeFolderId === 'string' && validFolderIds.has(parsed.activeFolderId)
      ? parsed.activeFolderId
      : 'all';

  const categories = normalizeCategories(parsed.categories, parsed.tasks);
  const categoryNameMap = new Map(categories.map((c) => [c.name.toLowerCase(), c.name]));
  const fallbackCategory =
    categories.find((c) => c.name.toLowerCase() === 'umum')?.name ||
    categories.find((c) => c.name.toLowerCase() === 'harian')?.name ||
    categories[0].name;

  const validStatusKeys = STATUSES.map((s) => s.key);
  const validRecurrenceKeys = RECURRENCE_OPTIONS.map((r) => r.key);
  const tasks = Array.isArray(parsed.tasks)
    ? parsed.tasks
        .filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string')
        .map((item) => {
          const rawCat = typeof item.category === 'string' ? item.category.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
          const resolvedCat = categoryNameMap.get(rawCat.toLowerCase()) || fallbackCategory;
          const resolvedStatus = validStatusKeys.includes(item.status) ? item.status : 'todo';
          return {
            id: item.id,
            text: item.text.trim(),
            category: resolvedCat,
            status: resolvedStatus,
            folderId: typeof item.folderId === 'string' && validFolderIds.has(item.folderId) ? item.folderId : DEFAULT_FOLDER_ID,
            recurrence: validRecurrenceKeys.includes(item.recurrence) ? item.recurrence : 'none',
            dueDate: isValidYMD(item.dueDate) ? item.dueDate : null,
            isPriority: Boolean(item.isPriority),
            archived: resolvedStatus === 'done' && Boolean(item.archived),
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
            completedAt:
              resolvedStatus === 'done' && typeof item.completedAt === 'number' && Number.isFinite(item.completedAt)
                ? item.completedAt
                : null,
            notes: typeof item.notes === 'string' ? item.notes : '',
            subtasks: normalizeSubtasks(item.subtasks),
          };
        })
        .filter((item) => item.text.length > 0)
    : [];

  let pCount = 0;
  tasks.forEach((t) => {
    if (t.status === 'done') {
      t.isPriority = false;
    } else if (t.isPriority) {
      if (pCount < MAX_PRIORITIES) pCount += 1;
      else t.isPriority = false;
    }
  });

  const legacyNotes = typeof parsed.notes === 'string' ? parsed.notes : '';
  const legacyNotesUpdatedAt = typeof parsed.notesUpdatedAt === 'number' ? parsed.notesUpdatedAt : Date.now();
  const quickNotes = normalizeQuickNotes(
    parsed.quickNotes,
    parsed.folderNotes,
    legacyNotes,
    legacyNotesUpdatedAt,
    validFolderIds
  );
  const validCoverPositions = COVER_POSITIONS.map((p) => p.key);
  const rawCatFilter = typeof parsed.categoryFilter === 'string' ? parsed.categoryFilter.trim() : 'all';
  const resolvedCatFilter =
    rawCatFilter === 'all' ? 'all' : (categoryNameMap.get(rawCatFilter.toLowerCase()) || 'all');

  const classSchedule = normalizeClassSchedule(parsed.classSchedule, validFolderIds);
  const scheduleShowSunday =
    typeof parsed.scheduleShowSunday === 'boolean'
      ? parsed.scheduleShowSunday
      : classSchedule.some((c) => c.day === 7);

  const focusStats = normalizeFocusStats(parsed.focusStats);
  const dailyFocusLog = normalizeDailyFocusLog(parsed.dailyFocusLog, focusStats);
  Object.entries(dailyFocusLog).forEach(([ymd, mins]) => {
    const existing = focusStats[ymd];
    if (!existing) {
      focusStats[ymd] = { minutes: mins, sessions: 0 };
    } else if (mins > existing.minutes) {
      existing.minutes = mins;
    }
  });

  const normalized = {
    pageTitle: typeof parsed.pageTitle === 'string' && parsed.pageTitle.trim() ? parsed.pageTitle.trim() : 'Daily Tasks',
    notesTitle: typeof parsed.notesTitle === 'string' && parsed.notesTitle.trim() ? parsed.notesTitle.trim() : 'Catatan Kilat',
    focusDate: isValidYMD(parsed.focusDate) ? parsed.focusDate : getTodayYMD(),
    activePage: ['tasks', 'notes', 'schedule', 'archive', 'profile'].includes(parsed.activePage) ? parsed.activePage : 'tasks',
    activeView: ['list', 'board', 'calendar'].includes(parsed.activeView) ? parsed.activeView : 'list',
    activeFolderId,
    categoryFilter: resolvedCatFilter,
    coverVisible: typeof parsed.coverVisible === 'boolean' ? parsed.coverVisible : true,
    coverPreset: [1, 2, 3, 4, 5].includes(parsed.coverPreset) ? parsed.coverPreset : 1,
    coverCustomImage: normalizeWorkspaceImageDataUrl(parsed.coverCustomImage),
    coverPosition: validCoverPositions.includes(parsed.coverPosition) ? parsed.coverPosition : 'center',
    bgCustomImage: normalizeWorkspaceImageDataUrl(parsed.bgCustomImage),
    bgOverlayOpacity: clampBgOverlayOpacity(parsed.bgOverlayOpacity),
    fullWidth: Boolean(parsed.fullWidth),
    sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
    dayStatus: DAY_STATUSES.includes(parsed.dayStatus) ? parsed.dayStatus : 'Fokus',
    theme: THEMES.some((t) => t.key === parsed.theme) ? parsed.theme : 'warm-dark',
    accent: ACCENTS.some((a) => a.key === parsed.accent) ? parsed.accent : DEFAULT_ACCENT_KEY,
    customAccentColor: normalizeHexColor(parsed.customAccentColor),
    sidebarAccentTint:
      typeof parsed.sidebarAccentTint === 'boolean'
        ? parsed.sidebarAccentTint
        : DEFAULT_SIDEBAR_ACCENT_TINT,
    scheduleShowSunday,
    sortMode: SORT_MODES.some((s) => s.key === parsed.sortMode) ? parsed.sortMode : 'manual',
    statusFilter: STATUS_FILTERS.includes(parsed.statusFilter) ? parsed.statusFilter : 'all',
    dueFilter: DUE_FILTERS.includes(parsed.dueFilter) ? parsed.dueFilter : 'all',
    statsCollapsed: Boolean(parsed.statsCollapsed),
    focusSoundEnabled: typeof parsed.focusSoundEnabled === 'boolean' ? parsed.focusSoundEnabled : true,
    focusNotificationEnabled: Boolean(parsed.focusNotificationEnabled),
    lastBackupAt:
      typeof parsed.lastBackupAt === 'number' && Number.isFinite(parsed.lastBackupAt) && parsed.lastBackupAt > 0
        ? parsed.lastBackupAt
        : null,
    focusStats,
    dailyFocusLog,
    categories,
    folders,
    classSchedule,
    quickNotes,
    folderNotes: {},
    profile: normalizeProfile(parsed.profile),
    tasks,
    notes: '',
    notesUpdatedAt: legacyNotesUpdatedAt,
  };
  syncLegacyNotesFromQuickNotes(normalized);
  return normalized;
}

export function createStarterState() {
  const now = Date.now();
  const today = getTodayYMD();
  return {
    pageTitle: 'Daily Tasks',
    notesTitle: 'Catatan Kilat',
    focusDate: today,
    activePage: 'tasks',
    activeView: 'list',
    activeFolderId: 'all',
    categoryFilter: 'all',
    coverVisible: true,
    coverPreset: 1,
    coverCustomImage: null,
    coverPosition: 'center',
    bgCustomImage: null,
    bgOverlayOpacity: BG_OVERLAY_DEFAULT,
    fullWidth: false,
    sidebarCollapsed: false,
    dayStatus: 'Fokus',
    theme: 'warm-dark',
    accent: DEFAULT_ACCENT_KEY,
    customAccentColor: null,
    sidebarAccentTint: DEFAULT_SIDEBAR_ACCENT_TINT,
    scheduleShowSunday: false,
    sortMode: 'manual',
    statusFilter: 'all',
    dueFilter: 'all',
    statsCollapsed: false,
    focusSoundEnabled: true,
    focusNotificationEnabled: false,
    lastBackupAt: null,
    focusStats: {},
    dailyFocusLog: {},
    categories: createDefaultCategories(),
    folders: [createDefaultFolder()],
    classSchedule: [],
    quickNotes: [],
    folderNotes: {
      [DEFAULT_FOLDER_ID]: { content: '', updatedAt: now },
    },
    profile: createDefaultProfile(),
    tasks: [],
    notes: '',
    notesUpdatedAt: now,
  };
}

export let state = createStarterState();

// =========================================
// Persistence (localStorage)
// =========================================
export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      state = createStarterState();
      saveStateSilent();
      return;
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      state = createStarterState();
      return;
    }

    state = normalizeStateObject(parsed);
  } catch {
    state = createStarterState();
  }
}

export function trySaveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true, quotaExceeded: false };
  } catch (err) {
    const isQuota =
      Boolean(err) &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014);
    return { ok: false, quotaExceeded: isQuota };
  }
}

export function saveStateSilent() {
  return trySaveState().ok;
}

export function saveState() {
  saveStateSilent();
  flashSaveIndicator();
}

export function flashSaveIndicator() {
  if (!dom.saveStatus) return;
  dom.saveStatus.textContent = 'Menyimpan...';
  dom.saveStatus.classList.add('is-saving');
  window.clearTimeout(ui.saveIndicatorTimer);
  ui.saveIndicatorTimer = window.setTimeout(() => {
    dom.saveStatus.textContent = 'Tersimpan';
    dom.saveStatus.classList.remove('is-saving');
  }, 260);
}

export function getPriorityCount() {
  return state.tasks.filter((t) => t.isPriority).length;
}

export function getTodayFocusStats() {
  const todayKey = getTodayYMD();
  const entry = state.focusStats && state.focusStats[todayKey];
  const statMinutes = entry && Number.isFinite(entry.minutes) ? entry.minutes : 0;
  const logMinutes = state.dailyFocusLog && Number.isFinite(state.dailyFocusLog[todayKey]) ? state.dailyFocusLog[todayKey] : 0;
  return {
    minutes: Math.max(statMinutes, logMinutes),
    sessions: entry && Number.isFinite(entry.sessions) ? entry.sessions : 0,
  };
}

// =========================================
// Theme, Accent, Cover & Background Setters + Canvas Compression
// =========================================
export function setTheme(themeKey) {
  if (!THEMES.some((t) => t.key === themeKey) || state.theme === themeKey) return;
  state.theme = themeKey;
  saveState();
  hooks.renderAll();
}

export function setAccent(accentKey) {
  if (!ACCENTS.some((a) => a.key === accentKey)) return;
  if (!state.customAccentColor && state.accent === accentKey) return;
  state.accent = accentKey;
  state.customAccentColor = null;
  saveState();
  hooks.renderShellPreferences();
  hooks.syncAccentControlsUI();
}

export function setCustomAccentColor(hex, persist = true) {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return false;
  state.customAccentColor = normalized;
  hooks.renderShellPreferences();
  hooks.syncAccentControlsUI();
  if (persist) {
    saveState();
  }
  return true;
}

export function resetAccentColor() {
  state.accent = DEFAULT_ACCENT_KEY;
  state.customAccentColor = null;
  saveState();
  hooks.renderShellPreferences();
  hooks.syncAccentControlsUI();
  hooks.showToast('Warna aksen direset ke Ocean Blue (#2383E2).');
}

export function setSidebarAccentTint(enabled) {
  const next = Boolean(enabled);
  if (state.sidebarAccentTint === next) return;
  state.sidebarAccentTint = next;
  saveState();
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
}

export function processAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) {
      reject(new Error('File harus berupa gambar.'));
      return;
    }
    if (file.size > MAX_AVATAR_SOURCE_BYTES) {
      reject(new Error('Ukuran gambar maksimal 10 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        if (!side) throw new Error('Gambar tidak valid.');

        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;

        const canvas = document.createElement('canvas');
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#202020';
        ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

        resolve(canvas.toDataURL('image/jpeg', AVATAR_QUALITY));
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca gambar.'));
    };

    img.src = objectUrl;
  });
}

export function handleAvatarSelected(file) {
  processAvatarFile(file)
    .then((dataUrl) => {
      const previous = state.profile.avatar;
      state.profile.avatar = dataUrl;
      if (!saveStateSilent()) {
        state.profile.avatar = previous;
        hooks.showToast('Penyimpanan browser penuh. Foto tidak disimpan.', 'error');
        return;
      }
      flashSaveIndicator();
      hooks.renderProfile();
      hooks.showToast('Foto profil diperbarui.');
    })
    .catch((err) => {
      hooks.showToast(err && err.message ? err.message : 'Gagal memproses gambar.', 'error');
    });
}

export function processWorkspaceImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\//.test(file.type)) {
      reject(new Error('File harus berupa gambar (JPEG, PNG, atau WebP).'));
      return;
    }
    if (file.size > MAX_WORKSPACE_IMG_SOURCE_BYTES) {
      reject(new Error('Ukuran file gambar maksimal 15 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) throw new Error('Gambar tidak valid.');

        const scale = Math.min(1, MAX_WORKSPACE_IMG_WIDTH / w, MAX_WORKSPACE_IMG_HEIGHT / h);
        const targetW = Math.max(1, Math.round(w * scale));
        const targetH = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        const themeEntry = THEMES.find((t) => t.key === state.theme);
        ctx.fillStyle = themeEntry ? themeEntry.bg : '#191919';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetW, targetH);

        let dataUrl = '';
        try {
          const webpUrl = canvas.toDataURL('image/webp', WORKSPACE_IMG_QUALITY);
          if (webpUrl.startsWith('data:image/webp')) {
            dataUrl = webpUrl;
          }
        } catch {
          // Fallback to JPEG below
        }
        const jpegUrl = canvas.toDataURL('image/jpeg', WORKSPACE_IMG_QUALITY);
        if (!dataUrl || jpegUrl.length < dataUrl.length) {
          dataUrl = jpegUrl;
        }

        if (!dataUrl || dataUrl.length > MAX_WORKSPACE_IMG_STORED_CHARS) {
          reject(new Error('Hasil kompresi gambar masih terlalu besar untuk penyimpanan browser.'));
          return;
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca file gambar.'));
    };

    img.src = objectUrl;
  });
}

export function handleCoverImageSelected(file) {
  processWorkspaceImageFile(file)
    .then((dataUrl) => {
      const prevImage = state.coverCustomImage;
      const prevVisible = state.coverVisible;
      state.coverCustomImage = dataUrl;
      state.coverVisible = true;
      const res = trySaveState();
      if (!res.ok) {
        state.coverCustomImage = prevImage;
        state.coverVisible = prevVisible;
        hooks.showToast(
          res.quotaExceeded
            ? 'Penyimpanan browser penuh. Gunakan gambar lebih kecil atau reset gambar lama.'
            : 'Gagal menyimpan gambar cover.',
          'warning'
        );
        return;
      }
      flashSaveIndicator();
      hooks.renderShellPreferences();
      hooks.renderProfileAppearance();
      hooks.openMediaPopover();
      hooks.showToast('Gambar cover diperbarui.');
    })
    .catch((err) => {
      hooks.showToast(err && err.message ? err.message : 'Gagal memproses gambar cover.', 'error');
    });
}

export function handleBgImageSelected(file) {
  processWorkspaceImageFile(file)
    .then((dataUrl) => {
      const prevBg = state.bgCustomImage;
      state.bgCustomImage = dataUrl;
      const res = trySaveState();
      if (!res.ok) {
        state.bgCustomImage = prevBg;
        hooks.showToast(
          res.quotaExceeded
            ? 'Penyimpanan browser penuh. Gunakan gambar lebih kecil atau reset cover/background lama.'
            : 'Gagal menyimpan background workspace.',
          'warning'
        );
        return;
      }
      flashSaveIndicator();
      hooks.renderShellPreferences();
      hooks.renderProfileAppearance();
      hooks.openMediaPopover();
      hooks.showToast('Background workspace diperbarui.');
    })
    .catch((err) => {
      hooks.showToast(err && err.message ? err.message : 'Gagal memproses gambar background.', 'error');
    });
}

export function setCoverPreset(presetId) {
  state.coverPreset = [1, 2, 3, 4, 5].includes(presetId) ? presetId : 1;
  state.coverCustomImage = null;
  state.coverVisible = true;
  saveState();
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
}

export function setCoverPosition(posKey) {
  if (!COVER_POSITIONS.some((p) => p.key === posKey)) return;
  state.coverPosition = posKey;
  saveState();
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
}

export function resetCoverImage() {
  if (!state.coverCustomImage) return;
  state.coverCustomImage = null;
  state.coverPosition = 'center';
  saveState();
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
  hooks.showToast('Cover dikembalikan ke preset bawaan.');
}

export function setBgOverlayOpacity(value, persist = true) {
  state.bgOverlayOpacity = clampBgOverlayOpacity(value);
  hooks.applyCoverAndBackgroundPreferences();
  if (persist) {
    saveState();
    if (state.activePage === 'profile') {
      hooks.renderProfileAppearance();
    }
  }
}

export function resetBgImage() {
  if (!state.bgCustomImage) return;
  state.bgCustomImage = null;
  saveState();
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
  hooks.showToast('Background workspace direset ke tema solid.');
}

// =========================================
// Backup: Export & Import (JSON)
// =========================================
export function exportBackup(beforeExportFn) {
  if (typeof beforeExportFn === 'function') beforeExportFn();
  state.lastBackupAt = Date.now();
  saveStateSilent();
  const payload = {
    format: 'daily-workspace-backup',
    version: SCHEMA_VERSION,
    exportedAt: new Date(state.lastBackupAt).toISOString(),
    data: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `daily-workspace-backup-${getTodayYMD()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  hooks.renderProfile();
  hooks.showToast('Backup berhasil diekspor.');
}

export function extractBackupPayload(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Format file tidak dikenali.' };
  }
  const payload =
    parsed.format === 'daily-workspace-backup' && parsed.data && typeof parsed.data === 'object'
      ? parsed.data
      : parsed;

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Struktur backup tidak valid.' };
  }
  if (!Array.isArray(payload.tasks)) {
    return { error: 'Backup tidak memiliki daftar tugas.' };
  }
  if (payload.tasks.length > MAX_BACKUP_TASKS) {
    return { error: 'Jumlah tugas pada backup terlalu besar.' };
  }
  const badTask = payload.tasks.some(
    (t) =>
      !t ||
      typeof t !== 'object' ||
      typeof t.id !== 'string' ||
      !t.id ||
      typeof t.text !== 'string' ||
      (t.notes !== undefined && typeof t.notes !== 'string') ||
      (t.subtasks !== undefined && !Array.isArray(t.subtasks)) ||
      (t.archived !== undefined && typeof t.archived !== 'boolean') ||
      (t.completedAt !== undefined && t.completedAt !== null && typeof t.completedAt !== 'number')
  );
  if (badTask) {
    return { error: 'Ada tugas dengan struktur tidak valid.' };
  }
  if (payload.notes !== undefined && typeof payload.notes !== 'string') {
    return { error: 'Catatan pada backup tidak valid.' };
  }
  if (payload.profile !== undefined && (payload.profile === null || typeof payload.profile !== 'object')) {
    return { error: 'Profil pada backup tidak valid.' };
  }
  if (
    payload.focusStats !== undefined &&
    (payload.focusStats === null || typeof payload.focusStats !== 'object' || Array.isArray(payload.focusStats))
  ) {
    return { error: 'Statistik fokus pada backup tidak valid.' };
  }
  if (
    payload.dailyFocusLog !== undefined &&
    (payload.dailyFocusLog === null || typeof payload.dailyFocusLog !== 'object' || Array.isArray(payload.dailyFocusLog))
  ) {
    return { error: 'Log fokus harian pada backup tidak valid.' };
  }
  if (payload.folders !== undefined && !Array.isArray(payload.folders)) {
    return { error: 'Daftar folder pada backup tidak valid.' };
  }
  if (payload.categories !== undefined && !Array.isArray(payload.categories)) {
    return { error: 'Daftar kategori pada backup tidak valid.' };
  }
  if (payload.quickNotes !== undefined && !Array.isArray(payload.quickNotes)) {
    return { error: 'Daftar catatan terstruktur pada backup tidak valid.' };
  }
  if (payload.classSchedule !== undefined && !Array.isArray(payload.classSchedule)) {
    return { error: 'Jadwal kelas pada backup tidak valid.' };
  }
  if (
    payload.folderNotes !== undefined &&
    (payload.folderNotes === null || typeof payload.folderNotes !== 'object' || Array.isArray(payload.folderNotes))
  ) {
    return { error: 'Catatan folder pada backup tidak valid.' };
  }
  return { payload };
}

export function cancelPendingBackupImport(notify = false) {
  ui.pendingBackupImport = null;
  if (dom.importConfirmBox) {
    dom.importConfirmBox.hidden = true;
  }
  if (dom.importConfirmSummary) {
    dom.importConfirmSummary.textContent = '';
  }
  if (notify) {
    hooks.showToast('Impor backup dibatalkan.', 'info');
  }
}

export function mergeBackupPayload(rawPayload) {
  const incoming = normalizeStateObject(rawPayload);
  const previousRaw = localStorage.getItem(STORAGE_KEY);

  let addedFolders = 0;
  const existingFolderIds = new Set(state.folders.map((f) => f.id));
  incoming.folders.forEach((f) => {
    if (!existingFolderIds.has(f.id) && state.folders.length < MAX_FOLDERS) {
      state.folders.push({ ...f });
      existingFolderIds.add(f.id);
      addedFolders += 1;
    }
  });

  let addedCategories = 0;
  const existingCatIds = new Set(state.categories.map((c) => c.id));
  const existingCatNames = new Map(state.categories.map((c) => [c.name.toLowerCase(), c.name]));
  incoming.categories.forEach((c) => {
    const lower = c.name.toLowerCase();
    if (!existingCatIds.has(c.id) && !existingCatNames.has(lower) && state.categories.length < MAX_CATEGORIES) {
      state.categories.push({ ...c });
      existingCatIds.add(c.id);
      existingCatNames.set(lower, c.name);
      addedCategories += 1;
    }
  });

  let addedTasks = 0;
  const existingTaskIds = new Set(state.tasks.map((t) => t.id));
  let priorityCount = getPriorityCount();
  const fallbackCat = getDefaultCategoryName();

  incoming.tasks.forEach((t) => {
    if (existingTaskIds.has(t.id)) return;
    existingTaskIds.add(t.id);
    const resolvedFolderId = existingFolderIds.has(t.folderId) ? t.folderId : DEFAULT_FOLDER_ID;
    const resolvedCategory = existingCatNames.get(t.category.toLowerCase()) || fallbackCat;
    const canPin = Boolean(t.isPriority) && t.status !== 'done' && priorityCount < MAX_PRIORITIES;
    if (canPin) priorityCount += 1;
    state.tasks.push({
      ...t,
      folderId: resolvedFolderId,
      category: resolvedCategory,
      isPriority: canPin,
      subtasks: Array.isArray(t.subtasks) ? t.subtasks.map((s) => ({ ...s })) : [],
    });
    addedTasks += 1;
  });

  let addedNotes = 0;
  let updatedNotes = 0;
  const noteMap = new Map(state.quickNotes.map((n) => [n.id, n]));
  incoming.quickNotes.forEach((n) => {
    const resolvedFolderId = existingFolderIds.has(n.folderId) ? n.folderId : DEFAULT_FOLDER_ID;
    const existingNote = noteMap.get(n.id);
    if (!existingNote) {
      if (state.quickNotes.length < MAX_QUICK_NOTES) {
        const cloned = {
          ...n,
          folderId: resolvedFolderId,
          checklist: Array.isArray(n.checklist) ? n.checklist.map((c) => ({ ...c })) : [],
        };
        state.quickNotes.push(cloned);
        noteMap.set(cloned.id, cloned);
        addedNotes += 1;
      }
    } else if ((n.updatedAt || 0) > (existingNote.updatedAt || 0)) {
      existingNote.folderId = resolvedFolderId;
      existingNote.title = n.title;
      existingNote.content = n.content;
      existingNote.pinned = n.pinned;
      existingNote.pinnedAt = n.pinnedAt;
      existingNote.checklist = Array.isArray(n.checklist) ? n.checklist.map((c) => ({ ...c })) : [];
      existingNote.updatedAt = n.updatedAt;
      updatedNotes += 1;
    }
  });

  if (!state.focusStats || typeof state.focusStats !== 'object') {
    state.focusStats = {};
  }
  if (!state.dailyFocusLog || typeof state.dailyFocusLog !== 'object') {
    state.dailyFocusLog = {};
  }
  Object.entries(incoming.focusStats || {}).forEach(([ymd, entry]) => {
    const prev = state.focusStats[ymd] || { minutes: 0, sessions: 0 };
    const mergedMinutes = Math.max(prev.minutes, entry.minutes, state.dailyFocusLog[ymd] || 0);
    state.focusStats[ymd] = {
      minutes: mergedMinutes,
      sessions: Math.max(prev.sessions, entry.sessions),
    };
    if (mergedMinutes > 0) {
      state.dailyFocusLog[ymd] = mergedMinutes;
    }
  });
  Object.entries(incoming.dailyFocusLog || {}).forEach(([ymd, mins]) => {
    const mergedMinutes = Math.max(state.dailyFocusLog[ymd] || 0, mins);
    if (mergedMinutes > 0) {
      state.dailyFocusLog[ymd] = mergedMinutes;
      const prevStat = state.focusStats[ymd] || { minutes: 0, sessions: 0 };
      state.focusStats[ymd] = {
        minutes: Math.max(prevStat.minutes, mergedMinutes),
        sessions: prevStat.sessions,
      };
    }
  });

  let addedSchedule = 0;
  if (!Array.isArray(state.classSchedule)) state.classSchedule = [];
  const existingScheduleIds = new Set(state.classSchedule.map((c) => c.id));
  incoming.classSchedule.forEach((cls) => {
    if (existingScheduleIds.has(cls.id) || state.classSchedule.length >= MAX_SCHEDULE_ITEMS) return;
    existingScheduleIds.add(cls.id);
    const resolvedFolderId = cls.folderId && existingFolderIds.has(cls.folderId) ? cls.folderId : null;
    state.classSchedule.push({
      ...cls,
      folderId: resolvedFolderId,
    });
    if (cls.day === 7) state.scheduleShowSunday = true;
    addedSchedule += 1;
  });
  state.classSchedule.sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    const sA = parseTimeToMinutes(a.startTime) ?? 0;
    const sB = parseTimeToMinutes(b.startTime) ?? 0;
    if (sA !== sB) return sA - sB;
    const eA = parseTimeToMinutes(a.endTime) ?? 0;
    const eB = parseTimeToMinutes(b.endTime) ?? 0;
    return eA - eB;
  });

  syncLegacyNotesFromQuickNotes(state);
  const res = trySaveState();
  if (!res.ok) {
    if (previousRaw !== null) {
      localStorage.setItem(STORAGE_KEY, previousRaw);
      loadState();
    }
    return { error: 'Penyimpanan browser penuh. Penggabungan dibatalkan.' };
  }

  return { addedTasks, addedNotes, updatedNotes, addedFolders, addedCategories, addedSchedule };
}

export function applyPendingBackupImport(mode = 'replace') {
  if (!ui.pendingBackupImport || !ui.pendingBackupImport.payload) return;
  const payload = ui.pendingBackupImport.payload;

  if (mode === 'merge') {
    const summary = mergeBackupPayload(payload);
    if (summary.error) {
      hooks.showToast(summary.error, 'error');
      return;
    }
    cancelPendingBackupImport(false);
    hooks.closePopover();
    hooks.closePeekDrawer();
    hooks.closeSchedulePeekDrawer();
    hooks.renderAll();
    flashSaveIndicator();
    ui.backupGeneration += 1;
    clearUndoStack();
    hooks.clearAllToasts();

    const parts = [];
    if (summary.addedTasks > 0) parts.push(`${summary.addedTasks} tugas`);
    if (summary.addedNotes > 0) parts.push(`${summary.addedNotes} catatan`);
    if (summary.addedSchedule > 0) parts.push(`${summary.addedSchedule} jadwal kelas`);
    if (summary.addedFolders > 0) parts.push(`${summary.addedFolders} folder`);
    if (summary.addedCategories > 0) parts.push(`${summary.addedCategories} kategori`);
    const noteUpdateText = summary.updatedNotes > 0 ? `, ${summary.updatedNotes} catatan diperbarui` : '';
    const msg =
      parts.length > 0
        ? `Data digabungkan: +${parts.join(', ')}${noteUpdateText}.`
        : summary.updatedNotes > 0
          ? `Data digabungkan: ${summary.updatedNotes} catatan diperbarui.`
          : 'Data sudah sinkron, tidak ada item baru yang perlu ditambahkan.';
    hooks.showToast(msg);
    return;
  }

  const previousRaw = localStorage.getItem(STORAGE_KEY);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    hooks.showToast('Penyimpanan browser penuh. Import dibatalkan.', 'error');
    return;
  }

  cancelPendingBackupImport(false);
  loadState();
  state.activePage = 'profile';
  if (!saveStateSilent() && previousRaw !== null) {
    localStorage.setItem(STORAGE_KEY, previousRaw);
  }

  ui.searchQuery = '';
  if (dom.dbSearchInput) dom.dbSearchInput.value = '';
  const focus = parseYMD(state.focusDate);
  ui.calendarViewYear = focus.getFullYear();
  ui.calendarViewMonth = focus.getMonth();
  hooks.closePopover();
  hooks.closePeekDrawer();
  hooks.closeSchedulePeekDrawer();
  hooks.syncFocusTaskAfterImport();
  hooks.renderAll();
  flashSaveIndicator();
  ui.backupGeneration += 1;
  clearUndoStack();
  hooks.clearAllToasts();
  const schedCount = Array.isArray(state.classSchedule) ? state.classSchedule.length : 0;
  const schedNotice = schedCount > 0 ? ` & ${schedCount} jadwal kelas` : '';
  hooks.showToast(`Backup diimpor (replace): ${state.tasks.length} tugas${schedNotice} dipulihkan.`);
}

export function stageBackupImportFile(file) {
  if (!file) return;
  if (file.size > MAX_BACKUP_BYTES) {
    cancelPendingBackupImport(false);
    hooks.showToast('File backup terlalu besar (maksimal 12 MB).', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onerror = () => {
    cancelPendingBackupImport(false);
    hooks.showToast('Gagal membaca file backup.', 'error');
  };
  reader.onload = () => {
    let parsed;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch {
      cancelPendingBackupImport(false);
      hooks.showToast('File bukan JSON yang valid.', 'error');
      return;
    }

    const result = extractBackupPayload(parsed);
    if (result.error) {
      cancelPendingBackupImport(false);
      hooks.showToast(`Import dibatalkan. ${result.error}`, 'error');
      return;
    }

    const fileName = file.name || 'backup.json';
    const taskCount = result.payload.tasks.length;
    const doneCount = result.payload.tasks.filter((t) => t.status === 'done').length;
    const noteCount = Array.isArray(result.payload.quickNotes) ? result.payload.quickNotes.length : 0;
    const folderCount = Array.isArray(result.payload.folders) ? result.payload.folders.length : 1;
    const catCount = Array.isArray(result.payload.categories) ? result.payload.categories.length : DEFAULT_CATEGORIES.length;
    const scheduleCount = Array.isArray(result.payload.classSchedule) ? result.payload.classSchedule.length : 0;

    ui.pendingBackupImport = {
      payload: result.payload,
      fileName,
      taskCount,
      doneCount,
    };

    dom.importConfirmSummary.textContent =
      `File "${fileName}" berisi ${taskCount} tugas (${doneCount} selesai), ${noteCount} catatan, ${scheduleCount} jadwal kelas, ${folderCount} folder, dan ${catCount} kategori. Pilih "Gabungkan Data (Merge)" untuk menambah item baru tanpa menghapus data lokal, atau "Timpa Semua Data" untuk mengganti penuh.`;
    dom.importConfirmBox.hidden = false;
    window.requestAnimationFrame(() => {
      dom.importConfirmBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      dom.importConfirmCancelBtn.focus();
    });
  };
  reader.readAsText(file);
}

// =========================================
// Custom Categories CRUD
// =========================================
export function getDefaultCategoryName() {
  const umum = state.categories.find((c) => c.name.toLowerCase() === 'umum');
  if (umum) return umum.name;
  const harian = state.categories.find((c) => c.name.toLowerCase() === 'harian');
  if (harian) return harian.name;
  return state.categories[0] ? state.categories[0].name : 'Umum';
}

export function getCategoryByName(name) {
  if (typeof name !== 'string' || !name.trim()) return state.categories[0] || DEFAULT_CATEGORIES[0];
  const lower = name.trim().toLowerCase();
  return (
    state.categories.find((c) => c.name.toLowerCase() === lower) ||
    state.categories[0] ||
    DEFAULT_CATEGORIES[0]
  );
}

export function getCategoryColorKey(name) {
  const cat = getCategoryByName(name);
  return normalizeCategoryColor(cat && cat.color, 'slate');
}

export function createCategory({ name, color }) {
  const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
  if (!cleanedName) {
    hooks.showToast('Nama kategori tidak boleh kosong.', 'warning');
    return null;
  }
  if (state.categories.some((c) => c.name.toLowerCase() === cleanedName.toLowerCase())) {
    hooks.showToast(`Kategori "${cleanedName}" sudah ada.`, 'warning');
    return null;
  }
  if (state.categories.length >= MAX_CATEGORIES) {
    hooks.showToast(`Maksimal ${MAX_CATEGORIES} kategori.`, 'warning');
    return null;
  }

  const validColor = normalizeCategoryColor(color, 'ocean');
  const newCategory = {
    id: `cat_${generateId().slice(0, 10)}`,
    name: cleanedName,
    color: validColor,
  };
  state.categories.push(newCategory);
  ui.categoryUiState.creating = false;
  ui.categoryUiState.editingId = null;
  ui.categoryUiState.deletingId = null;
  saveState();
  hooks.renderAll();
  hooks.showToast(`Kategori "${newCategory.name}" ditambahkan.`);
  return newCategory;
}

export function updateCategory(catId, { name, color }) {
  const category = state.categories.find((c) => c.id === catId);
  if (!category) return false;
  const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 24) : '';
  if (!cleanedName) {
    hooks.showToast('Nama kategori tidak boleh kosong.', 'warning');
    return false;
  }
  const duplicate = state.categories.some(
    (c) => c.id !== catId && c.name.toLowerCase() === cleanedName.toLowerCase()
  );
  if (duplicate) {
    hooks.showToast(`Kategori "${cleanedName}" sudah digunakan.`, 'warning');
    return false;
  }

  const oldName = category.name;
  category.name = cleanedName;
  const validColor = normalizeCategoryColor(color, '');
  if (validColor) {
    category.color = validColor;
  }

  if (oldName !== cleanedName) {
    state.tasks.forEach((t) => {
      if (t.category === oldName) t.category = cleanedName;
    });
    if (state.categoryFilter === oldName) state.categoryFilter = cleanedName;
    if (ui.quickAddDraft.category === oldName) ui.quickAddDraft.category = cleanedName;
  }

  ui.categoryUiState.editingId = null;
  saveState();
  hooks.renderAll();
  hooks.showToast(`Kategori "${category.name}" diperbarui.`);
  return true;
}

export function deleteCategory(catId) {
  if (state.categories.length <= 1) {
    hooks.showToast('Minimal harus ada satu kategori aktif.', 'warning');
    return;
  }
  const idx = state.categories.findIndex((c) => c.id === catId);
  if (idx === -1) return;

  const removed = { ...state.categories[idx] };
  const fallback =
    state.categories.find((c) => c.id !== catId && c.name.toLowerCase() === 'umum') ||
    state.categories.find((c) => c.id !== catId);
  const fallbackName = fallback ? fallback.name : 'Umum';

  const affectedTaskIds = [];
  state.tasks.forEach((t) => {
    if (t.category === removed.name) {
      t.category = fallbackName;
      affectedTaskIds.push(t.id);
    }
  });

  state.categories.splice(idx, 1);
  if (state.categoryFilter === removed.name) {
    state.categoryFilter = 'all';
  }
  if (ui.quickAddDraft.category === removed.name) {
    ui.quickAddDraft.category = getDefaultCategoryName();
    ui.quickAddDraft.categoryTouched = false;
  }
  ui.categoryUiState.deletingId = null;

  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    if (state.categories.some((c) => c.id === removed.id)) return;
    state.categories.splice(Math.min(idx, state.categories.length), 0, { ...removed });
    state.tasks.forEach((t) => {
      if (affectedTaskIds.includes(t.id)) {
        t.category = removed.name;
      }
    });
    saveState();
    hooks.renderAll();
  });

  const movedNote = affectedTaskIds.length > 0 ? ` (${affectedTaskIds.length} tugas dipindah ke ${fallbackName})` : '';
  hooks.showToast(`Kategori "${removed.name}" dihapus${movedNote}.`, {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

// =========================================
// Task, Subtask & Navigation Mutations
// =========================================
export function addTask({
  text,
  category = '',
  status = 'todo',
  dueDate = null,
  isPriority = false,
  folderId = null,
  recurrence = 'none',
  notes = '',
  subtasks = [],
}) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const validStatus = STATUSES.some((s) => s.key === status) ? status : 'todo';
  const validRecurrence = RECURRENCE_OPTIONS.some((r) => r.key === recurrence) ? recurrence : 'none';
  const canPin = isPriority && validStatus !== 'done' && getPriorityCount() < MAX_PRIORITIES;
  const resolvedFolderId =
    typeof folderId === 'string' && state.folders.some((f) => f.id === folderId)
      ? folderId
      : state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
        ? state.activeFolderId
        : DEFAULT_FOLDER_ID;
  const matchedCat = category ? getCategoryByName(category).name : getDefaultCategoryName();

  const newTask = {
    id: generateId(),
    text: trimmed,
    category: matchedCat,
    status: validStatus,
    folderId: resolvedFolderId,
    recurrence: validRecurrence,
    dueDate: isValidYMD(dueDate) ? dueDate : null,
    isPriority: canPin,
    archived: false,
    createdAt: Date.now(),
    completedAt: validStatus === 'done' ? Date.now() : null,
    notes: typeof notes === 'string' ? notes : '',
    subtasks: normalizeSubtasks(subtasks),
  };

  state.tasks.push(newTask);
  saveState();
  hooks.renderAll();
  return newTask;
}

export function completeRecurringTask(task) {
  const prevSnapshot = {
    status: task.status,
    dueDate: task.dueDate,
    isPriority: task.isPriority,
    archived: task.archived,
    completedAt: task.completedAt || null,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks.map((s) => ({ ...s })) : [],
  };

  const completedCopyId = generateId();
  const completedAtNow = Date.now();
  const completedCopy = {
    id: completedCopyId,
    text: task.text,
    category: task.category,
    status: 'done',
    folderId: task.folderId || DEFAULT_FOLDER_ID,
    recurrence: 'none',
    dueDate: task.dueDate || getTodayYMD(),
    isPriority: false,
    archived: true,
    createdAt: completedAtNow,
    completedAt: completedAtNow,
    notes: typeof task.notes === 'string' ? task.notes : '',
    subtasks: prevSnapshot.subtasks.map((s) => ({ ...s })),
  };
  state.tasks.push(completedCopy);

  const nextDue = getNextRecurrenceDueDate(task.dueDate, task.recurrence);
  task.dueDate = nextDue;
  task.status = 'todo';
  task.archived = false;
  task.completedAt = null;
  task.isPriority = false;
  task.subtasks = Array.isArray(task.subtasks)
    ? task.subtasks.map((s) => ({ ...s, done: false }))
    : [];

  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    const copyIdx = state.tasks.findIndex((t) => t.id === completedCopyId);
    if (copyIdx !== -1) state.tasks.splice(copyIdx, 1);
    const active = state.tasks.find((t) => t.id === task.id);
    if (active) {
      active.status = prevSnapshot.status;
      active.dueDate = prevSnapshot.dueDate;
      active.archived = prevSnapshot.archived;
      active.completedAt = prevSnapshot.completedAt;
      active.subtasks = prevSnapshot.subtasks.map((s) => ({ ...s }));
      active.isPriority = prevSnapshot.isPriority && getPriorityCount() < MAX_PRIORITIES;
    }
    saveState();
    hooks.renderAll();
  });

  hooks.showToast(
    `Tugas selesai & dijadwalkan ulang ke ${formatShortDueDate(nextDue)} (${getRecurrenceLabel(task.recurrence)}).`,
    {
      type: 'info',
      actionLabel: 'Batalkan',
      onAction: () => runUndoEntry(undoId),
    }
  );
  return 'recurring-completed';
}

export function toggleTaskDone(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return null;

  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  if (nextStatus === 'done' && task.recurrence && task.recurrence !== 'none' && !task.archived) {
    return completeRecurringTask(task);
  }

  task.status = nextStatus;
  if (nextStatus === 'done') {
    task.completedAt = Date.now();
    if (task.isPriority) task.isPriority = false;
  } else {
    task.archived = false;
    task.completedAt = null;
  }
  saveState();
  hooks.renderAll();
  return 'updated';
}

export function updateTaskStatus(taskId, nextStatus) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || task.status === nextStatus) return null;

  if (nextStatus === 'done' && task.recurrence && task.recurrence !== 'none' && !task.archived) {
    return completeRecurringTask(task);
  }

  task.status = nextStatus;
  if (nextStatus === 'done') {
    task.completedAt = Date.now();
    if (task.isPriority) task.isPriority = false;
  } else {
    task.archived = false;
    task.completedAt = null;
  }
  saveState();
  hooks.renderAll();
  return 'updated';
}

export function updateTaskRecurrence(taskId, nextRecurrence) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  if (!RECURRENCE_OPTIONS.some((r) => r.key === nextRecurrence) || task.recurrence === nextRecurrence) return;

  task.recurrence = nextRecurrence;
  saveState();
  hooks.renderAll();
}

export function updateTaskCategory(taskId, nextCategory) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  const resolved = getCategoryByName(nextCategory).name;
  if (task.category === resolved) return;

  task.category = resolved;
  saveState();
  hooks.renderAll();
}

export function updateTaskDueDate(taskId, nextYMD) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  const valid = nextYMD && isValidYMD(nextYMD) ? nextYMD : null;
  if (task.dueDate === valid) return;

  task.dueDate = valid;
  saveState();
  hooks.renderAll();
}

export function updateFocusDate(nextYMD) {
  const valid = nextYMD && isValidYMD(nextYMD) ? nextYMD : getTodayYMD();
  state.focusDate = valid;
  const dt = parseYMD(valid);
  ui.calendarViewYear = dt.getFullYear();
  ui.calendarViewMonth = dt.getMonth();
  saveState();
  hooks.renderAll();
}

export function toggleTaskPin(taskId, { notifyOnLimit = false } = {}) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  if (!task.isPriority && task.status === 'done') {
    if (notifyOnLimit) {
      hooks.showToast('Tugas yang sudah selesai tidak dapat dijadikan Prioritas Hari Ini.', 'warning');
    }
    return;
  }
  if (!task.isPriority && getPriorityCount() >= MAX_PRIORITIES) {
    if (notifyOnLimit) {
      hooks.showToast(
        `Kuota Prioritas Hari Ini penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES}). Lepas salah satu prioritas terlebih dahulu.`,
        'warning'
      );
    }
    return;
  }

  task.isPriority = !task.isPriority;
  saveState();
  hooks.renderAll();
}

export function deleteTask(taskId) {
  const idx = state.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return;

  const [removed] = state.tasks.splice(idx, 1);
  const snapshot = {
    ...removed,
    subtasks: Array.isArray(removed.subtasks) ? removed.subtasks.map((s) => ({ ...s })) : [],
  };
  if (ui.activePeekTaskId === taskId) {
    hooks.closePeekDrawer();
  }
  hooks.clearFocusTaskIfDeleted(taskId);
  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    if (state.tasks.some((t) => t.id === snapshot.id)) return;
    const restored = {
      ...snapshot,
      subtasks: snapshot.subtasks.map((s) => ({ ...s })),
    };
    if (restored.status === 'done' || (restored.isPriority && getPriorityCount() >= MAX_PRIORITIES)) {
      restored.isPriority = false;
    }
    state.tasks.splice(Math.min(idx, state.tasks.length), 0, restored);
    saveState();
    hooks.renderAll();
  });

  hooks.showToast('Tugas dihapus.', {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function clearCompletedArchive() {
  const removedEntries = [];
  state.tasks.forEach((task, index) => {
    if (task.status === 'done') {
      removedEntries.push({
        task: {
          ...task,
          subtasks: Array.isArray(task.subtasks) ? task.subtasks.map((s) => ({ ...s })) : [],
        },
        index,
      });
    }
  });
  if (removedEntries.length === 0) return;

  if (ui.activePeekTaskId && removedEntries.some((entry) => entry.task.id === ui.activePeekTaskId)) {
    hooks.closePeekDrawer();
  }
  removedEntries.forEach((entry) => hooks.clearFocusTaskIfDeleted(entry.task.id));
  state.tasks = state.tasks.filter((t) => t.status !== 'done');
  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    removedEntries.forEach(({ task, index }) => {
      if (state.tasks.some((t) => t.id === task.id)) return;
      const restored = {
        ...task,
        subtasks: task.subtasks.map((s) => ({ ...s })),
      };
      if (restored.status === 'done' || (restored.isPriority && getPriorityCount() >= MAX_PRIORITIES)) {
        restored.isPriority = false;
      }
      state.tasks.splice(Math.min(index, state.tasks.length), 0, restored);
    });
    saveState();
    hooks.renderAll();
  });

  hooks.showToast(`${removedEntries.length} tugas selesai dibersihkan.`, {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function archiveAllCompletedTasks() {
  const scoped = state.activeFolderId === 'all'
    ? state.tasks
    : state.tasks.filter((t) => t.folderId === state.activeFolderId);
  const targets = scoped.filter((t) => t.status === 'done' && !t.archived);
  if (targets.length === 0) return;

  const targetIds = targets.map((t) => t.id);
  targets.forEach((t) => {
    t.archived = true;
  });
  if (ui.activePeekTaskId && targetIds.includes(ui.activePeekTaskId)) {
    hooks.closePeekDrawer();
  }
  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    state.tasks.forEach((t) => {
      if (targetIds.includes(t.id)) {
        t.archived = false;
      }
    });
    saveState();
    hooks.renderAll();
  });

  hooks.showToast(`${targetIds.length} tugas selesai diarsipkan.`, {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function duplicateTask(taskId) {
  const idx = state.tasks.findIndex((t) => t.id === taskId);
  if (idx === -1) return null;
  const source = state.tasks[idx];
  const clonedText = `${source.text} (Salinan)`.slice(0, 180);
  const cloned = {
    id: generateId(),
    text: clonedText,
    category: source.category,
    status: source.status === 'done' ? 'todo' : source.status,
    folderId: source.folderId || DEFAULT_FOLDER_ID,
    recurrence: source.recurrence || 'none',
    dueDate: source.dueDate,
    isPriority: false,
    archived: false,
    createdAt: Date.now(),
    completedAt: null,
    notes: typeof source.notes === 'string' ? source.notes : '',
    subtasks: Array.isArray(source.subtasks)
      ? source.subtasks.map((s) => ({
          id: generateId(),
          text: s.text,
          done: Boolean(s.done),
        }))
      : [],
  };

  state.tasks.splice(idx + 1, 0, cloned);
  saveState();
  hooks.renderAll();
  hooks.openPeekDrawer(cloned.id);
  hooks.showToast('Tugas diduplikat.');
  return cloned;
}

export function reorderTasks(sourceId, targetId, insertAfter) {
  if (sourceId === targetId) return;
  const fromIdx = state.tasks.findIndex((t) => t.id === sourceId);
  const toIdx = state.tasks.findIndex((t) => t.id === targetId);
  if (fromIdx === -1 || toIdx === -1) return;

  const [moved] = state.tasks.splice(fromIdx, 1);
  const updatedTargetIdx = state.tasks.findIndex((t) => t.id === targetId);
  const insertIdx = insertAfter ? updatedTargetIdx + 1 : updatedTargetIdx;
  state.tasks.splice(insertIdx, 0, moved);

  saveState();
  hooks.renderAll();
}

export function addSubtask(taskId, text) {
  const task = state.tasks.find((t) => t.id === taskId);
  const trimmed = text.trim().slice(0, 180);
  if (!task || !trimmed) return;
  if (!Array.isArray(task.subtasks)) task.subtasks = [];
  if (task.subtasks.length >= MAX_SUBTASKS) {
    hooks.showToast(`Maksimal ${MAX_SUBTASKS} sub-tugas per tugas.`, 'error');
    return;
  }
  task.subtasks.push({ id: generateId(), text: trimmed, done: false });
  saveState();
  hooks.renderAll();
}

export function toggleSubtaskDone(taskId, subtaskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || !Array.isArray(task.subtasks)) return;
  const sub = task.subtasks.find((s) => s.id === subtaskId);
  if (!sub) return;
  sub.done = !sub.done;
  saveState();
  hooks.renderAll();
}

export function deleteSubtask(taskId, subtaskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || !Array.isArray(task.subtasks)) return;
  const idx = task.subtasks.findIndex((s) => s.id === subtaskId);
  if (idx === -1) return;
  task.subtasks.splice(idx, 1);
  saveState();
  hooks.renderAll();
}

export function setPage(page) {
  if (!['tasks', 'notes', 'schedule', 'archive', 'profile'].includes(page)) return;
  if (page !== 'profile') {
    cancelPendingBackupImport(false);
  }
  hooks.closeFocusMode();
  hooks.closePeekDrawer();
  hooks.closeSchedulePeekDrawer();
  state.activePage = page;
  hooks.closeMobileSidebar();
  saveStateSilent();
  hooks.renderAll();
}

export function setView(view) {
  if (!['list', 'board', 'calendar'].includes(view) || state.activeView === view) return;
  state.activeView = view;
  saveStateSilent();
  hooks.renderDatabase();
}
