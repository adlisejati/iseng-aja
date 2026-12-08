import {
  DEFAULT_FOLDER_ID,
  MAX_FOLDERS,
  FOLDER_ICONS,
  FOLDER_COLORS,
} from './constants.js';
import {
  generateId,
  getTodayYMD,
  isTaskOverdue,
  formatTimeHHMM,
  autoResizeTextarea,
} from './utils.js';
import {
  dom,
  state,
  ui,
  hooks,
  pushUndoEntry,
  runUndoEntry,
  trySaveState,
  saveStateSilent,
  saveState,
} from './state.js';

// =========================================
// Folder Lookup & Filtering
// =========================================
export function getFolderById(folderId) {
  return (
    state.folders.find((f) => f.id === folderId) ||
    state.folders.find((f) => f.id === DEFAULT_FOLDER_ID) ||
    state.folders[0]
  );
}

export function getActiveFolder() {
  if (!state.activeFolderId || state.activeFolderId === 'all') return null;
  return state.folders.find((f) => f.id === state.activeFolderId) || null;
}

export function getTaskFolder(task) {
  return getFolderById(task && task.folderId);
}

export function getScopedTasks() {
  if (state.activeFolderId === 'all') return state.tasks;
  return state.tasks.filter((t) => t.folderId === state.activeFolderId);
}

export function getBaseFilteredTasks() {
  const q = ui.searchQuery.trim().toLowerCase();
  return getScopedTasks().filter((task) => {
    if (task.archived) return false;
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

export function sortTasksList(tasks) {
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

export function getFilteredTasks() {
  const base = getBaseFilteredTasks();
  const today = getTodayYMD();
  const dueFiltered = base.filter((task) => {
    if (state.dueFilter === 'today') return task.dueDate === today;
    if (state.dueFilter === 'overdue') return isTaskOverdue(task);
    return true;
  });
  return sortTasksList(dueFiltered);
}

export function hasActiveDatabaseFilters() {
  return (
    state.categoryFilter !== 'all' ||
    state.dueFilter !== 'all' ||
    ui.searchQuery.trim().length > 0
  );
}

export function getActiveFilterDescription() {
  const parts = [];
  if (state.categoryFilter !== 'all') parts.push(`Kategori: ${state.categoryFilter}`);
  if (state.dueFilter === 'today') parts.push('Tenggat: Hari Ini');
  else if (state.dueFilter === 'overdue') parts.push('Tenggat: Terlambat');
  if (ui.searchQuery.trim()) parts.push(`Pencarian: "${ui.searchQuery.trim()}"`);
  if (parts.length === 0) return 'Belum ada kegiatan pada daftar ini.';
  return `Filter aktif (${parts.join(', ')}) tidak menemukan tugas yang sesuai.`;
}

export function resetDatabaseFilters() {
  const changed =
    state.categoryFilter !== 'all' ||
    state.dueFilter !== 'all' ||
    ui.searchQuery.length > 0;
  state.categoryFilter = 'all';
  state.dueFilter = 'all';
  ui.searchQuery = '';
  if (dom.dbSearchInput) dom.dbSearchInput.value = '';
  if (changed) saveStateSilent();
  hooks.renderDatabase();
}

// =========================================
// Per-Folder Notes Persistence
// =========================================
export function getFolderNoteEntry(folderId) {
  const targetId = state.folders.some((f) => f.id === folderId) ? folderId : DEFAULT_FOLDER_ID;
  if (!state.folderNotes || typeof state.folderNotes !== 'object') {
    state.folderNotes = {};
  }
  if (!state.folderNotes[targetId]) {
    state.folderNotes[targetId] = { content: '', updatedAt: Date.now() };
  }
  return state.folderNotes[targetId];
}

export function getActiveInlineNotesFolderId() {
  if (state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)) {
    return state.activeFolderId;
  }
  if (!state.folders.some((f) => f.id === ui.inlineNotesFolderId)) {
    ui.inlineNotesFolderId = DEFAULT_FOLDER_ID;
  }
  return ui.inlineNotesFolderId;
}

export function flushPendingNotesSave() {
  if (!ui.notesSaveTimer) return;
  window.clearTimeout(ui.notesSaveTimer);
  ui.notesSaveTimer = null;
  saveStateSilent();
  if (dom.saveStatus) {
    dom.saveStatus.textContent = 'Tersimpan';
    dom.saveStatus.classList.remove('is-saving');
  }
}

export function commitFolderNoteChange(folderId, nextContent) {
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

  window.clearTimeout(ui.notesSaveTimer);
  ui.notesSaveTimer = window.setTimeout(() => {
    ui.notesSaveTimer = null;
    const res = trySaveState();
    if (!res.ok && res.quotaExceeded) {
      hooks.showToast('Penyimpanan browser penuh. Catatan belum dapat disimpan.', 'warning');
    }
    dom.saveStatus.textContent = 'Tersimpan';
    dom.saveStatus.classList.remove('is-saving');
  }, 300);
}

export function handleNotesInput(sourceEl) {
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

export function handleFolderNoteCardInput(folderId, textareaEl) {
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

// =========================================
// Folder CRUD & Task Folder Assignment
// =========================================
export function setActiveFolder(folderId, flushPeekNotesFn) {
  flushPendingNotesSave();
  if (typeof flushPeekNotesFn === 'function') flushPeekNotesFn();
  hooks.closePopover();
  const valid = folderId === 'all' || state.folders.some((f) => f.id === folderId);
  const nextId = valid ? folderId : 'all';

  if (state.activeFolderId === nextId && (state.activePage === 'tasks' || state.activePage === 'notes')) {
    hooks.closeMobileSidebar();
    return;
  }

  state.activeFolderId = nextId;
  if (!ui.quickAddDraft.folderTouched) {
    ui.quickAddDraft.folderId = nextId !== 'all' ? nextId : DEFAULT_FOLDER_ID;
  }
  if (state.activePage === 'profile') {
    state.activePage = 'tasks';
  }
  hooks.closeMobileSidebar();
  saveStateSilent();
  hooks.renderAll();
}

export function createFolder({ name, icon, color }) {
  const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 32) : '';
  if (!cleanedName) {
    hooks.showToast('Nama folder tidak boleh kosong.', 'warning');
    return null;
  }
  if (state.folders.length >= MAX_FOLDERS) {
    hooks.showToast(`Maksimal ${MAX_FOLDERS} folder.`, 'warning');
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
  ui.folderUiState.creating = false;
  ui.folderUiState.editingId = null;
  ui.folderUiState.deletingId = null;
  state.activeFolderId = newFolder.id;
  ui.quickAddDraft.folderId = newFolder.id;
  ui.quickAddDraft.folderTouched = false;
  if (state.activePage === 'profile') {
    state.activePage = 'tasks';
  }
  saveState();
  hooks.renderAll();
  hooks.showToast(`Folder "${newFolder.name}" dibuat.`);
  return newFolder;
}

export function updateFolder(folderId, { name, icon, color }) {
  const folder = state.folders.find((f) => f.id === folderId);
  if (!folder) return;
  const cleanedName = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 32) : '';
  if (!cleanedName) {
    hooks.showToast('Nama folder tidak boleh kosong.', 'warning');
    return;
  }

  folder.name = cleanedName;
  if (FOLDER_ICONS.some((i) => i.key === icon)) folder.icon = icon;
  if (FOLDER_COLORS.some((c) => c.key === color)) folder.color = color;
  ui.folderUiState.editingId = null;
  saveState();
  hooks.renderAll();
  hooks.showToast(`Folder "${folder.name}" diperbarui.`);
}

export function deleteFolder(folderId) {
  if (folderId === DEFAULT_FOLDER_ID) {
    hooks.showToast('Folder bawaan "Umum" tidak dapat dihapus.', 'warning');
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
  if (ui.quickAddDraft.folderId === folderId) {
    ui.quickAddDraft.folderId = DEFAULT_FOLDER_ID;
    ui.quickAddDraft.folderTouched = false;
  }
  if (ui.inlineNotesFolderId === folderId) {
    ui.inlineNotesFolderId = DEFAULT_FOLDER_ID;
  }

  ui.folderUiState.deletingId = null;
  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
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
    hooks.renderAll();
  });

  const movedNotice = movedTaskIds.length > 0 ? ` (${movedTaskIds.length} tugas dipindah ke Umum)` : '';
  hooks.showToast(`Folder "${removedFolder.name}" dihapus${movedNotice}.`, {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function updateTaskFolder(taskId, nextFolderId) {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;
  if (!state.folders.some((f) => f.id === nextFolderId)) return;
  if (task.folderId === nextFolderId) return;

  task.folderId = nextFolderId;
  const targetFolder = getFolderById(nextFolderId);
  saveState();
  hooks.renderAll();
  hooks.showToast(`Tugas dipindahkan ke folder "${targetFolder.name}".`);
}
