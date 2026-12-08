import {
  DEFAULT_FOLDER_ID,
  MAX_FOLDERS,
  FOLDER_ICONS,
  MAX_QUICK_NOTES,
  MAX_NOTE_CHECKLIST_ITEMS,
} from './constants.js?v=8';
import {
  generateId,
  getTodayYMD,
  isTaskOverdue,
  formatTimeHHMM,
  autoResizeTextarea,
  normalizeFolderColor,
} from './utils.js?v=8';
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
  getDefaultCategoryName,
  addTask,
  syncLegacyNotesFromQuickNotes,
} from './state.js?v=8';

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
  const filtered = base.filter((task) => {
    if (state.statusFilter === 'active' && task.status === 'done') return false;
    if (state.statusFilter === 'todo' && task.status !== 'todo') return false;
    if (state.statusFilter === 'in-progress' && task.status !== 'in-progress') return false;
    if (state.statusFilter === 'done' && task.status !== 'done') return false;
    if (state.dueFilter === 'today') return task.dueDate === today;
    if (state.dueFilter === 'overdue') return isTaskOverdue(task);
    return true;
  });
  return sortTasksList(filtered);
}

export function hasActiveDatabaseFilters() {
  return (
    state.categoryFilter !== 'all' ||
    state.statusFilter !== 'all' ||
    state.dueFilter !== 'all' ||
    ui.searchQuery.trim().length > 0
  );
}

export function getActiveFilterDescription() {
  const parts = [];
  if (state.categoryFilter !== 'all') parts.push(`Kategori: ${state.categoryFilter}`);
  if (state.statusFilter === 'active') parts.push('Status: Aktif');
  else if (state.statusFilter === 'todo') parts.push('Status: Belum Mulai');
  else if (state.statusFilter === 'in-progress') parts.push('Status: Sedang Dikerjakan');
  else if (state.statusFilter === 'done') parts.push('Status: Selesai');
  if (state.dueFilter === 'today') parts.push('Tenggat: Hari Ini');
  else if (state.dueFilter === 'overdue') parts.push('Tenggat: Terlambat');
  if (ui.searchQuery.trim()) parts.push(`Pencarian: "${ui.searchQuery.trim()}"`);
  if (parts.length === 0) return 'Belum ada kegiatan pada daftar ini.';
  return `Filter aktif (${parts.join(', ')}) tidak menemukan tugas yang sesuai.`;
}

export function resetDatabaseFilters() {
  const changed =
    state.categoryFilter !== 'all' ||
    state.statusFilter !== 'all' ||
    state.dueFilter !== 'all' ||
    ui.searchQuery.length > 0;
  state.categoryFilter = 'all';
  state.statusFilter = 'all';
  state.dueFilter = 'all';
  ui.searchQuery = '';
  if (dom.dbSearchInput) dom.dbSearchInput.value = '';
  if (changed) saveStateSilent();
  hooks.renderDatabase();
}

// =========================================
// Upgraded Catatan Kilat (Pin, Checklist Ringan, Ubah Jadi Tugas)
// =========================================
export function sortQuickNotesList(list) {
  return list.slice().sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    if (a.pinned && b.pinned) {
      return (b.pinnedAt || b.updatedAt || 0) - (a.pinnedAt || a.updatedAt || 0);
    }
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

export function getScopedQuickNotes(folderIdOverride = null) {
  const targetFolderId = folderIdOverride !== null ? folderIdOverride : state.activeFolderId;
  const scoped =
    !targetFolderId || targetFolderId === 'all'
      ? state.quickNotes
      : state.quickNotes.filter((n) => n.folderId === targetFolderId);
  return sortQuickNotesList(scoped);
}

export function getPrimaryNoteForFolder(folderId) {
  const fid = state.folders.some((f) => f.id === folderId) ? folderId : DEFAULT_FOLDER_ID;
  const scoped = getScopedQuickNotes(fid);
  return scoped[0] || null;
}

export function ensurePrimaryNoteForFolder(folderId) {
  const existing = getPrimaryNoteForFolder(folderId);
  if (existing) return existing;
  const fid = state.folders.some((f) => f.id === folderId) ? folderId : DEFAULT_FOLDER_ID;
  const now = Date.now();
  const created = {
    id: `note_${generateId().slice(0, 12)}`,
    folderId: fid,
    title: '',
    content: '',
    pinned: false,
    pinnedAt: 0,
    checklist: [],
    createdAt: now,
    updatedAt: now,
  };
  state.quickNotes.unshift(created);
  syncLegacyNotesFromQuickNotes(state);
  return created;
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

export function scheduleDebouncedNotesSave() {
  if (dom.saveStatus) {
    dom.saveStatus.textContent = 'Menyimpan...';
    dom.saveStatus.classList.add('is-saving');
  }
  window.clearTimeout(ui.notesSaveTimer);
  ui.notesSaveTimer = window.setTimeout(() => {
    ui.notesSaveTimer = null;
    const res = trySaveState();
    if (!res.ok && res.quotaExceeded) {
      hooks.showToast('Penyimpanan browser penuh. Catatan belum dapat disimpan.', 'warning');
    }
    if (dom.saveStatus) {
      dom.saveStatus.textContent = 'Tersimpan';
      dom.saveStatus.classList.remove('is-saving');
    }
  }, 300);
}

export function refreshNotesPageMetaCounters() {
  const scoped = getScopedQuickNotes();
  const totalWords = scoped.reduce((acc, n) => {
    const txt = (n.content || '').trim();
    return acc + (txt ? txt.split(/\s+/).length : 0);
  }, 0);
  const latestUpdate = scoped.reduce((mx, n) => Math.max(mx, n.updatedAt || 0), 0);
  if (dom.notesWordCount) dom.notesWordCount.textContent = `${totalWords} kata`;
  if (dom.notesUpdatedAt) {
    dom.notesUpdatedAt.textContent = latestUpdate > 0 ? formatTimeHHMM(latestUpdate) : 'Belum ada catatan';
  }
}

export function createQuickNote({ folderId = null, title = '', content = '' } = {}) {
  flushPendingNotesSave();
  if (state.quickNotes.length >= MAX_QUICK_NOTES) {
    hooks.showToast(`Maksimal ${MAX_QUICK_NOTES} catatan tercapai.`, 'warning');
    return null;
  }
  const resolvedFolderId =
    folderId && state.folders.some((f) => f.id === folderId)
      ? folderId
      : state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
        ? state.activeFolderId
        : DEFAULT_FOLDER_ID;
  const now = Date.now();
  const note = {
    id: `note_${generateId().slice(0, 12)}`,
    folderId: resolvedFolderId,
    title: typeof title === 'string' ? title.replace(/\s+/g, ' ').trim().slice(0, 80) : '',
    content: typeof content === 'string' ? content : '',
    pinned: false,
    pinnedAt: 0,
    checklist: [],
    createdAt: now,
    updatedAt: now,
  };
  state.quickNotes.unshift(note);
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();
  return note;
}

export function commitQuickNoteChange(noteId, { title, content }, sourceTextarea = null) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note) return;

  if (typeof title === 'string') {
    note.title = title.replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  if (typeof content === 'string') {
    note.content = content;
  }
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  refreshNotesPageMetaCounters();

  if (sourceTextarea) {
    const card = sourceTextarea.closest('[data-note-id]');
    const countSpan = card ? card.querySelector(`[data-note-word-count="${CSS.escape(noteId)}"]`) : null;
    if (countSpan) {
      const wc = note.content.trim() ? note.content.trim().split(/\s+/).length : 0;
      countSpan.textContent = `${wc} kata`;
    }
  }

  const inlineFid = getActiveInlineNotesFolderId();
  const primary = getPrimaryNoteForFolder(inlineFid);
  if (primary && primary.id === note.id && dom.inlineNotesEditor && document.activeElement !== dom.inlineNotesEditor) {
    dom.inlineNotesEditor.value = note.content;
    autoResizeTextarea(dom.inlineNotesEditor, 110);
  }

  scheduleDebouncedNotesSave();
}

export function handleInlineNotesInput(textareaEl) {
  const inlineFid = getActiveInlineNotesFolderId();
  const note = ensurePrimaryNoteForFolder(inlineFid);
  commitQuickNoteChange(note.id, { content: textareaEl.value });
  autoResizeTextarea(textareaEl, 110);

  if (dom.notesCardsList) {
    const matchingTa = dom.notesCardsList.querySelector(
      `[data-note-id="${CSS.escape(note.id)}"] .note-card-textarea`
    );
    if (matchingTa && document.activeElement !== matchingTa) {
      matchingTa.value = note.content;
      autoResizeTextarea(matchingTa, 110);
    }
  }
}

export function toggleQuickNotePin(noteId) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note) return;
  flushPendingNotesSave();
  note.pinned = !note.pinned;
  note.pinnedAt = note.pinned ? Date.now() : 0;
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();
  hooks.showToast(note.pinned ? 'Catatan disematkan di urutan teratas.' : 'Sematan catatan dilepas.');
}

export function updateQuickNoteFolder(noteId, nextFolderId) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note || !state.folders.some((f) => f.id === nextFolderId) || note.folderId === nextFolderId) return;
  flushPendingNotesSave();
  note.folderId = nextFolderId;
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  const targetFolder = getFolderById(nextFolderId);
  saveState();
  hooks.renderNotes();
  hooks.showToast(`Catatan dipindahkan ke folder "${targetFolder.name}".`);
}

export function deleteQuickNote(noteId) {
  const idx = state.quickNotes.findIndex((n) => n.id === noteId);
  if (idx === -1) return;
  flushPendingNotesSave();

  const [removed] = state.quickNotes.splice(idx, 1);
  const snapshot = {
    ...removed,
    checklist: Array.isArray(removed.checklist) ? removed.checklist.map((c) => ({ ...c })) : [],
  };
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();

  const undoId = pushUndoEntry(() => {
    if (state.quickNotes.some((n) => n.id === snapshot.id)) return;
    state.quickNotes.splice(Math.min(idx, state.quickNotes.length), 0, {
      ...snapshot,
      checklist: snapshot.checklist.map((c) => ({ ...c })),
    });
    syncLegacyNotesFromQuickNotes(state);
    saveState();
    hooks.renderNotes();
  });

  hooks.showToast('Catatan dihapus.', {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function addNoteChecklistItem(noteId, text) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  const cleaned = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 180) : '';
  if (!note || !cleaned) return null;
  if (!Array.isArray(note.checklist)) note.checklist = [];
  if (note.checklist.length >= MAX_NOTE_CHECKLIST_ITEMS) {
    hooks.showToast(`Maksimal ${MAX_NOTE_CHECKLIST_ITEMS} item checklist per catatan.`, 'warning');
    return null;
  }
  const item = { id: generateId(), text: cleaned, done: false };
  note.checklist.push(item);
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();
  return item;
}

export function toggleNoteChecklistItem(noteId, checkId) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note || !Array.isArray(note.checklist)) return;
  const item = note.checklist.find((c) => c.id === checkId);
  if (!item) return;
  item.done = !item.done;
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();
}

export function deleteNoteChecklistItem(noteId, checkId) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note || !Array.isArray(note.checklist)) return;
  const idx = note.checklist.findIndex((c) => c.id === checkId);
  if (idx === -1) return;
  note.checklist.splice(idx, 1);
  note.updatedAt = Date.now();
  syncLegacyNotesFromQuickNotes(state);
  saveState();
  hooks.renderNotes();
}

export function convertNoteToTask(noteId) {
  const note = state.quickNotes.find((n) => n.id === noteId);
  if (!note) return null;
  flushPendingNotesSave();

  const lines = (note.content || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const checklist = Array.isArray(note.checklist) ? note.checklist : [];

  let taskTitle = (note.title || '').trim();
  let taskNotes = (note.content || '').trim();

  if (!taskTitle) {
    if (lines.length > 0) {
      taskTitle = lines[0].replace(/^[-*]\s+/, '').trim();
      taskNotes = lines.slice(1).join('\n').trim();
    } else if (checklist.length > 0) {
      const pending = checklist.find((c) => !c.done) || checklist[0];
      taskTitle = pending.text;
    }
  }

  taskTitle = taskTitle.slice(0, 180);
  if (!taskTitle) {
    hooks.showToast('Catatan masih kosong. Tulis isi atau checklist terlebih dahulu.', 'warning');
    return null;
  }

  const subtasks = checklist.map((c) => ({
    id: generateId(),
    text: c.text,
    done: Boolean(c.done),
  }));

  const targetFolderId =
    state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
      ? state.activeFolderId
      : note.folderId || DEFAULT_FOLDER_ID;
  const targetFolder = getFolderById(targetFolderId);

  const created = addTask({
    text: taskTitle,
    category: getDefaultCategoryName(),
    status: 'todo',
    folderId: targetFolder.id,
    notes: taskNotes,
    subtasks,
  });

  if (created) {
    hooks.showToast(`Catatan diubah menjadi tugas di "${targetFolder.name}".`, {
      type: 'success',
      actionLabel: 'Buka',
      onAction: () => {
        state.activePage = 'tasks';
        saveStateSilent();
        hooks.renderAll();
        hooks.openPeekDrawer(created.id);
      },
    });
  }
  return created;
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
  if (state.activePage === 'profile' || state.activePage === 'schedule') {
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
  const validColor = normalizeFolderColor(color, 'ocean');
  const newFolder = {
    id: `fld_${generateId().slice(0, 12)}`,
    name: cleanedName,
    icon: validIcon,
    color: validColor,
  };

  state.folders.push(newFolder);
  syncLegacyNotesFromQuickNotes(state);
  ui.folderUiState.creating = false;
  ui.folderUiState.editingId = null;
  ui.folderUiState.deletingId = null;
  state.activeFolderId = newFolder.id;
  ui.quickAddDraft.folderId = newFolder.id;
  ui.quickAddDraft.folderTouched = false;
  if (state.activePage === 'profile' || state.activePage === 'schedule') {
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
  const validColor = normalizeFolderColor(color, '');
  if (validColor) folder.color = validColor;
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
  const movedNoteIds = state.quickNotes.filter((n) => n.folderId === folderId).map((n) => n.id);
  const affectedScheduleIds = (state.classSchedule || [])
    .filter((c) => c.folderId === folderId)
    .map((c) => c.id);
  const prevActiveFolderId = state.activeFolderId;

  state.folders.splice(idx, 1);
  state.tasks.forEach((t) => {
    if (t.folderId === folderId) {
      t.folderId = DEFAULT_FOLDER_ID;
    }
  });
  state.quickNotes.forEach((n) => {
    if (n.folderId === folderId) {
      n.folderId = DEFAULT_FOLDER_ID;
    }
  });
  (state.classSchedule || []).forEach((c) => {
    if (c.folderId === folderId) {
      c.folderId = null;
    }
  });
  syncLegacyNotesFromQuickNotes(state);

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
    state.quickNotes.forEach((n) => {
      if (movedNoteIds.includes(n.id)) {
        n.folderId = removedFolder.id;
      }
    });
    (state.classSchedule || []).forEach((c) => {
      if (affectedScheduleIds.includes(c.id)) {
        c.folderId = removedFolder.id;
      }
    });
    syncLegacyNotesFromQuickNotes(state);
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
