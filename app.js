(() => {
  'use strict';

  const STORAGE_KEY = 'daily_workspace_notion_v2';
  const MAX_PRIORITIES = 3;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_FOLDER_ID = 'umum';
  const MAX_FOLDERS = 50;

  const FOLDER_ICONS = [
    { key: 'folder', label: 'Folder' },
    { key: 'book-open', label: 'Buku' },
    { key: 'briefcase', label: 'Kerja' },
    { key: 'code', label: 'Kode' },
    { key: 'home', label: 'Rumah' },
    { key: 'layers', label: 'Lapisan' },
  ];
  const FOLDER_COLORS = [
    { key: 'slate', label: 'Slate', varName: '--folder-slate' },
    { key: 'ocean', label: 'Biru', varName: '--folder-ocean' },
    { key: 'sage', label: 'Hijau', varName: '--folder-sage' },
    { key: 'amber', label: 'Amber', varName: '--folder-amber' },
    { key: 'terracotta', label: 'Terakota', varName: '--folder-terracotta' },
    { key: 'violet', label: 'Ungu', varName: '--folder-violet' },
  ];
  const COVER_POSITIONS = [
    { key: 'top', label: 'Atas' },
    { key: 'center', label: 'Tengah' },
    { key: 'bottom', label: 'Bawah' },
  ];
  const BG_OVERLAY_MIN = 55;
  const BG_OVERLAY_MAX = 95;
  const BG_OVERLAY_DEFAULT = 82;

  const CATEGORIES = ['Kuliah', 'Coding', 'Harian'];
  const STATUSES = [
    { key: 'todo', label: 'To Do' },
    { key: 'in-progress', label: 'In Progress' },
    { key: 'done', label: 'Done' },
  ];
  const DAY_STATUSES = ['Fokus', 'Santai', 'Padat', 'Selesai'];
  const COVER_PRESETS = [
    { id: 1, label: 'Graphite Grid', swatch: '#282828' },
    { id: 2, label: 'Slate Mist', swatch: '#2C3747' },
    { id: 3, label: 'Sage Dots', swatch: '#23362F' },
    { id: 4, label: 'Terracotta Dune', swatch: '#3B2A25' },
    { id: 5, label: 'Amber Linen', swatch: '#382F22' },
  ];
  const THEMES = [
    { key: 'warm-dark', label: 'Warm Dark', bg: '#191919', side: '#202020' },
    { key: 'midnight-slate', label: 'Midnight Slate', bg: '#12151C', side: '#181C25' },
    { key: 'warm-light', label: 'Warm Light', bg: '#FFFFFF', side: '#F7F6F3' },
  ];
  const ACCENTS = [
    { key: 'ocean', label: 'Ocean Blue', hex: '#2383E2' },
    { key: 'sage', label: 'Sage Green', hex: '#2D9D78' },
    { key: 'amber', label: 'Warm Amber', hex: '#D97706' },
    { key: 'terracotta', label: 'Terracotta', hex: '#D95D5D' },
    { key: 'violet', label: 'Muted Violet', hex: '#8B6CE8' },
  ];
  const SORT_MODES = [
    { key: 'manual', label: 'Manual (Default)' },
    { key: 'due', label: 'Tenggat Terdekat' },
    { key: 'priority', label: 'Prioritas Dulu' },
    { key: 'newest', label: 'Terbaru' },
  ];
  const DUE_FILTERS = ['all', 'today', 'overdue'];
  const MAX_SUBTASKS = 100;
  const MONTHS_FULL_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const WEEKDAYS_SHORT_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const PROFILE_ROLES = ['Fokus', 'Santai', 'Sibuk', 'Offline'];
  const PROFILE_LINK_KEYS = ['github', 'linkedin', 'website'];
  const AVATAR_SIZE = 256;
  const AVATAR_QUALITY = 0.8;
  const AVATAR_DATA_URL_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
  const MAX_AVATAR_SOURCE_BYTES = 10 * 1024 * 1024;
  const MAX_AVATAR_STORED_CHARS = 300000;
  const MAX_WORKSPACE_IMG_WIDTH = 1440;
  const MAX_WORKSPACE_IMG_HEIGHT = 2160;
  const WORKSPACE_IMG_QUALITY = 0.78;
  const MAX_WORKSPACE_IMG_SOURCE_BYTES = 15 * 1024 * 1024;
  const MAX_WORKSPACE_IMG_STORED_CHARS = 2200000;
  const MAX_BACKUP_BYTES = 12 * 1024 * 1024;
  const MAX_BACKUP_TASKS = 5000;
  const TOAST_DURATION_MS = 5000;
  const FOCUS_PRESETS = {
    focus: { key: 'focus', label: 'Fokus', minutes: 25 },
    deep: { key: 'deep', label: 'Deep Work', minutes: 50 },
    break: { key: 'break', label: 'Istirahat', minutes: 5 },
  };

  // =========================================
  // Profile Helpers (Validation & Normalization)
  // =========================================
  /**
   * Returns the normalized href for http(s) URLs, '' for empty input, or null when invalid.
   */
  function sanitizeLinkURL(value) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    if (!trimmed) return '';
    if (trimmed.length > 200 || !/^https?:\/\//i.test(trimmed)) return null;
    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
      if (!url.hostname) return null;
      return url.href;
    } catch {
      return null;
    }
  }

  function createDefaultProfile() {
    return {
      name: 'Pengguna',
      bio: '',
      avatar: null,
      role: 'Fokus',
      location: '',
      links: { github: '', linkedin: '', website: '' },
    };
  }

  function normalizeProfile(raw) {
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

  // Runtime transient UI state
  let searchQuery = '';
  let activePopover = null; // { type, triggerEl, taskId, target }
  let draggedTaskId = null;
  let dragSourceView = null; // 'list' | 'board' | 'calendar'
  let saveIndicatorTimer = null;
  let notesSaveTimer = null;
  let cmdItems = [];
  let cmdSelectedIndex = 0;
  let calendarViewYear = new Date().getFullYear();
  let calendarViewMonth = new Date().getMonth();
  let backupGeneration = 0;
  let activePeekTaskId = null;
  let peekNotesTimer = null;
  let peekCloseTimer = null;
  let pendingBackupImport = null;
  let cmdPreviousFocus = null;
  let shortcutsPreviousFocus = null;
  let focusPreviousFocus = null;
  let focusAudioCtx = null;
  let inlineNotesFolderId = DEFAULT_FOLDER_ID;
  const folderUiState = {
    creating: false,
    editingId: null,
    deletingId: null,
  };

  const quickAddDraft = {
    duePreset: null, // 'today' | 'tomorrow' | 'week' | null
    isPriority: false,
    category: 'Harian',
    categoryTouched: false,
    folderId: DEFAULT_FOLDER_ID,
    folderTouched: false,
  };

  const focusTimer = {
    isOpen: false,
    taskId: null,
    presetKey: 'focus', // 'focus' | 'deep' | 'break' | 'custom'
    sessionLabel: 'Fokus',
    durationSeconds: 25 * 60,
    remainingSeconds: 25 * 60,
    status: 'idle', // 'idle' | 'running' | 'paused'
    endTimestamp: null,
    intervalId: null,
  };

  function normalizeFocusStats(raw) {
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

  function normalizeSubtasks(raw) {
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

  function createDefaultFolder() {
    return {
      id: DEFAULT_FOLDER_ID,
      name: 'Umum',
      icon: 'folder',
      color: 'slate',
    };
  }

  function normalizeFolders(rawFolders) {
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

  function normalizeFolderNotes(rawFolderNotes, legacyNotes, legacyUpdatedAt, validFolderIds) {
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

  function normalizeWorkspaceImageDataUrl(value) {
    if (
      typeof value === 'string' &&
      value.length <= MAX_WORKSPACE_IMG_STORED_CHARS &&
      AVATAR_DATA_URL_PATTERN.test(value)
    ) {
      return value;
    }
    return null;
  }

  function clampBgOverlayOpacity(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return BG_OVERLAY_DEFAULT;
    return Math.max(BG_OVERLAY_MIN, Math.min(BG_OVERLAY_MAX, Math.round(num)));
  }

  // =========================================
  // Local Date Helpers (Zero UTC Shift)
  // =========================================
  function toYMD(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getTodayYMD() {
    return toYMD(new Date());
  }

  function isValidYMD(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function parseYMD(str) {
    if (!isValidYMD(str)) return new Date();
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDaysYMD(ymd, offsetDays) {
    const dt = parseYMD(ymd);
    dt.setDate(dt.getDate() + offsetDays);
    return toYMD(dt);
  }

  function isTaskOverdue(task) {
    return Boolean(task.dueDate && task.status !== 'done' && task.dueDate < getTodayYMD());
  }

  function formatShortDueDate(ymd) {
    if (!isValidYMD(ymd)) return '';
    const today = getTodayYMD();
    if (ymd === today) return 'Hari ini';
    if (ymd === addDaysYMD(today, 1)) return 'Besok';
    if (ymd === addDaysYMD(today, -1)) return 'Kemarin';

    const dt = parseYMD(ymd);
    const nowYear = new Date().getFullYear();
    const base = `${dt.getDate()} ${MONTHS_SHORT_ID[dt.getMonth()]}`;
    return dt.getFullYear() === nowYear ? base : `${base} ${dt.getFullYear()}`;
  }

  function getMonthGridCells(year, month) {
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0, Sunday = 6
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    const cells = [];
    for (let i = 0; i < totalCells; i += 1) {
      const dt = new Date(year, month, 1 - startOffset + i);
      cells.push({
        ymd: toYMD(dt),
        day: dt.getDate(),
        isOutside: dt.getMonth() !== month,
      });
    }
    return cells;
  }

  /**
   * Default Starter Data (seeded automatically when localStorage is empty)
   */
  function createStarterState() {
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

  let state = createStarterState();

  // DOM Cache
  const dom = {
    appShell: document.getElementById('app-shell'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarCollapseBtn: document.getElementById('sidebar-collapse-btn'),
    sidebarToggleBtn: document.getElementById('sidebar-toggle-btn'),
    openSearchBtn: document.getElementById('open-search-btn'),
    sidebarPages: document.getElementById('sidebar-pages'),
    sidebarAddFolderBtn: document.getElementById('sidebar-add-folder-btn'),
    sidebarFoldersList: document.getElementById('sidebar-folders-list'),
    sidebarFolderAddSlot: document.getElementById('sidebar-folder-add-slot'),
    sidebarTasksLabel: document.getElementById('sidebar-tasks-label'),
    sidebarTasksCount: document.getElementById('sidebar-tasks-count'),
    sidebarArchiveCount: document.getElementById('sidebar-archive-count'),
    sidebarProgressText: document.getElementById('sidebar-progress-text'),
    sidebarProgressFill: document.getElementById('sidebar-progress-fill'),
    sidebarPriorityText: document.getElementById('sidebar-priority-text'),
    openShortcutsBtn: document.getElementById('open-shortcuts-btn'),

    workspaceBgLayer: document.getElementById('workspace-bg-layer'),
    workspaceBgImage: document.getElementById('workspace-bg-image'),
    workspaceBgScrim: document.getElementById('workspace-bg-scrim'),
    breadcrumbFolderWrap: document.getElementById('breadcrumb-folder-wrap'),
    breadcrumbFolderDot: document.getElementById('breadcrumb-folder-dot'),
    breadcrumbFolder: document.getElementById('breadcrumb-folder'),
    breadcrumbCurrent: document.getElementById('breadcrumb-current'),
    saveStatus: document.getElementById('save-status'),
    focusOpenBtn: document.getElementById('focus-open-btn'),
    focusMiniPill: document.getElementById('focus-mini-pill'),
    focusMiniTime: document.getElementById('focus-mini-time'),
    focusMiniLabel: document.getElementById('focus-mini-label'),
    themeSwitcherBtn: document.getElementById('theme-switcher-btn'),
    themeSwitcherLabel: document.getElementById('theme-switcher-label'),
    toggleCoverBtn: document.getElementById('toggle-cover-btn'),
    toggleWidthBtn: document.getElementById('toggle-width-btn'),
    pageScroller: document.getElementById('page-scroller'),

    coverBanner: document.getElementById('cover-banner'),
    changeCoverBtn: document.getElementById('change-cover-btn'),

    pageTasks: document.getElementById('page-tasks'),
    pageNotes: document.getElementById('page-notes'),
    pageArchive: document.getElementById('page-archive'),

    pageIconTasks: document.getElementById('page-icon-tasks'),
    pageTitleTasks: document.getElementById('page-title-tasks'),
    tasksActiveFolderBar: document.getElementById('tasks-active-folder-bar'),
    pageIconNotes: document.getElementById('page-icon-notes'),
    pageTitleNotes: document.getElementById('page-title-notes'),
    notesActiveFolderBar: document.getElementById('notes-active-folder-bar'),

    propDateBtn: document.getElementById('prop-date-btn'),
    propDate: document.getElementById('prop-date'),
    propProgressTrack: document.getElementById('prop-progress-track'),
    propProgressFill: document.getElementById('prop-progress-fill'),
    propProgressLabel: document.getElementById('prop-progress-label'),
    propPriorityQuota: document.getElementById('prop-priority-quota'),
    dayStatusBtn: document.getElementById('day-status-btn'),
    dayStatusText: document.getElementById('day-status-text'),

    calloutQuota: document.getElementById('callout-quota'),
    priorityList: document.getElementById('priority-list'),
    priorityAddSlot: document.getElementById('priority-add-slot'),
    priorityFullNote: document.getElementById('priority-full-note'),

    statsPanel: document.getElementById('stats-panel'),
    statsPanelToggle: document.getElementById('stats-panel-toggle'),
    statsCollapsedSummary: document.getElementById('stats-collapsed-summary'),
    statsPanelBody: document.getElementById('stats-panel-body'),
    dashStatDone: document.getElementById('dash-stat-done'),
    dashStatDonePct: document.getElementById('dash-stat-done-pct'),
    dashStatDoneSub: document.getElementById('dash-stat-done-sub'),
    dashStatIncomplete: document.getElementById('dash-stat-incomplete'),
    dashStatIncompleteSub: document.getElementById('dash-stat-incomplete-sub'),
    dashStatOverdueCard: document.getElementById('dash-stat-overdue-card'),
    dashStatOverdue: document.getElementById('dash-stat-overdue'),
    dashStatOverdueSub: document.getElementById('dash-stat-overdue-sub'),
    dashStatFocusMins: document.getElementById('dash-stat-focus-mins'),
    dashStatFocusSessions: document.getElementById('dash-stat-focus-sessions'),
    dashStackedBar: document.getElementById('dash-stacked-bar'),
    dashSegDone: document.getElementById('dash-seg-done'),
    dashSegProgress: document.getElementById('dash-seg-progress'),
    dashSegTodo: document.getElementById('dash-seg-todo'),
    dashSegDoneCount: document.getElementById('dash-seg-done-count'),
    dashSegProgressCount: document.getElementById('dash-seg-progress-count'),
    dashSegTodoCount: document.getElementById('dash-seg-todo-count'),
    dashCatSummary: document.getElementById('dash-cat-summary'),

    viewTabs: document.querySelectorAll('.view-tab'),
    filterCategoryBtn: document.getElementById('filter-category-btn'),
    filterCategoryLabel: document.getElementById('filter-category-label'),
    sortTasksBtn: document.getElementById('sort-tasks-btn'),
    sortTasksLabel: document.getElementById('sort-tasks-label'),
    archiveDoneBtn: document.getElementById('archive-done-btn'),
    dueFilterChips: document.getElementById('due-filter-chips'),
    dueCountAll: document.getElementById('due-count-all'),
    dueCountToday: document.getElementById('due-count-today'),
    dueCountOverdue: document.getElementById('due-count-overdue'),
    overdueIndicator: document.getElementById('overdue-indicator'),
    overdueIndicatorText: document.getElementById('overdue-indicator-text'),
    quickAddBar: document.getElementById('quick-add-bar'),
    quickAddInput: document.getElementById('quick-add-input'),
    quickAddSubmitBtn: document.getElementById('quick-add-submit-btn'),
    quickAddChips: document.getElementById('quick-add-chips'),
    quickPriorityChip: document.getElementById('quick-priority-chip'),
    quickFolderChip: document.getElementById('quick-folder-chip'),
    quickFolderDot: document.getElementById('quick-folder-dot'),
    quickFolderLabel: document.getElementById('quick-folder-label'),
    dbSearchInput: document.getElementById('db-search-input'),
    dbSearchClear: document.getElementById('db-search-clear'),
    toolbarNewBtn: document.getElementById('toolbar-new-btn'),

    viewList: document.getElementById('view-list'),
    dbTaskList: document.getElementById('db-task-list'),
    listEmptyState: document.getElementById('list-empty-state'),
    listEmptyTitle: document.getElementById('list-empty-title'),
    listEmptyDesc: document.getElementById('list-empty-desc'),
    listResetFilterBtn: document.getElementById('list-reset-filter-btn'),
    listGhostSlot: document.getElementById('list-ghost-slot'),

    viewBoard: document.getElementById('view-board'),
    boardEmptyState: document.getElementById('board-empty-state'),
    boardEmptyTitle: document.getElementById('board-empty-title'),
    boardEmptyDesc: document.getElementById('board-empty-desc'),
    boardColTodo: document.getElementById('board-col-todo'),
    boardColInProgress: document.getElementById('board-col-in-progress'),
    boardColDone: document.getElementById('board-col-done'),
    boardCountTodo: document.getElementById('board-count-todo'),
    boardCountInProgress: document.getElementById('board-count-in-progress'),
    boardCountDone: document.getElementById('board-count-done'),

    viewCalendar: document.getElementById('view-calendar'),
    calendarEmptyState: document.getElementById('calendar-empty-state'),
    calendarEmptyText: document.getElementById('calendar-empty-text'),
    calMonthLabel: document.getElementById('cal-month-label'),
    calPrevBtn: document.getElementById('cal-prev-btn'),
    calTodayBtn: document.getElementById('cal-today-btn'),
    calNextBtn: document.getElementById('cal-next-btn'),
    calGrid: document.getElementById('cal-grid'),

    inlineNotesEditor: document.getElementById('inline-notes-editor'),
    inlineNotesFolderPill: document.getElementById('inline-notes-folder-pill'),
    openFullNotesBtn: document.getElementById('open-full-notes-btn'),
    fullNotesEditor: document.getElementById('full-notes-editor'),
    allFoldersNotesList: document.getElementById('all-folders-notes-list'),
    notesUpdatedAt: document.getElementById('notes-updated-at'),
    notesWordCount: document.getElementById('notes-word-count'),

    archiveSummary: document.getElementById('archive-summary'),
    clearArchiveBtn: document.getElementById('clear-archive-btn'),
    archiveList: document.getElementById('archive-list'),
    archiveEmpty: document.getElementById('archive-empty'),

    popover: document.getElementById('notion-popover'),

    sidebar: document.getElementById('sidebar'),
    sidebarAvatarImg: document.getElementById('sidebar-avatar-img'),
    sidebarAvatarInitial: document.getElementById('sidebar-avatar-initial'),
    sidebarUserName: document.getElementById('sidebar-user-name'),

    pageProfile: document.getElementById('page-profile'),
    profileAvatarImg: document.getElementById('profile-avatar-img'),
    profileAvatarInitial: document.getElementById('profile-avatar-initial'),
    avatarChangeBtn: document.getElementById('avatar-change-btn'),
    avatarRemoveBtn: document.getElementById('avatar-remove-btn'),
    avatarFileInput: document.getElementById('avatar-file-input'),
    coverFileInput: document.getElementById('cover-file-input'),
    bgFileInput: document.getElementById('bg-file-input'),
    profileName: document.getElementById('profile-name'),
    profileBio: document.getElementById('profile-bio'),
    profileProps: document.getElementById('profile-props'),
    profileRoleBtn: document.getElementById('profile-role-btn'),
    profileRoleText: document.getElementById('profile-role-text'),
    statDone: document.getElementById('stat-done'),
    statActive: document.getElementById('stat-active'),
    statRatio: document.getElementById('stat-ratio'),
    catBars: document.getElementById('profile-cat-bars'),
    profileThemeOptions: document.getElementById('profile-theme-options'),
    profileAccentOptions: document.getElementById('profile-accent-options'),
    profileCoverControls: document.getElementById('profile-cover-controls'),
    profileBgControls: document.getElementById('profile-bg-controls'),
    exportBackupBtn: document.getElementById('export-backup-btn'),
    importBackupBtn: document.getElementById('import-backup-btn'),
    importFileInput: document.getElementById('import-file-input'),
    importConfirmBox: document.getElementById('import-confirm-box'),
    importConfirmSummary: document.getElementById('import-confirm-summary'),
    importConfirmApplyBtn: document.getElementById('import-confirm-apply-btn'),
    importConfirmCancelBtn: document.getElementById('import-confirm-cancel-btn'),
    toastRegion: document.getElementById('toast-region'),

    peekBackdrop: document.getElementById('peek-backdrop'),
    peekDrawer: document.getElementById('peek-drawer'),
    peekFocusBtn: document.getElementById('peek-focus-btn'),
    peekDuplicateBtn: document.getElementById('peek-duplicate-btn'),
    peekDeleteBtn: document.getElementById('peek-delete-btn'),
    peekCloseBtn: document.getElementById('peek-close-btn'),
    peekTitle: document.getElementById('peek-title'),
    peekStatusBtn: document.getElementById('peek-status-btn'),
    peekCategoryBtn: document.getElementById('peek-category-btn'),
    peekFolderBtn: document.getElementById('peek-folder-btn'),
    peekDateBtn: document.getElementById('peek-date-btn'),
    peekPriorityToggle: document.getElementById('peek-priority-toggle'),
    peekPriorityNote: document.getElementById('peek-priority-note'),
    peekSubtaskCount: document.getElementById('peek-subtask-count'),
    peekSubtaskProgress: document.getElementById('peek-subtask-progress'),
    peekSubtaskProgressFill: document.getElementById('peek-subtask-progress-fill'),
    peekSubtaskList: document.getElementById('peek-subtask-list'),
    peekSubtaskAddSlot: document.getElementById('peek-subtask-add-slot'),
    peekNotesEditor: document.getElementById('peek-notes-editor'),

    cmdOverlay: document.getElementById('cmd-overlay'),
    cmdInput: document.getElementById('cmd-input'),
    cmdResults: document.getElementById('cmd-results'),

    focusOverlay: document.getElementById('focus-overlay'),
    focusTodayBadge: document.getElementById('focus-today-badge'),
    focusSoundBtn: document.getElementById('focus-sound-btn'),
    focusSoundIcon: document.getElementById('focus-sound-icon'),
    focusSoundLabel: document.getElementById('focus-sound-label'),
    focusMinimizeBtn: document.getElementById('focus-minimize-btn'),
    focusMinimizeLabel: document.getElementById('focus-minimize-label'),
    focusTaskPickerBtn: document.getElementById('focus-task-picker-btn'),
    focusTaskPickerLabel: document.getElementById('focus-task-picker-label'),
    focusTaskContent: document.getElementById('focus-task-content'),
    focusCustomMinutes: document.getElementById('focus-custom-minutes'),
    focusCustomApplyBtn: document.getElementById('focus-custom-apply-btn'),
    focusTimerDisplay: document.getElementById('focus-timer-display'),
    focusProgressFill: document.getElementById('focus-progress-fill'),
    focusTimerStatus: document.getElementById('focus-timer-status'),
    focusStartPauseBtn: document.getElementById('focus-start-pause-btn'),
    focusResetBtn: document.getElementById('focus-reset-btn'),

    shortcutsOverlay: document.getElementById('shortcuts-overlay'),
    shortcutsCloseBtn: document.getElementById('shortcuts-close-btn'),
  };

  // =========================================
  // Persistence (localStorage)
  // =========================================
  function loadState() {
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

  function trySaveState() {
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

  function saveStateSilent() {
    return trySaveState().ok;
  }

  function saveState() {
    saveStateSilent();
    flashSaveIndicator();
  }

  function flashSaveIndicator() {
    dom.saveStatus.textContent = 'Menyimpan...';
    dom.saveStatus.classList.add('is-saving');
    window.clearTimeout(saveIndicatorTimer);
    saveIndicatorTimer = window.setTimeout(() => {
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }, 260);
  }

  // =========================================
  // Utilities & Lucide SVG Builders (Safe DOM)
  // =========================================
  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `t_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function formatIndonesianDate(date) {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function formatTimeHHMM(timestamp) {
    const d = new Date(timestamp);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${formatIndonesianDate(d)}, ${hh}:${mm}`;
  }

  function getStatusLabel(statusKey) {
    const found = STATUSES.find((s) => s.key === statusKey);
    return found ? found.label : 'To Do';
  }

  function getPriorityCount() {
    return state.tasks.filter((t) => t.isPriority).length;
  }

  function isMobileViewport() {
    return window.matchMedia('(max-width: 768px)').matches;
  }

  function autoResizeTextarea(el, minHeight) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
  }

  function createSvgIcon(shapes, size = 16) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    shapes.forEach(({ tag, attrs }) => {
      const node = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
      svg.appendChild(node);
    });
    return svg;
  }

  function iconCheck(size = 12) {
    return createSvgIcon([{ tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }], size);
  }

  function iconPlus(size = 14) {
    return createSvgIcon(
      [
        { tag: 'line', attrs: { x1: '12', y1: '5', x2: '12', y2: '19' } },
        { tag: 'line', attrs: { x1: '5', y1: '12', x2: '19', y2: '12' } },
      ],
      size
    );
  }

  function iconGrip(size = 14) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '9', cy: '5', r: '1' } },
        { tag: 'circle', attrs: { cx: '9', cy: '12', r: '1' } },
        { tag: 'circle', attrs: { cx: '9', cy: '19', r: '1' } },
        { tag: 'circle', attrs: { cx: '15', cy: '5', r: '1' } },
        { tag: 'circle', attrs: { cx: '15', cy: '12', r: '1' } },
        { tag: 'circle', attrs: { cx: '15', cy: '19', r: '1' } },
      ],
      size
    );
  }

  function iconPin(size = 14) {
    return createSvgIcon(
      [
        { tag: 'line', attrs: { x1: '12', y1: '17', x2: '12', y2: '22' } },
        {
          tag: 'path',
          attrs: {
            d: 'M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z',
          },
        },
      ],
      size
    );
  }

  function iconTrash(size = 14) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M3 6h18' } },
        { tag: 'path', attrs: { d: 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2' } },
        { tag: 'path', attrs: { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' } },
      ],
      size
    );
  }

  function iconRotateCcw(size = 14) {
    return createSvgIcon(
      [
        { tag: 'polyline', attrs: { points: '1 4 1 10 7 10' } },
        { tag: 'path', attrs: { d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' } },
      ],
      size
    );
  }

  function iconFile(size = 14) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' } },
        { tag: 'polyline', attrs: { points: '14 2 14 8 20 8' } },
      ],
      size
    );
  }

  function iconLayout(size = 14) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' } },
        { tag: 'line', attrs: { x1: '3', y1: '9', x2: '21', y2: '9' } },
        { tag: 'line', attrs: { x1: '9', y1: '21', x2: '9', y2: '9' } },
      ],
      size
    );
  }

  function iconCalendar(size = 12) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '3', y: '4', width: '18', height: '18', rx: '2', ry: '2' } },
        { tag: 'line', attrs: { x1: '16', y1: '2', x2: '16', y2: '6' } },
        { tag: 'line', attrs: { x1: '8', y1: '2', x2: '8', y2: '6' } },
        { tag: 'line', attrs: { x1: '3', y1: '10', x2: '21', y2: '10' } },
      ],
      size
    );
  }

  function iconChevronLeft(size = 14) {
    return createSvgIcon([{ tag: 'polyline', attrs: { points: '15 18 9 12 15 6' } }], size);
  }

  function iconChevronRight(size = 14) {
    return createSvgIcon([{ tag: 'polyline', attrs: { points: '9 18 15 12 9 6' } }], size);
  }

  function iconCheckCircle(size = 14) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14' } },
        { tag: 'polyline', attrs: { points: '22 4 12 14.01 9 11.01' } },
      ],
      size
    );
  }

  function iconAlertCircle(size = 14) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
        { tag: 'line', attrs: { x1: '12', y1: '8', x2: '12', y2: '12' } },
        { tag: 'line', attrs: { x1: '12', y1: '16', x2: '12.01', y2: '16' } },
      ],
      size
    );
  }

  function iconPanelRight(size = 14) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' } },
        { tag: 'line', attrs: { x1: '15', y1: '3', x2: '15', y2: '21' } },
      ],
      size
    );
  }

  function iconCheckSquare(size = 12) {
    return createSvgIcon(
      [
        { tag: 'polyline', attrs: { points: '9 11 12 14 22 4' } },
        { tag: 'path', attrs: { d: 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' } },
      ],
      size
    );
  }

  function iconPlay(size = 14) {
    return createSvgIcon([{ tag: 'polygon', attrs: { points: '5 3 19 12 5 21 5 3' } }], size);
  }

  function iconPause(size = 16) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '6', y: '4', width: '4', height: '16' } },
        { tag: 'rect', attrs: { x: '14', y: '4', width: '4', height: '16' } },
      ],
      size
    );
  }

  function iconTarget(size = 14) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '6' } },
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2' } },
      ],
      size
    );
  }

  function iconVolume2(size = 16) {
    return createSvgIcon(
      [
        { tag: 'polygon', attrs: { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' } },
        { tag: 'path', attrs: { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' } },
        { tag: 'path', attrs: { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' } },
      ],
      size
    );
  }

  function iconVolumeX(size = 16) {
    return createSvgIcon(
      [
        { tag: 'polygon', attrs: { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' } },
        { tag: 'line', attrs: { x1: '23', y1: '9', x2: '17', y2: '15' } },
        { tag: 'line', attrs: { x1: '17', y1: '9', x2: '23', y2: '15' } },
      ],
      size
    );
  }

  function iconHelpCircle(size = 14) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
        { tag: 'path', attrs: { d: 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3' } },
        { tag: 'line', attrs: { x1: '12', y1: '17', x2: '12.01', y2: '17' } },
      ],
      size
    );
  }

  function iconFolder(size = 16) {
    return createSvgIcon(
      [{ tag: 'path', attrs: { d: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z' } }],
      size
    );
  }

  function iconBookOpen(size = 16) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z' } },
        { tag: 'path', attrs: { d: 'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z' } },
      ],
      size
    );
  }

  function iconBriefcase(size = 16) {
    return createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '2', y: '7', width: '20', height: '14', rx: '2', ry: '2' } },
        { tag: 'path', attrs: { d: 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' } },
      ],
      size
    );
  }

  function iconCode(size = 16) {
    return createSvgIcon(
      [
        { tag: 'polyline', attrs: { points: '16 18 22 12 16 6' } },
        { tag: 'polyline', attrs: { points: '8 6 2 12 8 18' } },
      ],
      size
    );
  }

  function iconHome(size = 16) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' } },
        { tag: 'polyline', attrs: { points: '9 22 9 12 15 12 15 22' } },
      ],
      size
    );
  }

  function iconLayers(size = 16) {
    return createSvgIcon(
      [
        { tag: 'polygon', attrs: { points: '12 2 2 7 12 12 22 7 12 2' } },
        { tag: 'polyline', attrs: { points: '2 17 12 22 22 17' } },
        { tag: 'polyline', attrs: { points: '2 12 12 17 22 12' } },
      ],
      size
    );
  }

  function iconMoreHorizontal(size = 16) {
    return createSvgIcon(
      [
        { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1' } },
        { tag: 'circle', attrs: { cx: '19', cy: '12', r: '1' } },
        { tag: 'circle', attrs: { cx: '5', cy: '12', r: '1' } },
      ],
      size
    );
  }

  function iconEdit(size = 16) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' } },
        { tag: 'path', attrs: { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' } },
      ],
      size
    );
  }

  function iconUpload(size = 16) {
    return createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' } },
        { tag: 'polyline', attrs: { points: '17 8 12 3 7 8' } },
        { tag: 'line', attrs: { x1: '12', y1: '3', x2: '12', y2: '15' } },
      ],
      size
    );
  }

  function iconTasksDoc(size = 32) {
    const svg = createSvgIcon(
      [
        { tag: 'rect', attrs: { x: '3', y: '5', width: '18', height: '14', rx: '2' } },
        { tag: 'path', attrs: { d: 'M9 12l2 2 4-4' } },
      ],
      size
    );
    svg.setAttribute('class', 'icon page-icon-svg');
    svg.setAttribute('stroke-width', '1.5');
    return svg;
  }

  function iconNotesDoc(size = 32) {
    const svg = createSvgIcon(
      [
        { tag: 'path', attrs: { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' } },
        { tag: 'polyline', attrs: { points: '14 2 14 8 20 8' } },
        { tag: 'line', attrs: { x1: '16', y1: '13', x2: '8', y2: '13' } },
        { tag: 'line', attrs: { x1: '16', y1: '17', x2: '8', y2: '17' } },
      ],
      size
    );
    svg.setAttribute('class', 'icon page-icon-svg');
    svg.setAttribute('stroke-width', '1.5');
    return svg;
  }

  function createFolderIcon(iconKey, size = 16) {
    if (iconKey === 'book-open') return iconBookOpen(size);
    if (iconKey === 'briefcase') return iconBriefcase(size);
    if (iconKey === 'code') return iconCode(size);
    if (iconKey === 'home') return iconHome(size);
    if (iconKey === 'layers') return iconLayers(size);
    return iconFolder(size);
  }

  function createFolderDot(colorKey) {
    const dot = document.createElement('span');
    const safeColor = FOLDER_COLORS.some((c) => c.key === colorKey) ? colorKey : 'slate';
    dot.className = `folder-color-dot folder-dot--${safeColor}`;
    dot.setAttribute('aria-hidden', 'true');
    return dot;
  }

  function getFolderById(folderId) {
    return state.folders.find((f) => f.id === folderId) || state.folders.find((f) => f.id === DEFAULT_FOLDER_ID) || state.folders[0];
  }

  function getActiveFolder() {
    if (!state.activeFolderId || state.activeFolderId === 'all') return null;
    return state.folders.find((f) => f.id === state.activeFolderId) || null;
  }

  function getTaskFolder(task) {
    return getFolderById(task && task.folderId);
  }

  function createTaskFolderTag(task) {
    const folder = getTaskFolder(task);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task-folder-tag';
    btn.dataset.action = 'open-folder-popover';
    btn.title = `Folder: ${folder.name} (klik untuk pindah)`;
    btn.appendChild(createFolderDot(folder.color));
    const lbl = document.createElement('span');
    lbl.className = 'task-folder-tag-label';
    lbl.textContent = folder.name;
    btn.appendChild(lbl);
    return btn;
  }

  // =========================================
  // Element Builders (XSS-safe textContent)
  // =========================================
  function createCheckboxBtn(task) {
    const isDone = task.status === 'done';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'task-checkbox';
    btn.dataset.action = 'toggle-done';
    btn.setAttribute('role', 'checkbox');
    btn.setAttribute('aria-checked', String(isDone));
    btn.setAttribute('aria-label', isDone ? `Tandai belum selesai: ${task.text}` : `Tandai selesai: ${task.text}`);
    btn.appendChild(iconCheck(11));
    return btn;
  }

  function createEditableTitle(task) {
    const wrap = document.createElement('div');
    wrap.className = 'task-title-wrap';

    const span = document.createElement('span');
    span.className = 'task-title-text';
    span.dataset.action = 'edit-text';
    span.title = 'Klik untuk mengedit';
    span.textContent = task.text;

    wrap.appendChild(span);
    return wrap;
  }

  function createStatusPillBtn(task) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `status-pill status-pill--${task.status}`;
    btn.dataset.action = 'open-status-popover';
    btn.title = 'Ubah status';

    const dot = document.createElement('span');
    dot.className = 'status-dot';
    const label = document.createElement('span');
    label.textContent = getStatusLabel(task.status);

    btn.appendChild(dot);
    btn.appendChild(label);
    return btn;
  }

  function createCategoryPillContent(category) {
    const frag = document.createDocumentFragment();
    const dot = document.createElement('span');
    dot.className = 'status-dot';
    const label = document.createElement('span');
    label.textContent = category;
    frag.appendChild(dot);
    frag.appendChild(label);
    return frag;
  }

  function createCategoryPillBtn(task) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `category-pill category-pill--${task.category.toLowerCase()}`;
    btn.dataset.action = 'open-category-popover';
    btn.title = 'Ubah kategori';
    btn.appendChild(createCategoryPillContent(task.category));
    return btn;
  }

  function createSubtaskBadge(task) {
    const list = Array.isArray(task.subtasks) ? task.subtasks : [];
    if (list.length === 0) return null;
    const done = list.filter((s) => s.done).length;
    const badge = document.createElement('span');
    badge.className = `subtask-badge mono${done === list.length ? ' is-complete' : ''}`;
    badge.title = `${done} dari ${list.length} sub-tugas selesai`;
    badge.appendChild(iconCheckSquare(11));
    const txt = document.createElement('span');
    txt.textContent = `${done}/${list.length}`;
    badge.appendChild(txt);
    return badge;
  }

  function createDueDateBtn(task) {
    const hasDate = Boolean(task.dueDate);
    const overdue = isTaskOverdue(task);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `due-date-btn mono${hasDate ? '' : ' due-date-btn--empty'}${overdue ? ' is-overdue' : ''}`;
    btn.dataset.action = 'open-date-popover';
    btn.title = hasDate ? `Tenggat: ${formatIndonesianDate(parseYMD(task.dueDate))} (klik untuk ubah)` : 'Atur tanggal tenggat';
    btn.setAttribute('aria-label', btn.title);

    btn.appendChild(iconCalendar(12));
    const txt = document.createElement('span');
    txt.textContent = hasDate ? formatShortDueDate(task.dueDate) : 'Tanggal';
    btn.appendChild(txt);
    return btn;
  }

  function createActionButtons(task, isPriorityFull, options = {}) {
    const actions = document.createElement('div');
    actions.className = 'row-actions';

    if (!options.showRestore) {
      const focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'row-action-btn';
      focusBtn.dataset.action = 'start-focus';
      focusBtn.title = 'Mulai Fokus';
      focusBtn.setAttribute('aria-label', `Mulai Fokus: ${task.text}`);
      focusBtn.appendChild(iconPlay(14));
      actions.appendChild(focusBtn);
    }

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'row-action-btn';
    openBtn.dataset.action = 'open-peek';
    openBtn.title = 'Buka detail tugas';
    openBtn.setAttribute('aria-label', `Buka detail: ${task.text}`);
    openBtn.appendChild(iconPanelRight(14));
    actions.appendChild(openBtn);

    if (options.showRestore) {
      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'row-action-btn';
      restoreBtn.dataset.action = 'restore';
      restoreBtn.title = 'Kembalikan ke To Do';
      restoreBtn.setAttribute('aria-label', `Kembalikan ke To Do: ${task.text}`);
      restoreBtn.appendChild(iconRotateCcw(14));
      actions.appendChild(restoreBtn);
    } else {
      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `row-action-btn${task.isPriority ? ' is-pinned' : ''}`;
      pinBtn.dataset.action = 'toggle-pin';

      if (task.isPriority) {
        pinBtn.title = 'Lepas dari Prioritas Hari Ini';
        pinBtn.setAttribute('aria-label', `Lepas prioritas: ${task.text}`);
      } else if (task.status === 'done') {
        pinBtn.disabled = true;
        pinBtn.title = 'Tugas selesai tidak dapat dijadikan prioritas';
        pinBtn.setAttribute('aria-label', 'Tugas selesai tidak dapat dijadikan prioritas');
      } else if (isPriorityFull) {
        pinBtn.disabled = true;
        pinBtn.title = `Prioritas penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES})`;
        pinBtn.setAttribute('aria-label', `Prioritas penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES})`);
      } else {
        pinBtn.title = 'Sematkan ke Prioritas Hari Ini';
        pinBtn.setAttribute('aria-label', `Sematkan prioritas: ${task.text}`);
      }
      pinBtn.appendChild(iconPin(14));
      actions.appendChild(pinBtn);
    }

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-action-btn is-danger';
    delBtn.dataset.action = 'delete';
    delBtn.title = 'Hapus tugas';
    delBtn.setAttribute('aria-label', `Hapus tugas: ${task.text}`);
    delBtn.appendChild(iconTrash(14));
    actions.appendChild(delBtn);

    return actions;
  }

  function createPriorityRow(task, isPriorityFull) {
    const li = document.createElement('li');
    li.className = `priority-row${task.status === 'done' ? ' is-completed' : ''}`;
    li.dataset.id = task.id;

    li.appendChild(createCheckboxBtn(task));
    li.appendChild(createEditableTitle(task));

    const meta = document.createElement('div');
    meta.className = 'row-meta';
    meta.appendChild(createDueDateBtn(task));
    meta.appendChild(createCategoryPillBtn(task));
    meta.appendChild(createActionButtons(task, isPriorityFull));
    li.appendChild(meta);

    return li;
  }

  function createListRow(task, isPriorityFull, options = {}) {
    const li = document.createElement('li');
    li.className = `db-row${task.status === 'done' ? ' is-completed' : ''}`;
    li.dataset.id = task.id;

    if (!options.disableDrag) {
      li.draggable = true;
      const handle = document.createElement('span');
      handle.className = 'drag-handle';
      handle.title = 'Seret untuk mengubah urutan';
      handle.setAttribute('aria-hidden', 'true');
      handle.appendChild(iconGrip(14));
      li.appendChild(handle);
    }

    li.appendChild(createCheckboxBtn(task));
    li.appendChild(createEditableTitle(task));

    const meta = document.createElement('div');
    meta.className = 'row-meta';
    const subBadge = createSubtaskBadge(task);
    if (subBadge) meta.appendChild(subBadge);
    meta.appendChild(createDueDateBtn(task));
    if (!options.hideStatus) {
      meta.appendChild(createStatusPillBtn(task));
    }
    if (options.showArchivedBadge && task.archived) {
      const archBadge = document.createElement('span');
      archBadge.className = 'archived-pill';
      archBadge.textContent = 'Diarsipkan';
      meta.appendChild(archBadge);
    }
    meta.appendChild(createCategoryPillBtn(task));
    if (state.activeFolderId === 'all' && state.folders.length > 1 && !options.hideFolderTag) {
      meta.appendChild(createTaskFolderTag(task));
    }
    meta.appendChild(createActionButtons(task, isPriorityFull, options));
    li.appendChild(meta);

    return li;
  }

  function createKanbanCard(task, isPriorityFull) {
    const card = document.createElement('article');
    card.className = `kanban-card${task.status === 'done' ? ' is-completed' : ''}`;
    card.dataset.id = task.id;
    card.draggable = true;

    const top = document.createElement('div');
    top.className = 'kanban-card-top';
    top.appendChild(createCheckboxBtn(task));
    top.appendChild(createEditableTitle(task));
    card.appendChild(top);

    const footer = document.createElement('div');
    footer.className = 'kanban-card-footer';

    const badges = document.createElement('div');
    badges.className = 'kanban-card-badges';
    badges.appendChild(createCategoryPillBtn(task));
    if (state.activeFolderId === 'all' && state.folders.length > 1) {
      badges.appendChild(createTaskFolderTag(task));
    }
    badges.appendChild(createDueDateBtn(task));

    const subBadge = createSubtaskBadge(task);
    if (subBadge) badges.appendChild(subBadge);

    if (task.isPriority) {
      const pInd = document.createElement('span');
      pInd.className = 'priority-indicator';
      pInd.title = 'Prioritas Hari Ini';
      pInd.appendChild(iconPin(12));
      badges.appendChild(pInd);
    }

    footer.appendChild(badges);
    footer.appendChild(createActionButtons(task, isPriorityFull));
    card.appendChild(footer);

    return card;
  }

  function createCalendarTaskCard(task) {
    const card = document.createElement('div');
    card.className = `cal-task-card${task.status === 'done' ? ' is-completed' : ''}${isTaskOverdue(task) ? ' is-overdue' : ''}`;
    card.dataset.id = task.id;
    card.draggable = true;

    card.appendChild(createCheckboxBtn(task));
    card.appendChild(createEditableTitle(task));

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'cal-open-btn';
    openBtn.dataset.action = 'open-peek';
    openBtn.title = 'Buka detail tugas';
    openBtn.setAttribute('aria-label', `Buka detail: ${task.text}`);
    openBtn.appendChild(iconPanelRight(12));
    card.appendChild(openBtn);

    const dot = document.createElement('span');
    dot.className = `cal-cat-dot cal-cat-dot--${task.category.toLowerCase()}`;
    dot.title = task.category;
    card.appendChild(dot);

    return card;
  }

  // =========================================
  // Rendering
  // =========================================
  // =========================================
  // Filtering, Sorting & Theme
  // =========================================
  function getScopedTasks() {
    if (state.activeFolderId === 'all') return state.tasks;
    return state.tasks.filter((t) => t.folderId === state.activeFolderId);
  }

  function getBaseFilteredTasks() {
    const q = searchQuery.trim().toLowerCase();
    return getScopedTasks().filter((task) => {
      if (task.archived) {
        return false;
      }
      if (state.categoryFilter !== 'all' && task.category !== state.categoryFilter) {
        return false;
      }
      if (q) {
        const folderName = getTaskFolder(task).name.toLowerCase();
        if (
          !task.text.toLowerCase().includes(q) &&
          !task.category.toLowerCase().includes(q) &&
          !folderName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }

  function sortTasksList(tasks) {
    if (state.sortMode === 'manual') return tasks;
    const copy = tasks.slice();
    if (state.sortMode === 'due') {
      copy.sort((a, b) => {
        if (a.dueDate && b.dueDate) {
          if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        } else if (a.dueDate || b.dueDate) {
          return a.dueDate ? -1 : 1;
        }
        if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1;
        return b.createdAt - a.createdAt;
      });
    } else if (state.sortMode === 'priority') {
      copy.sort((a, b) => {
        if (a.isPriority !== b.isPriority) return a.isPriority ? -1 : 1;
        if (a.status !== b.status) {
          const rank = { 'in-progress': 0, todo: 1, done: 2 };
          return (rank[a.status] ?? 1) - (rank[b.status] ?? 1);
        }
        return b.createdAt - a.createdAt;
      });
    } else if (state.sortMode === 'newest') {
      copy.sort((a, b) => b.createdAt - a.createdAt);
    }
    return copy;
  }

  function getFilteredTasks() {
    const base = getBaseFilteredTasks();
    const today = getTodayYMD();
    const dueFiltered = base.filter((task) => {
      if (state.dueFilter === 'today') return task.dueDate === today;
      if (state.dueFilter === 'overdue') return isTaskOverdue(task);
      return true;
    });
    return sortTasksList(dueFiltered);
  }

  function hasActiveDatabaseFilters() {
    return (
      state.categoryFilter !== 'all' ||
      state.dueFilter !== 'all' ||
      searchQuery.trim().length > 0
    );
  }

  function getActiveFilterDescription() {
    const parts = [];
    if (state.categoryFilter !== 'all') parts.push(`Kategori: ${state.categoryFilter}`);
    if (state.dueFilter === 'today') parts.push('Tenggat: Hari Ini');
    else if (state.dueFilter === 'overdue') parts.push('Tenggat: Terlambat');
    if (searchQuery.trim()) parts.push(`Pencarian: "${searchQuery.trim()}"`);
    if (parts.length === 0) return 'Belum ada kegiatan pada daftar ini.';
    return `Filter aktif (${parts.join(', ')}) tidak menemukan tugas yang sesuai.`;
  }

  function resetDatabaseFilters() {
    const changed =
      state.categoryFilter !== 'all' ||
      state.dueFilter !== 'all' ||
      searchQuery.length > 0;
    state.categoryFilter = 'all';
    state.dueFilter = 'all';
    searchQuery = '';
    dom.dbSearchInput.value = '';
    if (changed) saveStateSilent();
    renderDatabase();
  }

  function applyThemeAndAccent() {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.accent = state.accent;
    const foundTheme = THEMES.find((t) => t.key === state.theme);
    dom.themeSwitcherLabel.textContent = foundTheme ? foundTheme.label : 'Warm Dark';
    const metaTheme = document.getElementById('meta-theme-color');
    if (metaTheme && foundTheme) {
      metaTheme.setAttribute('content', foundTheme.bg);
    }
  }

  function setTheme(themeKey) {
    if (!THEMES.some((t) => t.key === themeKey) || state.theme === themeKey) return;
    state.theme = themeKey;
    applyThemeAndAccent();
    saveState();
    renderProfileAppearance();
  }

  function setAccent(accentKey) {
    if (!ACCENTS.some((a) => a.key === accentKey) || state.accent === accentKey) return;
    state.accent = accentKey;
    applyThemeAndAccent();
    saveState();
    renderProfileAppearance();
  }

  function applyCoverAndBackgroundPreferences() {
    dom.coverBanner.classList.remove('cover-preset-1', 'cover-preset-2', 'cover-preset-3', 'cover-preset-4', 'cover-preset-5');
    if (state.coverCustomImage) {
      dom.coverBanner.classList.add('has-custom-cover');
      dom.coverBanner.style.backgroundImage = `url("${state.coverCustomImage}")`;
      dom.coverBanner.style.backgroundPosition = `center ${state.coverPosition || 'center'}`;
    } else {
      dom.coverBanner.classList.remove('has-custom-cover');
      dom.coverBanner.style.backgroundImage = '';
      dom.coverBanner.style.backgroundPosition = '';
      dom.coverBanner.classList.add(`cover-preset-${state.coverPreset}`);
    }

    const hasBg = Boolean(state.bgCustomImage);
    dom.appShell.classList.toggle('has-custom-bg', hasBg);
    if (dom.workspaceBgLayer && dom.workspaceBgImage) {
      dom.workspaceBgLayer.hidden = !hasBg;
      dom.workspaceBgImage.style.backgroundImage = hasBg ? `url("${state.bgCustomImage}")` : '';
      const opacityDecimal = (clampBgOverlayOpacity(state.bgOverlayOpacity) / 100).toFixed(2);
      document.documentElement.style.setProperty('--workspace-bg-opacity', opacityDecimal);
    }
  }

  function renderShellPreferences() {
    applyThemeAndAccent();
    dom.appShell.classList.toggle('is-sidebar-collapsed', state.sidebarCollapsed);
    dom.appShell.classList.toggle('is-full-width', state.fullWidth);
    dom.appShell.classList.toggle('is-cover-hidden', !state.coverVisible);

    dom.toggleCoverBtn.classList.toggle('is-active', state.coverVisible || Boolean(state.bgCustomImage));

    dom.toggleWidthBtn.classList.toggle('is-active', state.fullWidth);
    dom.toggleWidthBtn.setAttribute('aria-pressed', String(state.fullWidth));

    applyCoverAndBackgroundPreferences();
  }

  function getCurrentPageTitle() {
    const activeFolder = getActiveFolder();
    if (state.activePage === 'notes') {
      return activeFolder ? `${state.notesTitle} · ${activeFolder.name}` : state.notesTitle;
    }
    if (state.activePage === 'archive') {
      return activeFolder ? `Arsip Selesai · ${activeFolder.name}` : 'Arsip Selesai';
    }
    if (state.activePage === 'profile') return 'Profil';
    return activeFolder ? `${state.pageTitle} · ${activeFolder.name}` : state.pageTitle;
  }

  function updateDocumentTitle() {
    const pageTitle = getCurrentPageTitle();
    if (focusTimer.status === 'running') {
      document.title = `${formatTimerMMSS(focusTimer.remainingSeconds)} • ${focusTimer.sessionLabel} — Daily Workspace`;
    } else if (focusTimer.status === 'paused') {
      document.title = `${formatTimerMMSS(focusTimer.remainingSeconds)} (Jeda) • ${focusTimer.sessionLabel} — Daily Workspace`;
    } else {
      document.title = `${pageTitle} — Daily Workspace`;
    }
  }

  function renderActiveFolderBanner(barEl, activeFolder) {
    if (!barEl) return;
    if (!activeFolder) {
      barEl.hidden = true;
      barEl.replaceChildren();
      return;
    }

    barEl.hidden = false;
    const chip = document.createElement('span');
    chip.className = 'active-folder-chip';
    chip.appendChild(createFolderDot(activeFolder.color));
    chip.appendChild(createFolderIcon(activeFolder.icon, 14));
    const chipName = document.createElement('span');
    chipName.textContent = activeFolder.name;
    chip.appendChild(chipName);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'active-folder-reset-btn';
    resetBtn.dataset.action = 'show-all-folders';
    resetBtn.textContent = 'Semua Folder';
    resetBtn.title = 'Tampilkan tugas dan catatan dari semua folder';

    barEl.replaceChildren(chip, resetBtn);
  }

  function renderPageRouting() {
    dom.pageTasks.hidden = state.activePage !== 'tasks';
    dom.pageNotes.hidden = state.activePage !== 'notes';
    dom.pageArchive.hidden = state.activePage !== 'archive';
    dom.pageProfile.hidden = state.activePage !== 'profile';

    dom.sidebar.querySelectorAll('[data-page]').forEach((btn) => {
      if (btn.classList.contains('sidebar-item')) {
        btn.classList.toggle('is-active', btn.dataset.page === state.activePage);
      }
    });

    const activeFolder = getActiveFolder();
    const isFolderScoped = Boolean(activeFolder) && (state.activePage === 'tasks' || state.activePage === 'notes' || state.activePage === 'archive');

    if (dom.breadcrumbFolderWrap) {
      if (isFolderScoped && activeFolder) {
        dom.breadcrumbFolderWrap.hidden = false;
        dom.breadcrumbFolderDot.className = `folder-color-dot folder-dot--${activeFolder.color}`;
        dom.breadcrumbFolder.textContent = activeFolder.name;
      } else {
        dom.breadcrumbFolderWrap.hidden = true;
      }
    }

    if (activeFolder) {
      dom.pageTitleTasks.contentEditable = 'false';
      dom.pageTitleTasks.textContent = `${state.pageTitle} · ${activeFolder.name}`;
      if (dom.pageIconTasks) {
        const iconSvg = createFolderIcon(activeFolder.icon, 32);
        iconSvg.setAttribute('class', 'icon page-icon-svg');
        iconSvg.setAttribute('stroke-width', '1.5');
        dom.pageIconTasks.replaceChildren(iconSvg);
      }
    } else {
      dom.pageTitleTasks.contentEditable = 'true';
      if (document.activeElement !== dom.pageTitleTasks) {
        dom.pageTitleTasks.textContent = state.pageTitle;
      }
      if (dom.pageIconTasks) {
        dom.pageIconTasks.replaceChildren(iconTasksDoc(32));
      }
    }
    renderActiveFolderBanner(dom.tasksActiveFolderBar, activeFolder);

    if (activeFolder) {
      dom.pageTitleNotes.contentEditable = 'false';
      dom.pageTitleNotes.textContent = `${state.notesTitle} · ${activeFolder.name}`;
      if (dom.pageIconNotes) {
        const iconSvg = createFolderIcon(activeFolder.icon, 32);
        iconSvg.setAttribute('class', 'icon page-icon-svg');
        iconSvg.setAttribute('stroke-width', '1.5');
        dom.pageIconNotes.replaceChildren(iconSvg);
      }
    } else {
      dom.pageTitleNotes.contentEditable = 'true';
      if (document.activeElement !== dom.pageTitleNotes) {
        dom.pageTitleNotes.textContent = state.notesTitle;
      }
      if (dom.pageIconNotes) {
        dom.pageIconNotes.replaceChildren(iconNotesDoc(32));
      }
    }
    renderActiveFolderBanner(dom.notesActiveFolderBar, activeFolder);

    dom.sidebarTasksLabel.textContent = state.pageTitle;

    if (state.activePage === 'notes') {
      dom.breadcrumbCurrent.textContent = state.notesTitle;
    } else if (state.activePage === 'archive') {
      dom.breadcrumbCurrent.textContent = 'Arsip Selesai';
    } else if (state.activePage === 'profile') {
      dom.breadcrumbCurrent.textContent = 'Profil';
    } else {
      dom.breadcrumbCurrent.textContent = state.pageTitle;
    }
    updateDocumentTitle();

    if (state.activePage === 'notes') {
      window.requestAnimationFrame(() => {
        if (!dom.fullNotesEditor.hidden) {
          autoResizeTextarea(dom.fullNotesEditor, 360);
        }
        dom.allFoldersNotesList.querySelectorAll('textarea').forEach((ta) => autoResizeTextarea(ta, 110));
      });
    } else if (state.activePage === 'tasks') {
      window.requestAnimationFrame(() => autoResizeTextarea(dom.inlineNotesEditor, 120));
    }
  }

  function renderStatsAndProperties() {
    const globalTotal = state.tasks.length;
    const globalDone = state.tasks.filter((t) => t.status === 'done').length;
    const globalPercent = globalTotal === 0 ? 0 : Math.round((globalDone / globalTotal) * 100);
    const pCount = getPriorityCount();
    const isFull = pCount >= MAX_PRIORITIES;

    // Sidebar summary (global)
    const isAllGlobalDone = globalTotal > 0 && globalPercent === 100;
    const unarchivedCount = state.tasks.filter((t) => !t.archived).length;
    dom.sidebarTasksCount.textContent = String(unarchivedCount);
    dom.sidebarArchiveCount.textContent = String(globalDone);
    dom.sidebarProgressText.textContent = `${globalDone}/${globalTotal}`;
    dom.sidebarProgressFill.style.width = `${globalPercent}%`;
    dom.sidebarProgressFill.classList.toggle('is-complete', isAllGlobalDone);
    dom.sidebarPriorityText.textContent = `${pCount}/${MAX_PRIORITIES}`;

    // Page Properties (scoped to active folder)
    const scoped = getScopedTasks();
    const scopedTotal = scoped.length;
    const scopedDone = scoped.filter((t) => t.status === 'done').length;
    const scopedPercent = scopedTotal === 0 ? 0 : Math.round((scopedDone / scopedTotal) * 100);
    const isScopedAllDone = scopedTotal > 0 && scopedPercent === 100;

    const focusYMD = isValidYMD(state.focusDate) ? state.focusDate : getTodayYMD();
    dom.propDate.textContent = formatIndonesianDate(parseYMD(focusYMD));
    dom.propDate.dateTime = focusYMD;

    dom.propProgressFill.style.width = `${scopedPercent}%`;
    dom.propProgressFill.classList.toggle('is-complete', isScopedAllDone);
    dom.propProgressTrack.setAttribute('aria-valuenow', String(scopedPercent));
    dom.propProgressLabel.textContent = `${scopedPercent}% (${scopedDone}/${scopedTotal})`;

    dom.propPriorityQuota.textContent = `${pCount}/${MAX_PRIORITIES}`;
    dom.propPriorityQuota.classList.toggle('is-full', isFull);

    dom.calloutQuota.textContent = `${pCount}/${MAX_PRIORITIES}`;
    dom.calloutQuota.classList.toggle('is-full', isFull);

    // Day Status pill
    dom.dayStatusText.textContent = state.dayStatus;
    dom.dayStatusBtn.className = `pill-trigger day-status-pill day-status-pill--${state.dayStatus.toLowerCase()}`;
  }

  function getTodayFocusStats() {
    const todayKey = getTodayYMD();
    const entry = state.focusStats && state.focusStats[todayKey];
    return {
      minutes: entry && Number.isFinite(entry.minutes) ? entry.minutes : 0,
      sessions: entry && Number.isFinite(entry.sessions) ? entry.sessions : 0,
    };
  }

  function renderDashboardStats() {
    if (!dom.statsPanel) return;

    const collapsed = Boolean(state.statsCollapsed);
    dom.statsPanel.classList.toggle('is-collapsed', collapsed);
    dom.statsPanelToggle.setAttribute('aria-expanded', String(!collapsed));
    dom.statsPanelBody.hidden = collapsed;

    const scoped = getScopedTasks();
    const total = scoped.length;
    const doneCount = scoped.filter((t) => t.status === 'done').length;
    const inProgressCount = scoped.filter((t) => t.status === 'in-progress').length;
    const todoCount = scoped.filter((t) => t.status === 'todo').length;
    const incompleteCount = todoCount + inProgressCount;
    const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);
    const overdueCount = scoped.filter(isTaskOverdue).length;
    const todayFocus = getTodayFocusStats();

    dom.statsCollapsedSummary.textContent = `${percent}% selesai · ${todayFocus.minutes} mnt fokus`;

    dom.dashStatDone.textContent = String(doneCount);
    dom.dashStatDonePct.textContent = `${percent}%`;
    dom.dashStatDoneSub.textContent = `dari ${total} total tugas`;

    dom.dashStatIncomplete.textContent = String(incompleteCount);
    dom.dashStatIncompleteSub.textContent = `${todoCount} To Do · ${inProgressCount} In Progress`;

    dom.dashStatOverdue.textContent = String(overdueCount);
    dom.dashStatOverdueCard.classList.toggle('has-overdue', overdueCount > 0);
    dom.dashStatOverdueCard.classList.toggle('is-filter-active', state.dueFilter === 'overdue');
    dom.dashStatOverdueSub.textContent =
      overdueCount > 0 ? 'Klik untuk filter tugas terlambat' : 'Semua tepat waktu';

    dom.dashStatFocusMins.textContent = `${todayFocus.minutes} mnt`;
    dom.dashStatFocusSessions.textContent = `${todayFocus.sessions} sesi hari ini`;

    const donePct = total === 0 ? 0 : (doneCount / total) * 100;
    const progressPct = total === 0 ? 0 : (inProgressCount / total) * 100;
    const todoPct = total === 0 ? 0 : Math.max(0, 100 - donePct - progressPct);

    dom.dashSegDone.style.width = `${donePct}%`;
    dom.dashSegProgress.style.width = `${progressPct}%`;
    dom.dashSegTodo.style.width = `${todoPct}%`;
    dom.dashSegDone.hidden = doneCount === 0;
    dom.dashSegProgress.hidden = inProgressCount === 0;
    dom.dashSegTodo.hidden = todoCount === 0;

    dom.dashSegDoneCount.textContent = String(doneCount);
    dom.dashSegProgressCount.textContent = String(inProgressCount);
    dom.dashSegTodoCount.textContent = String(todoCount);
    dom.dashStackedBar.setAttribute(
      'aria-label',
      `Proporsi status: ${doneCount} selesai, ${inProgressCount} sedang dikerjakan, ${todoCount} belum mulai`
    );

    dom.dashCatSummary.replaceChildren();
    CATEGORIES.forEach((cat) => {
      const catTasks = scoped.filter((t) => t.category === cat);
      const catDone = catTasks.filter((t) => t.status === 'done').length;
      const catIncomplete = catTasks.length - catDone;
      const catPct = catTasks.length === 0 ? 0 : Math.round((catDone / catTasks.length) * 100);
      const key = cat.toLowerCase();

      const item = document.createElement('div');
      item.className = 'dash-cat-item';

      const top = document.createElement('div');
      top.className = 'dash-cat-top';

      const pill = document.createElement('span');
      pill.className = `category-pill category-pill--${key}`;
      pill.appendChild(createCategoryPillContent(cat));

      const counts = document.createElement('span');
      counts.className = 'dash-cat-counts mono';
      counts.textContent = `${catDone} selesai · ${catIncomplete} belum`;

      top.appendChild(pill);
      top.appendChild(counts);

      const track = document.createElement('div');
      track.className = 'dash-cat-track';
      const fill = document.createElement('div');
      fill.className = `dash-cat-fill cat-bar-fill--${key}`;
      fill.style.width = `${catPct}%`;
      track.appendChild(fill);

      item.appendChild(top);
      item.appendChild(track);
      dom.dashCatSummary.appendChild(item);
    });
  }

  function renderPriorityCallout() {
    const priorityTasks = getScopedTasks().filter((t) => t.isPriority);
    const isFull = priorityTasks.length >= MAX_PRIORITIES;

    dom.priorityList.replaceChildren();
    priorityTasks.forEach((task) => {
      dom.priorityList.appendChild(createPriorityRow(task, isFull));
    });

    dom.priorityAddSlot.hidden = isFull;
    dom.priorityFullNote.hidden = !isFull;

    // Ensure ghost button is present when not full and not actively typing inline
    if (!isFull && !dom.priorityAddSlot.querySelector('.inline-create-input')) {
      resetGhostSlot(dom.priorityAddSlot, 'Tambah prioritas', 'priority-ghost-btn');
    }
  }

  function renderDatabase() {
    // View tabs
    dom.viewTabs.forEach((tab) => {
      const active = tab.dataset.view === state.activeView;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    dom.viewList.hidden = state.activeView !== 'list';
    dom.viewBoard.hidden = state.activeView !== 'board';
    dom.viewCalendar.hidden = state.activeView !== 'calendar';

    // Category filter button
    if (state.categoryFilter === 'all') {
      dom.filterCategoryLabel.textContent = 'Filter';
      dom.filterCategoryBtn.classList.remove('is-filtered');
    } else {
      dom.filterCategoryLabel.textContent = state.categoryFilter;
      dom.filterCategoryBtn.classList.add('is-filtered');
    }

    // Sort button
    const activeSort = SORT_MODES.find((s) => s.key === state.sortMode);
    if (state.sortMode === 'manual') {
      dom.sortTasksLabel.textContent = 'Urutkan';
      dom.sortTasksBtn.classList.remove('is-sorted');
    } else {
      dom.sortTasksLabel.textContent = activeSort ? activeSort.label : 'Urutkan';
      dom.sortTasksBtn.classList.add('is-sorted');
    }

    // Due filter chips & overdue indicator
    const baseTasks = getBaseFilteredTasks();
    const today = getTodayYMD();
    const todayCount = baseTasks.filter((t) => t.dueDate === today).length;
    const overdueFilteredCount = baseTasks.filter(isTaskOverdue).length;
    dom.dueCountAll.textContent = String(baseTasks.length);
    dom.dueCountToday.textContent = String(todayCount);
    dom.dueCountOverdue.textContent = String(overdueFilteredCount);

    dom.dueFilterChips.querySelectorAll('.due-chip').forEach((chip) => {
      const active = chip.dataset.dueFilter === state.dueFilter;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });

    const scoped = getScopedTasks();
    const totalOverdue = scoped.filter(isTaskOverdue).length;
    dom.overdueIndicator.hidden = totalOverdue === 0;
    dom.overdueIndicatorText.textContent = `${totalOverdue} tugas terlambat`;

    const unarchivedDoneCount = scoped.filter((t) => t.status === 'done' && !t.archived).length;
    const showArchiveBtn =
      unarchivedDoneCount > 0 && (state.activeView === 'list' || state.activeView === 'board');
    if (dom.archiveDoneBtn) {
      dom.archiveDoneBtn.hidden = !showArchiveBtn;
    }

    dom.dbSearchClear.hidden = searchQuery.length === 0;

    const filtered = getFilteredTasks();
    const isPriorityFull = getPriorityCount() >= MAX_PRIORITIES;
    const disableDrag = state.sortMode !== 'manual';
    const filtersActive = hasActiveDatabaseFilters();
    const isEmpty = filtered.length === 0;
    const activeFolder = getActiveFolder();
    const filterDesc = filtersActive
      ? getActiveFilterDescription()
      : activeFolder
        ? `Folder "${activeFolder.name}" belum memiliki kegiatan. Klik New atau tekan N untuk menambahkan.`
        : 'Klik tombol New atau tekan N untuk menambahkan tugas pertama.';

    // Render List View
    dom.dbTaskList.classList.toggle('is-sorted', disableDrag);
    dom.dbTaskList.replaceChildren();
    filtered.forEach((task) => {
      dom.dbTaskList.appendChild(createListRow(task, isPriorityFull, { disableDrag }));
    });
    dom.listEmptyState.hidden = !isEmpty;
    if (isEmpty) {
      dom.listEmptyTitle.textContent = filtersActive
        ? 'Tidak ada kegiatan yang cocok'
        : 'Belum ada kegiatan';
      dom.listEmptyDesc.textContent = filterDesc;
      dom.listResetFilterBtn.hidden = !filtersActive;
    }

    // Render Board View
    const groups = {
      todo: filtered.filter((t) => t.status === 'todo'),
      'in-progress': filtered.filter((t) => t.status === 'in-progress'),
      done: filtered.filter((t) => t.status === 'done'),
    };

    dom.viewBoard.classList.toggle('is-filter-empty', isEmpty && filtersActive);
    dom.boardEmptyState.hidden = !(isEmpty && filtersActive);
    if (isEmpty && filtersActive) {
      dom.boardEmptyTitle.textContent = 'Tidak ada kegiatan yang cocok';
      dom.boardEmptyDesc.textContent = filterDesc;
    }

    dom.boardCountTodo.textContent = String(groups.todo.length);
    dom.boardCountInProgress.textContent = String(groups['in-progress'].length);
    dom.boardCountDone.textContent = String(groups.done.length);

    dom.boardColTodo.replaceChildren();
    groups.todo.forEach((t) => dom.boardColTodo.appendChild(createKanbanCard(t, isPriorityFull)));

    dom.boardColInProgress.replaceChildren();
    groups['in-progress'].forEach((t) => dom.boardColInProgress.appendChild(createKanbanCard(t, isPriorityFull)));

    dom.boardColDone.replaceChildren();
    groups.done.forEach((t) => dom.boardColDone.appendChild(createKanbanCard(t, isPriorityFull)));

    // Render Calendar View
    dom.calendarEmptyState.hidden = !(isEmpty && filtersActive);
    if (isEmpty && filtersActive) {
      dom.calendarEmptyText.textContent = filterDesc;
    }
    renderCalendarView(filtered);
  }

  function renderCalendarView(filteredTasks) {
    const tasksList = Array.isArray(filteredTasks) ? filteredTasks : getFilteredTasks();
    const todayYMD = getTodayYMD();

    dom.calMonthLabel.textContent = `${MONTHS_FULL_ID[calendarViewMonth]} ${calendarViewYear}`;

    const tasksByDate = new Map();
    tasksList.forEach((task) => {
      if (!task.dueDate) return;
      if (!tasksByDate.has(task.dueDate)) {
        tasksByDate.set(task.dueDate, []);
      }
      tasksByDate.get(task.dueDate).push(task);
    });

    const cells = getMonthGridCells(calendarViewYear, calendarViewMonth);
    const lastRowStart = cells.length - 7;

    dom.calGrid.replaceChildren();
    cells.forEach((cell, idx) => {
      const cellEl = document.createElement('div');
      cellEl.className = `cal-cell${cell.isOutside ? ' is-outside' : ''}${cell.ymd === todayYMD ? ' is-today' : ''}${idx >= lastRowStart ? ' is-last-row' : ''}`;
      cellEl.dataset.date = cell.ymd;
      cellEl.setAttribute('role', 'gridcell');

      const header = document.createElement('div');
      header.className = 'cal-cell-header';

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'cal-add-btn';
      addBtn.dataset.addDate = cell.ymd;
      addBtn.title = `Tambah tugas pada ${formatIndonesianDate(parseYMD(cell.ymd))}`;
      addBtn.setAttribute('aria-label', addBtn.title);
      addBtn.appendChild(iconPlus(12));

      const dayNum = document.createElement('span');
      dayNum.className = 'cal-day-num mono';
      dayNum.textContent = String(cell.day);

      header.appendChild(addBtn);
      header.appendChild(dayNum);
      cellEl.appendChild(header);

      const tasksWrap = document.createElement('div');
      tasksWrap.className = 'cal-cell-tasks';
      const dayTasks = tasksByDate.get(cell.ymd) || [];
      dayTasks.forEach((task) => {
        tasksWrap.appendChild(createCalendarTaskCard(task));
      });
      cellEl.appendChild(tasksWrap);

      dom.calGrid.appendChild(cellEl);
    });
  }

  function openCalendarInlineCreator(cellEl, ymd) {
    if (!cellEl) return;
    const existing = cellEl.querySelector('.cal-inline-input');
    if (existing) {
      existing.focus();
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'cal-inline-create';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'cal-inline-input';
    input.placeholder = 'Tugas baru...';
    input.maxLength = 180;
    input.autocomplete = 'off';
    wrap.appendChild(input);

    cellEl.appendChild(wrap);

    let done = false;
    function finish(save) {
      if (done) return;
      done = true;
      const text = input.value.trim();
      wrap.remove();
      if (save && text) {
        const defaultCat = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
        addTask({
          text,
          category: defaultCat,
          status: 'todo',
          dueDate: ymd,
          isPriority: false,
        });
      }
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    });

    input.addEventListener('blur', () => finish(true));
    window.requestAnimationFrame(() => input.focus());
  }

  function getFolderNoteEntry(folderId) {
    const targetId = state.folders.some((f) => f.id === folderId) ? folderId : DEFAULT_FOLDER_ID;
    if (!state.folderNotes || typeof state.folderNotes !== 'object') {
      state.folderNotes = {};
    }
    if (!state.folderNotes[targetId]) {
      state.folderNotes[targetId] = { content: '', updatedAt: Date.now() };
    }
    return state.folderNotes[targetId];
  }

  function getActiveInlineNotesFolderId() {
    if (state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)) {
      return state.activeFolderId;
    }
    if (!state.folders.some((f) => f.id === inlineNotesFolderId)) {
      inlineNotesFolderId = DEFAULT_FOLDER_ID;
    }
    return inlineNotesFolderId;
  }

  function renderNotes() {
    const activeFolder = getActiveFolder();
    const inlineFid = getActiveInlineNotesFolderId();
    const inlineFolder = getFolderById(inlineFid);
    const inlineEntry = getFolderNoteEntry(inlineFid);

    if (dom.inlineNotesFolderPill) {
      dom.inlineNotesFolderPill.replaceChildren();
      dom.inlineNotesFolderPill.appendChild(createFolderDot(inlineFolder.color));
      const lbl = document.createElement('span');
      lbl.textContent = inlineFolder.name;
      dom.inlineNotesFolderPill.appendChild(lbl);
      dom.inlineNotesFolderPill.hidden = state.folders.length <= 1 && state.activeFolderId === 'all';
    }

    if (document.activeElement !== dom.inlineNotesEditor && dom.inlineNotesEditor.value !== inlineEntry.content) {
      dom.inlineNotesEditor.value = inlineEntry.content;
    }
    autoResizeTextarea(dom.inlineNotesEditor, 120);

    if (activeFolder) {
      dom.fullNotesEditor.hidden = false;
      dom.allFoldersNotesList.hidden = true;
      dom.allFoldersNotesList.replaceChildren();

      const folderEntry = getFolderNoteEntry(activeFolder.id);
      if (document.activeElement !== dom.fullNotesEditor && dom.fullNotesEditor.value !== folderEntry.content) {
        dom.fullNotesEditor.value = folderEntry.content;
      }
      const words = folderEntry.content.trim() ? folderEntry.content.trim().split(/\s+/).length : 0;
      dom.notesWordCount.textContent = `${words} kata`;
      dom.notesUpdatedAt.textContent = formatTimeHHMM(folderEntry.updatedAt);
      autoResizeTextarea(dom.fullNotesEditor, 360);
      return;
    }

    // "Semua Folder" view on Catatan Kilat
    dom.fullNotesEditor.hidden = true;
    dom.allFoldersNotesList.hidden = false;

    const totalWords = state.folders.reduce((acc, f) => {
      const txt = getFolderNoteEntry(f.id).content.trim();
      return acc + (txt ? txt.split(/\s+/).length : 0);
    }, 0);
    const latestUpdate = state.folders.reduce((maxTs, f) => {
      const entry = state.folderNotes[f.id];
      return entry && entry.updatedAt > maxTs ? entry.updatedAt : maxTs;
    }, state.notesUpdatedAt || Date.now());

    dom.notesWordCount.textContent = `${totalWords} kata`;
    dom.notesUpdatedAt.textContent = formatTimeHHMM(latestUpdate);

    // Preserve active textarea focus if user is currently typing inside allFoldersNotesList
    const focusedFolderId =
      document.activeElement &&
      document.activeElement.dataset &&
      document.activeElement.dataset.folderNoteEditor;
    if (focusedFolderId && dom.allFoldersNotesList.contains(document.activeElement)) {
      return;
    }

    dom.allFoldersNotesList.replaceChildren();
    const foldersWithNotes = state.folders.filter(
      (f) => f.id === DEFAULT_FOLDER_ID || (state.folderNotes[f.id] && state.folderNotes[f.id].content.trim().length > 0)
    );
    const emptyFolders = state.folders.filter((f) => !foldersWithNotes.includes(f));

    foldersWithNotes.forEach((folder) => {
      const entry = getFolderNoteEntry(folder.id);
      const card = document.createElement('section');
      card.className = 'folder-note-card';
      card.dataset.folderNoteCard = folder.id;

      const header = document.createElement('div');
      header.className = 'folder-note-card-header';

      const title = document.createElement('div');
      title.className = 'folder-note-card-title';
      title.appendChild(createFolderDot(folder.color));
      title.appendChild(createFolderIcon(folder.icon, 16));
      const nameSpan = document.createElement('span');
      nameSpan.textContent = folder.name;
      title.appendChild(nameSpan);

      const meta = document.createElement('div');
      meta.className = 'folder-note-card-meta';
      const wc = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;
      const wcSpan = document.createElement('span');
      wcSpan.className = 'mono';
      wcSpan.dataset.folderNoteCount = folder.id;
      wcSpan.textContent = `${wc} kata`;
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn-outline folder-note-open-btn';
      openBtn.dataset.openFolderId = folder.id;
      openBtn.textContent = 'Buka Folder';
      meta.appendChild(wcSpan);
      meta.appendChild(openBtn);

      header.appendChild(title);
      header.appendChild(meta);

      const ta = document.createElement('textarea');
      ta.className = 'notion-doc-textarea folder-note-textarea';
      ta.dataset.folderNoteEditor = folder.id;
      ta.placeholder = `Tulis catatan di folder ${folder.name}...`;
      ta.setAttribute('aria-label', `Catatan folder ${folder.name}`);
      ta.rows = 4;
      ta.value = entry.content;

      card.appendChild(header);
      card.appendChild(ta);
      dom.allFoldersNotesList.appendChild(card);
      window.requestAnimationFrame(() => autoResizeTextarea(ta, 110));
    });

    if (emptyFolders.length > 0) {
      const bar = document.createElement('div');
      bar.className = 'empty-folder-notes-bar';
      const lbl = document.createElement('span');
      lbl.className = 'empty-folder-notes-label';
      lbl.textContent = 'Tambah catatan di folder:';
      bar.appendChild(lbl);

      emptyFolders.forEach((folder) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'folder-pill-btn';
        chip.dataset.startFolderNote = folder.id;
        chip.appendChild(iconPlus(12));
        chip.appendChild(createFolderDot(folder.color));
        const sp = document.createElement('span');
        sp.textContent = folder.name;
        chip.appendChild(sp);
        bar.appendChild(chip);
      });
      dom.allFoldersNotesList.appendChild(bar);
    }
  }

  function renderArchive() {
    const doneTasks = getScopedTasks().filter((t) => t.status === 'done');
    const isPriorityFull = getPriorityCount() >= MAX_PRIORITIES;

    dom.archiveSummary.textContent = `${doneTasks.length} tugas selesai`;
    dom.clearArchiveBtn.disabled = doneTasks.length === 0;

    dom.archiveList.replaceChildren();
    doneTasks.forEach((task) => {
      dom.archiveList.appendChild(
        createListRow(task, isPriorityFull, {
          disableDrag: true,
          hideStatus: true,
          showRestore: true,
          showArchivedBadge: true,
        })
      );
    });

    dom.archiveEmpty.hidden = doneTasks.length > 0;
  }

  function buildFolderInlineForm({ initialName, initialIcon, initialColor, submitLabel, onSubmit, onCancel }) {
    const form = document.createElement('div');
    form.className = 'folder-inline-form';

    let selectedIcon = FOLDER_ICONS.some((i) => i.key === initialIcon) ? initialIcon : 'folder';
    let selectedColor = FOLDER_COLORS.some((c) => c.key === initialColor) ? initialColor : 'ocean';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'folder-inline-input';
    input.placeholder = 'Nama folder...';
    input.maxLength = 32;
    input.value = initialName || '';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Nama folder');

    const pickerRow = document.createElement('div');
    pickerRow.className = 'folder-picker-row';

    const iconGrid = document.createElement('div');
    iconGrid.className = 'folder-icon-grid';
    iconGrid.setAttribute('role', 'radiogroup');
    iconGrid.setAttribute('aria-label', 'Pilih ikon folder');

    function syncIconButtons() {
      iconGrid.querySelectorAll('.folder-icon-choice').forEach((btn) => {
        const active = btn.dataset.iconChoice === selectedIcon;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    FOLDER_ICONS.forEach((ic) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'folder-icon-choice';
      btn.dataset.iconChoice = ic.key;
      btn.title = ic.label;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-label', ic.label);
      btn.appendChild(createFolderIcon(ic.key, 14));
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedIcon = ic.key;
        syncIconButtons();
      });
      iconGrid.appendChild(btn);
    });
    syncIconButtons();

    const colorRow = document.createElement('div');
    colorRow.className = 'folder-color-row';
    colorRow.setAttribute('role', 'radiogroup');
    colorRow.setAttribute('aria-label', 'Pilih warna folder');

    function syncColorButtons() {
      colorRow.querySelectorAll('.folder-color-choice').forEach((btn) => {
        const active = btn.dataset.colorChoice === selectedColor;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    FOLDER_COLORS.forEach((col) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'folder-color-choice';
      btn.dataset.colorChoice = col.key;
      btn.title = col.label;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-label', col.label);
      btn.appendChild(createFolderDot(col.key));
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedColor = col.key;
        syncColorButtons();
      });
      colorRow.appendChild(btn);
    });
    syncColorButtons();

    pickerRow.appendChild(iconGrid);
    pickerRow.appendChild(colorRow);

    const actions = document.createElement('div');
    actions.className = 'folder-inline-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn-outline';
    cancelBtn.textContent = 'Batal';
    cancelBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onCancel();
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn-notion-new';
    saveBtn.textContent = submitLabel || 'Simpan';
    saveBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onSubmit({
        name: input.value,
        icon: selectedIcon,
        color: selectedColor,
      });
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onSubmit({
          name: input.value,
          icon: selectedIcon,
          color: selectedColor,
        });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    });

    actions.appendChild(cancelBtn);
    actions.appendChild(saveBtn);

    form.appendChild(input);
    form.appendChild(pickerRow);
    form.appendChild(actions);

    window.requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    });

    return form;
  }

  function renderSidebarFolders() {
    if (!dom.sidebarFoldersList || !dom.sidebarFolderAddSlot) return;

    dom.sidebarFoldersList.replaceChildren();

    // 1. "Semua Folder" default item
    const allLi = document.createElement('li');
    const allRow = document.createElement('div');
    allRow.className = `sidebar-folder-row${state.activeFolderId === 'all' ? ' is-active' : ''}`;

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'sidebar-item sidebar-folder-btn';
    allBtn.dataset.folderSelect = 'all';
    const allIcon = iconLayers(16);
    allIcon.classList.add('icon-muted');
    allBtn.appendChild(allIcon);
    const allLabel = document.createElement('span');
    allLabel.className = 'sidebar-item-label';
    allLabel.textContent = 'Semua Folder';
    const allCount = document.createElement('span');
    allCount.className = 'sidebar-count mono';
    allCount.textContent = String(state.tasks.filter((t) => !t.archived).length);
    allBtn.appendChild(allLabel);
    allBtn.appendChild(allCount);
    allRow.appendChild(allBtn);
    allLi.appendChild(allRow);
    dom.sidebarFoldersList.appendChild(allLi);

    // 2. Folder items
    state.folders.forEach((folder) => {
      const li = document.createElement('li');

      if (folderUiState.editingId === folder.id) {
        const form = buildFolderInlineForm({
          initialName: folder.name,
          initialIcon: folder.icon,
          initialColor: folder.color,
          submitLabel: 'Simpan',
          onSubmit: (payload) => {
            updateFolder(folder.id, payload);
          },
          onCancel: () => {
            folderUiState.editingId = null;
            renderSidebarFolders();
          },
        });
        li.appendChild(form);
        dom.sidebarFoldersList.appendChild(li);
        return;
      }

      if (folderUiState.deletingId === folder.id) {
        const confirmBox = document.createElement('div');
        confirmBox.className = 'folder-delete-confirm';

        const taskCount = state.tasks.filter((t) => t.folderId === folder.id).length;
        const msg = document.createElement('p');
        msg.className = 'folder-delete-text';
        msg.textContent =
          taskCount > 0
            ? `Hapus "${folder.name}"? ${taskCount} tugas dipindah ke Umum.`
            : `Hapus folder "${folder.name}"?`;

        const act = document.createElement('div');
        act.className = 'folder-delete-actions';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn-outline';
        cancelBtn.textContent = 'Batal';
        cancelBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          folderUiState.deletingId = null;
          renderSidebarFolders();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn-danger-inline';
        delBtn.textContent = 'Ya, Hapus';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteFolder(folder.id);
        });

        act.appendChild(cancelBtn);
        act.appendChild(delBtn);
        confirmBox.appendChild(msg);
        confirmBox.appendChild(act);
        li.appendChild(confirmBox);
        dom.sidebarFoldersList.appendChild(li);
        return;
      }

      const row = document.createElement('div');
      row.className = `sidebar-folder-row${state.activeFolderId === folder.id ? ' is-active' : ''}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sidebar-item sidebar-folder-btn';
      btn.dataset.folderSelect = folder.id;
      btn.appendChild(createFolderDot(folder.color));
      const fIcon = createFolderIcon(folder.icon, 16);
      fIcon.classList.add('icon-muted');
      btn.appendChild(fIcon);
      const label = document.createElement('span');
      label.className = 'sidebar-item-label';
      label.textContent = folder.name;
      const count = document.createElement('span');
      count.className = 'sidebar-count mono';
      count.textContent = String(state.tasks.filter((t) => t.folderId === folder.id && !t.archived).length);
      btn.appendChild(label);
      btn.appendChild(count);

      const menuBtn = document.createElement('button');
      menuBtn.type = 'button';
      menuBtn.className = 'sidebar-folder-menu-btn';
      menuBtn.dataset.folderMenu = folder.id;
      menuBtn.title = `Opsi folder ${folder.name}`;
      menuBtn.setAttribute('aria-label', `Opsi folder ${folder.name}`);
      menuBtn.setAttribute('aria-haspopup', 'menu');
      menuBtn.appendChild(iconMoreHorizontal(14));

      row.appendChild(btn);
      row.appendChild(menuBtn);
      li.appendChild(row);
      dom.sidebarFoldersList.appendChild(li);
    });

    // 3. Inline create form or "+ Folder Baru" ghost button
    if (folderUiState.creating) {
      const form = buildFolderInlineForm({
        initialName: '',
        initialIcon: 'folder',
        initialColor: 'ocean',
        submitLabel: 'Buat',
        onSubmit: (payload) => {
          createFolder(payload);
        },
        onCancel: () => {
          folderUiState.creating = false;
          renderSidebarFolders();
        },
      });
      dom.sidebarFolderAddSlot.replaceChildren(form);
    } else {
      const ghostBtn = document.createElement('button');
      ghostBtn.type = 'button';
      ghostBtn.id = 'sidebar-folder-ghost-btn';
      ghostBtn.className = 'ghost-row-btn sidebar-folder-ghost-btn';
      ghostBtn.appendChild(iconPlus(16));
      const span = document.createElement('span');
      span.textContent = 'Folder Baru';
      ghostBtn.appendChild(span);
      dom.sidebarFolderAddSlot.replaceChildren(ghostBtn);
    }
  }

  function renderAll() {
    renderShellPreferences();
    renderPageRouting();
    renderSidebarFolders();
    renderStatsAndProperties();
    renderDashboardStats();
    renderPriorityCallout();
    renderDatabase();
    renderNotes();
    renderArchive();
    renderProfile();
    renderQuickAddChips();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusMode();
    }
    if (activePeekTaskId) {
      renderPeekDrawer();
    }
  }

  // =========================================
  // Profile Rendering
  // =========================================
  function applyAvatarTo(imgEl, initialEl, profile) {
    const initial = (Array.from(profile.name.trim())[0] || 'P').toUpperCase();
    initialEl.textContent = initial;

    if (profile.avatar) {
      if (imgEl.getAttribute('src') !== profile.avatar) {
        imgEl.src = profile.avatar;
      }
      imgEl.hidden = false;
      initialEl.hidden = true;
    } else {
      imgEl.removeAttribute('src');
      imgEl.hidden = true;
      initialEl.hidden = false;
    }
  }

  function renderProfile() {
    const p = state.profile;

    dom.sidebarUserName.textContent = p.name;
    applyAvatarTo(dom.sidebarAvatarImg, dom.sidebarAvatarInitial, p);
    applyAvatarTo(dom.profileAvatarImg, dom.profileAvatarInitial, p);
    dom.avatarRemoveBtn.hidden = !p.avatar;

    if (document.activeElement !== dom.profileName) dom.profileName.textContent = p.name;
    if (document.activeElement !== dom.profileBio) dom.profileBio.textContent = p.bio;

    dom.profileRoleText.textContent = p.role;
    dom.profileRoleBtn.className = `pill-trigger day-status-pill day-status-pill--${p.role.toLowerCase()}`;

    dom.profileProps.querySelectorAll('input[data-profile-field], input[data-profile-link]').forEach((input) => {
      if (document.activeElement === input) return;
      input.value = input.dataset.profileLink ? p.links[input.dataset.profileLink] : p[input.dataset.profileField];
    });

    PROFILE_LINK_KEYS.forEach((key) => {
      const anchor = document.getElementById(`profile-${key}-open`);
      if (!anchor) return;
      const href = p.links[key];
      if (href) {
        anchor.href = href;
        anchor.hidden = false;
      } else {
        anchor.removeAttribute('href');
        anchor.hidden = true;
      }
    });

    // Read-only activity summary
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.status === 'done').length;
    dom.statDone.textContent = String(done);
    dom.statActive.textContent = String(total - done);
    dom.statRatio.textContent = `${total === 0 ? 0 : Math.round((done / total) * 100)}%`;

    dom.catBars.replaceChildren();
    CATEGORIES.forEach((cat) => {
      const catTasks = state.tasks.filter((t) => t.category === cat);
      const catDone = catTasks.filter((t) => t.status === 'done').length;
      const key = cat.toLowerCase();

      const row = document.createElement('div');
      row.className = 'cat-bar-row';

      const pill = document.createElement('span');
      pill.className = `category-pill category-pill--${key}`;
      pill.appendChild(createCategoryPillContent(cat));

      const track = document.createElement('div');
      track.className = 'cat-bar-track';
      const fill = document.createElement('div');
      fill.className = `cat-bar-fill cat-bar-fill--${key}`;
      fill.style.width = `${total === 0 ? 0 : Math.round((catTasks.length / total) * 100)}%`;
      track.appendChild(fill);

      const count = document.createElement('span');
      count.className = 'cat-bar-count mono';
      count.textContent = `${catDone}/${catTasks.length}`;
      count.title = `${catDone} selesai dari ${catTasks.length} tugas`;

      row.appendChild(pill);
      row.appendChild(track);
      row.appendChild(count);
      dom.catBars.appendChild(row);
    });

    renderProfileAppearance();
  }

  function buildCoverControlsDOM(container, { compact = false, onClosePopover = null } = {}) {
    container.replaceChildren();

    if (compact) {
      const toggleRow = document.createElement('div');
      toggleRow.className = 'media-popover-row';

      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'media-popover-title';
      toggleLabel.textContent = 'Tampilkan Cover';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'toggle-switch';
      toggleBtn.setAttribute('role', 'switch');
      toggleBtn.setAttribute('aria-checked', String(state.coverVisible));
      toggleBtn.setAttribute('aria-label', 'Tampilkan Cover Banner');
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.coverVisible = !state.coverVisible;
        saveState();
        renderShellPreferences();
        renderProfileAppearance();
        buildCoverControlsDOM(container, { compact, onClosePopover });
      });

      toggleRow.appendChild(toggleLabel);
      toggleRow.appendChild(toggleBtn);
      container.appendChild(toggleRow);
    }

    const presetGrid = document.createElement('div');
    presetGrid.className = 'media-preset-grid';
    presetGrid.setAttribute('role', 'group');
    presetGrid.setAttribute('aria-label', 'Preset cover matte');

    COVER_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `media-preset-swatch${!state.coverCustomImage && state.coverPreset === preset.id ? ' is-active' : ''}`;
      btn.style.backgroundColor = preset.swatch;
      btn.title = preset.label;
      btn.setAttribute('aria-label', `Cover preset ${preset.label}`);
      if (!state.coverCustomImage && state.coverPreset === preset.id) {
        btn.appendChild(iconCheck(12));
      }
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        setCoverPreset(preset.id);
        if (onClosePopover) onClosePopover();
      });
      presetGrid.appendChild(btn);
    });
    container.appendChild(presetGrid);

    if (state.coverCustomImage) {
      const previewStrip = document.createElement('div');
      previewStrip.className = 'media-preview-strip';
      const thumb = document.createElement('div');
      thumb.className = 'media-preview-thumb';
      thumb.style.backgroundImage = `url("${state.coverCustomImage}")`;
      thumb.style.backgroundPosition = `center ${state.coverPosition || 'center'}`;
      const meta = document.createElement('span');
      meta.className = 'media-preview-meta';
      const posLabel = COVER_POSITIONS.find((p) => p.key === state.coverPosition)?.label || 'Tengah';
      meta.textContent = `Cover kustom · Posisi ${posLabel}`;
      previewStrip.appendChild(thumb);
      previewStrip.appendChild(meta);
      container.appendChild(previewStrip);

      const posGroup = document.createElement('div');
      posGroup.className = 'media-pos-group';
      posGroup.setAttribute('role', 'group');
      posGroup.setAttribute('aria-label', 'Posisi vertikal cover');
      COVER_POSITIONS.forEach((pos) => {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = `media-pos-btn${state.coverPosition === pos.key ? ' is-active' : ''}`;
        pBtn.textContent = pos.label;
        pBtn.setAttribute('aria-pressed', String(state.coverPosition === pos.key));
        pBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          setCoverPosition(pos.key);
          buildCoverControlsDOM(container, { compact, onClosePopover });
        });
        posGroup.appendChild(pBtn);
      });
      container.appendChild(posGroup);
    }

    const actionsRow = document.createElement('div');
    actionsRow.className = 'media-actions-row';

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'btn-outline';
    uploadBtn.appendChild(iconUpload(14));
    const uploadSpan = document.createElement('span');
    uploadSpan.textContent = state.coverCustomImage ? 'Ganti Gambar' : 'Unggah Cover';
    uploadBtn.appendChild(uploadSpan);
    uploadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dom.coverFileInput) dom.coverFileInput.click();
    });
    actionsRow.appendChild(uploadBtn);

    if (state.coverCustomImage) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-outline';
      resetBtn.textContent = 'Reset Cover';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetCoverImage();
        if (compact) {
          buildCoverControlsDOM(container, { compact, onClosePopover });
        }
      });
      actionsRow.appendChild(resetBtn);
    }

    if (!compact) {
      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'btn-outline';
      visBtn.textContent = state.coverVisible ? 'Sembunyikan' : 'Tampilkan';
      visBtn.addEventListener('click', () => {
        state.coverVisible = !state.coverVisible;
        saveState();
        renderShellPreferences();
        renderProfileAppearance();
      });
      actionsRow.appendChild(visBtn);
    }

    container.appendChild(actionsRow);
  }

  function buildBgControlsDOM(container) {
    container.replaceChildren();

    const hasBg = Boolean(state.bgCustomImage);
    if (hasBg) {
      const previewStrip = document.createElement('div');
      previewStrip.className = 'media-preview-strip';
      const thumb = document.createElement('div');
      thumb.className = 'media-preview-thumb';
      thumb.style.backgroundImage = `url("${state.bgCustomImage}")`;
      const meta = document.createElement('span');
      meta.className = 'media-preview-meta';
      meta.textContent = 'Background kustom aktif';
      previewStrip.appendChild(thumb);
      previewStrip.appendChild(meta);
      container.appendChild(previewStrip);

      const sliderWrap = document.createElement('div');
      sliderWrap.className = 'media-slider-wrap';

      const sliderHeader = document.createElement('div');
      sliderHeader.className = 'media-slider-header';
      const sliderTitle = document.createElement('span');
      sliderTitle.textContent = 'Opasitas Overlay';
      const sliderValue = document.createElement('span');
      sliderValue.className = 'mono';
      sliderValue.textContent = `${clampBgOverlayOpacity(state.bgOverlayOpacity)}%`;
      sliderHeader.appendChild(sliderTitle);
      sliderHeader.appendChild(sliderValue);

      const range = document.createElement('input');
      range.type = 'range';
      range.className = 'notion-range';
      range.min = String(BG_OVERLAY_MIN);
      range.max = String(BG_OVERLAY_MAX);
      range.step = '1';
      range.value = String(clampBgOverlayOpacity(state.bgOverlayOpacity));
      range.setAttribute('aria-label', 'Opasitas overlay latar belakang workspace');
      range.addEventListener('input', (e) => {
        e.stopPropagation();
        const nextVal = clampBgOverlayOpacity(range.value);
        sliderValue.textContent = `${nextVal}%`;
        setBgOverlayOpacity(nextVal, false);
      });
      range.addEventListener('change', (e) => {
        e.stopPropagation();
        setBgOverlayOpacity(clampBgOverlayOpacity(range.value), true);
      });

      sliderWrap.appendChild(sliderHeader);
      sliderWrap.appendChild(range);
      container.appendChild(sliderWrap);
    } else {
      const statusNote = document.createElement('div');
      statusNote.className = 'media-preview-meta';
      statusNote.textContent = 'Menggunakan warna solid tema aktif';
      container.appendChild(statusNote);
    }

    const actionsRow = document.createElement('div');
    actionsRow.className = 'media-actions-row';

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'btn-outline';
    uploadBtn.appendChild(iconUpload(14));
    const uploadSpan = document.createElement('span');
    uploadSpan.textContent = hasBg ? 'Ganti Background' : 'Unggah Background';
    uploadBtn.appendChild(uploadSpan);
    uploadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dom.bgFileInput) dom.bgFileInput.click();
    });
    actionsRow.appendChild(uploadBtn);

    if (hasBg) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn-outline';
      resetBtn.textContent = 'Hapus / Reset Background';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetBgImage();
        buildBgControlsDOM(container);
      });
      actionsRow.appendChild(resetBtn);
    }

    container.appendChild(actionsRow);
  }

  function renderProfileAppearance() {
    if (!dom.profileThemeOptions || !dom.profileAccentOptions) return;

    dom.profileThemeOptions.replaceChildren();
    THEMES.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-option${state.theme === t.key ? ' is-active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.theme === t.key));

      const swatch = document.createElement('span');
      swatch.className = 'theme-swatch';
      swatch.style.backgroundColor = t.bg;
      swatch.style.setProperty('--swatch-side', t.side);

      const label = document.createElement('span');
      label.textContent = t.label;

      btn.appendChild(swatch);
      btn.appendChild(label);
      btn.addEventListener('click', () => setTheme(t.key));
      dom.profileThemeOptions.appendChild(btn);
    });

    dom.profileAccentOptions.replaceChildren();
    ACCENTS.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `accent-option${state.accent === a.key ? ' is-active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(state.accent === a.key));
      btn.title = a.label;
      btn.setAttribute('aria-label', a.label);

      const dot = document.createElement('span');
      dot.className = 'accent-dot';
      dot.style.backgroundColor = a.hex;
      btn.appendChild(dot);

      btn.addEventListener('click', () => setAccent(a.key));
      dom.profileAccentOptions.appendChild(btn);
    });

    if (dom.profileCoverControls) {
      buildCoverControlsDOM(dom.profileCoverControls, { compact: false });
    }
    if (dom.profileBgControls) {
      buildBgControlsDOM(dom.profileBgControls);
    }
  }

  // =========================================
  // Toast Notifications & Undo
  // =========================================
  function clearAllToasts() {
    dom.toastRegion.replaceChildren();
  }

  function showToast(message, optionsOrType = 'success') {
    const opts = typeof optionsOrType === 'string' ? { type: optionsOrType } : optionsOrType || {};
    const type = opts.type || 'success';
    const actionLabel = typeof opts.actionLabel === 'string' ? opts.actionLabel : '';
    const onAction = typeof opts.onAction === 'function' ? opts.onAction : null;
    const duration = typeof opts.duration === 'number' ? opts.duration : TOAST_DURATION_MS;

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

    if (type === 'error' || type === 'warning') toast.appendChild(iconAlertCircle(16));
    else if (type === 'info') toast.appendChild(iconRotateCcw(16));
    else toast.appendChild(iconCheckCircle(16));

    const text = document.createElement('span');
    text.className = 'toast-message';
    text.textContent = message;
    toast.appendChild(text);

    let dismissed = false;
    let dismissTimer = null;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      window.clearTimeout(dismissTimer);
      toast.classList.remove('is-visible');
      window.setTimeout(() => toast.remove(), 200);
    }

    if (actionLabel && onAction) {
      let acted = false;
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-action-btn';
      actionBtn.textContent = actionLabel;
      actionBtn.addEventListener('click', () => {
        if (acted) return;
        acted = true;
        dismiss();
        onAction();
      });
      toast.appendChild(actionBtn);
    }

    dom.toastRegion.appendChild(toast);
    while (dom.toastRegion.children.length > 3) {
      dom.toastRegion.firstElementChild.remove();
    }

    window.requestAnimationFrame(() => toast.classList.add('is-visible'));
    dismissTimer = window.setTimeout(dismiss, duration);
  }

  // =========================================
  // Ghost Row -> Inline Creation
  // =========================================
  function resetGhostSlot(slotEl, label, btnId, extraClass = '', addStatus = '') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ghost-row-btn${extraClass ? ` ${extraClass}` : ''}`;
    if (btnId) btn.id = btnId;
    if (addStatus) btn.dataset.addStatus = addStatus;
    btn.appendChild(iconPlus(14));

    const span = document.createElement('span');
    span.textContent = label;
    btn.appendChild(span);

    slotEl.replaceChildren(btn);
  }

  function openInlineCreator(slotEl, config) {
    if (!slotEl || slotEl.hidden) return;

    const existing = slotEl.querySelector('.inline-create-input');
    if (existing) {
      existing.focus();
      return;
    }

    const row = document.createElement('div');
    row.className = 'inline-create-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-create-input';
    input.placeholder = config.placeholder || 'Ketik nama tugas...';
    input.maxLength = 180;
    input.autocomplete = 'off';

    const hint = document.createElement('span');
    hint.className = 'inline-create-hint mono';
    hint.textContent = 'Enter';

    row.appendChild(input);
    row.appendChild(hint);
    slotEl.replaceChildren(row);

    let finalized = false;

    function restoreSlot() {
      resetGhostSlot(slotEl, config.ghostLabel, config.btnId, config.extraClass, config.addStatus);
    }

    function commit(reopenAfter = false) {
      if (finalized) return;
      finalized = true;

      const text = input.value.trim();
      restoreSlot();

      if (text) {
        const defaultCat = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
        addTask({
          text,
          category: defaultCat,
          status: config.status || 'todo',
          isPriority: Boolean(config.isPriority),
        });

        if (reopenAfter && !(config.isPriority && getPriorityCount() >= MAX_PRIORITIES)) {
          openInlineCreator(slotEl, config);
        }
      }
    }

    function cancel() {
      if (finalized) return;
      finalized = true;
      restoreSlot();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    });

    input.addEventListener('blur', () => {
      commit(false);
    });

    window.requestAnimationFrame(() => {
      input.focus();
      slotEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  // =========================================
  // Inline Task Text Editing
  // =========================================
  function startInlineTaskEdit(taskId, textSpan) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const wrap = textSpan.parentElement;
    if (!wrap) return;

    // Temporarily disable dragging on parent row/card so text selection works smoothly
    const draggableParent = textSpan.closest('[draggable="true"]');
    if (draggableParent) {
      draggableParent.draggable = false;
    }

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-edit-input';
    input.value = task.text;
    input.maxLength = 180;

    wrap.replaceChildren(input);

    let done = false;

    function finish(save) {
      if (done) return;
      done = true;

      const nextText = input.value.trim();
      if (save && nextText && nextText !== task.text) {
        task.text = nextText;
        saveState();
      }
      renderAll();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        finish(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      }
    });

    input.addEventListener('blur', () => finish(true));

    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  // =========================================
  // State Mutations
  // =========================================
  function addTask({ text, category = 'Harian', status = 'todo', dueDate = null, isPriority = false, folderId = null }) {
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
    renderAll();
    return newTask;
  }

  function updateTaskFolder(taskId, nextFolderId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (!state.folders.some((f) => f.id === nextFolderId)) return;
    if (task.folderId === nextFolderId) return;

    task.folderId = nextFolderId;
    const targetFolder = getFolderById(nextFolderId);
    saveState();
    renderAll();
    showToast(`Tugas dipindahkan ke folder "${targetFolder.name}".`);
  }

  function flushPendingNotesSave() {
    if (!notesSaveTimer) return;
    window.clearTimeout(notesSaveTimer);
    notesSaveTimer = null;
    saveStateSilent();
    dom.saveStatus.textContent = 'Tersimpan';
    dom.saveStatus.classList.remove('is-saving');
  }

  function setActiveFolder(folderId) {
    flushPendingNotesSave();
    flushPeekNotes();
    closePopover();
    const valid = folderId === 'all' || state.folders.some((f) => f.id === folderId);
    const nextId = valid ? folderId : 'all';

    if (state.activeFolderId === nextId && (state.activePage === 'tasks' || state.activePage === 'notes')) {
      closeMobileSidebar();
      return;
    }

    state.activeFolderId = nextId;
    if (!quickAddDraft.folderTouched) {
      quickAddDraft.folderId = nextId !== 'all' ? nextId : DEFAULT_FOLDER_ID;
    }
    if (state.activePage === 'profile') {
      state.activePage = 'tasks';
    }
    closeMobileSidebar();
    saveStateSilent();
    renderAll();
  }

  function createFolder({ name, icon, color }) {
    const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 32) : '';
    if (!cleanedName) {
      showToast('Nama folder tidak boleh kosong.', 'warning');
      return null;
    }
    if (state.folders.length >= MAX_FOLDERS) {
      showToast(`Maksimal ${MAX_FOLDERS} folder.`, 'warning');
      return null;
    }

    const validIcon = FOLDER_ICONS.some((i) => i.key === icon) ? icon : 'folder';
    const validColor = FOLDER_COLORS.some((c) => c.key === color) ? color : 'ocean';
    const newFolder = {
      id: `fld_${generateId().slice(0, 12)}`,
      name: cleanedName,
      icon: validIcon,
      color: validColor,
    };

    state.folders.push(newFolder);
    state.folderNotes[newFolder.id] = { content: '', updatedAt: Date.now() };
    folderUiState.creating = false;
    folderUiState.editingId = null;
    folderUiState.deletingId = null;
    state.activeFolderId = newFolder.id;
    quickAddDraft.folderId = newFolder.id;
    quickAddDraft.folderTouched = false;
    if (state.activePage === 'profile') {
      state.activePage = 'tasks';
    }
    saveState();
    renderAll();
    showToast(`Folder "${newFolder.name}" dibuat.`);
    return newFolder;
  }

  function updateFolder(folderId, { name, icon, color }) {
    const folder = state.folders.find((f) => f.id === folderId);
    if (!folder) return;
    const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 32) : '';
    if (!cleanedName) {
      showToast('Nama folder tidak boleh kosong.', 'warning');
      return;
    }

    folder.name = cleanedName;
    if (FOLDER_ICONS.some((i) => i.key === icon)) folder.icon = icon;
    if (FOLDER_COLORS.some((c) => c.key === color)) folder.color = color;
    folderUiState.editingId = null;
    saveState();
    renderAll();
    showToast(`Folder "${folder.name}" diperbarui.`);
  }

  function deleteFolder(folderId) {
    if (folderId === DEFAULT_FOLDER_ID) {
      showToast('Folder bawaan "Umum" tidak dapat dihapus.', 'warning');
      return;
    }
    const idx = state.folders.findIndex((f) => f.id === folderId);
    if (idx === -1) return;

    flushPendingNotesSave();
    const removedFolder = { ...state.folders[idx] };
    const movedTaskIds = state.tasks.filter((t) => t.folderId === folderId).map((t) => t.id);
    const prevFolderNote = state.folderNotes[folderId] ? { ...state.folderNotes[folderId] } : null;
    const prevUmumNote = state.folderNotes[DEFAULT_FOLDER_ID]
      ? { ...state.folderNotes[DEFAULT_FOLDER_ID] }
      : { content: '', updatedAt: Date.now() };
    const prevActiveFolderId = state.activeFolderId;
    const capturedGen = backupGeneration;

    state.folders.splice(idx, 1);
    state.tasks.forEach((t) => {
      if (t.folderId === folderId) {
        t.folderId = DEFAULT_FOLDER_ID;
      }
    });

    if (prevFolderNote && prevFolderNote.content.trim()) {
      const existing = prevUmumNote.content.trim();
      const merged = existing
        ? `${prevUmumNote.content.trimEnd()}\n\n[${removedFolder.name}]\n${prevFolderNote.content}`
        : prevFolderNote.content;
      state.folderNotes[DEFAULT_FOLDER_ID] = {
        content: merged,
        updatedAt: Date.now(),
      };
      state.notes = merged;
      state.notesUpdatedAt = state.folderNotes[DEFAULT_FOLDER_ID].updatedAt;
    }
    delete state.folderNotes[folderId];

    if (state.activeFolderId === folderId) {
      state.activeFolderId = 'all';
    }
    if (quickAddDraft.folderId === folderId) {
      quickAddDraft.folderId = DEFAULT_FOLDER_ID;
      quickAddDraft.folderTouched = false;
    }
    if (inlineNotesFolderId === folderId) {
      inlineNotesFolderId = DEFAULT_FOLDER_ID;
    }

    folderUiState.deletingId = null;
    saveState();
    renderAll();

    const movedNotice = movedTaskIds.length > 0 ? ` (${movedTaskIds.length} tugas dipindah ke Umum)` : '';
    showToast(`Folder "${removedFolder.name}" dihapus${movedNotice}.`, {
      type: 'info',
      actionLabel: 'Batalkan',
      onAction: () => {
        if (backupGeneration !== capturedGen) return;
        if (state.folders.some((f) => f.id === removedFolder.id)) return;
        state.folders.splice(Math.min(idx, state.folders.length), 0, { ...removedFolder });
        state.tasks.forEach((t) => {
          if (movedTaskIds.includes(t.id)) {
            t.folderId = removedFolder.id;
          }
        });
        if (prevFolderNote) {
          state.folderNotes[removedFolder.id] = { ...prevFolderNote };
        }
        state.folderNotes[DEFAULT_FOLDER_ID] = { ...prevUmumNote };
        state.notes = prevUmumNote.content;
        state.notesUpdatedAt = prevUmumNote.updatedAt;
        if (prevActiveFolderId === removedFolder.id) {
          state.activeFolderId = removedFolder.id;
        }
        saveState();
        renderAll();
      },
    });
  }

  function toggleTaskDone(taskId) {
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
    renderAll();
  }

  function updateTaskStatus(taskId, nextStatus) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status === nextStatus) return;

    task.status = nextStatus;
    if (nextStatus === 'done') {
      if (task.isPriority) task.isPriority = false;
    } else {
      task.archived = false;
    }
    saveState();
    renderAll();
  }

  function updateTaskCategory(taskId, nextCategory) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.category === nextCategory) return;

    task.category = nextCategory;
    saveState();
    renderAll();
  }

  function updateTaskDueDate(taskId, nextYMD) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const valid = nextYMD && isValidYMD(nextYMD) ? nextYMD : null;
    if (task.dueDate === valid) return;

    task.dueDate = valid;
    saveState();
    renderAll();
  }

  function updateFocusDate(nextYMD) {
    const valid = nextYMD && isValidYMD(nextYMD) ? nextYMD : getTodayYMD();
    state.focusDate = valid;
    const dt = parseYMD(valid);
    calendarViewYear = dt.getFullYear();
    calendarViewMonth = dt.getMonth();
    saveState();
    renderAll();
  }

  function toggleTaskPin(taskId, { notifyOnLimit = false } = {}) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (!task.isPriority && task.status === 'done') {
      if (notifyOnLimit) {
        showToast('Tugas yang sudah selesai tidak dapat dijadikan Prioritas Hari Ini.', 'warning');
      }
      return;
    }
    if (!task.isPriority && getPriorityCount() >= MAX_PRIORITIES) {
      if (notifyOnLimit) {
        showToast(
          `Kuota Prioritas Hari Ini penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES}). Lepas salah satu prioritas terlebih dahulu.`,
          'warning'
        );
      }
      return;
    }

    task.isPriority = !task.isPriority;
    saveState();
    renderAll();
  }

  function deleteTask(taskId) {
    const idx = state.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) return;

    const [removed] = state.tasks.splice(idx, 1);
    const snapshot = {
      ...removed,
      subtasks: Array.isArray(removed.subtasks) ? removed.subtasks.map((s) => ({ ...s })) : [],
    };
    const capturedGen = backupGeneration;
    if (activePeekTaskId === taskId) {
      closePeekDrawer();
    }
    if (focusTimer.taskId === taskId) {
      focusTimer.taskId = null;
    }
    saveState();
    renderAll();

    showToast('Tugas dihapus.', {
      type: 'info',
      actionLabel: 'Batalkan',
      onAction: () => {
        if (backupGeneration !== capturedGen) return;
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
        renderAll();
      },
    });
  }

  function clearCompletedArchive() {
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

    const capturedGen = backupGeneration;
    if (activePeekTaskId && removedEntries.some((entry) => entry.task.id === activePeekTaskId)) {
      closePeekDrawer();
    }
    if (focusTimer.taskId && removedEntries.some((entry) => entry.task.id === focusTimer.taskId)) {
      focusTimer.taskId = null;
    }
    state.tasks = state.tasks.filter((t) => t.status !== 'done');
    saveState();
    renderAll();

    showToast(`${removedEntries.length} tugas selesai dibersihkan.`, {
      type: 'info',
      actionLabel: 'Batalkan',
      onAction: () => {
        if (backupGeneration !== capturedGen) return;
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
        renderAll();
      },
    });
  }

  function archiveAllCompletedTasks() {
    const targets = getScopedTasks().filter((t) => t.status === 'done' && !t.archived);
    if (targets.length === 0) return;

    const targetIds = targets.map((t) => t.id);
    const capturedGen = backupGeneration;
    targets.forEach((t) => {
      t.archived = true;
    });
    if (activePeekTaskId && targetIds.includes(activePeekTaskId)) {
      closePeekDrawer();
    }
    saveState();
    renderAll();

    showToast(`${targetIds.length} tugas selesai diarsipkan.`, {
      type: 'info',
      actionLabel: 'Batalkan',
      onAction: () => {
        if (backupGeneration !== capturedGen) return;
        state.tasks.forEach((t) => {
          if (targetIds.includes(t.id)) {
            t.archived = false;
          }
        });
        saveState();
        renderAll();
      },
    });
  }

  function duplicateTask(taskId) {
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
    renderAll();
    openPeekDrawer(cloned.id);
    showToast('Tugas diduplikat.');
    return cloned;
  }

  function reorderTasks(sourceId, targetId, insertAfter) {
    if (sourceId === targetId) return;
    const fromIdx = state.tasks.findIndex((t) => t.id === sourceId);
    const toIdx = state.tasks.findIndex((t) => t.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = state.tasks.splice(fromIdx, 1);
    const updatedTargetIdx = state.tasks.findIndex((t) => t.id === targetId);
    const insertIdx = insertAfter ? updatedTargetIdx + 1 : updatedTargetIdx;
    state.tasks.splice(insertIdx, 0, moved);

    saveState();
    renderAll();
  }

  function setPage(page) {
    if (!['tasks', 'notes', 'archive', 'profile'].includes(page)) return;
    if (page !== 'profile') {
      cancelPendingBackupImport(false);
    }
    closeFocusMode();
    closePeekDrawer();
    state.activePage = page;
    closeMobileSidebar();
    saveStateSilent();
    renderAll();
  }

  function setView(view) {
    if (!['list', 'board', 'calendar'].includes(view) || state.activeView === view) return;
    state.activeView = view;
    saveStateSilent();
    renderDatabase();
  }

  function closeMobileSidebar() {
    dom.appShell.classList.remove('is-mobile-sidebar-open');
    dom.sidebarBackdrop.hidden = true;
  }

  // =========================================
  // Side Peek Drawer (Detail Tugas & Sub-tasks)
  // =========================================
  function flushPeekNotes() {
    if (!peekNotesTimer) return;
    window.clearTimeout(peekNotesTimer);
    peekNotesTimer = null;
    const task = activePeekTaskId ? state.tasks.find((t) => t.id === activePeekTaskId) : null;
    if (task && dom.peekNotesEditor.value !== task.notes) {
      task.notes = dom.peekNotesEditor.value;
      saveStateSilent();
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }
  }

  function openPeekDrawer(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    flushPeekNotes();
    window.clearTimeout(peekCloseTimer);
    activePeekTaskId = taskId;

    dom.peekBackdrop.hidden = false;
    dom.peekDrawer.hidden = false;
    renderPeekDrawer();

    window.requestAnimationFrame(() => {
      dom.peekBackdrop.classList.add('is-open');
      dom.peekDrawer.classList.add('is-open');
      autoResizeTextarea(dom.peekNotesEditor, 96);
    });
  }

  function closePeekDrawer() {
    if (!activePeekTaskId && dom.peekDrawer.hidden) return;
    flushPeekNotes();
    closePopover();
    activePeekTaskId = null;

    dom.peekBackdrop.classList.remove('is-open');
    dom.peekDrawer.classList.remove('is-open');
    window.clearTimeout(peekCloseTimer);
    peekCloseTimer = window.setTimeout(() => {
      if (!activePeekTaskId) {
        dom.peekBackdrop.hidden = true;
        dom.peekDrawer.hidden = true;
      }
    }, 200);
  }

  function createSubtaskRow(subtask) {
    const li = document.createElement('li');
    li.className = `subtask-row${subtask.done ? ' is-completed' : ''}`;
    li.dataset.subtaskId = subtask.id;

    const cb = document.createElement('button');
    cb.type = 'button';
    cb.className = 'task-checkbox';
    cb.dataset.subAction = 'toggle-subtask';
    cb.setAttribute('role', 'checkbox');
    cb.setAttribute('aria-checked', String(subtask.done));
    cb.setAttribute('aria-label', subtask.done ? `Tandai belum selesai: ${subtask.text}` : `Tandai selesai: ${subtask.text}`);
    cb.appendChild(iconCheck(11));

    const span = document.createElement('span');
    span.className = 'subtask-text';
    span.textContent = subtask.text;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-action-btn is-danger';
    delBtn.dataset.subAction = 'delete-subtask';
    delBtn.title = 'Hapus sub-tugas';
    delBtn.setAttribute('aria-label', `Hapus sub-tugas: ${subtask.text}`);
    delBtn.appendChild(iconTrash(14));

    li.appendChild(cb);
    li.appendChild(span);
    li.appendChild(delBtn);
    return li;
  }

  function renderPeekDrawer() {
    if (!activePeekTaskId) return;
    const task = state.tasks.find((t) => t.id === activePeekTaskId);
    if (!task) {
      closePeekDrawer();
      return;
    }

    if (document.activeElement !== dom.peekTitle) {
      dom.peekTitle.textContent = task.text;
    }

    // Status pill
    dom.peekStatusBtn.className = `status-pill status-pill--${task.status}`;
    const stDot = document.createElement('span');
    stDot.className = 'status-dot';
    const stTxt = document.createElement('span');
    stTxt.textContent = getStatusLabel(task.status);
    dom.peekStatusBtn.replaceChildren(stDot, stTxt);

    // Category pill
    dom.peekCategoryBtn.className = `category-pill category-pill--${task.category.toLowerCase()}`;
    dom.peekCategoryBtn.replaceChildren(createCategoryPillContent(task.category));

    // Folder pill
    if (dom.peekFolderBtn) {
      const taskFolder = getTaskFolder(task);
      dom.peekFolderBtn.replaceChildren();
      dom.peekFolderBtn.appendChild(createFolderDot(taskFolder.color));
      const fTxt = document.createElement('span');
      fTxt.textContent = taskFolder.name;
      dom.peekFolderBtn.appendChild(fTxt);
    }

    // Due date
    const hasDate = Boolean(task.dueDate);
    const overdue = isTaskOverdue(task);
    dom.peekDateBtn.className = `due-date-btn mono${overdue ? ' is-overdue' : ''}`;
    const dtTxt = document.createElement('span');
    dtTxt.textContent = hasDate ? formatIndonesianDate(parseYMD(task.dueDate)) : 'Atur tanggal';
    dom.peekDateBtn.replaceChildren(iconCalendar(12), dtTxt);

    // Priority toggle
    const pCount = getPriorityCount();
    const isPriorityFull = pCount >= MAX_PRIORITIES;
    const isBlocked = !task.isPriority && (isPriorityFull || task.status === 'done');
    dom.peekPriorityToggle.disabled = false;
    dom.peekPriorityToggle.setAttribute('aria-checked', String(task.isPriority));
    dom.peekPriorityToggle.setAttribute('aria-disabled', String(isBlocked));
    dom.peekPriorityToggle.classList.toggle('is-quota-full', isBlocked);
    if (task.status === 'done') {
      dom.peekPriorityNote.textContent = 'Tugas selesai';
    } else if (!task.isPriority && isPriorityFull) {
      dom.peekPriorityNote.textContent = `Kuota penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES})`;
    } else {
      dom.peekPriorityNote.textContent = `${pCount}/${MAX_PRIORITIES}`;
    }

    // Sub-tasks
    const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
    const subDone = subtasks.filter((s) => s.done).length;
    const subPct = subtasks.length === 0 ? 0 : Math.round((subDone / subtasks.length) * 100);
    dom.peekSubtaskCount.textContent = `${subDone}/${subtasks.length}`;
    dom.peekSubtaskProgress.hidden = subtasks.length === 0;
    dom.peekSubtaskProgressFill.style.width = `${subPct}%`;
    dom.peekSubtaskProgressFill.classList.toggle('is-complete', subtasks.length > 0 && subPct === 100);

    dom.peekSubtaskList.replaceChildren();
    subtasks.forEach((sub) => {
      dom.peekSubtaskList.appendChild(createSubtaskRow(sub));
    });

    if (!dom.peekSubtaskAddSlot.querySelector('.inline-create-input')) {
      resetGhostSlot(dom.peekSubtaskAddSlot, 'Tambah sub-tugas', 'peek-subtask-ghost-btn');
    }

    // Notes
    const notesVal = typeof task.notes === 'string' ? task.notes : '';
    if (document.activeElement !== dom.peekNotesEditor && dom.peekNotesEditor.value !== notesVal) {
      dom.peekNotesEditor.value = notesVal;
    }
    window.requestAnimationFrame(() => autoResizeTextarea(dom.peekNotesEditor, 96));
  }

  function addSubtask(taskId, text) {
    const task = state.tasks.find((t) => t.id === taskId);
    const trimmed = text.trim().slice(0, 180);
    if (!task || !trimmed) return;
    if (!Array.isArray(task.subtasks)) task.subtasks = [];
    if (task.subtasks.length >= MAX_SUBTASKS) {
      showToast(`Maksimal ${MAX_SUBTASKS} sub-tugas per tugas.`, 'error');
      return;
    }
    task.subtasks.push({ id: generateId(), text: trimmed, done: false });
    saveState();
    renderAll();
  }

  function toggleSubtaskDone(taskId, subtaskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || !Array.isArray(task.subtasks)) return;
    const sub = task.subtasks.find((s) => s.id === subtaskId);
    if (!sub) return;
    sub.done = !sub.done;
    saveState();
    renderAll();
  }

  function deleteSubtask(taskId, subtaskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || !Array.isArray(task.subtasks)) return;
    const idx = task.subtasks.findIndex((s) => s.id === subtaskId);
    if (idx === -1) return;
    task.subtasks.splice(idx, 1);
    saveState();
    renderAll();
  }

  function openSubtaskInlineCreator() {
    if (!activePeekTaskId) return;
    const slotEl = dom.peekSubtaskAddSlot;
    const existing = slotEl.querySelector('.inline-create-input');
    if (existing) {
      existing.focus();
      return;
    }

    const row = document.createElement('div');
    row.className = 'inline-create-row';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inline-create-input';
    input.placeholder = 'Ketik sub-tugas...';
    input.maxLength = 180;
    input.autocomplete = 'off';

    const hint = document.createElement('span');
    hint.className = 'inline-create-hint mono';
    hint.textContent = 'Enter';

    row.appendChild(input);
    row.appendChild(hint);
    slotEl.replaceChildren(row);

    let finalized = false;
    function restore() {
      resetGhostSlot(slotEl, 'Tambah sub-tugas', 'peek-subtask-ghost-btn');
    }

    function commit(reopenAfter = false) {
      if (finalized) return;
      finalized = true;
      const text = input.value.trim();
      restore();
      if (text && activePeekTaskId) {
        addSubtask(activePeekTaskId, text);
        if (reopenAfter) openSubtaskInlineCreator();
      }
    }

    function cancel() {
      if (finalized) return;
      finalized = true;
      restore();
    }

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commit(true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    });

    input.addEventListener('blur', () => commit(false));
    window.requestAnimationFrame(() => input.focus());
  }

  // =========================================
  // Custom Notion Floating Popover
  // =========================================
  function closePopover(restoreFocus = false) {
    const trigger = activePopover ? activePopover.triggerEl : null;
    dom.popover.hidden = true;
    dom.popover.classList.remove('notion-popover--datepicker', 'notion-popover--media');
    dom.popover.style.maxHeight = '';
    dom.popover.style.overflowY = '';
    dom.popover.style.visibility = '';
    dom.popover.replaceChildren();
    activePopover = null;
    if (restoreFocus && trigger && trigger.isConnected) {
      trigger.focus();
    }
  }

  function positionPopover(triggerEl) {
    if (!triggerEl || !triggerEl.isConnected) {
      closePopover();
      return;
    }

    const pad = 12;
    const docW = document.documentElement.clientWidth || window.innerWidth;
    const docH = document.documentElement.clientHeight || window.innerHeight;
    const vv = window.visualViewport;
    const vw = vv ? Math.min(docW, vv.width) : docW;
    const vh = vv ? Math.min(docH, vv.height) : docH;

    dom.popover.style.top = '0px';
    dom.popover.style.left = '0px';
    dom.popover.style.maxHeight = '';
    dom.popover.style.overflowY = '';
    dom.popover.style.visibility = 'hidden';
    dom.popover.hidden = false;

    const rect = triggerEl.getBoundingClientRect();
    let popRect = dom.popover.getBoundingClientRect();

    if (popRect.height > vh - pad * 2) {
      dom.popover.style.maxHeight = `${Math.max(160, vh - pad * 2)}px`;
      dom.popover.style.overflowY = 'auto';
      popRect = dom.popover.getBoundingClientRect();
    }

    let left = rect.left;
    if (left + popRect.width > vw - pad) {
      left = rect.right - popRect.width;
    }
    left = Math.max(pad, Math.min(left, vw - pad - popRect.width));

    let top = rect.bottom + 6;
    const spaceBelow = vh - rect.bottom - 6 - pad;
    const spaceAbove = rect.top - 6 - pad;
    if (top + popRect.height > vh - pad) {
      if (spaceAbove >= popRect.height || spaceAbove > spaceBelow) {
        top = rect.top - popRect.height - 6;
      }
    }
    top = Math.max(pad, Math.min(top, vh - pad - popRect.height));

    dom.popover.style.top = `${Math.round(top)}px`;
    dom.popover.style.left = `${Math.round(left)}px`;
    dom.popover.style.visibility = '';
  }

  function openPopover({ type, triggerEl, taskId = null, folderId = null }) {
    if (activePopover && activePopover.triggerEl === triggerEl && activePopover.type === type) {
      closePopover();
      return;
    }

    activePopover = { type, triggerEl, taskId, folderId };
    dom.popover.classList.toggle('notion-popover--datepicker', type === 'datepicker');
    dom.popover.classList.toggle('notion-popover--media', type === 'cover-bg');
    dom.popover.replaceChildren();

    const heading = document.createElement('div');
    heading.className = 'popover-heading';

    if (type === 'category') {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return closePopover();
      heading.textContent = 'Pilih kategori';
      dom.popover.appendChild(heading);

      CATEGORIES.forEach((cat) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const pill = document.createElement('span');
        pill.className = `category-pill category-pill--${cat.toLowerCase()}`;
        pill.appendChild(createCategoryPillContent(cat));
        item.appendChild(pill);

        if (task.category === cat) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          updateTaskCategory(taskId, cat);
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'status') {
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return closePopover();
      heading.textContent = 'Ubah status';
      dom.popover.appendChild(heading);

      STATUSES.forEach((st) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const pill = document.createElement('span');
        pill.className = `status-pill status-pill--${st.key}`;
        const dot = document.createElement('span');
        dot.className = 'status-dot';
        const txt = document.createElement('span');
        txt.textContent = st.label;
        pill.appendChild(dot);
        pill.appendChild(txt);
        item.appendChild(pill);

        if (task.status === st.key) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          updateTaskStatus(taskId, st.key);
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'filter-category') {
      heading.textContent = 'Filter kategori';
      dom.popover.appendChild(heading);

      const options = [{ key: 'all', label: 'Semua kategori' }, ...CATEGORIES.map((c) => ({ key: c, label: c }))];
      options.forEach((opt) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        if (opt.key === 'all') {
          const label = document.createElement('span');
          label.textContent = opt.label;
          item.appendChild(label);
        } else {
          const pill = document.createElement('span');
          pill.className = `category-pill category-pill--${opt.key.toLowerCase()}`;
          pill.appendChild(createCategoryPillContent(opt.label));
          item.appendChild(pill);
        }

        if (state.categoryFilter === opt.key) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          state.categoryFilter = opt.key;
          saveStateSilent();
          renderDatabase();
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'sort-tasks') {
      heading.textContent = 'Urutkan kegiatan';
      dom.popover.appendChild(heading);

      SORT_MODES.forEach((opt) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const label = document.createElement('span');
        label.textContent = opt.label;
        item.appendChild(label);

        if (state.sortMode === opt.key) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          state.sortMode = opt.key;
          saveStateSilent();
          renderDatabase();
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'theme') {
      heading.textContent = 'Tema tampilan';
      dom.popover.appendChild(heading);

      THEMES.forEach((t) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const left = document.createElement('span');
        left.className = 'popover-item-left';
        const swatch = document.createElement('span');
        swatch.className = 'theme-swatch';
        swatch.style.backgroundColor = t.bg;
        swatch.style.setProperty('--swatch-side', t.side);
        const txt = document.createElement('span');
        txt.textContent = t.label;
        left.appendChild(swatch);
        left.appendChild(txt);
        item.appendChild(left);

        if (state.theme === t.key) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          setTheme(t.key);
          closePopover();
        });
        dom.popover.appendChild(item);
      });

      const div = document.createElement('div');
      div.className = 'popover-divider';
      dom.popover.appendChild(div);

      const accentHeading = document.createElement('div');
      accentHeading.className = 'popover-heading';
      accentHeading.textContent = 'Aksen warna';
      dom.popover.appendChild(accentHeading);

      ACCENTS.forEach((a) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const left = document.createElement('span');
        left.className = 'popover-item-left';
        const dot = document.createElement('span');
        dot.className = 'accent-dot';
        dot.style.backgroundColor = a.hex;
        const txt = document.createElement('span');
        txt.textContent = a.label;
        left.appendChild(dot);
        left.appendChild(txt);
        item.appendChild(left);

        if (state.accent === a.key) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          setAccent(a.key);
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'day-status') {
      heading.textContent = 'Status hari ini';
      dom.popover.appendChild(heading);

      DAY_STATUSES.forEach((ds) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const pill = document.createElement('span');
        pill.className = `pill-trigger day-status-pill--${ds.toLowerCase()}`;
        const dot = document.createElement('span');
        dot.className = 'status-dot';
        const txt = document.createElement('span');
        txt.textContent = ds;
        pill.appendChild(dot);
        pill.appendChild(txt);
        item.appendChild(pill);

        if (state.dayStatus === ds) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          state.dayStatus = ds;
          saveState();
          renderStatsAndProperties();
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'profile-role') {
      heading.textContent = 'Role / Status';
      dom.popover.appendChild(heading);

      PROFILE_ROLES.forEach((role) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const pill = document.createElement('span');
        pill.className = `pill-trigger day-status-pill--${role.toLowerCase()}`;
        const dot = document.createElement('span');
        dot.className = 'status-dot';
        const txt = document.createElement('span');
        txt.textContent = role;
        pill.appendChild(dot);
        pill.appendChild(txt);
        item.appendChild(pill);

        if (state.profile.role === role) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          state.profile.role = role;
          saveState();
          renderProfile();
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'cover-bg') {
      const coverSection = document.createElement('div');
      coverSection.className = 'media-popover-section';
      const coverHeading = document.createElement('div');
      coverHeading.className = 'popover-heading';
      coverHeading.textContent = 'Cover Banner';
      dom.popover.appendChild(coverHeading);
      buildCoverControlsDOM(coverSection, {
        compact: true,
        onClosePopover: () => closePopover(),
      });
      dom.popover.appendChild(coverSection);

      const div = document.createElement('div');
      div.className = 'popover-divider';
      dom.popover.appendChild(div);

      const bgHeading = document.createElement('div');
      bgHeading.className = 'popover-heading';
      bgHeading.textContent = 'Background Workspace';
      dom.popover.appendChild(bgHeading);

      const bgSection = document.createElement('div');
      bgSection.className = 'media-popover-section';
      buildBgControlsDOM(bgSection);
      dom.popover.appendChild(bgSection);
    } else if (type === 'folder-menu') {
      const folder = state.folders.find((f) => f.id === folderId);
      if (!folder) return closePopover();
      heading.textContent = folder.name;
      dom.popover.appendChild(heading);

      const editItem = document.createElement('button');
      editItem.type = 'button';
      editItem.className = 'popover-item';
      editItem.setAttribute('role', 'menuitem');
      const editLeft = document.createElement('span');
      editLeft.className = 'popover-item-left';
      editLeft.appendChild(iconEdit(14));
      const editLabel = document.createElement('span');
      editLabel.textContent = 'Ubah Nama / Ikon / Warna';
      editLeft.appendChild(editLabel);
      editItem.appendChild(editLeft);
      editItem.addEventListener('click', () => {
        closePopover();
        folderUiState.creating = false;
        folderUiState.deletingId = null;
        folderUiState.editingId = folder.id;
        renderSidebarFolders();
      });
      dom.popover.appendChild(editItem);

      if (folder.id !== DEFAULT_FOLDER_ID) {
        const delItem = document.createElement('button');
        delItem.type = 'button';
        delItem.className = 'popover-item';
        delItem.setAttribute('role', 'menuitem');
        delItem.style.color = 'var(--danger-text)';
        const delLeft = document.createElement('span');
        delLeft.className = 'popover-item-left';
        delLeft.appendChild(iconTrash(14));
        const delLabel = document.createElement('span');
        delLabel.textContent = 'Hapus Folder';
        delLeft.appendChild(delLabel);
        delItem.appendChild(delLeft);
        delItem.addEventListener('click', () => {
          closePopover();
          folderUiState.creating = false;
          folderUiState.editingId = null;
          folderUiState.deletingId = folder.id;
          renderSidebarFolders();
        });
        dom.popover.appendChild(delItem);
      }
    } else if (type === 'task-folder' || type === 'quick-folder' || type === 'inline-notes-folder') {
      const task = type === 'task-folder' ? state.tasks.find((t) => t.id === taskId) : null;
      if (type === 'task-folder' && !task) return closePopover();

      const currentId =
        type === 'task-folder'
          ? getTaskFolder(task).id
          : type === 'quick-folder'
            ? getFolderById(quickAddDraft.folderId).id
            : getActiveInlineNotesFolderId();

      heading.textContent = type === 'inline-notes-folder' ? 'Pilih folder catatan' : 'Pilih folder';
      dom.popover.appendChild(heading);

      state.folders.forEach((folder) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const left = document.createElement('span');
        left.className = 'popover-item-left';
        left.appendChild(createFolderDot(folder.color));
        left.appendChild(createFolderIcon(folder.icon, 14));
        const txt = document.createElement('span');
        txt.className = 'cmd-item-title';
        txt.textContent = folder.name;
        left.appendChild(txt);
        item.appendChild(left);

        if (currentId === folder.id) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          if (type === 'task-folder') {
            updateTaskFolder(taskId, folder.id);
          } else if (type === 'quick-folder') {
            quickAddDraft.folderId = folder.id;
            quickAddDraft.folderTouched = true;
            renderQuickAddChips();
          } else if (type === 'inline-notes-folder') {
            inlineNotesFolderId = folder.id;
            renderNotes();
          }
          closePopover();
        });
        dom.popover.appendChild(item);
      });
    } else if (type === 'focus-task') {
      heading.textContent = 'Pilih tugas fokus';
      dom.popover.appendChild(heading);

      const freeItem = document.createElement('button');
      freeItem.type = 'button';
      freeItem.className = 'popover-item';
      freeItem.setAttribute('role', 'menuitem');
      const freeLabel = document.createElement('span');
      freeLabel.textContent = 'Mode Fokus Bebas';
      freeItem.appendChild(freeLabel);
      if (!focusTimer.taskId) {
        const checkWrap = document.createElement('span');
        checkWrap.className = 'popover-check';
        checkWrap.appendChild(iconCheck(14));
        freeItem.appendChild(checkWrap);
      }
      freeItem.addEventListener('click', () => {
        focusTimer.taskId = null;
        renderFocusMode();
        closePopover();
      });
      dom.popover.appendChild(freeItem);

      const incompleteTasks = state.tasks.filter((t) => t.status !== 'done' && !t.archived);
      if (incompleteTasks.length > 0) {
        const div = document.createElement('div');
        div.className = 'popover-divider';
        dom.popover.appendChild(div);

        incompleteTasks.forEach((task) => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'popover-item';
          item.setAttribute('role', 'menuitem');

          const left = document.createElement('span');
          left.className = 'popover-item-left';
          const dot = document.createElement('span');
          dot.className = `cal-cat-dot cal-cat-dot--${task.category.toLowerCase()}`;
          dot.style.marginTop = '0';
          const txt = document.createElement('span');
          txt.className = 'cmd-item-title';
          txt.textContent = task.text;
          left.appendChild(dot);
          left.appendChild(txt);
          item.appendChild(left);

          if (focusTimer.taskId === task.id) {
            const checkWrap = document.createElement('span');
            checkWrap.className = 'popover-check';
            checkWrap.appendChild(iconCheck(14));
            item.appendChild(checkWrap);
          }

          item.addEventListener('click', () => {
            focusTimer.taskId = task.id;
            renderFocusMode();
            closePopover();
          });
          dom.popover.appendChild(item);
        });
      }
    } else if (type === 'datepicker') {
      const isFocusTarget = !taskId;
      const task = isFocusTarget ? null : state.tasks.find((t) => t.id === taskId);
      if (!isFocusTarget && !task) return closePopover();

      const selectedYMD = isFocusTarget ? state.focusDate : task.dueDate;
      const anchorDate = isValidYMD(selectedYMD) ? parseYMD(selectedYMD) : new Date();
      let pickerYear = anchorDate.getFullYear();
      let pickerMonth = anchorDate.getMonth();

      function applyDate(nextYMD) {
        if (isFocusTarget) {
          updateFocusDate(nextYMD);
        } else {
          updateTaskDueDate(taskId, nextYMD);
        }
        closePopover();
      }

      function renderPickerContents() {
        dom.popover.replaceChildren();
        const todayYMD = getTodayYMD();

        // Header: Month Year + < > navigation
        const header = document.createElement('div');
        header.className = 'dp-header';

        const monthLabel = document.createElement('span');
        monthLabel.className = 'dp-month-label';
        monthLabel.textContent = `${MONTHS_FULL_ID[pickerMonth]} ${pickerYear}`;

        const nav = document.createElement('div');
        nav.className = 'dp-nav';

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'icon-btn';
        prevBtn.title = 'Bulan sebelumnya';
        prevBtn.setAttribute('aria-label', 'Bulan sebelumnya');
        prevBtn.appendChild(iconChevronLeft(14));
        prevBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          pickerMonth -= 1;
          if (pickerMonth < 0) {
            pickerMonth = 11;
            pickerYear -= 1;
          }
          renderPickerContents();
          positionPopover(triggerEl);
        });

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'icon-btn';
        nextBtn.title = 'Bulan berikutnya';
        nextBtn.setAttribute('aria-label', 'Bulan berikutnya');
        nextBtn.appendChild(iconChevronRight(14));
        nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          pickerMonth += 1;
          if (pickerMonth > 11) {
            pickerMonth = 0;
            pickerYear += 1;
          }
          renderPickerContents();
          positionPopover(triggerEl);
        });

        nav.appendChild(prevBtn);
        nav.appendChild(nextBtn);
        header.appendChild(monthLabel);
        header.appendChild(nav);
        dom.popover.appendChild(header);

        // Weekdays row (Sen-Min)
        const weekdaysRow = document.createElement('div');
        weekdaysRow.className = 'dp-weekdays';
        WEEKDAYS_SHORT_ID.forEach((dayName) => {
          const wd = document.createElement('div');
          wd.className = 'dp-weekday';
          wd.textContent = dayName;
          weekdaysRow.appendChild(wd);
        });
        dom.popover.appendChild(weekdaysRow);

        // Days grid
        const daysGrid = document.createElement('div');
        daysGrid.className = 'dp-days';
        const cells = getMonthGridCells(pickerYear, pickerMonth);

        cells.forEach((cell) => {
          const dayBtn = document.createElement('button');
          dayBtn.type = 'button';
          dayBtn.className = `dp-day mono${cell.isOutside ? ' is-outside' : ''}${cell.ymd === todayYMD ? ' is-today' : ''}${cell.ymd === selectedYMD ? ' is-selected' : ''}`;
          dayBtn.textContent = String(cell.day);
          dayBtn.dataset.date = cell.ymd;
          dayBtn.setAttribute('aria-label', formatIndonesianDate(parseYMD(cell.ymd)));
          dayBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            applyDate(cell.ymd);
          });
          daysGrid.appendChild(dayBtn);
        });
        dom.popover.appendChild(daysGrid);

        // Footer quick actions: Hari Ini, Besok, Hapus Tanggal
        const footer = document.createElement('div');
        footer.className = 'dp-footer';

        const quickGroup = document.createElement('div');
        quickGroup.className = 'dp-quick-group';

        const todayBtn = document.createElement('button');
        todayBtn.type = 'button';
        todayBtn.className = 'dp-quick-btn';
        todayBtn.textContent = 'Hari Ini';
        todayBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          applyDate(todayYMD);
        });

        const tomorrowBtn = document.createElement('button');
        tomorrowBtn.type = 'button';
        tomorrowBtn.className = 'dp-quick-btn';
        tomorrowBtn.textContent = 'Besok';
        tomorrowBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          applyDate(addDaysYMD(todayYMD, 1));
        });

        quickGroup.appendChild(todayBtn);
        quickGroup.appendChild(tomorrowBtn);
        footer.appendChild(quickGroup);

        if (!isFocusTarget) {
          const clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'dp-quick-btn dp-quick-btn--clear';
          clearBtn.textContent = 'Hapus Tanggal';
          clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            applyDate(null);
          });
          footer.appendChild(clearBtn);
        }

        dom.popover.appendChild(footer);
      }

      renderPickerContents();
    }

    positionPopover(triggerEl);
  }

  // =========================================
  // Quick Find / Command Palette (Ctrl + K)
  // =========================================
  function openCommandPalette() {
    closePopover();
    cmdPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dom.cmdOverlay.hidden = false;
    dom.cmdInput.value = '';
    cmdSelectedIndex = 0;
    renderCommandResults('');
    window.requestAnimationFrame(() => dom.cmdInput.focus());
  }

  function closeCommandPalette(restoreFocus = false) {
    dom.cmdOverlay.hidden = true;
    cmdItems = [];
    if (restoreFocus && cmdPreviousFocus && cmdPreviousFocus.isConnected) {
      cmdPreviousFocus.focus();
    }
    cmdPreviousFocus = null;
  }

  function jumpToTask(taskId) {
    closeFocusMode();
    closePeekDrawer();
    const targetTask = state.tasks.find((t) => t.id === taskId);
    if (targetTask && state.activeFolderId !== 'all' && targetTask.folderId !== state.activeFolderId) {
      state.activeFolderId = targetTask.folderId || DEFAULT_FOLDER_ID;
    }
    if (targetTask && targetTask.archived) {
      state.activePage = 'archive';
      saveStateSilent();
      renderAll();
      window.requestAnimationFrame(() => {
        const target = dom.archiveList.querySelector(`.db-row[data-id="${CSS.escape(taskId)}"]`);
        if (target) {
          target.scrollIntoView({ block: 'center', behavior: 'smooth' });
          target.classList.add('is-highlighted');
          window.setTimeout(() => target.classList.remove('is-highlighted'), 1200);
        }
      });
      return;
    }

    state.activePage = 'tasks';
    state.categoryFilter = 'all';
    state.dueFilter = 'all';
    searchQuery = '';
    dom.dbSearchInput.value = '';
    if (state.activeView === 'calendar') {
      if (targetTask && isValidYMD(targetTask.dueDate)) {
        const dt = parseYMD(targetTask.dueDate);
        calendarViewYear = dt.getFullYear();
        calendarViewMonth = dt.getMonth();
      } else {
        state.activeView = 'list';
      }
    }
    saveStateSilent();
    renderAll();

    window.requestAnimationFrame(() => {
      const target =
        dom.pageTasks.querySelector(`.db-row[data-id="${CSS.escape(taskId)}"]`) ||
        dom.pageTasks.querySelector(`.kanban-card[data-id="${CSS.escape(taskId)}"]`) ||
        dom.pageTasks.querySelector(`.cal-task-card[data-id="${CSS.escape(taskId)}"]`);
      if (target) {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
        target.classList.add('is-highlighted');
        window.setTimeout(() => target.classList.remove('is-highlighted'), 1200);
      }
    });
  }

  function buildCommandItems(query) {
    const trimmed = query.trim();
    const q = trimmed.toLowerCase();
    const list = [];

    // 1. Direct task creation when typing
    if (trimmed) {
      list.push({
        group: 'Aksi Cepat',
        title: `Tambah tugas: "${trimmed}"`,
        meta: 'To Do',
        icon: 'plus',
        run: () => {
          closePeekDrawer();
          state.activePage = 'tasks';
          addTask({ text: trimmed, category: 'Harian', status: 'todo', isPriority: false });
        },
      });
    }

    // 2. Matching tasks (title, category, notes, or subtasks)
    const matchedTasks = state.tasks.filter((t) => {
      if (!q) return true;
      if (t.text.toLowerCase().includes(q) || t.category.toLowerCase().includes(q)) return true;
      if (typeof t.notes === 'string' && t.notes.toLowerCase().includes(q)) return true;
      return Array.isArray(t.subtasks) && t.subtasks.some((s) => s.text.toLowerCase().includes(q));
    });
    matchedTasks.slice(0, 8).forEach((task) => {
      const folder = getTaskFolder(task);
      list.push({
        group: 'Tugas',
        title: task.text,
        meta: `${folder.name} · ${task.category} · ${getStatusLabel(task.status)}`,
        icon: 'task',
        run: () => jumpToTask(task.id),
      });
    });

    // 3. Folders (Lompat cepat antar folder)
    const folderItems = [
      {
        group: 'Folder',
        title: 'Semua Folder',
        keywords: 'semua folder all workspace',
        meta: state.activeFolderId === 'all' ? 'Aktif' : `${state.tasks.filter((t) => !t.archived).length} tugas`,
        icon: 'layers',
        run: () => {
          closeFocusMode();
          closePeekDrawer();
          if (state.activePage === 'profile') state.activePage = 'tasks';
          setActiveFolder('all');
        },
      },
      ...state.folders.map((folder) => ({
        group: 'Folder',
        title: `Folder: ${folder.name}`,
        keywords: `folder space ${folder.name.toLowerCase()}`,
        meta:
          state.activeFolderId === folder.id
            ? 'Aktif'
            : `${state.tasks.filter((t) => t.folderId === folder.id && !t.archived).length} tugas`,
        folder,
        run: () => {
          closeFocusMode();
          closePeekDrawer();
          if (state.activePage === 'profile') state.activePage = 'tasks';
          setActiveFolder(folder.id);
        },
      })),
    ];

    folderItems.forEach((fItem) => {
      if (!q || fItem.title.toLowerCase().includes(q) || fItem.keywords.includes(q)) {
        list.push(fItem);
      }
    });

    // 3. Pages, Themes & View commands
    const staticActions = [
      {
        group: 'Halaman',
        title: `Buka halaman ${state.pageTitle}`,
        keywords: 'daily tasks halaman tugas',
        meta: 'Halaman',
        icon: 'file',
        run: () => setPage('tasks'),
      },
      {
        group: 'Halaman',
        title: `Buka halaman ${state.notesTitle}`,
        keywords: 'catatan kilat notes dokumen',
        meta: 'Halaman',
        icon: 'file',
        run: () => setPage('notes'),
      },
      {
        group: 'Halaman',
        title: 'Buka halaman Arsip Selesai',
        keywords: 'arsip selesai done archive',
        meta: 'Halaman',
        icon: 'file',
        run: () => setPage('archive'),
      },
      {
        group: 'Halaman',
        title: 'Buka halaman Profil',
        keywords: 'profil profile pengguna backup export import',
        meta: 'Halaman',
        icon: 'file',
        run: () => setPage('profile'),
      },
      ...THEMES.map((t) => ({
        group: 'Tema',
        title: `Tema: ${t.label}`,
        keywords: `tema theme dark light gelap terang slate ${t.label.toLowerCase()}`,
        meta: state.theme === t.key ? 'Aktif' : 'Ganti Tema',
        icon: 'theme',
        themeSwatch: t,
        run: () => setTheme(t.key),
      })),
      {
        group: 'Tampilan',
        title: 'Ubah ke tampilan List',
        keywords: 'list view daftar tampilan',
        meta: 'View',
        icon: 'layout',
        run: () => {
          closeFocusMode();
          closePeekDrawer();
          state.activePage = 'tasks';
          setView('list');
          renderPageRouting();
        },
      },
      {
        group: 'Tampilan',
        title: 'Ubah ke tampilan Board (Kanban)',
        keywords: 'board kanban kolom tampilan',
        meta: 'View',
        icon: 'layout',
        run: () => {
          closeFocusMode();
          closePeekDrawer();
          state.activePage = 'tasks';
          setView('board');
          renderPageRouting();
        },
      },
      {
        group: 'Tampilan',
        title: 'Ubah ke tampilan Calendar',
        keywords: 'calendar kalender bulanan tanggal tampilan',
        meta: 'View',
        icon: 'layout',
        run: () => {
          closeFocusMode();
          closePeekDrawer();
          state.activePage = 'tasks';
          setView('calendar');
          renderPageRouting();
        },
      },
      {
        group: 'Tampilan',
        title: state.coverVisible ? 'Sembunyikan Cover Banner' : 'Tampilkan Cover Banner',
        keywords: 'cover banner header tampilan',
        meta: 'Toggle',
        icon: 'layout',
        run: () => {
          state.coverVisible = !state.coverVisible;
          saveState();
          renderShellPreferences();
        },
      },
      {
        group: 'Tampilan',
        title: state.fullWidth ? 'Matikan Mode Full Width' : 'Aktifkan Mode Full Width',
        keywords: 'full width lebar penuh tampilan',
        meta: 'Toggle',
        icon: 'layout',
        run: () => {
          state.fullWidth = !state.fullWidth;
          saveState();
          renderShellPreferences();
        },
      },
      {
        group: 'Aksi & Fokus',
        title: 'Buka Mode Fokus & Pomodoro',
        keywords: 'fokus focus pomodoro timer istirahat deep work',
        meta: 'F',
        icon: 'target',
        run: () => openFocusMode(),
      },
      {
        group: 'Aksi & Fokus',
        title: state.statsCollapsed ? 'Tampilkan Ringkasan Statistik' : 'Lipat Ringkasan Statistik',
        keywords: 'statistik ringkasan stats dashboard',
        meta: 'Toggle',
        icon: 'layout',
        run: () => {
          state.statsCollapsed = !state.statsCollapsed;
          saveStateSilent();
          renderDashboardStats();
        },
      },
      {
        group: 'Aksi & Fokus',
        title: 'Lihat Pintasan Keyboard',
        keywords: 'shortcut pintasan keyboard bantuan help',
        meta: '?',
        icon: 'help',
        run: () => openShortcutsModal(),
      },
    ];

    staticActions.forEach((act) => {
      if (!q || act.title.toLowerCase().includes(q) || act.keywords.includes(q)) {
        list.push(act);
      }
    });

    return list;
  }

  function renderCommandResults(query) {
    cmdItems = buildCommandItems(query);
    if (cmdSelectedIndex >= cmdItems.length) {
      cmdSelectedIndex = Math.max(0, cmdItems.length - 1);
    }

    dom.cmdResults.replaceChildren();

    if (cmdItems.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cmd-empty';
      empty.textContent = 'Tidak ditemukan hasil yang cocok.';
      dom.cmdResults.appendChild(empty);
      return;
    }

    let lastGroup = '';
    cmdItems.forEach((item, index) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const gLabel = document.createElement('div');
        gLabel.className = 'cmd-group-label';
        gLabel.textContent = item.group;
        dom.cmdResults.appendChild(gLabel);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cmd-item${index === cmdSelectedIndex ? ' is-selected' : ''}`;
      btn.dataset.cmdIndex = String(index);
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(index === cmdSelectedIndex));

      const left = document.createElement('span');
      left.className = 'cmd-item-left';
      if (item.themeSwatch) {
        const swatch = document.createElement('span');
        swatch.className = 'theme-swatch';
        swatch.style.backgroundColor = item.themeSwatch.bg;
        swatch.style.setProperty('--swatch-side', item.themeSwatch.side);
        left.appendChild(swatch);
      } else if (item.folder) {
        left.appendChild(createFolderDot(item.folder.color));
        left.appendChild(createFolderIcon(item.folder.icon, 14));
      } else if (item.icon === 'layers') {
        left.appendChild(iconLayers(14));
      } else if (item.icon === 'plus') {
        left.appendChild(iconPlus(14));
      } else if (item.icon === 'layout') {
        left.appendChild(iconLayout(14));
      } else if (item.icon === 'target') {
        left.appendChild(iconTarget(14));
      } else if (item.icon === 'help') {
        left.appendChild(iconHelpCircle(14));
      } else {
        left.appendChild(iconFile(14));
      }

      const title = document.createElement('span');
      title.className = 'cmd-item-title';
      title.textContent = item.title;
      left.appendChild(title);

      const right = document.createElement('span');
      right.className = 'cmd-item-right mono';
      right.textContent = item.meta;

      btn.appendChild(left);
      btn.appendChild(right);
      dom.cmdResults.appendChild(btn);
    });
  }

  function updateCommandSelection() {
    const buttons = dom.cmdResults.querySelectorAll('.cmd-item');
    buttons.forEach((btn) => {
      const idx = Number(btn.dataset.cmdIndex);
      const selected = idx === cmdSelectedIndex;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', String(selected));
      if (selected) {
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function executeCommandItem(index) {
    const item = cmdItems[index];
    if (!item) return;
    closeCommandPalette();
    item.run();
  }

  // =========================================
  // Event Delegation & Handlers
  // =========================================
  function handleTaskContainerClick(event) {
    const actionEl = event.target.closest('[data-action]');
    if (!actionEl || actionEl.disabled) return;

    const itemEl = actionEl.closest('[data-id]');
    if (!itemEl || !itemEl.dataset.id) return;

    const taskId = itemEl.dataset.id;
    const action = actionEl.dataset.action;

    if (action === 'toggle-done') {
      toggleTaskDone(taskId);
    } else if (action === 'start-focus') {
      closePopover();
      openFocusMode(taskId);
    } else if (action === 'open-peek') {
      closePopover();
      openPeekDrawer(taskId);
    } else if (action === 'edit-text') {
      closePopover();
      startInlineTaskEdit(taskId, actionEl);
    } else if (action === 'open-category-popover') {
      event.stopPropagation();
      openPopover({ type: 'category', triggerEl: actionEl, taskId });
    } else if (action === 'open-folder-popover') {
      event.stopPropagation();
      openPopover({ type: 'task-folder', triggerEl: actionEl, taskId });
    } else if (action === 'open-status-popover') {
      event.stopPropagation();
      openPopover({ type: 'status', triggerEl: actionEl, taskId });
    } else if (action === 'open-date-popover') {
      event.stopPropagation();
      openPopover({ type: 'datepicker', triggerEl: actionEl, taskId });
    } else if (action === 'toggle-pin') {
      toggleTaskPin(taskId);
    } else if (action === 'delete') {
      deleteTask(taskId);
    } else if (action === 'restore') {
      updateTaskStatus(taskId, 'todo');
    }
  }

  function triggerQuickNewTask() {
    if (state.activePage !== 'tasks') {
      setPage('tasks');
    }
    focusQuickAdd();
  }

  // =========================================
  // Quick-Add Bar Pintar
  // =========================================
  function resolveQuickDueDate(preset) {
    const today = getTodayYMD();
    if (preset === 'today') return today;
    if (preset === 'tomorrow') return addDaysYMD(today, 1);
    if (preset === 'week') {
      const dt = parseYMD(today);
      const dayOfWeek = (dt.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
      const daysUntilSunday = 6 - dayOfWeek;
      return addDaysYMD(today, daysUntilSunday >= 2 ? daysUntilSunday : 7);
    }
    return null;
  }

  function renderQuickAddChips() {
    if (!dom.quickAddChips) return;

    dom.quickAddChips.querySelectorAll('[data-quick-due]').forEach((btn) => {
      const preset = btn.dataset.quickDue;
      const active = quickAddDraft.duePreset === preset;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      const resolved = resolveQuickDueDate(preset);
      if (resolved) {
        btn.title = `Tenggat: ${formatIndonesianDate(parseYMD(resolved))}`;
      }
    });

    if (dom.quickPriorityChip) {
      dom.quickPriorityChip.classList.toggle('is-active', quickAddDraft.isPriority);
      dom.quickPriorityChip.setAttribute('aria-pressed', String(quickAddDraft.isPriority));
    }

    dom.quickAddChips.querySelectorAll('[data-quick-category]').forEach((btn) => {
      const active = quickAddDraft.category === btn.dataset.quickCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (dom.quickFolderChip && dom.quickFolderDot && dom.quickFolderLabel) {
      const activeFolderId =
        quickAddDraft.folderTouched
          ? quickAddDraft.folderId
          : state.activeFolderId !== 'all'
            ? state.activeFolderId
            : quickAddDraft.folderId;
      const folder = getFolderById(activeFolderId);
      quickAddDraft.folderId = folder.id;
      dom.quickFolderDot.className = `folder-color-dot folder-dot--${folder.color}`;
      dom.quickFolderLabel.textContent = folder.name;
    }
  }

  function expandQuickAddBar() {
    if (!dom.quickAddBar) return;
    if (!quickAddDraft.categoryTouched) {
      quickAddDraft.category = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
    }
    if (!quickAddDraft.folderTouched) {
      quickAddDraft.folderId = state.activeFolderId !== 'all' ? state.activeFolderId : DEFAULT_FOLDER_ID;
    }
    dom.quickAddBar.classList.add('is-expanded');
    dom.quickAddChips.hidden = false;
    dom.quickAddSubmitBtn.hidden = false;
    renderQuickAddChips();
  }

  function collapseQuickAddBar() {
    if (!dom.quickAddBar) return;
    dom.quickAddBar.classList.remove('is-expanded');
    dom.quickAddChips.hidden = true;
    dom.quickAddSubmitBtn.hidden = true;
  }

  function focusQuickAdd() {
    if (!dom.quickAddInput) return;
    expandQuickAddBar();
    window.requestAnimationFrame(() => {
      dom.quickAddInput.focus();
      dom.quickAddBar.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  function submitQuickAddBar() {
    if (!dom.quickAddInput) return;
    const text = dom.quickAddInput.value.trim();
    if (!text) {
      dom.quickAddInput.focus();
      return;
    }

    const dueDate = resolveQuickDueDate(quickAddDraft.duePreset);
    const created = addTask({
      text,
      category: quickAddDraft.category,
      status: 'todo',
      folderId: quickAddDraft.folderId,
      dueDate,
      isPriority: quickAddDraft.isPriority,
    });

    if (created) {
      dom.quickAddInput.value = '';
      quickAddDraft.duePreset = null;
      quickAddDraft.isPriority = false;
      quickAddDraft.categoryTouched = false;
      quickAddDraft.category = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
      quickAddDraft.folderTouched = false;
      quickAddDraft.folderId = state.activeFolderId !== 'all' ? state.activeFolderId : DEFAULT_FOLDER_ID;
      renderQuickAddChips();
    }
    dom.quickAddInput.focus();
  }

  function bindQuickAddEvents() {
    if (!dom.quickAddBar || !dom.quickAddInput) return;

    dom.quickAddBar.addEventListener('focusin', () => {
      expandQuickAddBar();
    });

    dom.quickAddChips.addEventListener('mousedown', (e) => {
      if (e.target.closest('button')) {
        e.preventDefault();
      }
    });

    dom.quickAddBar.addEventListener('focusout', () => {
      window.requestAnimationFrame(() => {
        const keepForPopover = activePopover && activePopover.type === 'quick-folder';
        if (!keepForPopover && !dom.quickAddBar.contains(document.activeElement) && !dom.quickAddInput.value.trim()) {
          collapseQuickAddBar();
        }
      });
    });

    dom.quickAddInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitQuickAddBar();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dom.quickAddInput.value = '';
        quickAddDraft.duePreset = null;
        quickAddDraft.isPriority = false;
        quickAddDraft.categoryTouched = false;
        quickAddDraft.folderTouched = false;
        collapseQuickAddBar();
        dom.quickAddInput.blur();
      }
    });

    dom.quickAddSubmitBtn.addEventListener('mousedown', (e) => e.preventDefault());
    dom.quickAddSubmitBtn.addEventListener('click', submitQuickAddBar);

    dom.quickAddChips.addEventListener('click', (e) => {
      const folderBtn = e.target.closest('[data-quick-folder-trigger]');
      if (folderBtn) {
        e.stopPropagation();
        openPopover({ type: 'quick-folder', triggerEl: folderBtn });
        return;
      }

      const dueBtn = e.target.closest('[data-quick-due]');
      if (dueBtn) {
        const preset = dueBtn.dataset.quickDue;
        quickAddDraft.duePreset = quickAddDraft.duePreset === preset ? null : preset;
        renderQuickAddChips();
        return;
      }

      const prioBtn = e.target.closest('[data-quick-priority]');
      if (prioBtn) {
        if (!quickAddDraft.isPriority && getPriorityCount() >= MAX_PRIORITIES) {
          showToast(
            `Kuota Prioritas Hari Ini penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES}). Lepas salah satu prioritas terlebih dahulu.`,
            'warning'
          );
          return;
        }
        quickAddDraft.isPriority = !quickAddDraft.isPriority;
        renderQuickAddChips();
        return;
      }

      const catBtn = e.target.closest('[data-quick-category]');
      if (catBtn) {
        quickAddDraft.category = catBtn.dataset.quickCategory;
        quickAddDraft.categoryTouched = true;
        renderQuickAddChips();
      }
    });
  }

  // =========================================
  // Mode Fokus & Pomodoro Timer
  // =========================================
  function formatTimerMMSS(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function unlockFocusAudio() {
    if (!state.focusSoundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!focusAudioCtx) {
        focusAudioCtx = new AudioCtx();
      }
      if (focusAudioCtx.state === 'suspended') {
        focusAudioCtx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio initialization errors
    }
  }

  function playFocusChime() {
    if (!state.focusSoundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!focusAudioCtx) {
        focusAudioCtx = new AudioCtx();
      }
      if (focusAudioCtx.state === 'suspended') {
        focusAudioCtx.resume().catch(() => {});
      }

      const now = focusAudioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = focusAudioCtx.createOscillator();
        const gain = focusAudioCtx.createGain();
        const startAt = now + idx * 0.16;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(0.1, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.85);

        osc.connect(gain);
        gain.connect(focusAudioCtx.destination);
        osc.start(startAt);
        osc.stop(startAt + 0.9);
      });
    } catch {
      // Ignore Web Audio errors in unsupported environments
    }
  }

  function stopFocusInterval() {
    if (focusTimer.intervalId !== null) {
      window.clearInterval(focusTimer.intervalId);
      focusTimer.intervalId = null;
    }
  }

  function recordFocusCompletion(minutes) {
    const mins = Math.max(1, Math.round(minutes));
    const todayKey = getTodayYMD();
    if (!state.focusStats || typeof state.focusStats !== 'object') {
      state.focusStats = {};
    }
    const prev = state.focusStats[todayKey] || { minutes: 0, sessions: 0 };
    state.focusStats[todayKey] = {
      minutes: Math.min(1440, prev.minutes + mins),
      sessions: Math.min(200, prev.sessions + 1),
    };
    saveState();
    renderDashboardStats();
  }

  function completeFocusSession() {
    stopFocusInterval();
    focusTimer.status = 'idle';
    focusTimer.endTimestamp = null;
    focusTimer.remainingSeconds = focusTimer.durationSeconds;

    const completedMinutes = Math.max(1, Math.round(focusTimer.durationSeconds / 60));
    if (focusTimer.presetKey !== 'break') {
      recordFocusCompletion(completedMinutes);
      showToast(`Sesi ${focusTimer.sessionLabel} selesai (${completedMinutes} menit tercatat).`);
    } else {
      showToast('Waktu istirahat selesai.');
    }

    playFocusChime();
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusMode();
    }
  }

  function tickFocusTimer() {
    if (focusTimer.status !== 'running' || !focusTimer.endTimestamp) return;
    const remaining = Math.max(0, Math.ceil((focusTimer.endTimestamp - Date.now()) / 1000));
    if (remaining !== focusTimer.remainingSeconds) {
      focusTimer.remainingSeconds = remaining;
      updateDocumentTitle();
      renderFocusMiniPill();
      if (focusTimer.isOpen) {
        renderFocusTimerUI();
      }
    }
    if (remaining <= 0) {
      completeFocusSession();
    }
  }

  function startFocusTimer() {
    if (focusTimer.status === 'running') return;
    unlockFocusAudio();
    if (focusTimer.remainingSeconds <= 0) {
      focusTimer.remainingSeconds = focusTimer.durationSeconds;
    }
    focusTimer.status = 'running';
    focusTimer.endTimestamp = Date.now() + focusTimer.remainingSeconds * 1000;
    stopFocusInterval();
    focusTimer.intervalId = window.setInterval(tickFocusTimer, 250);
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }

  function pauseFocusTimer() {
    if (focusTimer.status !== 'running') return;
    if (focusTimer.endTimestamp) {
      focusTimer.remainingSeconds = Math.max(0, Math.ceil((focusTimer.endTimestamp - Date.now()) / 1000));
    }
    stopFocusInterval();
    focusTimer.status = 'paused';
    focusTimer.endTimestamp = null;
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }

  function resetFocusTimer() {
    stopFocusInterval();
    focusTimer.status = 'idle';
    focusTimer.endTimestamp = null;
    focusTimer.remainingSeconds = focusTimer.durationSeconds;
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }

  function applyFocusPreset(presetKey) {
    const preset = FOCUS_PRESETS[presetKey];
    if (!preset) return;
    stopFocusInterval();
    focusTimer.status = 'idle';
    focusTimer.endTimestamp = null;
    focusTimer.presetKey = preset.key;
    focusTimer.sessionLabel = preset.label;
    focusTimer.durationSeconds = preset.minutes * 60;
    focusTimer.remainingSeconds = preset.minutes * 60;
    if (dom.focusCustomMinutes) {
      dom.focusCustomMinutes.value = String(preset.minutes);
    }
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }

  function applyCustomFocusMinutes() {
    if (!dom.focusCustomMinutes) return;
    const rawVal = Number.parseInt(dom.focusCustomMinutes.value, 10);
    if (!Number.isFinite(rawVal) || rawVal < 1 || rawVal > 120) {
      showToast('Masukkan durasi antara 1 hingga 120 menit.', 'warning');
      dom.focusCustomMinutes.value = String(Math.max(1, Math.round(focusTimer.durationSeconds / 60)));
      return;
    }
    stopFocusInterval();
    focusTimer.status = 'idle';
    focusTimer.endTimestamp = null;
    focusTimer.presetKey = 'custom';
    focusTimer.sessionLabel = 'Fokus Custom';
    focusTimer.durationSeconds = rawVal * 60;
    focusTimer.remainingSeconds = rawVal * 60;
    updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }

  function renderFocusMiniPill() {
    if (!dom.focusMiniPill || !dom.focusOpenBtn) return;
    const showMini = !focusTimer.isOpen && (focusTimer.status === 'running' || focusTimer.status === 'paused');
    dom.focusMiniPill.hidden = !showMini;
    dom.focusOpenBtn.hidden = showMini;
    if (showMini) {
      dom.focusMiniTime.textContent = formatTimerMMSS(focusTimer.remainingSeconds);
      dom.focusMiniLabel.textContent = focusTimer.sessionLabel;
      dom.focusMiniPill.classList.toggle('is-paused', focusTimer.status === 'paused');
    }
  }

  function renderFocusTaskSection() {
    if (!dom.focusTaskContent || !dom.focusTaskPickerLabel) return;

    const activeTask = focusTimer.taskId ? state.tasks.find((t) => t.id === focusTimer.taskId) : null;
    if (!activeTask) {
      focusTimer.taskId = null;
      dom.focusTaskPickerLabel.textContent = 'Mode Fokus Bebas';
      dom.focusTaskContent.replaceChildren();

      const title = document.createElement('h3');
      title.className = 'focus-free-title';
      title.textContent = 'Mode Fokus Bebas';

      const desc = document.createElement('p');
      desc.className = 'focus-free-desc';
      desc.textContent = 'Pilih tugas dari daftar jika ingin melacak progres dan sub-tugas selama sesi ini.';

      dom.focusTaskContent.appendChild(title);
      dom.focusTaskContent.appendChild(desc);
      return;
    }

    dom.focusTaskPickerLabel.textContent = activeTask.text;
    dom.focusTaskContent.replaceChildren();

    const title = document.createElement('h3');
    title.className = 'focus-task-title';
    title.textContent = activeTask.text;
    dom.focusTaskContent.appendChild(title);

    const metaRow = document.createElement('div');
    metaRow.className = 'focus-task-meta';

    const pills = document.createElement('div');
    pills.className = 'focus-task-pills';

    const catPill = document.createElement('span');
    catPill.className = `category-pill category-pill--${activeTask.category.toLowerCase()}`;
    catPill.appendChild(createCategoryPillContent(activeTask.category));
    pills.appendChild(catPill);

    const statusPill = document.createElement('span');
    statusPill.className = `status-pill status-pill--${activeTask.status}`;
    const stDot = document.createElement('span');
    stDot.className = 'status-dot';
    const stLabel = document.createElement('span');
    stLabel.textContent = getStatusLabel(activeTask.status);
    statusPill.appendChild(stDot);
    statusPill.appendChild(stLabel);
    pills.appendChild(statusPill);

    if (activeTask.dueDate) {
      const dueBadge = document.createElement('span');
      dueBadge.className = `due-date-btn mono${isTaskOverdue(activeTask) ? ' is-overdue' : ''}`;
      dueBadge.appendChild(iconCalendar(12));
      const dueTxt = document.createElement('span');
      dueTxt.textContent = formatShortDueDate(activeTask.dueDate);
      dueBadge.appendChild(dueTxt);
      pills.appendChild(dueBadge);
    }

    metaRow.appendChild(pills);

    if (activeTask.status !== 'done') {
      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.id = 'focus-complete-task-btn';
      doneBtn.className = 'btn-outline focus-complete-btn';
      doneBtn.dataset.focusCompleteTask = activeTask.id;
      doneBtn.appendChild(iconCheckCircle(14));
      const doneTxt = document.createElement('span');
      doneTxt.textContent = 'Tandai Tugas Selesai';
      doneBtn.appendChild(doneTxt);
      metaRow.appendChild(doneBtn);
    }

    dom.focusTaskContent.appendChild(metaRow);

    const subtasks = Array.isArray(activeTask.subtasks) ? activeTask.subtasks : [];
    if (subtasks.length > 0) {
      const subWrap = document.createElement('div');
      subWrap.className = 'focus-subtasks';

      const subDone = subtasks.filter((s) => s.done).length;
      const subHeader = document.createElement('div');
      subHeader.className = 'focus-subtasks-header';
      const subTitle = document.createElement('span');
      subTitle.textContent = 'Sub-tugas';
      const subCount = document.createElement('span');
      subCount.className = 'mono';
      subCount.textContent = `${subDone}/${subtasks.length}`;
      subHeader.appendChild(subTitle);
      subHeader.appendChild(subCount);
      subWrap.appendChild(subHeader);

      const list = document.createElement('ul');
      list.className = 'subtask-list';
      list.setAttribute('aria-label', 'Checklist sub-tugas Mode Fokus');
      subtasks.forEach((sub) => {
        const li = document.createElement('li');
        li.className = `subtask-row${sub.done ? ' is-completed' : ''}`;

        const cb = document.createElement('button');
        cb.type = 'button';
        cb.className = 'task-checkbox';
        cb.dataset.focusSubtaskId = sub.id;
        cb.setAttribute('role', 'checkbox');
        cb.setAttribute('aria-checked', String(sub.done));
        cb.setAttribute('aria-label', sub.done ? `Tandai belum selesai: ${sub.text}` : `Tandai selesai: ${sub.text}`);
        cb.appendChild(iconCheck(11));

        const txt = document.createElement('span');
        txt.className = 'subtask-text';
        txt.textContent = sub.text;

        li.appendChild(cb);
        li.appendChild(txt);
        list.appendChild(li);
      });
      subWrap.appendChild(list);
      dom.focusTaskContent.appendChild(subWrap);
    }
  }

  function renderFocusTimerUI() {
    if (!dom.focusOverlay) return;

    const todayFocus = getTodayFocusStats();
    dom.focusTodayBadge.textContent = `${todayFocus.minutes} mnt · ${todayFocus.sessions} sesi`;

    dom.focusTimerDisplay.textContent = formatTimerMMSS(focusTimer.remainingSeconds);

    const elapsed = Math.max(0, focusTimer.durationSeconds - focusTimer.remainingSeconds);
    const pct = focusTimer.durationSeconds > 0 ? Math.min(100, Math.round((elapsed / focusTimer.durationSeconds) * 100)) : 0;
    dom.focusProgressFill.style.width = `${pct}%`;

    const totalMins = Math.max(1, Math.round(focusTimer.durationSeconds / 60));
    const stateText =
      focusTimer.status === 'running'
        ? 'Berjalan'
        : focusTimer.status === 'paused'
          ? 'Dijeda'
          : 'Siap';
    dom.focusTimerStatus.textContent = `${focusTimer.sessionLabel} · ${totalMins} menit · ${stateText}`;

    dom.focusOverlay.querySelectorAll('[data-focus-preset]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.focusPreset === focusTimer.presetKey);
    });

    dom.focusStartPauseBtn.replaceChildren();
    if (focusTimer.status === 'running') {
      dom.focusStartPauseBtn.appendChild(iconPause(16));
      const lbl = document.createElement('span');
      lbl.textContent = 'Jeda';
      dom.focusStartPauseBtn.appendChild(lbl);
    } else {
      dom.focusStartPauseBtn.appendChild(iconPlay(14));
      const lbl = document.createElement('span');
      lbl.textContent = focusTimer.status === 'paused' ? 'Lanjutkan' : 'Mulai';
      dom.focusStartPauseBtn.appendChild(lbl);
    }

    dom.focusMinimizeLabel.textContent =
      focusTimer.status === 'running' || focusTimer.status === 'paused' ? 'Minimalkan' : 'Tutup';

    dom.focusSoundBtn.setAttribute('aria-pressed', String(state.focusSoundEnabled));
    dom.focusSoundBtn.classList.toggle('is-active', state.focusSoundEnabled);
    dom.focusSoundIcon.replaceChildren(state.focusSoundEnabled ? iconVolume2(16) : iconVolumeX(16));
    dom.focusSoundLabel.textContent = state.focusSoundEnabled ? 'Suara Aktif' : 'Suara Mati';
  }

  function renderFocusMode() {
    renderFocusTaskSection();
    renderFocusTimerUI();
    renderFocusMiniPill();
  }

  function openFocusMode(taskId) {
    closePopover();
    closeCommandPalette();
    closeShortcutsModal();
    closePeekDrawer();
    closeMobileSidebar();

    if (taskId !== undefined) {
      focusTimer.taskId = taskId || null;
    } else if (focusTimer.taskId && !state.tasks.some((t) => t.id === focusTimer.taskId)) {
      focusTimer.taskId = null;
    }

    focusPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    focusTimer.isOpen = true;
    dom.focusOverlay.hidden = false;
    renderFocusMode();
    window.requestAnimationFrame(() => {
      if (dom.focusStartPauseBtn) dom.focusStartPauseBtn.focus();
    });
  }

  function closeFocusMode(restoreFocus = false) {
    if (!focusTimer.isOpen) return;
    closePopover();
    focusTimer.isOpen = false;
    dom.focusOverlay.hidden = true;
    renderFocusMiniPill();
    if (restoreFocus && focusPreviousFocus && focusPreviousFocus.isConnected) {
      focusPreviousFocus.focus();
    }
    focusPreviousFocus = null;
  }

  // =========================================
  // Keyboard Shortcuts Modal (?)
  // =========================================
  function openShortcutsModal() {
    closePopover();
    closeCommandPalette();
    shortcutsPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dom.shortcutsOverlay.hidden = false;
    window.requestAnimationFrame(() => dom.shortcutsCloseBtn.focus());
  }

  function closeShortcutsModal(restoreFocus = false) {
    if (!dom.shortcutsOverlay || dom.shortcutsOverlay.hidden) return;
    dom.shortcutsOverlay.hidden = true;
    if (restoreFocus && shortcutsPreviousFocus && shortcutsPreviousFocus.isConnected) {
      shortcutsPreviousFocus.focus();
    }
    shortcutsPreviousFocus = null;
  }

  function bindEditablePageTitle(el, stateKey, fallback) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        el.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        el.textContent = state[stateKey];
        el.blur();
      }
    });

    el.addEventListener('paste', (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r?\n/g, ' ');
      document.execCommand('insertText', false, plain);
    });

    el.addEventListener('blur', () => {
      if (el.contentEditable !== 'true' || state.activeFolderId !== 'all') return;
      const cleaned = el.textContent.trim() || fallback;
      el.textContent = cleaned;
      if (state[stateKey] !== cleaned) {
        state[stateKey] = cleaned;
        saveState();
        renderPageRouting();
      }
    });
  }

  function commitFolderNoteChange(folderId, nextContent) {
    const entry = getFolderNoteEntry(folderId);
    entry.content = nextContent;
    entry.updatedAt = Date.now();
    if (folderId === DEFAULT_FOLDER_ID) {
      state.notes = entry.content;
      state.notesUpdatedAt = entry.updatedAt;
    }

    if (state.activeFolderId === 'all') {
      const totalWords = state.folders.reduce((acc, f) => {
        const txt = getFolderNoteEntry(f.id).content.trim();
        return acc + (txt ? txt.split(/\s+/).length : 0);
      }, 0);
      dom.notesWordCount.textContent = `${totalWords} kata`;
      dom.notesUpdatedAt.textContent = formatTimeHHMM(entry.updatedAt);
    } else if (state.activeFolderId === folderId) {
      const words = entry.content.trim() ? entry.content.trim().split(/\s+/).length : 0;
      dom.notesWordCount.textContent = `${words} kata`;
      dom.notesUpdatedAt.textContent = formatTimeHHMM(entry.updatedAt);
    }

    dom.saveStatus.textContent = 'Menyimpan...';
    dom.saveStatus.classList.add('is-saving');

    window.clearTimeout(notesSaveTimer);
    notesSaveTimer = window.setTimeout(() => {
      notesSaveTimer = null;
      const res = trySaveState();
      if (!res.ok && res.quotaExceeded) {
        showToast('Penyimpanan browser penuh. Catatan belum dapat disimpan.', 'warning');
      }
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }, 300);
  }

  function handleNotesInput(sourceEl) {
    const isInline = sourceEl === dom.inlineNotesEditor;
    const folderId = isInline
      ? getActiveInlineNotesFolderId()
      : state.activeFolderId !== 'all'
        ? state.activeFolderId
        : DEFAULT_FOLDER_ID;

    commitFolderNoteChange(folderId, sourceEl.value);

    if (isInline && state.activeFolderId === folderId) {
      dom.fullNotesEditor.value = sourceEl.value;
      autoResizeTextarea(dom.fullNotesEditor, 360);
    } else if (!isInline && getActiveInlineNotesFolderId() === folderId) {
      dom.inlineNotesEditor.value = sourceEl.value;
      autoResizeTextarea(dom.inlineNotesEditor, 120);
    }

    autoResizeTextarea(sourceEl, isInline ? 120 : 360);
  }

  function handleFolderNoteCardInput(folderId, textareaEl) {
    commitFolderNoteChange(folderId, textareaEl.value);
    autoResizeTextarea(textareaEl, 110);
    if (getActiveInlineNotesFolderId() === folderId && dom.inlineNotesEditor.value !== textareaEl.value) {
      dom.inlineNotesEditor.value = textareaEl.value;
      autoResizeTextarea(dom.inlineNotesEditor, 120);
    }
    const card = textareaEl.closest('[data-folder-note-card]');
    const countSpan = card ? card.querySelector(`[data-folder-note-count="${CSS.escape(folderId)}"]`) : null;
    if (countSpan) {
      const wc = textareaEl.value.trim() ? textareaEl.value.trim().split(/\s+/).length : 0;
      countSpan.textContent = `${wc} kata`;
    }
  }

  function bindDragAndDrop() {
    // 1. List View Drag Reorder
    dom.dbTaskList.addEventListener('dragstart', (e) => {
      const row = e.target.closest('.db-row');
      if (!row || !row.dataset.id) return;
      if (row.querySelector('.inline-edit-input')) {
        e.preventDefault();
        return;
      }
      draggedTaskId = row.dataset.id;
      dragSourceView = 'list';
      row.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedTaskId);
    });

    dom.dbTaskList.addEventListener('dragend', () => {
      dom.dbTaskList.querySelectorAll('.db-row').forEach((r) => {
        r.classList.remove('is-dragging', 'is-drop-above', 'is-drop-below');
      });
      draggedTaskId = null;
      dragSourceView = null;
    });

    dom.dbTaskList.addEventListener('dragover', (e) => {
      if (dragSourceView !== 'list' || !draggedTaskId) return;
      e.preventDefault();

      const targetRow = e.target.closest('.db-row');
      dom.dbTaskList.querySelectorAll('.db-row').forEach((r) => {
        r.classList.remove('is-drop-above', 'is-drop-below');
      });

      if (!targetRow || targetRow.dataset.id === draggedTaskId) return;
      const rect = targetRow.getBoundingClientRect();
      const isAfter = e.clientY > rect.top + rect.height / 2;
      targetRow.classList.add(isAfter ? 'is-drop-below' : 'is-drop-above');
    });

    dom.dbTaskList.addEventListener('drop', (e) => {
      if (dragSourceView !== 'list' || !draggedTaskId) return;
      e.preventDefault();

      const targetRow = e.target.closest('.db-row');
      if (!targetRow || !targetRow.dataset.id || targetRow.dataset.id === draggedTaskId) return;

      const rect = targetRow.getBoundingClientRect();
      const isAfter = e.clientY > rect.top + rect.height / 2;
      reorderTasks(draggedTaskId, targetRow.dataset.id, isAfter);
    });

    // 2. Board View (Kanban) Drag Between Columns
    dom.viewBoard.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.kanban-card');
      if (!card || !card.dataset.id) return;
      if (card.querySelector('.inline-edit-input')) {
        e.preventDefault();
        return;
      }
      draggedTaskId = card.dataset.id;
      dragSourceView = 'board';
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedTaskId);
    });

    dom.viewBoard.addEventListener('dragend', () => {
      dom.viewBoard.querySelectorAll('.kanban-card').forEach((c) => c.classList.remove('is-dragging'));
      dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
      draggedTaskId = null;
      dragSourceView = null;
    });

    dom.viewBoard.addEventListener('dragover', (e) => {
      if (dragSourceView !== 'board' || !draggedTaskId) return;
      const column = e.target.closest('.kanban-column');
      if (!column) return;
      e.preventDefault();

      dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
      const cardsWrap = column.querySelector('.kanban-cards');
      if (cardsWrap) cardsWrap.classList.add('is-drag-over');
    });

    dom.viewBoard.addEventListener('drop', (e) => {
      if (dragSourceView !== 'board' || !draggedTaskId) return;
      const column = e.target.closest('.kanban-column');
      if (!column || !column.dataset.status) return;
      e.preventDefault();

      const nextStatus = column.dataset.status;
      dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
      updateTaskStatus(draggedTaskId, nextStatus);
    });

    // 3. Calendar View Drag Between Date Cells (Reschedule dueDate)
    dom.calGrid.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.cal-task-card');
      if (!card || !card.dataset.id) return;
      if (card.querySelector('.inline-edit-input')) {
        e.preventDefault();
        return;
      }
      draggedTaskId = card.dataset.id;
      dragSourceView = 'calendar';
      card.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', draggedTaskId);
    });

    dom.calGrid.addEventListener('dragend', () => {
      dom.calGrid.querySelectorAll('.cal-task-card').forEach((c) => c.classList.remove('is-dragging'));
      dom.calGrid.querySelectorAll('.cal-cell').forEach((cell) => cell.classList.remove('is-drag-over'));
      draggedTaskId = null;
      dragSourceView = null;
    });

    dom.calGrid.addEventListener('dragover', (e) => {
      if (dragSourceView !== 'calendar' || !draggedTaskId) return;
      const cell = e.target.closest('.cal-cell');
      if (!cell) return;
      e.preventDefault();

      dom.calGrid.querySelectorAll('.cal-cell').forEach((c) => c.classList.remove('is-drag-over'));
      cell.classList.add('is-drag-over');
    });

    dom.calGrid.addEventListener('drop', (e) => {
      if (dragSourceView !== 'calendar' || !draggedTaskId) return;
      const cell = e.target.closest('.cal-cell');
      if (!cell || !cell.dataset.date) return;
      e.preventDefault();

      dom.calGrid.querySelectorAll('.cal-cell').forEach((c) => c.classList.remove('is-drag-over'));
      updateTaskDueDate(draggedTaskId, cell.dataset.date);
    });
  }

  // =========================================
  // Avatar Processing (center crop + resize to 256x256 JPEG)
  // =========================================
  function processAvatarFile(file) {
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

  function handleAvatarSelected(file) {
    processAvatarFile(file)
      .then((dataUrl) => {
        const previous = state.profile.avatar;
        state.profile.avatar = dataUrl;
        if (!saveStateSilent()) {
          state.profile.avatar = previous;
          showToast('Penyimpanan browser penuh. Foto tidak disimpan.', 'error');
          return;
        }
        flashSaveIndicator();
        renderProfile();
        showToast('Foto profil diperbarui.');
      })
      .catch((err) => {
        showToast(err && err.message ? err.message : 'Gagal memproses gambar.', 'error');
      });
  }

  // =========================================
  // Workspace Cover & Background Image Processing
  // (Canvas resize max 1440px, JPEG/WebP 0.78)
  // =========================================
  function processWorkspaceImageFile(file) {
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

  function refreshOpenMediaPopover() {
    if (activePopover && activePopover.type === 'cover-bg' && activePopover.triggerEl) {
      const trigger = activePopover.triggerEl;
      activePopover = null;
      openPopover({ type: 'cover-bg', triggerEl: trigger });
    }
  }

  function handleCoverImageSelected(file) {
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
          showToast(
            res.quotaExceeded
              ? 'Penyimpanan browser penuh. Gunakan gambar lebih kecil atau reset gambar lama.'
              : 'Gagal menyimpan gambar cover.',
            'warning'
          );
          return;
        }
        flashSaveIndicator();
        renderShellPreferences();
        renderProfileAppearance();
        refreshOpenMediaPopover();
        showToast('Gambar cover diperbarui.');
      })
      .catch((err) => {
        showToast(err && err.message ? err.message : 'Gagal memproses gambar cover.', 'error');
      });
  }

  function handleBgImageSelected(file) {
    processWorkspaceImageFile(file)
      .then((dataUrl) => {
        const prevBg = state.bgCustomImage;
        state.bgCustomImage = dataUrl;
        const res = trySaveState();
        if (!res.ok) {
          state.bgCustomImage = prevBg;
          showToast(
            res.quotaExceeded
              ? 'Penyimpanan browser penuh. Gunakan gambar lebih kecil atau reset cover/background lama.'
              : 'Gagal menyimpan background workspace.',
            'warning'
          );
          return;
        }
        flashSaveIndicator();
        renderShellPreferences();
        renderProfileAppearance();
        refreshOpenMediaPopover();
        showToast('Background workspace diperbarui.');
      })
      .catch((err) => {
        showToast(err && err.message ? err.message : 'Gagal memproses gambar background.', 'error');
      });
  }

  function setCoverPreset(presetId) {
    state.coverPreset = [1, 2, 3, 4, 5].includes(presetId) ? presetId : 1;
    state.coverCustomImage = null;
    state.coverVisible = true;
    saveState();
    renderShellPreferences();
    renderProfileAppearance();
  }

  function setCoverPosition(posKey) {
    if (!COVER_POSITIONS.some((p) => p.key === posKey)) return;
    state.coverPosition = posKey;
    saveState();
    renderShellPreferences();
    renderProfileAppearance();
  }

  function resetCoverImage() {
    if (!state.coverCustomImage) return;
    state.coverCustomImage = null;
    state.coverPosition = 'center';
    saveState();
    renderShellPreferences();
    renderProfileAppearance();
    showToast('Cover dikembalikan ke preset bawaan.');
  }

  function setBgOverlayOpacity(value, persist = true) {
    state.bgOverlayOpacity = clampBgOverlayOpacity(value);
    applyCoverAndBackgroundPreferences();
    if (persist) {
      saveState();
      if (state.activePage === 'profile') {
        renderProfileAppearance();
      }
    }
  }

  function resetBgImage() {
    if (!state.bgCustomImage) return;
    state.bgCustomImage = null;
    saveState();
    renderShellPreferences();
    renderProfileAppearance();
    showToast('Background workspace direset ke tema solid.');
  }

  // =========================================
  // Backup: Export & Import (JSON)
  // =========================================
  function exportBackup() {
    flushPendingNotesSave();
    flushPeekNotes();
    const payload = {
      format: 'daily-workspace-backup',
      version: 3,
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
    showToast('Backup berhasil diekspor.');
  }

  /**
   * Returns { payload } for a structurally valid backup, or { error } with a user-facing reason.
   */
  function extractBackupPayload(parsed) {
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

  function cancelPendingBackupImport(notify = false) {
    pendingBackupImport = null;
    if (dom.importConfirmBox) {
      dom.importConfirmBox.hidden = true;
    }
    if (dom.importConfirmSummary) {
      dom.importConfirmSummary.textContent = '';
    }
    if (notify) {
      showToast('Impor backup dibatalkan.', 'info');
    }
  }

  function applyPendingBackupImport() {
    if (!pendingBackupImport || !pendingBackupImport.payload) return;
    const payload = pendingBackupImport.payload;
    const previousRaw = localStorage.getItem(STORAGE_KEY);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      showToast('Penyimpanan browser penuh. Import dibatalkan.', 'error');
      return;
    }

    cancelPendingBackupImport(false);
    loadState();
    state.activePage = 'profile';
    if (!saveStateSilent() && previousRaw !== null) {
      localStorage.setItem(STORAGE_KEY, previousRaw);
    }

    searchQuery = '';
    dom.dbSearchInput.value = '';
    const focus = parseYMD(state.focusDate);
    calendarViewYear = focus.getFullYear();
    calendarViewMonth = focus.getMonth();
    closePopover();
    closePeekDrawer();
    if (focusTimer.taskId && !state.tasks.some((t) => t.id === focusTimer.taskId)) {
      focusTimer.taskId = null;
    }
    renderAll();
    flashSaveIndicator();
    backupGeneration += 1;
    clearAllToasts();
    showToast(`Backup diimpor: ${state.tasks.length} tugas dipulihkan.`);
  }

  function stageBackupImportFile(file) {
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      cancelPendingBackupImport(false);
      showToast('File backup terlalu besar (maksimal 12 MB).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      cancelPendingBackupImport(false);
      showToast('Gagal membaca file backup.', 'error');
    };
    reader.onload = () => {
      let parsed;
      try {
        parsed = JSON.parse(String(reader.result));
      } catch {
        cancelPendingBackupImport(false);
        showToast('File bukan JSON yang valid.', 'error');
        return;
      }

      const result = extractBackupPayload(parsed);
      if (result.error) {
        cancelPendingBackupImport(false);
        showToast(`Import dibatalkan. ${result.error}`, 'error');
        return;
      }

      const fileName = file.name || 'backup.json';
      const taskCount = result.payload.tasks.length;
      const doneCount = result.payload.tasks.filter((t) => t.status === 'done').length;
      pendingBackupImport = {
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
  // Profile Event Bindings
  // =========================================
  function bindProfileEditable(el, key, fallback, maxLen) {
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        el.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        el.textContent = state.profile[key];
        el.blur();
      }
    });

    el.addEventListener('paste', (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r?\n/g, ' ');
      document.execCommand('insertText', false, plain);
    });

    el.addEventListener('blur', () => {
      const cleaned = el.textContent.replace(/\s+/g, ' ').trim().slice(0, maxLen) || fallback;
      el.textContent = cleaned;
      if (state.profile[key] !== cleaned) {
        state.profile[key] = cleaned;
        saveState();
      }
      renderProfile();
    });
  }

  function bindProfileEvents() {
    bindProfileEditable(dom.profileName, 'name', 'Pengguna', 40);
    bindProfileEditable(dom.profileBio, 'bio', '', 160);

    dom.profileRoleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'profile-role', triggerEl: dom.profileRoleBtn });
    });

    dom.avatarChangeBtn.addEventListener('click', () => dom.avatarFileInput.click());
    dom.avatarFileInput.addEventListener('change', () => {
      const file = dom.avatarFileInput.files && dom.avatarFileInput.files[0];
      dom.avatarFileInput.value = '';
      if (file) handleAvatarSelected(file);
    });

    dom.avatarRemoveBtn.addEventListener('click', () => {
      if (!state.profile.avatar) return;
      state.profile.avatar = null;
      saveState();
      renderProfile();
      showToast('Foto profil dihapus.');
    });

    // Inline-editable location & social links
    dom.profileProps.addEventListener('change', (e) => {
      const input = e.target.closest('input');
      if (!input) return;

      if (input.dataset.profileField === 'location') {
        const value = input.value.replace(/\s+/g, ' ').trim().slice(0, 60);
        input.value = value;
        state.profile.location = value;
        saveState();
      } else if (input.dataset.profileLink) {
        const key = input.dataset.profileLink;
        const safe = sanitizeLinkURL(input.value);
        if (safe === null) {
          input.value = state.profile.links[key];
          showToast('Tautan harus diawali https:// atau http:// dan berformat valid.', 'error');
          return;
        }
        input.value = safe;
        state.profile.links[key] = safe;
        saveState();
        renderProfile();
      }
    });

    dom.profileProps.addEventListener('keydown', (e) => {
      const input = e.target.closest('input');
      if (!input) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        input.value = input.dataset.profileLink
          ? state.profile.links[input.dataset.profileLink]
          : state.profile[input.dataset.profileField];
        input.blur();
      }
    });

    dom.exportBackupBtn.addEventListener('click', exportBackup);
    dom.importBackupBtn.addEventListener('click', () => dom.importFileInput.click());
    dom.importFileInput.addEventListener('change', () => {
      const file = dom.importFileInput.files && dom.importFileInput.files[0];
      dom.importFileInput.value = '';
      if (file) stageBackupImportFile(file);
    });
    dom.importConfirmApplyBtn.addEventListener('click', applyPendingBackupImport);
    dom.importConfirmCancelBtn.addEventListener('click', () => cancelPendingBackupImport(true));
  }

  function bindPeekEvents() {
    dom.peekBackdrop.addEventListener('click', closePeekDrawer);
    dom.peekCloseBtn.addEventListener('click', closePeekDrawer);

    dom.peekFocusBtn.addEventListener('click', () => {
      if (!activePeekTaskId) return;
      const targetId = activePeekTaskId;
      closePeekDrawer();
      openFocusMode(targetId);
    });

    dom.peekDuplicateBtn.addEventListener('click', () => {
      if (!activePeekTaskId) return;
      duplicateTask(activePeekTaskId);
    });

    dom.peekDeleteBtn.addEventListener('click', () => {
      if (!activePeekTaskId) return;
      const targetId = activePeekTaskId;
      closePeekDrawer();
      deleteTask(targetId);
    });

    dom.peekTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        dom.peekTitle.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        const task = activePeekTaskId ? state.tasks.find((t) => t.id === activePeekTaskId) : null;
        if (task) dom.peekTitle.textContent = task.text;
        dom.peekTitle.blur();
      }
    });

    dom.peekTitle.addEventListener('paste', (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r?\n/g, ' ');
      document.execCommand('insertText', false, plain);
    });

    dom.peekTitle.addEventListener('blur', () => {
      const task = activePeekTaskId ? state.tasks.find((t) => t.id === activePeekTaskId) : null;
      if (!task) return;
      const cleaned = dom.peekTitle.textContent.replace(/\s+/g, ' ').trim().slice(0, 180) || task.text;
      dom.peekTitle.textContent = cleaned;
      if (cleaned !== task.text) {
        task.text = cleaned;
        saveState();
        renderAll();
      }
    });

    dom.peekStatusBtn.addEventListener('click', (e) => {
      if (!activePeekTaskId) return;
      e.stopPropagation();
      openPopover({ type: 'status', triggerEl: dom.peekStatusBtn, taskId: activePeekTaskId });
    });

    dom.peekCategoryBtn.addEventListener('click', (e) => {
      if (!activePeekTaskId) return;
      e.stopPropagation();
      openPopover({ type: 'category', triggerEl: dom.peekCategoryBtn, taskId: activePeekTaskId });
    });

    if (dom.peekFolderBtn) {
      dom.peekFolderBtn.addEventListener('click', (e) => {
        if (!activePeekTaskId) return;
        e.stopPropagation();
        openPopover({ type: 'task-folder', triggerEl: dom.peekFolderBtn, taskId: activePeekTaskId });
      });
    }

    dom.peekDateBtn.addEventListener('click', (e) => {
      if (!activePeekTaskId) return;
      e.stopPropagation();
      openPopover({ type: 'datepicker', triggerEl: dom.peekDateBtn, taskId: activePeekTaskId });
    });

    dom.peekPriorityToggle.addEventListener('click', () => {
      if (!activePeekTaskId) return;
      toggleTaskPin(activePeekTaskId, { notifyOnLimit: true });
    });

    dom.peekSubtaskList.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-sub-action]');
      const row = e.target.closest('[data-subtask-id]');
      if (!actionEl || !row || !activePeekTaskId) return;

      const subId = row.dataset.subtaskId;
      const action = actionEl.dataset.subAction;
      if (action === 'toggle-subtask') {
        toggleSubtaskDone(activePeekTaskId, subId);
      } else if (action === 'delete-subtask') {
        deleteSubtask(activePeekTaskId, subId);
      }
    });

    dom.peekSubtaskAddSlot.addEventListener('click', (e) => {
      if (!e.target.closest('.ghost-row-btn')) return;
      openSubtaskInlineCreator();
    });

    dom.peekNotesEditor.addEventListener('input', () => {
      autoResizeTextarea(dom.peekNotesEditor, 96);
      const task = activePeekTaskId ? state.tasks.find((t) => t.id === activePeekTaskId) : null;
      if (!task) return;
      task.notes = dom.peekNotesEditor.value;

      dom.saveStatus.textContent = 'Menyimpan...';
      dom.saveStatus.classList.add('is-saving');
      window.clearTimeout(peekNotesTimer);
      peekNotesTimer = window.setTimeout(() => {
        peekNotesTimer = null;
        saveStateSilent();
        dom.saveStatus.textContent = 'Tersimpan';
        dom.saveStatus.classList.remove('is-saving');
      }, 300);
    });

    dom.peekNotesEditor.addEventListener('blur', flushPeekNotes);
  }

  function bindEvents() {
    // Sidebar collapse/expand (desktop & mobile)
    function toggleSidebar() {
      if (isMobileViewport()) {
        const opening = !dom.appShell.classList.contains('is-mobile-sidebar-open');
        dom.appShell.classList.toggle('is-mobile-sidebar-open', opening);
        dom.sidebarBackdrop.hidden = !opening;
      } else {
        state.sidebarCollapsed = !state.sidebarCollapsed;
        saveStateSilent();
        renderShellPreferences();
      }
    }

    dom.sidebarToggleBtn.addEventListener('click', toggleSidebar);
    dom.sidebarCollapseBtn.addEventListener('click', toggleSidebar);
    dom.sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    // Sidebar page navigation & folders
    dom.sidebar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (!btn) return;
      setPage(btn.dataset.page);
    });

    function openFolderInlineCreate() {
      closePopover();
      folderUiState.editingId = null;
      folderUiState.deletingId = null;
      folderUiState.creating = true;
      renderSidebarFolders();
    }

    if (dom.sidebarAddFolderBtn) {
      dom.sidebarAddFolderBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openFolderInlineCreate();
      });
    }

    if (dom.sidebarFolderAddSlot) {
      dom.sidebarFolderAddSlot.addEventListener('click', (e) => {
        if (!e.target.closest('#sidebar-folder-ghost-btn')) return;
        e.stopPropagation();
        openFolderInlineCreate();
      });
    }

    if (dom.sidebarFoldersList) {
      dom.sidebarFoldersList.addEventListener('click', (e) => {
        const menuBtn = e.target.closest('[data-folder-menu]');
        if (menuBtn) {
          e.stopPropagation();
          openPopover({
            type: 'folder-menu',
            triggerEl: menuBtn,
            folderId: menuBtn.dataset.folderMenu,
          });
          return;
        }

        const selectBtn = e.target.closest('[data-folder-select]');
        if (selectBtn) {
          setActiveFolder(selectBtn.dataset.folderSelect);
        }
      });
    }

    // Active folder reset banner (Daily Tasks & Catatan Kilat)
    [dom.tasksActiveFolderBar, dom.notesActiveFolderBar].forEach((bar) => {
      if (!bar) return;
      bar.addEventListener('click', (e) => {
        if (e.target.closest('[data-action="show-all-folders"]')) {
          setActiveFolder('all');
        }
      });
    });

    // Search & Shortcuts buttons in sidebar
    dom.openSearchBtn.addEventListener('click', () => {
      closeMobileSidebar();
      openCommandPalette();
    });

    dom.openShortcutsBtn.addEventListener('click', () => {
      closeMobileSidebar();
      openShortcutsModal();
    });

    // Topbar Focus Mode triggers
    dom.focusOpenBtn.addEventListener('click', () => openFocusMode());
    dom.focusMiniPill.addEventListener('click', () => openFocusMode());

    // Topbar theme switcher & toggles
    dom.themeSwitcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'theme', triggerEl: dom.themeSwitcherBtn });
    });

    dom.toggleCoverBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'cover-bg', triggerEl: dom.toggleCoverBtn });
    });

    dom.toggleWidthBtn.addEventListener('click', () => {
      state.fullWidth = !state.fullWidth;
      saveState();
      renderShellPreferences();
    });

    // Cover & background popover
    dom.changeCoverBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'cover-bg', triggerEl: dom.changeCoverBtn });
    });

    if (dom.coverFileInput) {
      dom.coverFileInput.addEventListener('change', () => {
        const file = dom.coverFileInput.files && dom.coverFileInput.files[0];
        dom.coverFileInput.value = '';
        if (file) handleCoverImageSelected(file);
      });
    }

    if (dom.bgFileInput) {
      dom.bgFileInput.addEventListener('change', () => {
        const file = dom.bgFileInput.files && dom.bgFileInput.files[0];
        dom.bgFileInput.value = '';
        if (file) handleBgImageSelected(file);
      });
    }

    // Focus Date picker popover (Page Properties)
    dom.propDateBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'datepicker', triggerEl: dom.propDateBtn, taskId: null });
    });

    // Day status popover
    dom.dayStatusBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'day-status', triggerEl: dom.dayStatusBtn });
    });

    // Editable page titles
    bindEditablePageTitle(dom.pageTitleTasks, 'pageTitle', 'Daily Tasks');
    bindEditablePageTitle(dom.pageTitleNotes, 'notesTitle', 'Catatan Kilat');
    bindProfileEvents();
    bindPeekEvents();
    bindQuickAddEvents();

    // Dashboard Statistics Panel
    dom.statsPanelToggle.addEventListener('click', () => {
      state.statsCollapsed = !state.statsCollapsed;
      saveStateSilent();
      renderDashboardStats();
    });

    dom.dashStatOverdueCard.addEventListener('click', () => {
      const nextFilter = state.dueFilter === 'overdue' ? 'all' : 'overdue';
      state.dueFilter = nextFilter;
      saveStateSilent();
      renderAll();
      if (nextFilter === 'overdue') {
        const dbSection = dom.pageTasks.querySelector('.database-section');
        if (dbSection) {
          dbSection.scrollIntoView({ block: 'start', behavior: 'smooth' });
        }
      }
    });

    // Priority ghost add
    dom.priorityAddSlot.addEventListener('click', (e) => {
      if (!e.target.closest('.ghost-row-btn')) return;
      openInlineCreator(dom.priorityAddSlot, {
        placeholder: 'Ketik prioritas utama...',
        ghostLabel: 'Tambah prioritas',
        btnId: 'priority-ghost-btn',
        status: 'todo',
        isPriority: true,
      });
    });

    // List ghost add
    dom.listGhostSlot.addEventListener('click', (e) => {
      if (!e.target.closest('.ghost-row-btn')) return;
      openInlineCreator(dom.listGhostSlot, {
        placeholder: 'Ketik nama tugas baru...',
        ghostLabel: 'New task',
        btnId: 'list-ghost-btn',
        extraClass: 'ghost-row-btn--list',
        status: 'todo',
        isPriority: false,
      });
    });

    // Board ghost add per column
    dom.viewBoard.addEventListener('click', (e) => {
      const ghostBtn = e.target.closest('.kanban-ghost-btn');
      if (ghostBtn) {
        const status = ghostBtn.dataset.addStatus || 'todo';
        const slot = ghostBtn.closest('.kanban-add-slot');
        openInlineCreator(slot, {
          placeholder: `Tugas baru di ${getStatusLabel(status)}...`,
          ghostLabel: 'New',
          extraClass: 'kanban-ghost-btn',
          addStatus: status,
          status,
          isPriority: false,
        });
        return;
      }
      handleTaskContainerClick(e);
    });

    // Toolbar View Switcher
    dom.viewTabs.forEach((tab) => {
      tab.addEventListener('click', () => setView(tab.dataset.view));
    });

    // Toolbar Filter & Sort popovers
    dom.filterCategoryBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'filter-category', triggerEl: dom.filterCategoryBtn });
    });

    dom.sortTasksBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'sort-tasks', triggerEl: dom.sortTasksBtn });
    });

    dom.archiveDoneBtn.addEventListener('click', archiveAllCompletedTasks);

    dom.dueFilterChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.due-chip[data-due-filter]');
      if (!chip) return;
      const next = chip.dataset.dueFilter;
      if (!DUE_FILTERS.includes(next) || state.dueFilter === next) return;
      state.dueFilter = next;
      saveStateSilent();
      renderDatabase();
    });

    dom.overdueIndicator.addEventListener('click', () => {
      state.dueFilter = state.dueFilter === 'overdue' ? 'all' : 'overdue';
      saveStateSilent();
      renderDatabase();
    });

    // Toolbar inline search
    dom.dbSearchInput.addEventListener('input', () => {
      searchQuery = dom.dbSearchInput.value;
      renderDatabase();
    });

    dom.dbSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (dom.dbSearchInput.value) {
          searchQuery = '';
          dom.dbSearchInput.value = '';
          renderDatabase();
        } else {
          dom.dbSearchInput.blur();
        }
      }
    });

    dom.pageTasks.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="reset-filters"]')) {
        resetDatabaseFilters();
      }
    });

    dom.dbSearchClear.addEventListener('click', () => {
      searchQuery = '';
      dom.dbSearchInput.value = '';
      renderDatabase();
      dom.dbSearchInput.focus();
    });

    // Slim blue "New" button
    dom.toolbarNewBtn.addEventListener('click', triggerQuickNewTask);

    // Calendar navigation & cell interactions
    dom.calPrevBtn.addEventListener('click', () => {
      calendarViewMonth -= 1;
      if (calendarViewMonth < 0) {
        calendarViewMonth = 11;
        calendarViewYear -= 1;
      }
      renderCalendarView();
    });

    dom.calNextBtn.addEventListener('click', () => {
      calendarViewMonth += 1;
      if (calendarViewMonth > 11) {
        calendarViewMonth = 0;
        calendarViewYear += 1;
      }
      renderCalendarView();
    });

    dom.calTodayBtn.addEventListener('click', () => {
      const now = new Date();
      calendarViewYear = now.getFullYear();
      calendarViewMonth = now.getMonth();
      renderCalendarView();
    });

    dom.calGrid.addEventListener('click', (e) => {
      const addBtn = e.target.closest('.cal-add-btn[data-add-date]');
      if (addBtn) {
        const cell = addBtn.closest('.cal-cell');
        openCalendarInlineCreator(cell, addBtn.dataset.addDate);
        return;
      }
      if (window.matchMedia('(max-width: 640px)').matches) {
        const card = e.target.closest('.cal-task-card');
        if (card && card.dataset.id && !e.target.closest('.inline-edit-input')) {
          closePopover();
          openPeekDrawer(card.dataset.id);
          return;
        }
      }
      handleTaskContainerClick(e);
    });

    // Delegated clicks for Priority, List, Archive
    dom.priorityList.addEventListener('click', handleTaskContainerClick);
    dom.dbTaskList.addEventListener('click', handleTaskContainerClick);
    dom.archiveList.addEventListener('click', handleTaskContainerClick);

    // Archive clear
    dom.clearArchiveBtn.addEventListener('click', clearCompletedArchive);

    // Notes editors (synced & multi-folder)
    dom.inlineNotesEditor.addEventListener('input', () => handleNotesInput(dom.inlineNotesEditor));
    dom.fullNotesEditor.addEventListener('input', () => handleNotesInput(dom.fullNotesEditor));
    dom.openFullNotesBtn.addEventListener('click', () => setPage('notes'));

    if (dom.inlineNotesFolderPill) {
      dom.inlineNotesFolderPill.addEventListener('click', (e) => {
        e.stopPropagation();
        openPopover({ type: 'inline-notes-folder', triggerEl: dom.inlineNotesFolderPill });
      });
    }

    if (dom.allFoldersNotesList) {
      dom.allFoldersNotesList.addEventListener('input', (e) => {
        const ta = e.target.closest('textarea[data-folder-note-editor]');
        if (!ta) return;
        handleFolderNoteCardInput(ta.dataset.folderNoteEditor, ta);
      });

      dom.allFoldersNotesList.addEventListener('click', (e) => {
        const openBtn = e.target.closest('[data-open-folder-id]');
        if (openBtn) {
          setActiveFolder(openBtn.dataset.openFolderId);
          return;
        }
        const startBtn = e.target.closest('[data-start-folder-note]');
        if (startBtn) {
          const fid = startBtn.dataset.startFolderNote;
          setActiveFolder(fid);
          window.requestAnimationFrame(() => {
            if (!dom.fullNotesEditor.hidden) {
              dom.fullNotesEditor.focus();
            }
          });
        }
      });
    }

    // Command Palette events
    dom.cmdOverlay.addEventListener('click', (e) => {
      if (e.target === dom.cmdOverlay) closeCommandPalette();
    });

    dom.cmdInput.addEventListener('input', () => {
      cmdSelectedIndex = 0;
      renderCommandResults(dom.cmdInput.value);
    });

    dom.cmdInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cmdItems.length > 0) {
          cmdSelectedIndex = (cmdSelectedIndex + 1) % cmdItems.length;
          updateCommandSelection();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdItems.length > 0) {
          cmdSelectedIndex = (cmdSelectedIndex - 1 + cmdItems.length) % cmdItems.length;
          updateCommandSelection();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        executeCommandItem(cmdSelectedIndex);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeCommandPalette(true);
      }
    });

    dom.cmdResults.addEventListener('click', (e) => {
      const btn = e.target.closest('.cmd-item');
      if (!btn) return;
      executeCommandItem(Number(btn.dataset.cmdIndex));
    });

    dom.cmdResults.addEventListener('mousemove', (e) => {
      const btn = e.target.closest('.cmd-item');
      if (!btn) return;
      const idx = Number(btn.dataset.cmdIndex);
      if (idx !== cmdSelectedIndex) {
        cmdSelectedIndex = idx;
        updateCommandSelection();
      }
    });

    // Dismiss popover on outside click or scroll
    document.addEventListener('click', (e) => {
      if (!dom.popover.hidden && !dom.popover.contains(e.target)) {
        closePopover();
      }
    });

    window.addEventListener('resize', () => {
      if (!dom.popover.hidden && activePopover && activePopover.triggerEl) {
        positionPopover(activePopover.triggerEl);
      }
      if (!isMobileViewport()) {
        closeMobileSidebar();
      }
    });

    function handleActivePopoverScroll() {
      if (dom.popover.hidden || !activePopover || !activePopover.triggerEl) return;
      const trigger = activePopover.triggerEl;
      if (!trigger.isConnected) {
        closePopover();
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const vh = document.documentElement.clientHeight || window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) {
        closePopover();
        return;
      }
      positionPopover(trigger);
    }

    window.addEventListener('scroll', handleActivePopoverScroll, { passive: true });
    const peekBodyEl = dom.peekDrawer.querySelector('.peek-body');
    if (peekBodyEl) {
      peekBodyEl.addEventListener('scroll', handleActivePopoverScroll, { passive: true });
    }
    dom.focusOverlay.addEventListener('scroll', handleActivePopoverScroll, { passive: true });

    // Focus Mode events
    dom.focusMinimizeBtn.addEventListener('click', () => closeFocusMode(true));

    dom.focusSoundBtn.addEventListener('click', () => {
      state.focusSoundEnabled = !state.focusSoundEnabled;
      saveState();
      renderFocusTimerUI();
      if (state.focusSoundEnabled) {
        unlockFocusAudio();
      }
    });

    dom.focusTaskPickerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'focus-task', triggerEl: dom.focusTaskPickerBtn });
    });

    dom.focusTaskContent.addEventListener('click', (e) => {
      const completeBtn = e.target.closest('[data-focus-complete-task]');
      if (completeBtn) {
        const id = completeBtn.dataset.focusCompleteTask;
        updateTaskStatus(id, 'done');
        showToast('Tugas ditandai selesai.');
        return;
      }

      const subCb = e.target.closest('[data-focus-subtask-id]');
      if (subCb && focusTimer.taskId) {
        toggleSubtaskDone(focusTimer.taskId, subCb.dataset.focusSubtaskId);
      }
    });

    dom.focusOverlay.addEventListener('click', (e) => {
      const presetBtn = e.target.closest('[data-focus-preset]');
      if (presetBtn) {
        applyFocusPreset(presetBtn.dataset.focusPreset);
      }
    });

    dom.focusCustomApplyBtn.addEventListener('click', applyCustomFocusMinutes);
    dom.focusCustomMinutes.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyCustomFocusMinutes();
      }
    });

    dom.focusStartPauseBtn.addEventListener('click', () => {
      if (focusTimer.status === 'running') {
        pauseFocusTimer();
      } else {
        startFocusTimer();
      }
    });

    dom.focusResetBtn.addEventListener('click', resetFocusTimer);

    // Shortcuts Modal events
    dom.shortcutsCloseBtn.addEventListener('click', () => closeShortcutsModal(true));
    dom.shortcutsOverlay.addEventListener('click', (e) => {
      if (e.target === dom.shortcutsOverlay) {
        closeShortcutsModal(true);
      }
    });

    function isEditableTarget(el) {
      if (!(el instanceof Element)) return false;
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      return Boolean(el.isContentEditable || el.closest('[contenteditable="true"]'));
    }

    // Global Keyboard Shortcuts (Ctrl+K, ?, N, F, 1/2/3, Esc)
    document.addEventListener('keydown', (e) => {
      // Ctrl+K / Cmd+K -> Quick Find / Command Palette
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        closeShortcutsModal();
        if (dom.cmdOverlay.hidden) {
          openCommandPalette();
        } else {
          closeCommandPalette(true);
        }
        return;
      }

      // Esc -> strict top-to-bottom layer dismissal
      if (e.key === 'Escape') {
        if (!dom.shortcutsOverlay.hidden) {
          e.preventDefault();
          closeShortcutsModal(true);
          return;
        }
        if (!dom.cmdOverlay.hidden) {
          e.preventDefault();
          closeCommandPalette(true);
          return;
        }
        if (!dom.popover.hidden) {
          e.preventDefault();
          closePopover(true);
          return;
        }
        if (focusTimer.isOpen) {
          e.preventDefault();
          closeFocusMode(true);
          return;
        }
        if (activePeekTaskId) {
          e.preventDefault();
          closePeekDrawer();
          return;
        }
        if (folderUiState.creating || folderUiState.editingId || folderUiState.deletingId) {
          e.preventDefault();
          folderUiState.creating = false;
          folderUiState.editingId = null;
          folderUiState.deletingId = null;
          renderSidebarFolders();
          return;
        }
        if (dom.appShell.classList.contains('is-mobile-sidebar-open')) {
          e.preventDefault();
          closeMobileSidebar();
          return;
        }
        if (pendingBackupImport !== null) {
          e.preventDefault();
          cancelPendingBackupImport(false);
          return;
        }
        const active = document.activeElement;
        if (active && isEditableTarget(active)) {
          active.blur();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(document.activeElement) || isEditableTarget(e.target)) return;

      // ? -> Toggle Keyboard Shortcuts modal
      if (e.key === '?') {
        if (!dom.cmdOverlay.hidden) return;
        e.preventDefault();
        if (dom.shortcutsOverlay.hidden) {
          openShortcutsModal();
        } else {
          closeShortcutsModal(true);
        }
        return;
      }

      if (!dom.shortcutsOverlay.hidden || !dom.cmdOverlay.hidden) return;

      // F -> Toggle Focus Mode
      if ((e.key === 'f' || e.key === 'F') && !e.shiftKey) {
        e.preventDefault();
        if (focusTimer.isOpen) {
          closeFocusMode(true);
        } else {
          openFocusMode();
        }
        return;
      }

      if (focusTimer.isOpen) return;

      // N -> Focus Quick-Add Bar
      if ((e.key === 'n' || e.key === 'N') && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        window.requestAnimationFrame(() => {
          triggerQuickNewTask();
        });
        return;
      }

      // 1 / 2 / 3 -> Switch List / Board / Calendar view
      if (!e.shiftKey && (e.key === '1' || e.key === '2' || e.key === '3')) {
        e.preventDefault();
        const viewMap = { 1: 'list', 2: 'board', 3: 'calendar' };
        if (state.activePage !== 'tasks') {
          setPage('tasks');
        }
        setView(viewMap[e.key]);
      }
    });

    bindDragAndDrop();
  }

  // =========================================
  // PWA Service Worker Registration
  // =========================================
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isSecureOrigin =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecureOrigin) return;

    const register = () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Ignore registration errors in restricted preview contexts
      });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register, { once: true });
    }
  }

  // =========================================
  // Initialization
  // =========================================
  function init() {
    loadState();
    const initialFocus = parseYMD(state.focusDate);
    calendarViewYear = initialFocus.getFullYear();
    calendarViewMonth = initialFocus.getMonth();
    renderAll();
    bindEvents();
    registerServiceWorker();
  }

  init();
})();
