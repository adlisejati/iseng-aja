(() => {
  'use strict';

  const STORAGE_KEY = 'daily_workspace_notion_v2';
  const MAX_PRIORITIES = 3;
  const SVG_NS = 'http://www.w3.org/2000/svg';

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
  const MAX_BACKUP_BYTES = 8 * 1024 * 1024;
  const MAX_BACKUP_TASKS = 5000;
  const TOAST_DURATION_MS = 5000;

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
    return {
      pageTitle: 'Daily Tasks',
      notesTitle: 'Catatan Kilat',
      focusDate: today,
      activePage: 'tasks',
      activeView: 'list',
      categoryFilter: 'all',
      coverVisible: true,
      coverPreset: 1,
      fullWidth: false,
      sidebarCollapsed: false,
      dayStatus: 'Fokus',
      theme: 'warm-dark',
      accent: 'ocean',
      sortMode: 'manual',
      dueFilter: 'all',
      profile: createDefaultProfile(),
      tasks: [
        {
          id: 'starter-1',
          text: 'Review materi Algoritma & Struktur Data untuk kuis besok',
          category: 'Kuliah',
          status: 'in-progress',
          dueDate: today,
          isPriority: true,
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
          dueDate: tomorrow,
          isPriority: false,
          createdAt: now - 3600000 * 2,
          notes: '',
          subtasks: [],
        },
        {
          id: 'starter-3',
          text: 'Rapikan meja kerja dan susun jadwal belajar minggu ini',
          category: 'Harian',
          status: 'done',
          dueDate: today,
          isPriority: false,
          createdAt: now - 3600000,
          notes: '',
          subtasks: [],
        },
      ],
      notes:
        'Catatan singkat hari ini:\n- Fokus selesaikan latihan binary tree & graph traversal sebelum malam.\n- Cek ulang penanganan timeout pada endpoint auth setelah refactor selesai.\n- Siapkan daftar pertanyaan untuk sesi asistensi besok pagi.',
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
    sidebarTasksLabel: document.getElementById('sidebar-tasks-label'),
    sidebarTasksCount: document.getElementById('sidebar-tasks-count'),
    sidebarArchiveCount: document.getElementById('sidebar-archive-count'),
    sidebarProgressText: document.getElementById('sidebar-progress-text'),
    sidebarProgressFill: document.getElementById('sidebar-progress-fill'),
    sidebarPriorityText: document.getElementById('sidebar-priority-text'),

    breadcrumbCurrent: document.getElementById('breadcrumb-current'),
    saveStatus: document.getElementById('save-status'),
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

    pageTitleTasks: document.getElementById('page-title-tasks'),
    pageTitleNotes: document.getElementById('page-title-notes'),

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

    viewTabs: document.querySelectorAll('.view-tab'),
    filterCategoryBtn: document.getElementById('filter-category-btn'),
    filterCategoryLabel: document.getElementById('filter-category-label'),
    sortTasksBtn: document.getElementById('sort-tasks-btn'),
    sortTasksLabel: document.getElementById('sort-tasks-label'),
    dueFilterChips: document.getElementById('due-filter-chips'),
    dueCountAll: document.getElementById('due-count-all'),
    dueCountToday: document.getElementById('due-count-today'),
    dueCountOverdue: document.getElementById('due-count-overdue'),
    overdueIndicator: document.getElementById('overdue-indicator'),
    overdueIndicatorText: document.getElementById('overdue-indicator-text'),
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
    openFullNotesBtn: document.getElementById('open-full-notes-btn'),
    fullNotesEditor: document.getElementById('full-notes-editor'),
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
    peekDeleteBtn: document.getElementById('peek-delete-btn'),
    peekCloseBtn: document.getElementById('peek-close-btn'),
    peekTitle: document.getElementById('peek-title'),
    peekStatusBtn: document.getElementById('peek-status-btn'),
    peekCategoryBtn: document.getElementById('peek-category-btn'),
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

      const validStatusKeys = STATUSES.map((s) => s.key);
      const tasks = Array.isArray(parsed.tasks)
        ? parsed.tasks
            .filter((item) => item && typeof item.id === 'string' && typeof item.text === 'string')
            .map((item) => ({
              id: item.id,
              text: item.text.trim(),
              category: CATEGORIES.includes(item.category) ? item.category : 'Harian',
              status: validStatusKeys.includes(item.status) ? item.status : 'todo',
              dueDate: isValidYMD(item.dueDate) ? item.dueDate : null,
              isPriority: Boolean(item.isPriority),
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

      state = {
        pageTitle: typeof parsed.pageTitle === 'string' && parsed.pageTitle.trim() ? parsed.pageTitle.trim() : 'Daily Tasks',
        notesTitle: typeof parsed.notesTitle === 'string' && parsed.notesTitle.trim() ? parsed.notesTitle.trim() : 'Catatan Kilat',
        focusDate: isValidYMD(parsed.focusDate) ? parsed.focusDate : getTodayYMD(),
        activePage: ['tasks', 'notes', 'archive', 'profile'].includes(parsed.activePage) ? parsed.activePage : 'tasks',
        activeView: ['list', 'board', 'calendar'].includes(parsed.activeView) ? parsed.activeView : 'list',
        categoryFilter: parsed.categoryFilter === 'all' || CATEGORIES.includes(parsed.categoryFilter) ? parsed.categoryFilter : 'all',
        coverVisible: typeof parsed.coverVisible === 'boolean' ? parsed.coverVisible : true,
        coverPreset: [1, 2, 3, 4, 5].includes(parsed.coverPreset) ? parsed.coverPreset : 1,
        fullWidth: Boolean(parsed.fullWidth),
        sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
        dayStatus: DAY_STATUSES.includes(parsed.dayStatus) ? parsed.dayStatus : 'Fokus',
        theme: THEMES.some((t) => t.key === parsed.theme) ? parsed.theme : 'warm-dark',
        accent: ACCENTS.some((a) => a.key === parsed.accent) ? parsed.accent : 'ocean',
        sortMode: SORT_MODES.some((s) => s.key === parsed.sortMode) ? parsed.sortMode : 'manual',
        dueFilter: DUE_FILTERS.includes(parsed.dueFilter) ? parsed.dueFilter : 'all',
        profile: normalizeProfile(parsed.profile),
        tasks,
        notes: typeof parsed.notes === 'string' ? parsed.notes : '',
        notesUpdatedAt: typeof parsed.notesUpdatedAt === 'number' ? parsed.notesUpdatedAt : Date.now(),
      };
    } catch {
      state = createStarterState();
    }
  }

  function saveStateSilent() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      // Storage may be full or unavailable
      return false;
    }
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
    meta.appendChild(createCategoryPillBtn(task));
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
  function getBaseFilteredTasks() {
    const q = searchQuery.trim().toLowerCase();
    return state.tasks.filter((task) => {
      if (state.categoryFilter !== 'all' && task.category !== state.categoryFilter) {
        return false;
      }
      if (q && !task.text.toLowerCase().includes(q) && !task.category.toLowerCase().includes(q)) {
        return false;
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

  function renderShellPreferences() {
    applyThemeAndAccent();
    dom.appShell.classList.toggle('is-sidebar-collapsed', state.sidebarCollapsed);
    dom.appShell.classList.toggle('is-full-width', state.fullWidth);
    dom.appShell.classList.toggle('is-cover-hidden', !state.coverVisible);

    dom.toggleCoverBtn.classList.toggle('is-active', state.coverVisible);
    dom.toggleCoverBtn.setAttribute('aria-pressed', String(state.coverVisible));

    dom.toggleWidthBtn.classList.toggle('is-active', state.fullWidth);
    dom.toggleWidthBtn.setAttribute('aria-pressed', String(state.fullWidth));

    dom.coverBanner.classList.remove('cover-preset-1', 'cover-preset-2', 'cover-preset-3', 'cover-preset-4', 'cover-preset-5');
    dom.coverBanner.classList.add(`cover-preset-${state.coverPreset}`);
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

    if (document.activeElement !== dom.pageTitleTasks) {
      dom.pageTitleTasks.textContent = state.pageTitle;
    }
    if (document.activeElement !== dom.pageTitleNotes) {
      dom.pageTitleNotes.textContent = state.notesTitle;
    }
    dom.sidebarTasksLabel.textContent = state.pageTitle;

    let currentTitle = state.pageTitle;
    if (state.activePage === 'notes') currentTitle = state.notesTitle;
    else if (state.activePage === 'archive') currentTitle = 'Arsip Selesai';
    else if (state.activePage === 'profile') currentTitle = 'Profil';

    dom.breadcrumbCurrent.textContent = currentTitle;
    document.title = `${currentTitle} — Daily Workspace`;

    if (state.activePage === 'notes') {
      window.requestAnimationFrame(() => autoResizeTextarea(dom.fullNotesEditor, 360));
    } else if (state.activePage === 'tasks') {
      window.requestAnimationFrame(() => autoResizeTextarea(dom.inlineNotesEditor, 120));
    }
  }

  function renderStatsAndProperties() {
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.status === 'done').length;
    const percent = total === 0 ? 0 : Math.round((done / total) * 100);
    const pCount = getPriorityCount();
    const isFull = pCount >= MAX_PRIORITIES;

    // Sidebar summary
    const isAllDone = total > 0 && percent === 100;
    dom.sidebarTasksCount.textContent = String(total);
    dom.sidebarArchiveCount.textContent = String(done);
    dom.sidebarProgressText.textContent = `${done}/${total}`;
    dom.sidebarProgressFill.style.width = `${percent}%`;
    dom.sidebarProgressFill.classList.toggle('is-complete', isAllDone);
    dom.sidebarPriorityText.textContent = `${pCount}/${MAX_PRIORITIES}`;

    // Page Properties
    const focusYMD = isValidYMD(state.focusDate) ? state.focusDate : getTodayYMD();
    dom.propDate.textContent = formatIndonesianDate(parseYMD(focusYMD));
    dom.propDate.dateTime = focusYMD;

    dom.propProgressFill.style.width = `${percent}%`;
    dom.propProgressFill.classList.toggle('is-complete', isAllDone);
    dom.propProgressTrack.setAttribute('aria-valuenow', String(percent));
    dom.propProgressLabel.textContent = `${percent}% (${done}/${total})`;

    dom.propPriorityQuota.textContent = `${pCount}/${MAX_PRIORITIES}`;
    dom.propPriorityQuota.classList.toggle('is-full', isFull);

    dom.calloutQuota.textContent = `${pCount}/${MAX_PRIORITIES}`;
    dom.calloutQuota.classList.toggle('is-full', isFull);

    // Day Status pill
    dom.dayStatusText.textContent = state.dayStatus;
    dom.dayStatusBtn.className = `pill-trigger day-status-pill day-status-pill--${state.dayStatus.toLowerCase()}`;
  }

  function renderPriorityCallout() {
    const priorityTasks = state.tasks.filter((t) => t.isPriority);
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

    const totalOverdue = state.tasks.filter(isTaskOverdue).length;
    dom.overdueIndicator.hidden = totalOverdue === 0;
    dom.overdueIndicatorText.textContent = `${totalOverdue} tugas terlambat`;

    dom.dbSearchClear.hidden = searchQuery.length === 0;

    const filtered = getFilteredTasks();
    const isPriorityFull = getPriorityCount() >= MAX_PRIORITIES;
    const disableDrag = state.sortMode !== 'manual';
    const filtersActive = hasActiveDatabaseFilters();
    const isEmpty = filtered.length === 0;
    const filterDesc = filtersActive
      ? getActiveFilterDescription()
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

  function renderNotes() {
    if (dom.inlineNotesEditor.value !== state.notes) {
      dom.inlineNotesEditor.value = state.notes;
    }
    if (dom.fullNotesEditor.value !== state.notes) {
      dom.fullNotesEditor.value = state.notes;
    }

    const words = state.notes.trim() ? state.notes.trim().split(/\s+/).length : 0;
    dom.notesWordCount.textContent = `${words} kata`;
    dom.notesUpdatedAt.textContent = formatTimeHHMM(state.notesUpdatedAt);

    autoResizeTextarea(dom.inlineNotesEditor, 120);
    autoResizeTextarea(dom.fullNotesEditor, 360);
  }

  function renderArchive() {
    const doneTasks = state.tasks.filter((t) => t.status === 'done');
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
        })
      );
    });

    dom.archiveEmpty.hidden = doneTasks.length > 0;
  }

  function renderAll() {
    renderShellPreferences();
    renderPageRouting();
    renderStatsAndProperties();
    renderPriorityCallout();
    renderDatabase();
    renderNotes();
    renderArchive();
    renderProfile();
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
  function addTask({ text, category = 'Harian', status = 'todo', dueDate = null, isPriority = false }) {
    const trimmed = text.trim();
    if (!trimmed) return null;

    const validStatus = STATUSES.some((s) => s.key === status) ? status : 'todo';
    const canPin = isPriority && validStatus !== 'done' && getPriorityCount() < MAX_PRIORITIES;
    const newTask = {
      id: generateId(),
      text: trimmed,
      category: CATEGORIES.includes(category) ? category : 'Harian',
      status: validStatus,
      dueDate: isValidYMD(dueDate) ? dueDate : null,
      isPriority: canPin,
      createdAt: Date.now(),
      notes: '',
      subtasks: [],
    };

    state.tasks.push(newTask);
    saveState();
    renderAll();
    return newTask;
  }

  function toggleTaskDone(taskId) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    task.status = nextStatus;
    if (nextStatus === 'done' && task.isPriority) {
      task.isPriority = false;
    }
    saveState();
    renderAll();
  }

  function updateTaskStatus(taskId, nextStatus) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status === nextStatus) return;

    task.status = nextStatus;
    if (nextStatus === 'done' && task.isPriority) {
      task.isPriority = false;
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
    dom.popover.classList.remove('notion-popover--datepicker');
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

  function openPopover({ type, triggerEl, taskId = null }) {
    if (activePopover && activePopover.triggerEl === triggerEl && activePopover.type === type) {
      closePopover();
      return;
    }

    activePopover = { type, triggerEl, taskId };
    dom.popover.classList.toggle('notion-popover--datepicker', type === 'datepicker');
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
    } else if (type === 'cover') {
      heading.textContent = 'Pilih cover';
      dom.popover.appendChild(heading);

      COVER_PRESETS.forEach((preset) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'popover-item';
        item.setAttribute('role', 'menuitem');

        const left = document.createElement('span');
        left.className = 'popover-item-left';
        const swatch = document.createElement('span');
        swatch.className = 'popover-swatch';
        swatch.style.backgroundColor = preset.swatch;
        const txt = document.createElement('span');
        txt.textContent = preset.label;
        left.appendChild(swatch);
        left.appendChild(txt);
        item.appendChild(left);

        if (state.coverPreset === preset.id) {
          const checkWrap = document.createElement('span');
          checkWrap.className = 'popover-check';
          checkWrap.appendChild(iconCheck(14));
          item.appendChild(checkWrap);
        }

        item.addEventListener('click', () => {
          state.coverPreset = preset.id;
          saveState();
          renderShellPreferences();
          closePopover();
        });
        dom.popover.appendChild(item);
      });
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
    closePeekDrawer();
    const targetTask = state.tasks.find((t) => t.id === taskId);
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
      list.push({
        group: 'Tugas',
        title: task.text,
        meta: `${task.category} · ${getStatusLabel(task.status)}`,
        icon: 'task',
        run: () => jumpToTask(task.id),
      });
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
      } else if (item.icon === 'plus') {
        left.appendChild(iconPlus(14));
      } else if (item.icon === 'layout') {
        left.appendChild(iconLayout(14));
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
    } else if (action === 'open-peek') {
      closePopover();
      openPeekDrawer(taskId);
    } else if (action === 'edit-text') {
      closePopover();
      startInlineTaskEdit(taskId, actionEl);
    } else if (action === 'open-category-popover') {
      event.stopPropagation();
      openPopover({ type: 'category', triggerEl: actionEl, taskId });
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
    if (state.activeView === 'board') {
      const todoSlot = dom.viewBoard.querySelector('.kanban-add-slot[data-status="todo"]');
      openInlineCreator(todoSlot, {
        placeholder: 'Ketik tugas baru di To Do...',
        ghostLabel: 'New',
        extraClass: 'kanban-ghost-btn',
        addStatus: 'todo',
        status: 'todo',
        isPriority: false,
      });
    } else if (state.activeView === 'calendar') {
      const targetYMD = isValidYMD(state.focusDate) ? state.focusDate : getTodayYMD();
      const targetDate = parseYMD(targetYMD);
      if (calendarViewYear !== targetDate.getFullYear() || calendarViewMonth !== targetDate.getMonth()) {
        calendarViewYear = targetDate.getFullYear();
        calendarViewMonth = targetDate.getMonth();
        renderCalendarView();
      }
      const cell = dom.calGrid.querySelector(`.cal-cell[data-date="${targetYMD}"]`);
      if (cell) {
        cell.scrollIntoView({ block: 'center', behavior: 'smooth' });
        openCalendarInlineCreator(cell, targetYMD);
      }
    } else {
      openInlineCreator(dom.listGhostSlot, {
        placeholder: 'Ketik nama tugas baru...',
        ghostLabel: 'New task',
        btnId: 'list-ghost-btn',
        extraClass: 'ghost-row-btn--list',
        status: 'todo',
        isPriority: false,
      });
    }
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
      const cleaned = el.textContent.trim() || fallback;
      el.textContent = cleaned;
      if (state[stateKey] !== cleaned) {
        state[stateKey] = cleaned;
        saveState();
        renderPageRouting();
      }
    });
  }

  function handleNotesInput(sourceEl) {
    state.notes = sourceEl.value;
    state.notesUpdatedAt = Date.now();

    // Sync the paired editor immediately
    if (sourceEl === dom.inlineNotesEditor) {
      dom.fullNotesEditor.value = state.notes;
    } else {
      dom.inlineNotesEditor.value = state.notes;
    }

    autoResizeTextarea(dom.inlineNotesEditor, 120);
    autoResizeTextarea(dom.fullNotesEditor, 360);

    const words = state.notes.trim() ? state.notes.trim().split(/\s+/).length : 0;
    dom.notesWordCount.textContent = `${words} kata`;
    dom.notesUpdatedAt.textContent = formatTimeHHMM(state.notesUpdatedAt);

    dom.saveStatus.textContent = 'Menyimpan...';
    dom.saveStatus.classList.add('is-saving');

    window.clearTimeout(notesSaveTimer);
    notesSaveTimer = window.setTimeout(() => {
      saveStateSilent();
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }, 300);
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
  // Backup: Export & Import (JSON)
  // =========================================
  function exportBackup() {
    const payload = {
      format: 'daily-workspace-backup',
      version: 2,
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
        (t.subtasks !== undefined && !Array.isArray(t.subtasks))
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
      showToast('File backup terlalu besar (maksimal 8 MB).', 'error');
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

    // Sidebar page navigation (workspace nav, profile brand block, bottom Profil item)
    dom.sidebar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-page]');
      if (!btn) return;
      setPage(btn.dataset.page);
    });

    // Search button in sidebar
    dom.openSearchBtn.addEventListener('click', () => {
      closeMobileSidebar();
      openCommandPalette();
    });

    // Topbar theme switcher & toggles
    dom.themeSwitcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'theme', triggerEl: dom.themeSwitcherBtn });
    });

    dom.toggleCoverBtn.addEventListener('click', () => {
      state.coverVisible = !state.coverVisible;
      saveState();
      renderShellPreferences();
    });

    dom.toggleWidthBtn.addEventListener('click', () => {
      state.fullWidth = !state.fullWidth;
      saveState();
      renderShellPreferences();
    });

    // Cover preset popover
    dom.changeCoverBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'cover', triggerEl: dom.changeCoverBtn });
    });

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

    // Notes editors (synced)
    dom.inlineNotesEditor.addEventListener('input', () => handleNotesInput(dom.inlineNotesEditor));
    dom.fullNotesEditor.addEventListener('input', () => handleNotesInput(dom.fullNotesEditor));
    dom.openFullNotesBtn.addEventListener('click', () => setPage('notes'));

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

    // Global Keyboard Shortcuts (Ctrl+K, N, Esc)
    document.addEventListener('keydown', (e) => {
      // Ctrl+K / Cmd+K -> Quick Find / Command Palette
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dom.cmdOverlay.hidden) {
          openCommandPalette();
        } else {
          closeCommandPalette(true);
        }
        return;
      }

      // Esc -> strict top-to-bottom layer dismissal
      if (e.key === 'Escape') {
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
        if (activePeekTaskId) {
          e.preventDefault();
          closePeekDrawer();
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
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)) {
          active.blur();
        }
        return;
      }

      // N -> open inline new task (only when not typing & no modal open)
      const activeEl = document.activeElement;
      const isTyping =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable);

      if (
        (e.key === 'n' || e.key === 'N') &&
        !isTyping &&
        dom.cmdOverlay.hidden &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        e.stopPropagation();
        window.requestAnimationFrame(() => {
          triggerQuickNewTask();
        });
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
