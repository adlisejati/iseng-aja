import {
  MAX_PRIORITIES,
  DEFAULT_FOLDER_ID,
  FOLDER_ICONS,
  FOLDER_COLORS,
  COVER_POSITIONS,
  BG_OVERLAY_MIN,
  BG_OVERLAY_MAX,
  CATEGORIES,
  STATUSES,
  DAY_STATUSES,
  COVER_PRESETS,
  THEMES,
  ACCENTS,
  SORT_MODES,
  MONTHS_FULL_ID,
  WEEKDAYS_SHORT_ID,
  PROFILE_ROLES,
  PROFILE_LINK_KEYS,
  TOAST_DURATION_MS,
} from './constants.js';
import {
  formatIndonesianDate,
  formatTimeHHMM,
  getStatusLabel,
  autoResizeTextarea,
  isValidYMD,
  parseYMD,
  addDaysYMD,
  getTodayYMD,
  isTaskOverdue,
  formatShortDueDate,
  getMonthGridCells,
  resolveQuickDueDate,
  createCategoryPillContent,
  clampPopoverPosition,
  iconCheck,
  iconPlus,
  iconGrip,
  iconPin,
  iconTrash,
  iconRotateCcw,
  iconFile,
  iconLayout,
  iconCalendar,
  iconChevronLeft,
  iconChevronRight,
  iconCheckCircle,
  iconAlertCircle,
  iconPanelRight,
  iconCheckSquare,
  iconPlay,
  iconTarget,
  iconHelpCircle,
  iconLayers,
  iconMoreHorizontal,
  iconEdit,
  iconUpload,
  iconTasksDoc,
  iconNotesDoc,
  createFolderIcon,
  createFolderDot,
} from './utils.js';
import {
  dom,
  state,
  ui,
  saveState,
  saveStateSilent,
  getPriorityCount,
  getTodayFocusStats,
  setTheme,
  setAccent,
  setCoverPreset,
  setCoverPosition,
  resetCoverImage,
  setBgOverlayOpacity,
  resetBgImage,
  addTask,
  toggleTaskDone,
  updateTaskStatus,
  updateTaskCategory,
  updateTaskDueDate,
  updateFocusDate,
  toggleTaskPin,
  deleteTask,
  addSubtask,
  setPage,
  setView,
  clampBgOverlayOpacity,
} from './state.js';
import {
  getFolderById,
  getActiveFolder,
  getTaskFolder,
  getScopedTasks,
  getBaseFilteredTasks,
  getFilteredTasks,
  hasActiveDatabaseFilters,
  getActiveFilterDescription,
  getFolderNoteEntry,
  getActiveInlineNotesFolderId,
  setActiveFolder,
  createFolder,
  updateFolder,
  deleteFolder,
  updateTaskFolder,
} from './folders.js';
import {
  focusTimer,
  renderFocusMiniPill,
  renderFocusMode,
  openFocusMode,
  closeFocusMode,
} from './focus.js';

// =========================================
// Toast Notifications
// =========================================
export function clearAllToasts() {
  if (dom.toastRegion) dom.toastRegion.replaceChildren();
}

export function showToast(message, optionsOrType = 'success') {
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
// Task & Folder DOM Builders (XSS-safe textContent)
// =========================================
export function createTaskFolderTag(task) {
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

export function createCheckboxBtn(task) {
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

export function createEditableTitle(task) {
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

export function createStatusPillBtn(task) {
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

export function createCategoryPillBtn(task) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `category-pill category-pill--${task.category.toLowerCase()}`;
  btn.dataset.action = 'open-category-popover';
  btn.title = 'Ubah kategori';
  btn.appendChild(createCategoryPillContent(task.category));
  return btn;
}

export function createSubtaskBadge(task) {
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

export function createDueDateBtn(task) {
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

export function createActionButtons(task, isPriorityFull, options = {}) {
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

export function createPriorityRow(task, isPriorityFull) {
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

export function createListRow(task, isPriorityFull, options = {}) {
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

export function createKanbanCard(task, isPriorityFull) {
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

export function createCalendarTaskCard(task) {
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
// Shell, Theme, Cover/Background & Routing
// =========================================
export function applyThemeAndAccent() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.accent = state.accent;
  const foundTheme = THEMES.find((t) => t.key === state.theme);
  dom.themeSwitcherLabel.textContent = foundTheme ? foundTheme.label : 'Warm Dark';
  const metaTheme = document.getElementById('meta-theme-color');
  if (metaTheme && foundTheme) {
    metaTheme.setAttribute('content', foundTheme.bg);
  }
}

export function applyCoverAndBackgroundPreferences() {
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

export function renderShellPreferences() {
  applyThemeAndAccent();
  dom.appShell.classList.toggle('is-sidebar-collapsed', state.sidebarCollapsed);
  dom.appShell.classList.toggle('is-full-width', state.fullWidth);
  dom.appShell.classList.toggle('is-cover-hidden', !state.coverVisible);

  dom.toggleCoverBtn.classList.toggle('is-active', state.coverVisible || Boolean(state.bgCustomImage));

  dom.toggleWidthBtn.classList.toggle('is-active', state.fullWidth);
  dom.toggleWidthBtn.setAttribute('aria-pressed', String(state.fullWidth));

  applyCoverAndBackgroundPreferences();
}

export function getCurrentPageTitle() {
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

export function updateDocumentTitle() {
  const pageTitle = getCurrentPageTitle();
  if (focusTimer.status === 'running') {
    document.title = `${String(Math.floor(focusTimer.remainingSeconds / 60)).padStart(2, '0')}:${String(focusTimer.remainingSeconds % 60).padStart(2, '0')} • ${focusTimer.sessionLabel} — Daily Workspace`;
  } else if (focusTimer.status === 'paused') {
    document.title = `${String(Math.floor(focusTimer.remainingSeconds / 60)).padStart(2, '0')}:${String(focusTimer.remainingSeconds % 60).padStart(2, '0')} (Jeda) • ${focusTimer.sessionLabel} — Daily Workspace`;
  } else {
    document.title = `${pageTitle} — Daily Workspace`;
  }
}

export function renderActiveFolderBanner(barEl, activeFolder) {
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

export function renderPageRouting() {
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

export function renderStatsAndProperties() {
  const globalTotal = state.tasks.length;
  const globalDone = state.tasks.filter((t) => t.status === 'done').length;
  const globalPercent = globalTotal === 0 ? 0 : Math.round((globalDone / globalTotal) * 100);
  const pCount = getPriorityCount();
  const isFull = pCount >= MAX_PRIORITIES;

  const isAllGlobalDone = globalTotal > 0 && globalPercent === 100;
  const unarchivedCount = state.tasks.filter((t) => !t.archived).length;
  dom.sidebarTasksCount.textContent = String(unarchivedCount);
  dom.sidebarArchiveCount.textContent = String(globalDone);
  dom.sidebarProgressText.textContent = `${globalDone}/${globalTotal}`;
  dom.sidebarProgressFill.style.width = `${globalPercent}%`;
  dom.sidebarProgressFill.classList.toggle('is-complete', isAllGlobalDone);
  dom.sidebarPriorityText.textContent = `${pCount}/${MAX_PRIORITIES}`;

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

  dom.dayStatusText.textContent = state.dayStatus;
  dom.dayStatusBtn.className = `pill-trigger day-status-pill day-status-pill--${state.dayStatus.toLowerCase()}`;
}

export function renderDashboardStats() {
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

export function renderPriorityCallout() {
  const priorityTasks = getScopedTasks().filter((t) => t.isPriority);
  const isFull = getPriorityCount() >= MAX_PRIORITIES;

  dom.priorityList.replaceChildren();
  priorityTasks.forEach((task) => {
    dom.priorityList.appendChild(createPriorityRow(task, isFull));
  });

  dom.priorityAddSlot.hidden = isFull;
  dom.priorityFullNote.hidden = !isFull;

  if (!isFull && !dom.priorityAddSlot.querySelector('.inline-create-input')) {
    resetGhostSlot(dom.priorityAddSlot, 'Tambah prioritas', 'priority-ghost-btn');
  }
}

// =========================================
// Database Views (List, Board, Calendar)
// =========================================
export function renderDatabase() {
  dom.viewTabs.forEach((tab) => {
    const active = tab.dataset.view === state.activeView;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });

  dom.viewList.hidden = state.activeView !== 'list';
  dom.viewBoard.hidden = state.activeView !== 'board';
  dom.viewCalendar.hidden = state.activeView !== 'calendar';

  if (state.categoryFilter === 'all') {
    dom.filterCategoryLabel.textContent = 'Filter';
    dom.filterCategoryBtn.classList.remove('is-filtered');
  } else {
    dom.filterCategoryLabel.textContent = state.categoryFilter;
    dom.filterCategoryBtn.classList.add('is-filtered');
  }

  const activeSort = SORT_MODES.find((s) => s.key === state.sortMode);
  if (state.sortMode === 'manual') {
    dom.sortTasksLabel.textContent = 'Urutkan';
    dom.sortTasksBtn.classList.remove('is-sorted');
  } else {
    dom.sortTasksLabel.textContent = activeSort ? activeSort.label : 'Urutkan';
    dom.sortTasksBtn.classList.add('is-sorted');
  }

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

  dom.dbSearchClear.hidden = ui.searchQuery.length === 0;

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

  dom.calendarEmptyState.hidden = !(isEmpty && filtersActive);
  if (isEmpty && filtersActive) {
    dom.calendarEmptyText.textContent = filterDesc;
  }
  renderCalendarView(filtered);
}

export function renderCalendarView(filteredTasks) {
  const tasksList = Array.isArray(filteredTasks) ? filteredTasks : getFilteredTasks();
  const todayYMD = getTodayYMD();

  dom.calMonthLabel.textContent = `${MONTHS_FULL_ID[ui.calendarViewMonth]} ${ui.calendarViewYear}`;

  const tasksByDate = new Map();
  tasksList.forEach((task) => {
    if (!task.dueDate) return;
    if (!tasksByDate.has(task.dueDate)) {
      tasksByDate.set(task.dueDate, []);
    }
    tasksByDate.get(task.dueDate).push(task);
  });

  const cells = getMonthGridCells(ui.calendarViewYear, ui.calendarViewMonth);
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

export function openCalendarInlineCreator(cellEl, ymd) {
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

// =========================================
// Notes, Archive & Sidebar Folders
// =========================================
export function renderNotes() {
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

export function renderArchive() {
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

export function buildFolderInlineForm({ initialName, initialIcon, initialColor, submitLabel, onSubmit, onCancel }) {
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

export function renderSidebarFolders() {
  if (!dom.sidebarFoldersList || !dom.sidebarFolderAddSlot) return;

  dom.sidebarFoldersList.replaceChildren();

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

  state.folders.forEach((folder) => {
    const li = document.createElement('li');

    if (ui.folderUiState.editingId === folder.id) {
      const form = buildFolderInlineForm({
        initialName: folder.name,
        initialIcon: folder.icon,
        initialColor: folder.color,
        submitLabel: 'Simpan',
        onSubmit: (payload) => updateFolder(folder.id, payload),
        onCancel: () => {
          ui.folderUiState.editingId = null;
          renderSidebarFolders();
        },
      });
      li.appendChild(form);
      dom.sidebarFoldersList.appendChild(li);
      return;
    }

    if (ui.folderUiState.deletingId === folder.id) {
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
        ui.folderUiState.deletingId = null;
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

  if (ui.folderUiState.creating) {
    const form = buildFolderInlineForm({
      initialName: '',
      initialIcon: 'folder',
      initialColor: 'ocean',
      submitLabel: 'Buat',
      onSubmit: (payload) => createFolder(payload),
      onCancel: () => {
        ui.folderUiState.creating = false;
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

// =========================================
// Profile & Appearance Rendering
// =========================================
export function applyAvatarTo(imgEl, initialEl, profile) {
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

export function buildCoverControlsDOM(container, { compact = false, onClosePopover = null } = {}) {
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

export function buildBgControlsDOM(container) {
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

export function renderProfileAppearance() {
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

export function renderProfile() {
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

// =========================================
// Inline Creation, Inline Edit & Quick-Add Bar
// =========================================
export function resetGhostSlot(slotEl, label, btnId, extraClass = '', addStatus = '') {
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

export function openInlineCreator(slotEl, config) {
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

  input.addEventListener('blur', () => commit(false));

  window.requestAnimationFrame(() => {
    input.focus();
    slotEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

export function startInlineTaskEdit(taskId, textSpan) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  const wrap = textSpan.parentElement;
  if (!wrap) return;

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

export function renderQuickAddChips() {
  if (!dom.quickAddChips) return;

  dom.quickAddChips.querySelectorAll('[data-quick-due]').forEach((btn) => {
    const preset = btn.dataset.quickDue;
    const active = ui.quickAddDraft.duePreset === preset;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
    const resolved = resolveQuickDueDate(preset);
    if (resolved) {
      btn.title = `Tenggat: ${formatIndonesianDate(parseYMD(resolved))}`;
    }
  });

  if (dom.quickPriorityChip) {
    dom.quickPriorityChip.classList.toggle('is-active', ui.quickAddDraft.isPriority);
    dom.quickPriorityChip.setAttribute('aria-pressed', String(ui.quickAddDraft.isPriority));
  }

  dom.quickAddChips.querySelectorAll('[data-quick-category]').forEach((btn) => {
    const active = ui.quickAddDraft.category === btn.dataset.quickCategory;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (dom.quickFolderChip && dom.quickFolderDot && dom.quickFolderLabel) {
    const activeFolderId =
      ui.quickAddDraft.folderTouched
        ? ui.quickAddDraft.folderId
        : state.activeFolderId !== 'all'
          ? state.activeFolderId
          : ui.quickAddDraft.folderId;
    const folder = getFolderById(activeFolderId);
    ui.quickAddDraft.folderId = folder.id;
    dom.quickFolderDot.className = `folder-color-dot folder-dot--${folder.color}`;
    dom.quickFolderLabel.textContent = folder.name;
  }
}

export function expandQuickAddBar() {
  if (!dom.quickAddBar) return;
  if (!ui.quickAddDraft.categoryTouched) {
    ui.quickAddDraft.category = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
  }
  if (!ui.quickAddDraft.folderTouched) {
    ui.quickAddDraft.folderId = state.activeFolderId !== 'all' ? state.activeFolderId : DEFAULT_FOLDER_ID;
  }
  dom.quickAddBar.classList.add('is-expanded');
  dom.quickAddChips.hidden = false;
  dom.quickAddSubmitBtn.hidden = false;
  renderQuickAddChips();
}

export function collapseQuickAddBar() {
  if (!dom.quickAddBar) return;
  dom.quickAddBar.classList.remove('is-expanded');
  dom.quickAddChips.hidden = true;
  dom.quickAddSubmitBtn.hidden = true;
}

export function focusQuickAdd() {
  if (!dom.quickAddInput) return;
  expandQuickAddBar();
  window.requestAnimationFrame(() => {
    dom.quickAddInput.focus();
    dom.quickAddBar.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

export function submitQuickAddBar() {
  if (!dom.quickAddInput) return;
  const text = dom.quickAddInput.value.trim();
  if (!text) {
    dom.quickAddInput.focus();
    return;
  }

  const dueDate = resolveQuickDueDate(ui.quickAddDraft.duePreset);
  const created = addTask({
    text,
    category: ui.quickAddDraft.category,
    status: 'todo',
    folderId: ui.quickAddDraft.folderId,
    dueDate,
    isPriority: ui.quickAddDraft.isPriority,
  });

  if (created) {
    dom.quickAddInput.value = '';
    ui.quickAddDraft.duePreset = null;
    ui.quickAddDraft.isPriority = false;
    ui.quickAddDraft.categoryTouched = false;
    ui.quickAddDraft.category = state.categoryFilter !== 'all' ? state.categoryFilter : 'Harian';
    ui.quickAddDraft.folderTouched = false;
    ui.quickAddDraft.folderId = state.activeFolderId !== 'all' ? state.activeFolderId : DEFAULT_FOLDER_ID;
    renderQuickAddChips();
  }
  dom.quickAddInput.focus();
}

export function triggerQuickNewTask() {
  if (state.activePage !== 'tasks') {
    setPage('tasks');
  }
  focusQuickAdd();
}

// =========================================
// Side Peek Drawer (Detail Tugas & Sub-tasks)
// =========================================
export function flushPeekNotes() {
  if (!ui.peekNotesTimer) return;
  window.clearTimeout(ui.peekNotesTimer);
  ui.peekNotesTimer = null;
  const task = ui.activePeekTaskId ? state.tasks.find((t) => t.id === ui.activePeekTaskId) : null;
  if (task && dom.peekNotesEditor.value !== task.notes) {
    task.notes = dom.peekNotesEditor.value;
    saveStateSilent();
    dom.saveStatus.textContent = 'Tersimpan';
    dom.saveStatus.classList.remove('is-saving');
  }
}

export function openPeekDrawer(taskId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  flushPeekNotes();
  window.clearTimeout(ui.peekCloseTimer);
  ui.activePeekTaskId = taskId;

  dom.peekBackdrop.hidden = false;
  dom.peekDrawer.hidden = false;
  renderPeekDrawer();

  window.requestAnimationFrame(() => {
    dom.peekBackdrop.classList.add('is-open');
    dom.peekDrawer.classList.add('is-open');
    autoResizeTextarea(dom.peekNotesEditor, 96);
  });
}

export function closePeekDrawer() {
  if (!ui.activePeekTaskId && dom.peekDrawer.hidden) return;
  flushPeekNotes();
  closePopover();
  ui.activePeekTaskId = null;

  dom.peekBackdrop.classList.remove('is-open');
  dom.peekDrawer.classList.remove('is-open');
  window.clearTimeout(ui.peekCloseTimer);
  ui.peekCloseTimer = window.setTimeout(() => {
    if (!ui.activePeekTaskId) {
      dom.peekBackdrop.hidden = true;
      dom.peekDrawer.hidden = true;
    }
  }, 200);
}

export function createSubtaskRow(subtask) {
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

export function renderPeekDrawer() {
  if (!ui.activePeekTaskId) return;
  const task = state.tasks.find((t) => t.id === ui.activePeekTaskId);
  if (!task) {
    closePeekDrawer();
    return;
  }

  if (document.activeElement !== dom.peekTitle) {
    dom.peekTitle.textContent = task.text;
  }

  dom.peekStatusBtn.className = `status-pill status-pill--${task.status}`;
  const stDot = document.createElement('span');
  stDot.className = 'status-dot';
  const stTxt = document.createElement('span');
  stTxt.textContent = getStatusLabel(task.status);
  dom.peekStatusBtn.replaceChildren(stDot, stTxt);

  dom.peekCategoryBtn.className = `category-pill category-pill--${task.category.toLowerCase()}`;
  dom.peekCategoryBtn.replaceChildren(createCategoryPillContent(task.category));

  if (dom.peekFolderBtn) {
    const taskFolder = getTaskFolder(task);
    dom.peekFolderBtn.replaceChildren();
    dom.peekFolderBtn.appendChild(createFolderDot(taskFolder.color));
    const fTxt = document.createElement('span');
    fTxt.textContent = taskFolder.name;
    dom.peekFolderBtn.appendChild(fTxt);
  }

  const hasDate = Boolean(task.dueDate);
  const overdue = isTaskOverdue(task);
  dom.peekDateBtn.className = `due-date-btn mono${overdue ? ' is-overdue' : ''}`;
  const dtTxt = document.createElement('span');
  dtTxt.textContent = hasDate ? formatIndonesianDate(parseYMD(task.dueDate)) : 'Atur tanggal';
  dom.peekDateBtn.replaceChildren(iconCalendar(12), dtTxt);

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

  const notesVal = typeof task.notes === 'string' ? task.notes : '';
  if (document.activeElement !== dom.peekNotesEditor && dom.peekNotesEditor.value !== notesVal) {
    dom.peekNotesEditor.value = notesVal;
  }
  window.requestAnimationFrame(() => autoResizeTextarea(dom.peekNotesEditor, 96));
}

export function openSubtaskInlineCreator() {
  if (!ui.activePeekTaskId) return;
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
    if (text && ui.activePeekTaskId) {
      addSubtask(ui.activePeekTaskId, text);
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
export function closePopover(restoreFocus = false) {
  const trigger = ui.activePopover ? ui.activePopover.triggerEl : null;
  dom.popover.hidden = true;
  dom.popover.classList.remove('notion-popover--datepicker', 'notion-popover--media');
  dom.popover.style.maxHeight = '';
  dom.popover.style.overflowY = '';
  dom.popover.style.visibility = '';
  dom.popover.replaceChildren();
  ui.activePopover = null;
  if (restoreFocus && trigger && trigger.isConnected) {
    trigger.focus();
  }
}

export function positionPopover(triggerEl) {
  if (!triggerEl || !triggerEl.isConnected) {
    closePopover();
    return;
  }
  clampPopoverPosition(dom.popover, triggerEl);
}

export function refreshOpenMediaPopover() {
  if (ui.activePopover && ui.activePopover.type === 'cover-bg' && ui.activePopover.triggerEl) {
    const trigger = ui.activePopover.triggerEl;
    ui.activePopover = null;
    openPopover({ type: 'cover-bg', triggerEl: trigger });
  }
}

export function openPopover({ type, triggerEl, taskId = null, folderId = null }) {
  if (ui.activePopover && ui.activePopover.triggerEl === triggerEl && ui.activePopover.type === type) {
    closePopover();
    return;
  }

  ui.activePopover = { type, triggerEl, taskId, folderId };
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
      ui.folderUiState.creating = false;
      ui.folderUiState.deletingId = null;
      ui.folderUiState.editingId = folder.id;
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
        ui.folderUiState.creating = false;
        ui.folderUiState.editingId = null;
        ui.folderUiState.deletingId = folder.id;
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
          ? getFolderById(ui.quickAddDraft.folderId).id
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
          ui.quickAddDraft.folderId = folder.id;
          ui.quickAddDraft.folderTouched = true;
          renderQuickAddChips();
        } else if (type === 'inline-notes-folder') {
          ui.inlineNotesFolderId = folder.id;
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

      const weekdaysRow = document.createElement('div');
      weekdaysRow.className = 'dp-weekdays';
      WEEKDAYS_SHORT_ID.forEach((dayName) => {
        const wd = document.createElement('div');
        wd.className = 'dp-weekday';
        wd.textContent = dayName;
        weekdaysRow.appendChild(wd);
      });
      dom.popover.appendChild(weekdaysRow);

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
// Quick Find / Command Palette & Shortcuts Modal
// =========================================
export function openCommandPalette() {
  closePopover();
  ui.cmdPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  dom.cmdOverlay.hidden = false;
  dom.cmdInput.value = '';
  ui.cmdSelectedIndex = 0;
  renderCommandResults('');
  window.requestAnimationFrame(() => dom.cmdInput.focus());
}

export function closeCommandPalette(restoreFocus = false) {
  dom.cmdOverlay.hidden = true;
  ui.cmdItems = [];
  if (restoreFocus && ui.cmdPreviousFocus && ui.cmdPreviousFocus.isConnected) {
    ui.cmdPreviousFocus.focus();
  }
  ui.cmdPreviousFocus = null;
}

export function jumpToTask(taskId) {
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
  ui.searchQuery = '';
  dom.dbSearchInput.value = '';
  if (state.activeView === 'calendar') {
    if (targetTask && isValidYMD(targetTask.dueDate)) {
      const dt = parseYMD(targetTask.dueDate);
      ui.calendarViewYear = dt.getFullYear();
      ui.calendarViewMonth = dt.getMonth();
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

export function buildCommandItems(query) {
  const trimmed = query.trim();
  const q = trimmed.toLowerCase();
  const list = [];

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
        setActiveFolder('all', flushPeekNotes);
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
        setActiveFolder(folder.id, flushPeekNotes);
      },
    })),
  ];

  folderItems.forEach((fItem) => {
    if (!q || fItem.title.toLowerCase().includes(q) || fItem.keywords.includes(q)) {
      list.push(fItem);
    }
  });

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

export function renderCommandResults(query) {
  ui.cmdItems = buildCommandItems(query);
  if (ui.cmdSelectedIndex >= ui.cmdItems.length) {
    ui.cmdSelectedIndex = Math.max(0, ui.cmdItems.length - 1);
  }

  dom.cmdResults.replaceChildren();

  if (ui.cmdItems.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'cmd-empty';
    empty.textContent = 'Tidak ditemukan hasil yang cocok.';
    dom.cmdResults.appendChild(empty);
    return;
  }

  let lastGroup = '';
  ui.cmdItems.forEach((item, index) => {
    if (item.group !== lastGroup) {
      lastGroup = item.group;
      const gLabel = document.createElement('div');
      gLabel.className = 'cmd-group-label';
      gLabel.textContent = item.group;
      dom.cmdResults.appendChild(gLabel);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cmd-item${index === ui.cmdSelectedIndex ? ' is-selected' : ''}`;
    btn.dataset.cmdIndex = String(index);
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(index === ui.cmdSelectedIndex));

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

export function updateCommandSelection() {
  const buttons = dom.cmdResults.querySelectorAll('.cmd-item');
  buttons.forEach((btn) => {
    const idx = Number(btn.dataset.cmdIndex);
    const selected = idx === ui.cmdSelectedIndex;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-selected', String(selected));
    if (selected) {
      btn.scrollIntoView({ block: 'nearest' });
    }
  });
}

export function executeCommandItem(index) {
  const item = ui.cmdItems[index];
  if (!item) return;
  closeCommandPalette();
  item.run();
}

export function openShortcutsModal() {
  closePopover();
  closeCommandPalette();
  ui.shortcutsPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  dom.shortcutsOverlay.hidden = false;
  window.requestAnimationFrame(() => dom.shortcutsCloseBtn.focus());
}

export function closeShortcutsModal(restoreFocus = false) {
  if (!dom.shortcutsOverlay || dom.shortcutsOverlay.hidden) return;
  dom.shortcutsOverlay.hidden = true;
  if (restoreFocus && ui.shortcutsPreviousFocus && ui.shortcutsPreviousFocus.isConnected) {
    ui.shortcutsPreviousFocus.focus();
  }
  ui.shortcutsPreviousFocus = null;
}

export function closeMobileSidebar() {
  dom.appShell.classList.remove('is-mobile-sidebar-open');
  dom.sidebarBackdrop.hidden = true;
}

export function renderAll() {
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
  if (ui.activePeekTaskId) {
    renderPeekDrawer();
  }
}
