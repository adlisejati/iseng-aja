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
  STATUSES,
  DAY_STATUSES,
  THEMES,
  ACCENTS,
  SORT_MODES,
  DUE_FILTERS,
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
} from './constants.js';
import {
  generateId,
  sanitizeLinkURL,
  getTodayYMD,
  isValidYMD,
  parseYMD,
  addDaysYMD,
} from './utils.js';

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
    pageArchive: byId('page-archive'),
    pageProfile: byId('page-profile'),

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
    statsCollapsedSummary: byId('stats-collapsed-summary'),
    statsPanelBody: byId('stats-panel-body'),
    dashStatDone: byId('dash-stat-done'),
    dashStatDonePct: byId('dash-stat-done-pct'),
    dashStatDoneSub: byId('dash-stat-done-sub'),
    dashStatIncomplete: byId('dash-stat-incomplete'),
    dashStatIncompleteSub: byId('dash-stat-incomplete-sub'),
    dashStatOverdueCard: byId('dash-stat-overdue-card'),
    dashStatOverdue: byId('dash-stat-overdue'),
    dashStatOverdueSub: byId('dash-stat-overdue-sub'),
    dashStatFocusMins: byId('dash-stat-focus-mins'),
    dashStatFocusSessions: byId('dash-stat-focus-sessions'),
    dashStackedBar: byId('dash-stacked-bar'),
    dashSegDone: byId('dash-seg-done'),
    dashSegProgress: byId('dash-seg-progress'),
    dashSegTodo: byId('dash-seg-todo'),
    dashSegDoneCount: byId('dash-seg-done-count'),
    dashSegProgressCount: byId('dash-seg-progress-count'),
    dashSegTodoCount: byId('dash-seg-todo-count'),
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
    overdueIndicator: byId('overdue-indicator'),
    overdueIndicatorText: byId('overdue-indicator-text'),
    quickAddBar: byId('quick-add-bar'),
    quickAddInput: byId('quick-add-input'),
    quickAddSubmitBtn: byId('quick-add-submit-btn'),
    quickAddChips: byId('quick-add-chips'),
    quickPriorityChip: byId('quick-priority-chip'),
    quickFolderChip: byId('quick-folder-chip'),
    quickFolderDot: byId('quick-folder-dot'),
    quickFolderLabel: byId('quick-folder-label'),
    dbSearchInput: byId('db-search-input'),
    dbSearchClear: byId('db-search-clear'),
    toolbarNewBtn: byId('toolbar-new-btn'),

    viewList: byId('view-list'),
    dbTaskList: byId('db-task-list'),
    listEmptyState: byId('list-empty-state'),
    listEmptyTitle: byId('list-empty-title'),
    listEmptyDesc: byId('list-empty-desc'),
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
    openFullNotesBtn: byId('open-full-notes-btn'),
    fullNotesEditor: byId('full-notes-editor'),
    allFoldersNotesList: byId('all-folders-notes-list'),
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
    profileCoverControls: byId('profile-cover-controls'),
    profileBgControls: byId('profile-bg-controls'),
    exportBackupBtn: byId('export-backup-btn'),
    importBackupBtn: byId('import-backup-btn'),
    importFileInput: byId('import-file-input'),
    importConfirmBox: byId('import-confirm-box'),
    importConfirmSummary: byId('import-confirm-summary'),
    importConfirmApplyBtn: byId('import-confirm-apply-btn'),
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
    peekPriorityToggle: byId('peek-priority-toggle'),
    peekPriorityNote: byId('peek-priority-note'),
    peekSubtaskCount: byId('peek-subtask-count'),
    peekSubtaskProgress: byId('peek-subtask-progress'),
    peekSubtaskProgressFill: byId('peek-subtask-progress-fill'),
    peekSubtaskList: byId('peek-subtask-list'),
    peekSubtaskAddSlot: byId('peek-subtask-add-slot'),
    peekNotesEditor: byId('peek-notes-editor'),

    cmdOverlay: byId('cmd-overlay'),
    cmdInput: byId('cmd-input'),
    cmdResults: byId('cmd-results'),

    focusOverlay: byId('focus-overlay'),
    focusTodayBadge: byId('focus-today-badge'),
    focusSoundBtn: byId('focus-sound-btn'),
    focusSoundIcon: byId('focus-sound-icon'),
    focusSoundLabel: byId('focus-sound-label'),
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
  renderProfile: () => {},
  renderProfileAppearance: () => {},
  renderShellPreferences: () => {},
  applyCoverAndBackgroundPreferences: () => {},
  renderFocusMode: () => {},
  renderFocusMiniPill: () => {},
  openFocusMode: () => {},
  closeFocusMode: () => {},
  openPeekDrawer: () => {},
  closePeekDrawer: () => {},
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
  quickAddDraft: {
    duePreset: null, // 'today' | 'tomorrow' | 'week' | null
    isPriority: false,
    category: 'Harian',
    categoryTouched: false,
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
  const validColorKeys = new Set(FOLDER_COLORS.map((c) => c.key));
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
        color: validColorKeys.has(item.color) ? item.color : 'slate',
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

export function createStarterState() {
  const now = Date.now();
  const today = getTodayYMD();
  const tomorrow = addDaysYMD(today, 1);
  const starterNotes =
    'Catatan singkat hari ini:\n- Fokus selesaikan latihan binary tree & graph traversal sebelum malam.\n- Cek ulang penanganan timeout pada endpoint auth setelah refactor selesai.\n- Siapkan daftar pertanyaan untuk sesi asistensi besok pagi.';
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
    accent: 'ocean',
    sortMode: 'manual',
    dueFilter: 'all',
    statsCollapsed: false,
    focusSoundEnabled: true,
    focusStats: {},
    folders: [createDefaultFolder()],
    folderNotes: {
      [DEFAULT_FOLDER_ID]: { content: starterNotes, updatedAt: now },
    },
    profile: createDefaultProfile(),
    tasks: [
      {
        id: 'starter-1',
        text: 'Review materi Algoritma & Struktur Data untuk kuis besok',
        category: 'Kuliah',
        status: 'in-progress',
        folderId: DEFAULT_FOLDER_ID,
        dueDate: today,
        isPriority: true,
        archived: false,
        createdAt: now - 3600000 * 3,
        notes: 'Fokus pada kompleksitas waktu dan implementasi adjacency list.',
        subtasks: [
          { id: 'sub-1', text: 'Ringkas materi Binary Search Tree', done: true },
          { id: 'sub-2', text: 'Kerjakan 3 soal BFS & DFS', done: false },
          { id: 'sub-3', text: 'Cek ulang catatan kompleksitas Big-O', done: false },
        ],
      },
      {
        id: 'starter-2',
        text: 'Refactor komponen API client dan rapikan error handling',
        category: 'Coding',
        status: 'todo',
        folderId: DEFAULT_FOLDER_ID,
        dueDate: tomorrow,
        isPriority: false,
        archived: false,
        createdAt: now - 3600000 * 2,
        notes: '',
        subtasks: [],
      },
      {
        id: 'starter-3',
        text: 'Rapikan meja kerja dan susun jadwal belajar minggu ini',
        category: 'Harian',
        status: 'done',
        folderId: DEFAULT_FOLDER_ID,
        dueDate: today,
        isPriority: false,
        archived: false,
        createdAt: now - 3600000,
        notes: '',
        subtasks: [],
      },
    ],
    notes: starterNotes,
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

    const folders = normalizeFolders(parsed.folders);
    const validFolderIds = new Set(folders.map((f) => f.id));
    const activeFolderId =
      typeof parsed.activeFolderId === 'string' && validFolderIds.has(parsed.activeFolderId)
        ? parsed.activeFolderId
        : 'all';

    const validStatusKeys = STATUSES.map((s) => s.key);
    const tasks = Array.isArray(parsed.tasks)
      ? parsed.tasks
          .filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string')
          .map((item) => ({
            id: item.id,
            text: item.text.trim(),
            category: CATEGORIES.includes(item.category) ? item.category : 'Harian',
            status: validStatusKeys.includes(item.status) ? item.status : 'todo',
            folderId: typeof item.folderId === 'string' && validFolderIds.has(item.folderId) ? item.folderId : DEFAULT_FOLDER_ID,
            dueDate: isValidYMD(item.dueDate) ? item.dueDate : null,
            isPriority: Boolean(item.isPriority),
            archived: (validStatusKeys.includes(item.status) ? item.status : 'todo') === 'done' && Boolean(item.archived),
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
            notes: typeof item.notes === 'string' ? item.notes : '',
            subtasks: normalizeSubtasks(item.subtasks),
          }))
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
    const folderNotes = normalizeFolderNotes(parsed.folderNotes, legacyNotes, legacyNotesUpdatedAt, validFolderIds);
    const defaultNoteEntry = folderNotes[DEFAULT_FOLDER_ID] || { content: legacyNotes, updatedAt: legacyNotesUpdatedAt };
    const validCoverPositions = COVER_POSITIONS.map((p) => p.key);

    state = {
      pageTitle: typeof parsed.pageTitle === 'string' && parsed.pageTitle.trim() ? parsed.pageTitle.trim() : 'Daily Tasks',
      notesTitle: typeof parsed.notesTitle === 'string' && parsed.notesTitle.trim() ? parsed.notesTitle.trim() : 'Catatan Kilat',
      focusDate: isValidYMD(parsed.focusDate) ? parsed.focusDate : getTodayYMD(),
      activePage: ['tasks', 'notes', 'archive', 'profile'].includes(parsed.activePage) ? parsed.activePage : 'tasks',
      activeView: ['list', 'board', 'calendar'].includes(parsed.activeView) ? parsed.activeView : 'list',
      activeFolderId,
      categoryFilter: parsed.categoryFilter === 'all' || CATEGORIES.includes(parsed.categoryFilter) ? parsed.categoryFilter : 'all',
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
      accent: ACCENTS.some((a) => a.key === parsed.accent) ? parsed.accent : 'ocean',
      sortMode: SORT_MODES.some((s) => s.key === parsed.sortMode) ? parsed.sortMode : 'manual',
      dueFilter: DUE_FILTERS.includes(parsed.dueFilter) ? parsed.dueFilter : 'all',
      statsCollapsed: Boolean(parsed.statsCollapsed),
      focusSoundEnabled: typeof parsed.focusSoundEnabled === 'boolean' ? parsed.focusSoundEnabled : true,
      focusStats: normalizeFocusStats(parsed.focusStats),
      folders,
      folderNotes,
      profile: normalizeProfile(parsed.profile),
      tasks,
      notes: defaultNoteEntry.content,
      notesUpdatedAt: defaultNoteEntry.updatedAt,
    };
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
  return {
    minutes: entry && Number.isFinite(entry.minutes) ? entry.minutes : 0,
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
  hooks.renderShellPreferences();
  hooks.renderProfileAppearance();
}

export function setAccent(accentKey) {
  if (!ACCENTS.some((a) => a.key === accentKey) || state.accent === accentKey) return;
  state.accent = accentKey;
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
  const payload = {
    format: 'daily-workspace-backup',
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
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
      (t.archived !== undefined && typeof t.archived !== 'boolean')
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
  if (payload.folders !== undefined && !Array.isArray(payload.folders)) {
    return { error: 'Daftar folder pada backup tidak valid.' };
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

export function applyPendingBackupImport() {
  if (!ui.pendingBackupImport || !ui.pendingBackupImport.payload) return;
  const payload = ui.pendingBackupImport.payload;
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
  hooks.syncFocusTaskAfterImport();
  hooks.renderAll();
  flashSaveIndicator();
  ui.backupGeneration += 1;
  clearUndoStack();
  hooks.clearAllToasts();
  hooks.showToast(`Backup diimpor: ${state.tasks.length} tugas dipulihkan.`);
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
    ui.pendingBackupImport = {
      payload: result.payload,
      fileName,
      taskCount,
      doneCount,
    };

    dom.importConfirmSummary.textContent =
      `File "${fileName}" berisi ${taskCount} tugas (${doneCount} selesai). Mengimpor akan menimpa seluruh ${state.tasks.length} tugas, catatan, dan preferensi yang aktif saat ini.`;
    dom.importConfirmBox.hidden = false;
    window.requestAnimationFrame(() => {
      dom.importConfirmBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      dom.importConfirmCancelBtn.focus();
    });
  };
  reader.readAsText(file);
}

// =========================================
// Task, Subtask & Navigation Mutations
// =========================================
export function addTask({ text, category = 'Harian', status = 'todo', dueDate = null, isPriority = false, folderId = null }) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const validStatus = STATUSES.some((s) => s.key === status) ? status : 'todo';
  const canPin = isPriority && validStatus !== 'done' && getPriorityCount() < MAX_PRIORITIES;
  const resolvedFolderId =
    typeof folderId === 'string' && state.folders.some((f) => f.id === folderId)
      ? folderId
      : state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
        ? state.activeFolderId
        : DEFAULT_FOLDER_ID;
  const newTask = {
    id: generateId(),
    text: trimmed,
    category: CATEGORIES.includes(category) ? category : 'Harian',
    status: validStatus,
    folderId: resolvedFolderId,
    dueDate: isValidYMD(dueDate) ? dueDate : null,
    isPriority: canPin,
    archived: false,
    createdAt: Date.now(),
    notes: '',
    subtasks: [],
  };

  state.tasks.push(newTask);
  saveState();
  hooks.renderAll();
  return newTask;
}

export function toggleTaskDone(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  const nextStatus = task.status === 'done' ? 'todo' : 'done';
  task.status = nextStatus;
  if (nextStatus === 'done') {
    if (task.isPriority) task.isPriority = false;
  } else {
    task.archived = false;
  }
  saveState();
  hooks.renderAll();
}

export function updateTaskStatus(taskId, nextStatus) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || task.status === nextStatus) return;

  task.status = nextStatus;
  if (nextStatus === 'done') {
    if (task.isPriority) task.isPriority = false;
  } else {
    task.archived = false;
  }
  saveState();
  hooks.renderAll();
}

export function updateTaskCategory(taskId, nextCategory) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || task.category === nextCategory) return;

  task.category = nextCategory;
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
    dueDate: source.dueDate,
    isPriority: false,
    archived: false,
    createdAt: Date.now(),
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
  if (!['tasks', 'notes', 'archive', 'profile'].includes(page)) return;
  if (page !== 'profile') {
    cancelPendingBackupImport(false);
  }
  hooks.closeFocusMode();
  hooks.closePeekDrawer();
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
