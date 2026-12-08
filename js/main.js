import {
  DUE_FILTERS,
  KEYBOARD_SHORTCUTS,
  MAX_PRIORITIES,
} from './constants.js?v=8';
import {
  autoResizeTextarea,
  getStatusLabel,
  isEditableTarget,
  isMobileViewport,
  parseYMD,
  sanitizeLinkURL,
} from './utils.js?v=8';
import {
  dom,
  initDom,
  state,
  ui,
  registerHooks,
  loadState,
  saveState,
  saveStateSilent,
  getPriorityCount,
  handleAvatarSelected,
  handleCoverImageSelected,
  handleBgImageSelected,
  exportBackup,
  cancelPendingBackupImport,
  applyPendingBackupImport,
  stageBackupImportFile,
  toggleTaskDone,
  updateTaskStatus,
  updateTaskDueDate,
  toggleTaskPin,
  deleteTask,
  clearCompletedArchive,
  archiveAllCompletedTasks,
  duplicateTask,
  reorderTasks,
  toggleSubtaskDone,
  deleteSubtask,
  setPage,
  setView,
  setSidebarAccentTint,
} from './state.js?v=8';
import {
  flushPendingNotesSave,
  getActiveInlineNotesFolderId,
  ensurePrimaryNoteForFolder,
  getPrimaryNoteForFolder,
  createQuickNote,
  commitQuickNoteChange,
  handleInlineNotesInput,
  toggleQuickNotePin,
  deleteQuickNote,
  addNoteChecklistItem,
  toggleNoteChecklistItem,
  deleteNoteChecklistItem,
  convertNoteToTask,
  resetDatabaseFilters,
  setActiveFolder,
} from './folders.js?v=8';
import {
  focusTimer,
  unlockFocusAudio,
  toggleFocusNotification,
  startFocusTimer,
  pauseFocusTimer,
  resetFocusTimer,
  applyFocusPreset,
  applyCustomFocusMinutes,
  clearFocusTaskIfDeleted,
  syncFocusTaskAfterImport,
  renderFocusTimerUI,
  renderFocusMode,
  renderFocusMiniPill,
  openFocusMode,
  closeFocusMode,
} from './focus.js?v=8';
import {
  bindScheduleEvents,
  startScheduleLiveTicker,
  renderSchedulePage,
  renderTodayScheduleWidget,
  openSchedulePeekDrawer,
  openScheduleFormDrawer,
  closeSchedulePeekDrawer,
} from './schedule.js?v=8';
import {
  clearAllToasts,
  showToast,
  applyCoverAndBackgroundPreferences,
  renderShellPreferences,
  updateDocumentTitle,
  renderPageRouting,
  renderStatsAndProperties,
  renderDashboardStats,
  renderDatabase,
  renderCalendarView,
  openCalendarInlineCreator,
  renderSidebarFolders,
  renderNotes,
  renderProfile,
  renderProfileCategories,
  renderProfileAppearance,
  syncAccentControlsUI,
  openNoteChecklistInlineCreator,
  openInlineCreator,
  startInlineTaskEdit,
  renderQuickAddChips,
  expandQuickAddBar,
  collapseQuickAddBar,
  submitQuickAddBar,
  triggerQuickNewTask,
  flushPeekNotes,
  openPeekDrawer,
  closePeekDrawer,
  openSubtaskInlineCreator,
  closePopover,
  positionPopover,
  openPopover,
  refreshOpenMediaPopover,
  openCommandPalette,
  closeCommandPalette,
  renderCommandResults,
  updateCommandSelection,
  executeCommandItem,
  openShortcutsModal,
  closeShortcutsModal,
  closeMobileSidebar,
  renderAll,
} from './render.js?v=8';

// =========================================
// Delegated Task Interactions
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
  } else if (action === 'open-recurrence-popover') {
    event.stopPropagation();
    openPopover({ type: 'task-recurrence', triggerEl: actionEl, taskId });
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
      const keepForPopover =
        ui.activePopover &&
        (ui.activePopover.type === 'quick-folder' || ui.activePopover.type === 'quick-recurrence');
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
      ui.quickAddDraft.duePreset = null;
      ui.quickAddDraft.isPriority = false;
      ui.quickAddDraft.recurrence = 'none';
      ui.quickAddDraft.categoryTouched = false;
      ui.quickAddDraft.folderTouched = false;
      collapseQuickAddBar();
      dom.quickAddInput.blur();
    }
  });

  dom.quickAddSubmitBtn.addEventListener('mousedown', (e) => e.preventDefault());
  dom.quickAddSubmitBtn.addEventListener('click', submitQuickAddBar);

  dom.quickAddChips.addEventListener('click', (e) => {
    const recBtn = e.target.closest('[data-quick-recurrence-trigger]');
    if (recBtn) {
      e.stopPropagation();
      openPopover({ type: 'quick-recurrence', triggerEl: recBtn });
      return;
    }

    const folderBtn = e.target.closest('[data-quick-folder-trigger]');
    if (folderBtn) {
      e.stopPropagation();
      openPopover({ type: 'quick-folder', triggerEl: folderBtn });
      return;
    }

    const dueBtn = e.target.closest('[data-quick-due]');
    if (dueBtn) {
      const preset = dueBtn.dataset.quickDue;
      ui.quickAddDraft.duePreset = ui.quickAddDraft.duePreset === preset ? null : preset;
      renderQuickAddChips();
      return;
    }

    const prioBtn = e.target.closest('[data-quick-priority]');
    if (prioBtn) {
      if (!ui.quickAddDraft.isPriority && getPriorityCount() >= MAX_PRIORITIES) {
        showToast(
          `Kuota Prioritas Hari Ini penuh (${MAX_PRIORITIES}/${MAX_PRIORITIES}). Lepas salah satu prioritas terlebih dahulu.`,
          'warning'
        );
        return;
      }
      ui.quickAddDraft.isPriority = !ui.quickAddDraft.isPriority;
      renderQuickAddChips();
      return;
    }

    const catBtn = e.target.closest('[data-quick-category]');
    if (catBtn) {
      ui.quickAddDraft.category = catBtn.dataset.quickCategory;
      ui.quickAddDraft.categoryTouched = true;
      renderQuickAddChips();
    }
  });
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

function bindDragAndDrop() {
  // 1. List View Drag Reorder
  dom.dbTaskList.addEventListener('dragstart', (e) => {
    const row = e.target.closest('.db-row');
    if (!row || !row.dataset.id) return;
    if (row.querySelector('.inline-edit-input')) {
      e.preventDefault();
      return;
    }
    ui.draggedTaskId = row.dataset.id;
    ui.dragSourceView = 'list';
    row.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ui.draggedTaskId);
  });

  dom.dbTaskList.addEventListener('dragend', () => {
    dom.dbTaskList.querySelectorAll('.db-row').forEach((r) => {
      r.classList.remove('is-dragging', 'is-drop-above', 'is-drop-below');
    });
    ui.draggedTaskId = null;
    ui.dragSourceView = null;
  });

  dom.dbTaskList.addEventListener('dragover', (e) => {
    if (ui.dragSourceView !== 'list' || !ui.draggedTaskId) return;
    e.preventDefault();

    const targetRow = e.target.closest('.db-row');
    dom.dbTaskList.querySelectorAll('.db-row').forEach((r) => {
      r.classList.remove('is-drop-above', 'is-drop-below');
    });

    if (!targetRow || targetRow.dataset.id === ui.draggedTaskId) return;
    const rect = targetRow.getBoundingClientRect();
    const isAfter = e.clientY > rect.top + rect.height / 2;
    targetRow.classList.add(isAfter ? 'is-drop-below' : 'is-drop-above');
  });

  dom.dbTaskList.addEventListener('drop', (e) => {
    if (ui.dragSourceView !== 'list' || !ui.draggedTaskId) return;
    e.preventDefault();

    const targetRow = e.target.closest('.db-row');
    if (!targetRow || !targetRow.dataset.id || targetRow.dataset.id === ui.draggedTaskId) return;

    const rect = targetRow.getBoundingClientRect();
    const isAfter = e.clientY > rect.top + rect.height / 2;
    reorderTasks(ui.draggedTaskId, targetRow.dataset.id, isAfter);
  });

  // 2. Board View (Kanban) Drag Between Columns
  dom.viewBoard.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.kanban-card');
    if (!card || !card.dataset.id) return;
    if (card.querySelector('.inline-edit-input')) {
      e.preventDefault();
      return;
    }
    ui.draggedTaskId = card.dataset.id;
    ui.dragSourceView = 'board';
    card.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ui.draggedTaskId);
  });

  dom.viewBoard.addEventListener('dragend', () => {
    dom.viewBoard.querySelectorAll('.kanban-card').forEach((c) => c.classList.remove('is-dragging'));
    dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
    ui.draggedTaskId = null;
    ui.dragSourceView = null;
  });

  dom.viewBoard.addEventListener('dragover', (e) => {
    if (ui.dragSourceView !== 'board' || !ui.draggedTaskId) return;
    const column = e.target.closest('.kanban-column');
    if (!column) return;
    e.preventDefault();

    dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
    const cardsWrap = column.querySelector('.kanban-cards');
    if (cardsWrap) cardsWrap.classList.add('is-drag-over');
  });

  dom.viewBoard.addEventListener('drop', (e) => {
    if (ui.dragSourceView !== 'board' || !ui.draggedTaskId) return;
    const column = e.target.closest('.kanban-column');
    if (!column || !column.dataset.status) return;
    e.preventDefault();

    const nextStatus = column.dataset.status;
    dom.viewBoard.querySelectorAll('.kanban-cards').forEach((col) => col.classList.remove('is-drag-over'));
    updateTaskStatus(ui.draggedTaskId, nextStatus);
  });

  // 3. Calendar View Drag Between Date Cells
  dom.calGrid.addEventListener('dragstart', (e) => {
    const card = e.target.closest('.cal-task-card');
    if (!card || !card.dataset.id) return;
    if (card.querySelector('.inline-edit-input')) {
      e.preventDefault();
      return;
    }
    ui.draggedTaskId = card.dataset.id;
    ui.dragSourceView = 'calendar';
    card.classList.add('is-dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', ui.draggedTaskId);
  });

  dom.calGrid.addEventListener('dragend', () => {
    dom.calGrid.querySelectorAll('.cal-task-card').forEach((c) => c.classList.remove('is-dragging'));
    dom.calGrid.querySelectorAll('.cal-cell').forEach((cell) => cell.classList.remove('is-drag-over'));
    ui.draggedTaskId = null;
    ui.dragSourceView = null;
  });

  dom.calGrid.addEventListener('dragover', (e) => {
    if (ui.dragSourceView !== 'calendar' || !ui.draggedTaskId) return;
    const cell = e.target.closest('.cal-cell');
    if (!cell) return;
    e.preventDefault();

    dom.calGrid.querySelectorAll('.cal-cell').forEach((c) => c.classList.remove('is-drag-over'));
    cell.classList.add('is-drag-over');
  });

  dom.calGrid.addEventListener('drop', (e) => {
    if (ui.dragSourceView !== 'calendar' || !ui.draggedTaskId) return;
    const cell = e.target.closest('.cal-cell');
    if (!cell || !cell.dataset.date) return;
    e.preventDefault();

    dom.calGrid.querySelectorAll('.cal-cell').forEach((c) => c.classList.remove('is-drag-over'));
    updateTaskDueDate(ui.draggedTaskId, cell.dataset.date);
  });
}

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

  dom.exportBackupBtn.addEventListener('click', () => {
    exportBackup(() => {
      flushPendingNotesSave();
      flushPeekNotes();
    });
  });
  dom.importBackupBtn.addEventListener('click', () => dom.importFileInput.click());
  dom.importFileInput.addEventListener('change', () => {
    const file = dom.importFileInput.files && dom.importFileInput.files[0];
    dom.importFileInput.value = '';
    if (file) stageBackupImportFile(file);
  });
  if (dom.importConfirmMergeBtn) {
    dom.importConfirmMergeBtn.addEventListener('click', () => applyPendingBackupImport('merge'));
  }
  if (dom.importConfirmReplaceBtn) {
    dom.importConfirmReplaceBtn.addEventListener('click', () => applyPendingBackupImport('replace'));
  }
  dom.importConfirmCancelBtn.addEventListener('click', () => cancelPendingBackupImport(true));

  if (dom.profileSidebarTintToggle) {
    dom.profileSidebarTintToggle.addEventListener('click', () => {
      setSidebarAccentTint(!state.sidebarAccentTint);
    });
  }

  if (dom.backupReminderBanner) {
    dom.backupReminderBanner.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="quick-export-backup"]')) {
        exportBackup(() => {
          flushPendingNotesSave();
          flushPeekNotes();
        });
      }
    });
  }

  if (dom.profileCategoriesList) {
    dom.profileCategoriesList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.catAction;
      const catId = btn.dataset.catId;
      if (action === 'edit' && catId) {
        ui.categoryUiState.creating = false;
        ui.categoryUiState.deletingId = null;
        ui.categoryUiState.editingId = catId;
        renderProfileCategories();
      } else if (action === 'delete' && catId) {
        ui.categoryUiState.creating = false;
        ui.categoryUiState.editingId = null;
        ui.categoryUiState.deletingId = catId;
        renderProfileCategories();
      }
    });
  }

  if (dom.profileCategoryAddSlot) {
    dom.profileCategoryAddSlot.addEventListener('click', (e) => {
      if (!e.target.closest('[data-cat-action="open-create"]')) return;
      ui.categoryUiState.editingId = null;
      ui.categoryUiState.deletingId = null;
      ui.categoryUiState.creating = true;
      renderProfileCategories();
    });
  }
}

function bindPeekEvents() {
  dom.peekBackdrop.addEventListener('click', closePeekDrawer);
  dom.peekCloseBtn.addEventListener('click', closePeekDrawer);

  dom.peekFocusBtn.addEventListener('click', () => {
    if (!ui.activePeekTaskId) return;
    const targetId = ui.activePeekTaskId;
    closePeekDrawer();
    openFocusMode(targetId);
  });

  dom.peekDuplicateBtn.addEventListener('click', () => {
    if (!ui.activePeekTaskId) return;
    duplicateTask(ui.activePeekTaskId);
  });

  dom.peekDeleteBtn.addEventListener('click', () => {
    if (!ui.activePeekTaskId) return;
    const targetId = ui.activePeekTaskId;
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
      const task = ui.activePeekTaskId ? state.tasks.find((t) => t.id === ui.activePeekTaskId) : null;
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
    const task = ui.activePeekTaskId ? state.tasks.find((t) => t.id === ui.activePeekTaskId) : null;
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
    if (!ui.activePeekTaskId) return;
    e.stopPropagation();
    openPopover({ type: 'status', triggerEl: dom.peekStatusBtn, taskId: ui.activePeekTaskId });
  });

  dom.peekCategoryBtn.addEventListener('click', (e) => {
    if (!ui.activePeekTaskId) return;
    e.stopPropagation();
    openPopover({ type: 'category', triggerEl: dom.peekCategoryBtn, taskId: ui.activePeekTaskId });
  });

  if (dom.peekFolderBtn) {
    dom.peekFolderBtn.addEventListener('click', (e) => {
      if (!ui.activePeekTaskId) return;
      e.stopPropagation();
      openPopover({ type: 'task-folder', triggerEl: dom.peekFolderBtn, taskId: ui.activePeekTaskId });
    });
  }

  dom.peekDateBtn.addEventListener('click', (e) => {
    if (!ui.activePeekTaskId) return;
    e.stopPropagation();
    openPopover({ type: 'datepicker', triggerEl: dom.peekDateBtn, taskId: ui.activePeekTaskId });
  });

  if (dom.peekRecurrenceBtn) {
    dom.peekRecurrenceBtn.addEventListener('click', (e) => {
      if (!ui.activePeekTaskId) return;
      e.stopPropagation();
      openPopover({ type: 'task-recurrence', triggerEl: dom.peekRecurrenceBtn, taskId: ui.activePeekTaskId });
    });
  }

  dom.peekPriorityToggle.addEventListener('click', () => {
    if (!ui.activePeekTaskId) return;
    toggleTaskPin(ui.activePeekTaskId, { notifyOnLimit: true });
  });

  dom.peekSubtaskList.addEventListener('click', (e) => {
    const actionEl = e.target.closest('[data-sub-action]');
    const row = e.target.closest('[data-subtask-id]');
    if (!actionEl || !row || !ui.activePeekTaskId) return;

    const subId = row.dataset.subtaskId;
    const action = actionEl.dataset.subAction;
    if (action === 'toggle-subtask') {
      toggleSubtaskDone(ui.activePeekTaskId, subId);
    } else if (action === 'delete-subtask') {
      deleteSubtask(ui.activePeekTaskId, subId);
    }
  });

  dom.peekSubtaskAddSlot.addEventListener('click', (e) => {
    if (!e.target.closest('.ghost-row-btn')) return;
    openSubtaskInlineCreator();
  });

  dom.peekNotesEditor.addEventListener('input', () => {
    autoResizeTextarea(dom.peekNotesEditor, 96);
    const task = ui.activePeekTaskId ? state.tasks.find((t) => t.id === ui.activePeekTaskId) : null;
    if (!task) return;
    task.notes = dom.peekNotesEditor.value;

    dom.saveStatus.textContent = 'Menyimpan...';
    dom.saveStatus.classList.add('is-saving');
    window.clearTimeout(ui.peekNotesTimer);
    ui.peekNotesTimer = window.setTimeout(() => {
      ui.peekNotesTimer = null;
      saveStateSilent();
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }, 300);
  });

  dom.peekNotesEditor.addEventListener('blur', flushPeekNotes);
}

function bindEvents() {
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

  dom.sidebar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn) return;
    setPage(btn.dataset.page);
  });

  function openFolderInlineCreate() {
    closePopover();
    ui.folderUiState.editingId = null;
    ui.folderUiState.deletingId = null;
    ui.folderUiState.creating = true;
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
        setActiveFolder(selectBtn.dataset.folderSelect, flushPeekNotes);
      }
    });
  }

  [dom.tasksActiveFolderBar, dom.notesActiveFolderBar].forEach((bar) => {
    if (!bar) return;
    bar.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="show-all-folders"]')) {
        setActiveFolder('all', flushPeekNotes);
      }
    });
  });

  dom.openSearchBtn.addEventListener('click', () => {
    closeMobileSidebar();
    openCommandPalette();
  });

  dom.openShortcutsBtn.addEventListener('click', () => {
    closeMobileSidebar();
    openShortcutsModal();
  });

  dom.focusOpenBtn.addEventListener('click', () => openFocusMode());
  dom.focusMiniPill.addEventListener('click', () => openFocusMode());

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

  dom.propDateBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPopover({ type: 'datepicker', triggerEl: dom.propDateBtn, taskId: null });
  });

  dom.dayStatusBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPopover({ type: 'day-status', triggerEl: dom.dayStatusBtn });
  });

  bindEditablePageTitle(dom.pageTitleTasks, 'pageTitle', 'Daily Tasks');
  bindEditablePageTitle(dom.pageTitleNotes, 'notesTitle', 'Catatan Kilat');
  bindProfileEvents();
  bindPeekEvents();
  bindQuickAddEvents();

  const scrollToDatabaseSection = () => {
    const dbSection = dom.pageTasks && dom.pageTasks.querySelector('.database-section');
    if (dbSection) {
      dbSection.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  };

  const toggleActiveStatusFilter = () => {
    const nextStatus = state.statusFilter === 'active' ? 'all' : 'active';
    state.statusFilter = nextStatus;
    if (nextStatus === 'active' && state.dueFilter === 'overdue') {
      state.dueFilter = 'all';
    }
    saveStateSilent();
    renderAll();
    if (nextStatus === 'active') {
      scrollToDatabaseSection();
    }
  };

  const toggleOverdueFilter = () => {
    const nextFilter = state.dueFilter === 'overdue' ? 'all' : 'overdue';
    state.dueFilter = nextFilter;
    if (nextFilter === 'overdue' && state.statusFilter !== 'all') {
      state.statusFilter = 'all';
    }
    saveStateSilent();
    renderAll();
    if (nextFilter === 'overdue') {
      scrollToDatabaseSection();
    }
  };

  dom.statsPanelToggle.addEventListener('click', () => {
    state.statsCollapsed = !state.statsCollapsed;
    saveStateSilent();
    renderDashboardStats();
  });

  if (dom.dashStatActiveCard) {
    dom.dashStatActiveCard.addEventListener('click', toggleActiveStatusFilter);
  }
  if (dom.dashCompactActiveBtn) {
    dom.dashCompactActiveBtn.addEventListener('click', toggleActiveStatusFilter);
  }

  dom.dashStatOverdueCard.addEventListener('click', toggleOverdueFilter);
  if (dom.dashCompactOverdueBtn) {
    dom.dashCompactOverdueBtn.addEventListener('click', toggleOverdueFilter);
  }

  if (dom.dashStatFocusCard) {
    dom.dashStatFocusCard.addEventListener('click', () => openFocusMode());
  }
  if (dom.dashCompactFocusBtn) {
    dom.dashCompactFocusBtn.addEventListener('click', () => openFocusMode());
  }

  if (dom.dashStackedLegend) {
    dom.dashStackedLegend.addEventListener('click', (e) => {
      const btn = e.target.closest('.dash-legend-btn[data-status-filter]');
      if (!btn) return;
      const targetStatus = btn.dataset.statusFilter;
      const nextStatus = state.statusFilter === targetStatus ? 'all' : targetStatus;
      state.statusFilter = nextStatus;
      if (nextStatus === 'done' && state.dueFilter === 'overdue') {
        state.dueFilter = 'all';
      }
      saveStateSilent();
      renderAll();
      if (nextStatus !== 'all') {
        scrollToDatabaseSection();
      }
    });
  }

  if (dom.dashCatSummary) {
    dom.dashCatSummary.addEventListener('click', (e) => {
      const card = e.target.closest('.dash-cat-item[data-category]');
      if (!card) return;
      const cat = card.dataset.category;
      const nextCat = state.categoryFilter === cat ? 'all' : cat;
      state.categoryFilter = nextCat;
      saveStateSilent();
      renderAll();
      if (nextCat !== 'all') {
        scrollToDatabaseSection();
      }
    });
  }

  if (dom.dashRhythmBars && dom.dashRhythmDetail) {
    const showRhythmBarDetail = (colEl) => {
      if (!colEl || !colEl.dataset.detail) return;
      dom.dashRhythmDetail.textContent = colEl.dataset.detail;
      dom.dashRhythmBars.querySelectorAll('.dash-rhythm-col.is-active-bar').forEach((el) => {
        if (el !== colEl) el.classList.remove('is-active-bar');
      });
      colEl.classList.add('is-active-bar');
    };

    const resetRhythmDetail = () => {
      dom.dashRhythmDetail.textContent = dom.dashRhythmBars.dataset.defaultDetail || '';
      dom.dashRhythmBars.querySelectorAll('.dash-rhythm-col.is-active-bar').forEach((el) => {
        el.classList.remove('is-active-bar');
      });
    };

    dom.dashRhythmBars.addEventListener('mouseover', (e) => {
      const col = e.target.closest('.dash-rhythm-col');
      if (col) showRhythmBarDetail(col);
    });
    dom.dashRhythmBars.addEventListener('focusin', (e) => {
      const col = e.target.closest('.dash-rhythm-col');
      if (col) showRhythmBarDetail(col);
    });
    dom.dashRhythmBars.addEventListener('click', (e) => {
      const col = e.target.closest('.dash-rhythm-col');
      if (col) showRhythmBarDetail(col);
    });
    dom.dashRhythmBars.addEventListener('mouseleave', resetRhythmDetail);
    dom.dashRhythmBars.addEventListener('focusout', (e) => {
      if (!dom.dashRhythmBars.contains(e.relatedTarget)) {
        resetRhythmDetail();
      }
    });
  }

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

  dom.viewTabs.forEach((tab) => {
    tab.addEventListener('click', () => setView(tab.dataset.view));
  });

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
    if (next === 'overdue' && state.statusFilter === 'done') {
      state.statusFilter = 'all';
    }
    saveStateSilent();
    renderAll();
  });

  if (dom.statusFilterIndicator) {
    dom.statusFilterIndicator.addEventListener('click', () => {
      state.statusFilter = 'all';
      saveStateSilent();
      renderAll();
    });
  }

  dom.overdueIndicator.addEventListener('click', toggleOverdueFilter);

  dom.dbSearchInput.addEventListener('input', () => {
    ui.searchQuery = dom.dbSearchInput.value;
    renderDatabase();
  });

  dom.dbSearchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (dom.dbSearchInput.value) {
        ui.searchQuery = '';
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
    } else if (e.target.closest('[data-action="focus-quick-add"]')) {
      triggerQuickNewTask();
    }
  });

  dom.dbSearchClear.addEventListener('click', () => {
    ui.searchQuery = '';
    dom.dbSearchInput.value = '';
    renderDatabase();
    dom.dbSearchInput.focus();
  });

  dom.toolbarNewBtn.addEventListener('click', triggerQuickNewTask);

  dom.calPrevBtn.addEventListener('click', () => {
    ui.calendarViewMonth -= 1;
    if (ui.calendarViewMonth < 0) {
      ui.calendarViewMonth = 11;
      ui.calendarViewYear -= 1;
    }
    renderCalendarView();
  });

  dom.calNextBtn.addEventListener('click', () => {
    ui.calendarViewMonth += 1;
    if (ui.calendarViewMonth > 11) {
      ui.calendarViewMonth = 0;
      ui.calendarViewYear += 1;
    }
    renderCalendarView();
  });

  dom.calTodayBtn.addEventListener('click', () => {
    const now = new Date();
    ui.calendarViewYear = now.getFullYear();
    ui.calendarViewMonth = now.getMonth();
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

  dom.priorityList.addEventListener('click', handleTaskContainerClick);
  dom.dbTaskList.addEventListener('click', handleTaskContainerClick);
  dom.archiveList.addEventListener('click', handleTaskContainerClick);

  dom.clearArchiveBtn.addEventListener('click', clearCompletedArchive);

  if (dom.inlineNotesEditor) {
    dom.inlineNotesEditor.addEventListener('input', () => handleInlineNotesInput(dom.inlineNotesEditor));
  }
  dom.openFullNotesBtn.addEventListener('click', () => setPage('notes'));

  if (dom.inlineNotePinBtn) {
    dom.inlineNotePinBtn.addEventListener('click', () => {
      const note = ensurePrimaryNoteForFolder(getActiveInlineNotesFolderId());
      toggleQuickNotePin(note.id);
    });
  }

  if (dom.inlineNoteConvertBtn) {
    dom.inlineNoteConvertBtn.addEventListener('click', () => {
      const primary = getPrimaryNoteForFolder(getActiveInlineNotesFolderId());
      if (!primary) {
        showToast('Catatan masih kosong. Tulis isi atau checklist terlebih dahulu.', 'warning');
        return;
      }
      convertNoteToTask(primary.id);
    });
  }

  if (dom.inlineNoteChecklist) {
    dom.inlineNoteChecklist.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-note-action]');
      const row = e.target.closest('[data-check-id]');
      if (!actionEl || !row) return;
      const noteId = row.dataset.noteId;
      const checkId = row.dataset.checkId;
      if (actionEl.dataset.noteAction === 'toggle-check') {
        toggleNoteChecklistItem(noteId, checkId);
      } else if (actionEl.dataset.noteAction === 'delete-check') {
        deleteNoteChecklistItem(noteId, checkId);
      }
    });
  }

  if (dom.inlineNoteCheckAddSlot) {
    dom.inlineNoteCheckAddSlot.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-note-action="open-check-input"]');
      if (!btn) return;
      openNoteChecklistInlineCreator(
        dom.inlineNoteCheckAddSlot,
        () => ensurePrimaryNoteForFolder(getActiveInlineNotesFolderId()).id,
        addNoteChecklistItem
      );
    });
  }

  if (dom.inlineNotesFolderPill) {
    dom.inlineNotesFolderPill.addEventListener('click', (e) => {
      e.stopPropagation();
      openPopover({ type: 'inline-notes-folder', triggerEl: dom.inlineNotesFolderPill });
    });
  }

  if (dom.notesAddBtn) {
    dom.notesAddBtn.addEventListener('click', () => {
      const created = createQuickNote();
      if (created && dom.notesCardsList) {
        window.requestAnimationFrame(() => {
          const titleInput = dom.notesCardsList.querySelector(
            `[data-note-id="${CSS.escape(created.id)}"] .note-card-title-input`
          );
          if (titleInput) titleInput.focus();
        });
      }
    });
  }

  if (dom.notesCardsList) {
    dom.notesCardsList.addEventListener('input', (e) => {
      const card = e.target.closest('[data-note-id]');
      if (!card) return;
      const noteId = card.dataset.noteId;
      if (e.target.classList.contains('note-card-title-input')) {
        commitQuickNoteChange(noteId, { title: e.target.value });
      } else if (e.target.classList.contains('note-card-textarea')) {
        commitQuickNoteChange(noteId, { content: e.target.value }, e.target);
        autoResizeTextarea(e.target, 110);
      }
    });

    dom.notesCardsList.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-note-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.noteAction;
      if (action === 'create-first-note') {
        const created = createQuickNote();
        if (created) {
          window.requestAnimationFrame(() => {
            const ta = dom.notesCardsList.querySelector(
              `[data-note-id="${CSS.escape(created.id)}"] .note-card-textarea`
            );
            if (ta) ta.focus();
          });
        }
        return;
      }

      const card = actionEl.closest('[data-note-id]');
      const noteId = card ? card.dataset.noteId : actionEl.dataset.noteId;
      if (!noteId) return;

      if (action === 'toggle-pin') {
        toggleQuickNotePin(noteId);
      } else if (action === 'convert-to-task') {
        convertNoteToTask(noteId);
      } else if (action === 'delete-note') {
        deleteQuickNote(noteId);
      } else if (action === 'change-folder') {
        e.stopPropagation();
        openPopover({ type: 'note-folder', triggerEl: actionEl, noteId });
      } else if (action === 'toggle-check') {
        const row = actionEl.closest('[data-check-id]');
        if (row) toggleNoteChecklistItem(noteId, row.dataset.checkId);
      } else if (action === 'delete-check') {
        const row = actionEl.closest('[data-check-id]');
        if (row) deleteNoteChecklistItem(noteId, row.dataset.checkId);
      } else if (action === 'open-check-input') {
        const slot = actionEl.closest('.note-check-add-slot');
        if (slot) openNoteChecklistInlineCreator(slot, noteId, addNoteChecklistItem);
      }
    });
  }

  dom.cmdOverlay.addEventListener('click', (e) => {
    if (e.target === dom.cmdOverlay) closeCommandPalette();
  });

  dom.cmdInput.addEventListener('input', () => {
    ui.cmdSelectedIndex = 0;
    renderCommandResults(dom.cmdInput.value);
  });

  dom.cmdInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (ui.cmdItems.length > 0) {
        ui.cmdSelectedIndex = (ui.cmdSelectedIndex + 1) % ui.cmdItems.length;
        updateCommandSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (ui.cmdItems.length > 0) {
        ui.cmdSelectedIndex = (ui.cmdSelectedIndex - 1 + ui.cmdItems.length) % ui.cmdItems.length;
        updateCommandSelection();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeCommandItem(ui.cmdSelectedIndex);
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
    if (idx !== ui.cmdSelectedIndex) {
      ui.cmdSelectedIndex = idx;
      updateCommandSelection();
    }
  });

  document.addEventListener('click', (e) => {
    if (!dom.popover.hidden && !dom.popover.contains(e.target)) {
      closePopover();
    }
  });

  window.addEventListener('resize', () => {
    if (!dom.popover.hidden && ui.activePopover && ui.activePopover.triggerEl) {
      positionPopover(ui.activePopover.triggerEl);
    }
    if (!isMobileViewport()) {
      closeMobileSidebar();
    }
  });

  function handleActivePopoverScroll() {
    if (dom.popover.hidden || !ui.activePopover || !ui.activePopover.triggerEl) return;
    const trigger = ui.activePopover.triggerEl;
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
  if (dom.schedulePeekBody) {
    dom.schedulePeekBody.addEventListener('scroll', handleActivePopoverScroll, { passive: true });
  }
  dom.focusOverlay.addEventListener('scroll', handleActivePopoverScroll, { passive: true });

  dom.focusMinimizeBtn.addEventListener('click', () => closeFocusMode(true));

  dom.focusSoundBtn.addEventListener('click', () => {
    state.focusSoundEnabled = !state.focusSoundEnabled;
    saveState();
    renderFocusTimerUI();
    if (state.focusSoundEnabled) {
      unlockFocusAudio();
    }
  });

  if (dom.focusNotifyBtn) {
    dom.focusNotifyBtn.addEventListener('click', () => {
      toggleFocusNotification();
    });
  }

  dom.focusTaskPickerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openPopover({ type: 'focus-task', triggerEl: dom.focusTaskPickerBtn });
  });

  dom.focusTaskContent.addEventListener('click', (e) => {
    const completeBtn = e.target.closest('[data-focus-complete-task]');
    if (completeBtn) {
      const id = completeBtn.dataset.focusCompleteTask;
      const result = updateTaskStatus(id, 'done');
      if (result !== 'recurring-completed') {
        showToast('Tugas ditandai selesai.');
      }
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

  dom.shortcutsCloseBtn.addEventListener('click', () => closeShortcutsModal(true));
  dom.shortcutsOverlay.addEventListener('click', (e) => {
    if (e.target === dom.shortcutsOverlay) {
      closeShortcutsModal(true);
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === KEYBOARD_SHORTCUTS.palette) {
      e.preventDefault();
      closeShortcutsModal();
      if (dom.cmdOverlay.hidden) {
        openCommandPalette();
      } else {
        closeCommandPalette(true);
      }
      return;
    }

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
      if (ui.activePeekTaskId) {
        e.preventDefault();
        closePeekDrawer();
        return;
      }
      if (ui.activeSchedulePeekId || ui.scheduleFormState.open) {
        e.preventDefault();
        closeSchedulePeekDrawer();
        return;
      }
      if (ui.folderUiState.creating || ui.folderUiState.editingId || ui.folderUiState.deletingId) {
        e.preventDefault();
        ui.folderUiState.creating = false;
        ui.folderUiState.editingId = null;
        ui.folderUiState.deletingId = null;
        renderSidebarFolders();
        return;
      }
      if (ui.categoryUiState.creating || ui.categoryUiState.editingId || ui.categoryUiState.deletingId) {
        e.preventDefault();
        ui.categoryUiState.creating = false;
        ui.categoryUiState.editingId = null;
        ui.categoryUiState.deletingId = null;
        renderProfileCategories();
        return;
      }
      if (dom.appShell.classList.contains('is-mobile-sidebar-open')) {
        e.preventDefault();
        closeMobileSidebar();
        return;
      }
      if (ui.pendingBackupImport !== null) {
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

    if (e.key === KEYBOARD_SHORTCUTS.help) {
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

    if (e.key.toLowerCase() === KEYBOARD_SHORTCUTS.focus && !e.shiftKey) {
      e.preventDefault();
      if (focusTimer.isOpen) {
        closeFocusMode(true);
      } else {
        openFocusMode();
      }
      return;
    }

    if (focusTimer.isOpen) return;

    if (e.key.toLowerCase() === KEYBOARD_SHORTCUTS.newTask && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      window.requestAnimationFrame(() => {
        triggerQuickNewTask();
      });
      return;
    }

    if (!e.shiftKey && Object.prototype.hasOwnProperty.call(KEYBOARD_SHORTCUTS.views, e.key)) {
      e.preventDefault();
      if (state.activePage !== 'tasks') {
        setPage('tasks');
      }
      setView(KEYBOARD_SHORTCUTS.views[e.key]);
    }
  });

  bindDragAndDrop();
}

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

function init() {
  initDom();
  registerHooks({
    renderAll,
    renderDatabase,
    renderDashboardStats,
    renderNotes,
    renderSchedule: renderSchedulePage,
    renderTodaySchedule: renderTodayScheduleWidget,
    renderProfile,
    renderProfileCategories,
    renderProfileAppearance,
    syncAccentControlsUI,
    renderShellPreferences,
    applyCoverAndBackgroundPreferences,
    renderFocusMode,
    renderFocusMiniPill,
    openFocusMode,
    closeFocusMode,
    openPeekDrawer,
    closePeekDrawer,
    openSchedulePeekDrawer,
    openScheduleFormDrawer,
    closeSchedulePeekDrawer,
    openScheduleTimePopover: (opts) => openPopover({ type: 'schedule-time', ...opts }),
    closePopover,
    openMediaPopover: refreshOpenMediaPopover,
    closeCommandPalette,
    closeShortcutsModal,
    updateDocumentTitle,
    closeMobileSidebar,
    clearAllToasts,
    showToast,
    syncFocusTaskAfterImport,
    clearFocusTaskIfDeleted,
  });
  loadState();
  const initialFocus = parseYMD(state.focusDate);
  ui.calendarViewYear = initialFocus.getFullYear();
  ui.calendarViewMonth = initialFocus.getMonth();
  renderAll();
  bindEvents();
  bindScheduleEvents();
  startScheduleLiveTicker();
  registerServiceWorker();
}

init();
