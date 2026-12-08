import {
  DEFAULT_FOLDER_ID,
  MAX_SCHEDULE_ITEMS,
  SCHEDULE_DAYS,
  SCHEDULE_COLORS,
} from './constants.js?v=7';
import {
  generateId,
  sanitizeLinkURL,
  autoResizeTextarea,
  normalizeHexColor,
  hexToRgb,
  getReadableColorForSurface,
  isPresetCategoryColor,
  normalizeCategoryColor,
  parseTimeToMinutes,
  formatMinutesToHHMM,
  normalizeTimeHHMM,
  getLocalDayOfWeek,
  getCurrentLocalMinutes,
  copyTextToClipboard,
  createFolderDot,
  iconPlus,
  iconClock,
  iconCalendarDays,
  iconMapPin,
  iconUser,
  iconBookOpen,
  iconCopy,
  iconExternalLink,
  iconAlertTriangle,
  iconCheckSquare,
  iconFile,
  iconEdit,
  iconTrash,
  iconCheck,
} from './utils.js?v=7';
import {
  dom,
  state,
  ui,
  hooks,
  pushUndoEntry,
  runUndoEntry,
  saveState,
  saveStateSilent,
  getDefaultCategoryName,
  addTask,
  setPage,
} from './state.js?v=7';
import {
  getFolderById,
  createQuickNote,
} from './folders.js?v=7';

let scheduleTickerId = null;

// =========================================
// Pure Helpers: Sorting, SKS, Conflicts, Real-Time
// =========================================
export function getDayMeta(dayNum) {
  return SCHEDULE_DAYS.find((d) => d.day === Number(dayNum)) || SCHEDULE_DAYS[0];
}

export function sortScheduleItems(items = state.classSchedule) {
  return (Array.isArray(items) ? items : []).slice().sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    const sA = parseTimeToMinutes(a.startTime) ?? 0;
    const sB = parseTimeToMinutes(b.startTime) ?? 0;
    if (sA !== sB) return sA - sB;
    const eA = parseTimeToMinutes(a.endTime) ?? 0;
    const eB = parseTimeToMinutes(b.endTime) ?? 0;
    if (eA !== eB) return eA - eB;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });
}

export function getScheduleByDay(dayNum, items = state.classSchedule) {
  const targetDay = Number(dayNum);
  return sortScheduleItems((items || []).filter((c) => c.day === targetDay));
}

export function getTodayScheduleItems(now = new Date(), items = state.classSchedule) {
  return getScheduleByDay(getLocalDayOfWeek(now), items);
}

export function calculateTotalCredits(items = state.classSchedule) {
  const sum = (items || []).reduce((acc, item) => {
    const num = Number(item && item.credits);
    return Number.isFinite(num) && num > 0 ? acc + num : acc;
  }, 0);
  return Math.round(sum * 10) / 10;
}

export function formatCredits(total) {
  const rounded = Math.round((Number(total) || 0) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function findScheduleConflicts({ day, startTime, endTime, excludeId = null }, items = state.classSchedule) {
  const targetDay = Number(day);
  const normStart = normalizeTimeHHMM(String(startTime || ''));
  const normEnd = normalizeTimeHHMM(String(endTime || ''));
  const s1 = normStart ? parseTimeToMinutes(normStart) : null;
  const e1 = normEnd ? parseTimeToMinutes(normEnd) : null;
  if (!Number.isFinite(targetDay) || s1 === null || e1 === null || e1 <= s1) {
    return [];
  }

  return sortScheduleItems(items).filter((cls) => {
    if (excludeId && cls.id === excludeId) return false;
    if (cls.day !== targetDay) return false;
    const s2 = parseTimeToMinutes(cls.startTime);
    const e2 = parseTimeToMinutes(cls.endTime);
    if (s2 === null || e2 === null) return false;
    return s1 < e2 && s2 < e1;
  });
}

export function getAllConflictingIds(items = state.classSchedule) {
  const conflictSet = new Set();
  const byDay = new Map();
  (items || []).forEach((cls) => {
    if (!byDay.has(cls.day)) byDay.set(cls.day, []);
    byDay.get(cls.day).push(cls);
  });

  byDay.forEach((dayList) => {
    const sorted = sortScheduleItems(dayList);
    for (let i = 0; i < sorted.length; i += 1) {
      const a = sorted[i];
      const s1 = parseTimeToMinutes(a.startTime);
      const e1 = parseTimeToMinutes(a.endTime);
      if (s1 === null || e1 === null) continue;
      for (let j = i + 1; j < sorted.length; j += 1) {
        const b = sorted[j];
        const s2 = parseTimeToMinutes(b.startTime);
        const e2 = parseTimeToMinutes(b.endTime);
        if (s2 === null || e2 === null) continue;
        if (s1 < e2 && s2 < e1) {
          conflictSet.add(a.id);
          conflictSet.add(b.id);
        }
      }
    }
  });
  return conflictSet;
}

export function getClassRealTimeInfo(cls, todayItems = null, now = new Date()) {
  const todayDay = getLocalDayOfWeek(now);
  if (!cls || cls.day !== todayDay) {
    return { state: 'other-day', label: '' };
  }
  const s = parseTimeToMinutes(cls.startTime);
  const e = parseTimeToMinutes(cls.endTime);
  if (s === null || e === null) {
    return { state: 'upcoming', label: '' };
  }
  const nowMins = getCurrentLocalMinutes(now);

  if (nowMins >= s && nowMins < e) {
    return { state: 'ongoing', label: 'Berlangsung' };
  }
  if (nowMins >= e) {
    return { state: 'finished', label: 'Selesai' };
  }

  const list = Array.isArray(todayItems) ? todayItems : getTodayScheduleItems(now);
  let minFutureStart = null;
  list.forEach((item) => {
    const is = parseTimeToMinutes(item.startTime);
    if (is !== null && is > nowMins) {
      if (minFutureStart === null || is < minFutureStart) {
        minFutureStart = is;
      }
    }
  });

  if (minFutureStart !== null && s === minFutureStart) {
    const diff = s - nowMins;
    let label = '';
    if (diff < 60) {
      label = `Mulai ${diff} mnt lagi`;
    } else {
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      label = mins === 0 ? `Mulai ${hrs} jam lagi` : `Mulai ${hrs}j ${mins}m lagi`;
    }
    return { state: 'next', label };
  }

  return { state: 'upcoming', label: '' };
}

export function validateScheduleInput({ courseName, day, startTime, endTime, credits }) {
  const cleanedName = typeof courseName === 'string' ? courseName.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  if (!cleanedName) {
    return { valid: false, error: 'Nama mata kuliah tidak boleh kosong.' };
  }

  const dayNum = Number.parseInt(day, 10);
  if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > 7) {
    return { valid: false, error: 'Pilih hari kelas antara Senin sampai Minggu.' };
  }

  const normStart = normalizeTimeHHMM(String(startTime || ''));
  if (!normStart) {
    return { valid: false, error: 'Jam mulai harus berformat HH:MM (contoh: 08:00).' };
  }

  const normEnd = normalizeTimeHHMM(String(endTime || ''));
  if (!normEnd) {
    return { valid: false, error: 'Jam selesai harus berformat HH:MM (contoh: 09:40).' };
  }

  const sMins = parseTimeToMinutes(normStart);
  const eMins = parseTimeToMinutes(normEnd);
  if (sMins === null || eMins === null || eMins <= sMins) {
    return { valid: false, error: 'Jam selesai harus lebih besar dari jam mulai.' };
  }

  let parsedCredits = null;
  if (credits !== null && credits !== undefined && String(credits).trim() !== '') {
    const num = Number(credits);
    if (!Number.isFinite(num) || num <= 0 || num > 24) {
      return { valid: false, error: 'SKS harus berupa angka antara 0.5 hingga 24.' };
    }
    parsedCredits = Math.round(num * 10) / 10;
  }

  return {
    valid: true,
    cleanedName,
    dayNum,
    startTime: normStart,
    endTime: normEnd,
    credits: parsedCredits,
  };
}

export function resolveScheduleColorStyle(colorValue, theme = state.theme) {
  if (isPresetCategoryColor(colorValue)) {
    return {
      isPreset: true,
      presetKey: colorValue,
      barColor: `var(--cat-color-${colorValue})`,
      softBg: `var(--cat-bg-${colorValue})`,
      textColor: `var(--cat-color-${colorValue})`,
    };
  }
  const hex = normalizeHexColor(colorValue) || '#2383E2';
  const isLight = theme === 'warm-light';
  const readable = getReadableColorForSurface(hex, isLight);
  const rgb = hexToRgb(readable);
  return {
    isPreset: false,
    presetKey: null,
    barColor: readable,
    softBg: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLight ? 0.12 : 0.14})`,
    textColor: readable,
  };
}

export function formatRoomInfo(room) {
  const cleaned = typeof room === 'string' ? room.trim() : '';
  if (!cleaned) return { isLink: false, text: '', href: '', shortLabel: '' };
  const safeHref = sanitizeLinkURL(cleaned);
  if (safeHref) {
    try {
      const url = new URL(safeHref);
      const shortHost = url.hostname.replace(/^www\./, '');
      return {
        isLink: true,
        text: cleaned,
        href: safeHref,
        shortLabel: shortHost,
      };
    } catch {
      // Fallback below
    }
  }
  return {
    isLink: false,
    text: cleaned,
    href: '',
    shortLabel: cleaned,
  };
}

// =========================================
// CRUD & Quick Workspace Integration
// =========================================
export function createScheduleItem(payload) {
  if (!Array.isArray(state.classSchedule)) state.classSchedule = [];
  if (state.classSchedule.length >= MAX_SCHEDULE_ITEMS) {
    hooks.showToast(`Maksimal ${MAX_SCHEDULE_ITEMS} jadwal kelas tercapai.`, 'warning');
    return null;
  }

  const check = validateScheduleInput(payload);
  if (!check.valid) {
    hooks.showToast(check.error, 'warning');
    return null;
  }

  const folderId =
    typeof payload.folderId === 'string' && state.folders.some((f) => f.id === payload.folderId)
      ? payload.folderId
      : null;

  const item = {
    id: `cls_${generateId().slice(0, 12)}`,
    courseName: check.cleanedName,
    day: check.dayNum,
    startTime: check.startTime,
    endTime: check.endTime,
    room: typeof payload.room === 'string' ? payload.room.replace(/\s+/g, ' ').trim().slice(0, 200) : '',
    lecturer:
      typeof payload.lecturer === 'string'
        ? payload.lecturer.replace(/\s+/g, ' ').trim().slice(0, 80)
        : '',
    credits: check.credits,
    color: normalizeCategoryColor(payload.color, 'ocean'),
    folderId,
    notes: typeof payload.notes === 'string' ? payload.notes.slice(0, 2000) : '',
    createdAt: Date.now(),
  };

  state.classSchedule.push(item);
  state.classSchedule = sortScheduleItems(state.classSchedule);
  if (item.day === 7) {
    state.scheduleShowSunday = true;
  }
  ui.scheduleSelectedDay = item.day;
  saveState();
  hooks.renderAll();
  hooks.showToast(`Jadwal "${item.courseName}" ditambahkan.`);
  return item;
}

export function updateScheduleItem(id, payload) {
  const existing = (state.classSchedule || []).find((c) => c.id === id);
  if (!existing) return null;

  const check = validateScheduleInput(payload);
  if (!check.valid) {
    hooks.showToast(check.error, 'warning');
    return null;
  }

  const folderId =
    typeof payload.folderId === 'string' && state.folders.some((f) => f.id === payload.folderId)
      ? payload.folderId
      : null;

  existing.courseName = check.cleanedName;
  existing.day = check.dayNum;
  existing.startTime = check.startTime;
  existing.endTime = check.endTime;
  existing.room =
    typeof payload.room === 'string' ? payload.room.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
  existing.lecturer =
    typeof payload.lecturer === 'string'
      ? payload.lecturer.replace(/\s+/g, ' ').trim().slice(0, 80)
      : '';
  existing.credits = check.credits;
  existing.color = normalizeCategoryColor(payload.color, 'ocean');
  existing.folderId = folderId;
  existing.notes = typeof payload.notes === 'string' ? payload.notes.slice(0, 2000) : '';

  state.classSchedule = sortScheduleItems(state.classSchedule);
  if (existing.day === 7) {
    state.scheduleShowSunday = true;
  }
  ui.scheduleSelectedDay = existing.day;
  saveState();
  hooks.renderAll();
  hooks.showToast(`Jadwal "${existing.courseName}" diperbarui.`);
  return existing;
}

export function deleteScheduleItem(id) {
  if (!Array.isArray(state.classSchedule)) return;
  const idx = state.classSchedule.findIndex((c) => c.id === id);
  if (idx === -1) return;

  const [removed] = state.classSchedule.splice(idx, 1);
  const snapshot = { ...removed };
  if (ui.activeSchedulePeekId === id || (ui.scheduleFormState.open && ui.scheduleFormState.editingId === id)) {
    closeSchedulePeekDrawer();
  }
  saveState();
  hooks.renderAll();

  const undoId = pushUndoEntry(() => {
    if ((state.classSchedule || []).some((c) => c.id === snapshot.id)) return;
    if (!Array.isArray(state.classSchedule)) state.classSchedule = [];
    state.classSchedule.push({ ...snapshot });
    state.classSchedule = sortScheduleItems(state.classSchedule);
    if (snapshot.day === 7) state.scheduleShowSunday = true;
    saveState();
    hooks.renderAll();
  });

  hooks.showToast(`Jadwal "${removed.courseName}" dihapus.`, {
    type: 'info',
    actionLabel: 'Batalkan',
    onAction: () => runUndoEntry(undoId),
  });
}

export function toggleScheduleSunday() {
  state.scheduleShowSunday = !state.scheduleShowSunday;
  if (!state.scheduleShowSunday && ui.scheduleSelectedDay === 7) {
    const today = getLocalDayOfWeek();
    ui.scheduleSelectedDay = today <= 6 ? today : 1;
  }
  saveStateSilent();
  renderSchedulePage();
}

export function createTaskFromSchedule(scheduleId) {
  const cls = (state.classSchedule || []).find((c) => c.id === scheduleId);
  if (!cls) return null;

  const dayMeta = getDayMeta(cls.day);
  const targetFolderId =
    cls.folderId && state.folders.some((f) => f.id === cls.folderId)
      ? cls.folderId
      : state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
        ? state.activeFolderId
        : DEFAULT_FOLDER_ID;
  const folder = getFolderById(targetFolderId);

  const infoLines = [
    `Mata Kuliah: ${cls.courseName}`,
    `Jadwal: ${dayMeta.full}, ${cls.startTime} - ${cls.endTime}`,
  ];
  if (cls.room) infoLines.push(`Ruang/Link: ${cls.room}`);
  if (cls.lecturer) infoLines.push(`Pengajar: ${cls.lecturer}`);
  if (cls.credits) infoLines.push(`SKS: ${formatCredits(cls.credits)}`);

  const created = addTask({
    text: `[${cls.courseName}] Tugas baru`.slice(0, 180),
    category: getDefaultCategoryName(),
    status: 'todo',
    folderId: folder.id,
    notes: infoLines.join('\n'),
  });

  if (created) {
    hooks.showToast(`Tugas untuk "${cls.courseName}" dibuat di folder "${folder.name}".`, {
      type: 'success',
      actionLabel: 'Buka',
      onAction: () => {
        closeSchedulePeekDrawer();
        setPage('tasks');
        hooks.openPeekDrawer(created.id);
      },
    });
  }
  return created;
}

export function createNoteFromSchedule(scheduleId) {
  const cls = (state.classSchedule || []).find((c) => c.id === scheduleId);
  if (!cls) return null;

  const dayMeta = getDayMeta(cls.day);
  const targetFolderId =
    state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
      ? state.activeFolderId
      : cls.folderId && state.folders.some((f) => f.id === cls.folderId)
        ? cls.folderId
        : DEFAULT_FOLDER_ID;
  const folder = getFolderById(targetFolderId);

  const lines = [`Jadwal: ${dayMeta.full}, ${cls.startTime} - ${cls.endTime}`];
  if (cls.room) lines.push(`Ruang/Link: ${cls.room}`);
  if (cls.lecturer) lines.push(`Pengajar: ${cls.lecturer}`);
  if (cls.credits) lines.push(`SKS: ${formatCredits(cls.credits)}`);
  if (cls.notes && cls.notes.trim()) {
    lines.push('', cls.notes.trim());
  }

  const created = createQuickNote({
    folderId: folder.id,
    title: cls.courseName.slice(0, 80),
    content: lines.join('\n'),
  });

  if (created) {
    hooks.showToast(`Catatan "${cls.courseName}" dibuat di folder "${folder.name}".`, {
      type: 'success',
      actionLabel: 'Buka',
      onAction: () => {
        closeSchedulePeekDrawer();
        setPage('notes');
        window.requestAnimationFrame(() => {
          if (dom.notesCardsList) {
            const ta = dom.notesCardsList.querySelector(
              `[data-note-id="${CSS.escape(created.id)}"] .note-card-textarea`
            );
            if (ta) ta.focus();
          }
        });
      },
    });
  }
  return created;
}

// =========================================
// Badge & Card Builders (Safe DOM API)
// =========================================
function createLiveBadgeElement(rtInfo) {
  if (!rtInfo || (rtInfo.state !== 'ongoing' && rtInfo.state !== 'next')) return null;
  const badge = document.createElement('span');
  badge.className = `schedule-live-badge schedule-live-badge--${rtInfo.state}`;
  if (rtInfo.state === 'ongoing') {
    const dot = document.createElement('span');
    dot.className = 'schedule-live-dot';
    dot.setAttribute('aria-hidden', 'true');
    badge.appendChild(dot);
  }
  const txt = document.createElement('span');
  txt.textContent = rtInfo.label;
  badge.appendChild(txt);
  return badge;
}

function createScheduleCardElement(cls, { todayItems, conflictIds, compact = false } = {}) {
  const colorStyle = resolveScheduleColorStyle(cls.color, state.theme);
  const rtInfo = getClassRealTimeInfo(cls, todayItems);
  const isConflict = conflictIds ? conflictIds.has(cls.id) : false;
  const roomInfo = formatRoomInfo(cls.room);

  const card = document.createElement('button');
  card.type = 'button';
  card.className = `schedule-card${compact ? ' is-compact' : ''}${rtInfo.state === 'ongoing' ? ' is-ongoing' : ''}${rtInfo.state === 'finished' ? ' is-finished' : ''}${isConflict ? ' has-conflict' : ''}`;
  card.dataset.scheduleId = cls.id;
  card.style.setProperty('--schedule-card-color', colorStyle.barColor);
  card.style.setProperty('--schedule-card-tint', colorStyle.softBg);

  const top = document.createElement('div');
  top.className = 'schedule-card-top';

  const timeEl = document.createElement('span');
  timeEl.className = 'schedule-card-time mono';
  timeEl.textContent = `${cls.startTime}–${cls.endTime}`;
  top.appendChild(timeEl);

  const badges = document.createElement('div');
  badges.className = 'schedule-card-badges';

  const liveBadge = createLiveBadgeElement(rtInfo);
  if (liveBadge) badges.appendChild(liveBadge);

  if (isConflict) {
    const cBadge = document.createElement('span');
    cBadge.className = 'schedule-conflict-badge';
    cBadge.title = 'Jadwal ini bentrok dengan kelas lain';
    cBadge.appendChild(iconAlertTriangle(12));
    const cTxt = document.createElement('span');
    cTxt.textContent = 'Bentrok';
    cBadge.appendChild(cTxt);
    badges.appendChild(cBadge);
  }

  if (badges.childElementCount > 0) {
    top.appendChild(badges);
  }
  card.appendChild(top);

  const titleEl = document.createElement('div');
  titleEl.className = 'schedule-card-title';
  titleEl.textContent = cls.courseName;
  card.appendChild(titleEl);

  const metaParts = [];
  if (roomInfo.shortLabel) metaParts.push(roomInfo.shortLabel);
  if (!compact && cls.lecturer) metaParts.push(cls.lecturer);
  if (!compact && cls.credits) metaParts.push(`${formatCredits(cls.credits)} SKS`);

  if (metaParts.length > 0 || (cls.folderId && !compact)) {
    const metaRow = document.createElement('div');
    metaRow.className = 'schedule-card-meta';

    if (metaParts.length > 0) {
      const metaText = document.createElement('span');
      metaText.className = 'schedule-card-meta-text';
      metaText.textContent = metaParts.join(' · ');
      metaRow.appendChild(metaText);
    }

    if (cls.folderId && !compact) {
      const folder = state.folders.find((f) => f.id === cls.folderId);
      if (folder) {
        const fTag = document.createElement('span');
        fTag.className = 'schedule-card-folder';
        fTag.appendChild(createFolderDot(folder.color));
        const fName = document.createElement('span');
        fName.textContent = folder.name;
        fTag.appendChild(fName);
        metaRow.appendChild(fTag);
      }
    }

    card.appendChild(metaRow);
  }

  return card;
}

// =========================================
// Daily Tasks: "Jadwal Hari Ini" Strip Widget
// =========================================
export function renderTodayScheduleWidget() {
  if (!dom.todayScheduleWidget) return;

  const now = new Date();
  const todayItems = getTodayScheduleItems(now);
  if (todayItems.length === 0) {
    dom.todayScheduleWidget.hidden = true;
    dom.todayScheduleWidget.replaceChildren();
    return;
  }

  dom.todayScheduleWidget.hidden = false;
  dom.todayScheduleWidget.replaceChildren();

  const dayMeta = getDayMeta(getLocalDayOfWeek(now));
  const conflictIds = getAllConflictingIds(todayItems);

  const header = document.createElement('div');
  header.className = 'today-schedule-header';

  const left = document.createElement('div');
  left.className = 'today-schedule-title-wrap';
  left.appendChild(iconCalendarDays(16));

  const title = document.createElement('h2');
  title.className = 'today-schedule-title';
  title.textContent = 'Jadwal Hari Ini';
  left.appendChild(title);

  const sub = document.createElement('span');
  sub.className = 'today-schedule-meta mono';
  sub.textContent = `${dayMeta.full} · ${todayItems.length} kelas`;
  left.appendChild(sub);

  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'toolbar-ghost-btn today-schedule-all-btn';
  allBtn.dataset.scheduleAction = 'open-page';
  allBtn.textContent = 'Lihat Jadwal';

  header.appendChild(left);
  header.appendChild(allBtn);
  dom.todayScheduleWidget.appendChild(header);

  const strip = document.createElement('div');
  strip.className = 'today-schedule-strip';
  todayItems.forEach((cls) => {
    const colorStyle = resolveScheduleColorStyle(cls.color, state.theme);
    const rtInfo = getClassRealTimeInfo(cls, todayItems, now);
    const roomInfo = formatRoomInfo(cls.room);
    const isConflict = conflictIds.has(cls.id);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `today-schedule-item${rtInfo.state === 'ongoing' ? ' is-ongoing' : ''}${rtInfo.state === 'finished' ? ' is-finished' : ''}${isConflict ? ' has-conflict' : ''}`;
    chip.dataset.scheduleId = cls.id;
    chip.style.setProperty('--schedule-card-color', colorStyle.barColor);
    chip.style.setProperty('--schedule-card-tint', colorStyle.softBg);

    const rowTop = document.createElement('div');
    rowTop.className = 'today-schedule-item-top';

    const timeSpan = document.createElement('span');
    timeSpan.className = 'today-schedule-time mono';
    timeSpan.textContent = `${cls.startTime}–${cls.endTime}`;
    rowTop.appendChild(timeSpan);

    const liveBadge = createLiveBadgeElement(rtInfo);
    if (liveBadge) rowTop.appendChild(liveBadge);

    chip.appendChild(rowTop);

    const courseEl = document.createElement('div');
    courseEl.className = 'today-schedule-course';
    courseEl.textContent = cls.courseName;
    chip.appendChild(courseEl);

    if (roomInfo.shortLabel) {
      const roomEl = document.createElement('div');
      roomEl.className = 'today-schedule-room';
      roomEl.textContent = roomInfo.shortLabel;
      chip.appendChild(roomEl);
    }

    strip.appendChild(chip);
  });

  dom.todayScheduleWidget.appendChild(strip);
}

// =========================================
// Main Page: Weekly Grid (Desktop) & Day Tabs (Mobile)
// =========================================
export function renderSchedulePage() {
  if (!dom.pageSchedule) return;

  const items = sortScheduleItems(state.classSchedule || []);
  const now = new Date();
  const todayDay = getLocalDayOfWeek(now);
  const todayItems = getTodayScheduleItems(now, items);
  const totalCredits = calculateTotalCredits(items);
  const conflictIds = getAllConflictingIds(items);
  const sundayItemsCount = items.filter((c) => c.day === 7).length;
  const showSunday = Boolean(state.scheduleShowSunday);

  if (dom.scheduleSummaryBar) {
    dom.scheduleSummaryBar.replaceChildren();

    const statsGroup = document.createElement('div');
    statsGroup.className = 'schedule-summary-stats';

    const countStat = document.createElement('div');
    countStat.className = 'schedule-stat-pill';
    const countVal = document.createElement('span');
    countVal.className = 'mono';
    countVal.textContent = String(items.length);
    const countLbl = document.createElement('span');
    countLbl.textContent = 'Kelas';
    countStat.appendChild(countVal);
    countStat.appendChild(countLbl);
    statsGroup.appendChild(countStat);

    const sksStat = document.createElement('div');
    sksStat.className = 'schedule-stat-pill';
    const sksVal = document.createElement('span');
    sksVal.className = 'mono';
    sksVal.textContent = formatCredits(totalCredits);
    const sksLbl = document.createElement('span');
    sksLbl.textContent = 'Total SKS';
    sksStat.appendChild(sksVal);
    sksStat.appendChild(sksLbl);
    statsGroup.appendChild(sksStat);

    const todayStat = document.createElement('div');
    todayStat.className = 'schedule-stat-pill';
    const ongoing = todayItems.find((c) => getClassRealTimeInfo(c, todayItems, now).state === 'ongoing');
    const next = todayItems.find((c) => getClassRealTimeInfo(c, todayItems, now).state === 'next');
    if (ongoing) {
      const dot = document.createElement('span');
      dot.className = 'schedule-live-dot';
      todayStat.appendChild(dot);
      const txt = document.createElement('span');
      txt.textContent = `Sedang berlangsung: ${ongoing.courseName}`;
      todayStat.appendChild(txt);
    } else if (next) {
      const rt = getClassRealTimeInfo(next, todayItems, now);
      const txt = document.createElement('span');
      txt.textContent = `Berikutnya: ${next.courseName} (${rt.label})`;
      todayStat.appendChild(txt);
    } else {
      const txt = document.createElement('span');
      txt.textContent =
        todayItems.length > 0
          ? `${getDayMeta(todayDay).full}: ${todayItems.length} kelas`
          : `${getDayMeta(todayDay).full}: Tidak ada kelas`;
      todayStat.appendChild(txt);
    }
    statsGroup.appendChild(todayStat);

    if (conflictIds.size > 0) {
      const conflictStat = document.createElement('div');
      conflictStat.className = 'schedule-stat-pill is-warning';
      conflictStat.appendChild(iconAlertTriangle(14));
      const cTxt = document.createElement('span');
      cTxt.textContent = `${conflictIds.size} jadwal bentrok`;
      conflictStat.appendChild(cTxt);
      statsGroup.appendChild(conflictStat);
    }

    const actionsGroup = document.createElement('div');
    actionsGroup.className = 'schedule-summary-actions';

    const sundayBtn = document.createElement('button');
    sundayBtn.type = 'button';
    sundayBtn.id = 'schedule-sunday-toggle';
    sundayBtn.className = `btn-outline schedule-sunday-toggle${showSunday ? ' is-active' : ''}`;
    sundayBtn.dataset.scheduleAction = 'toggle-sunday';
    sundayBtn.setAttribute('aria-pressed', String(showSunday));
    sundayBtn.textContent =
      !showSunday && sundayItemsCount > 0
        ? `Tampilkan Minggu (${sundayItemsCount})`
        : showSunday
          ? 'Sembunyikan Minggu'
          : 'Tampilkan Minggu';
    actionsGroup.appendChild(sundayBtn);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.id = 'schedule-add-btn';
    addBtn.className = 'btn-notion-new';
    addBtn.dataset.scheduleAction = 'add-new';
    addBtn.appendChild(iconPlus(14));
    const addLbl = document.createElement('span');
    addLbl.textContent = 'Tambah Jadwal';
    addBtn.appendChild(addLbl);
    actionsGroup.appendChild(addBtn);

    dom.scheduleSummaryBar.appendChild(statsGroup);
    dom.scheduleSummaryBar.appendChild(actionsGroup);
  }

  const isEmpty = items.length === 0;
  if (dom.scheduleEmptyState) dom.scheduleEmptyState.hidden = !isEmpty;
  if (dom.scheduleDesktopGrid) dom.scheduleDesktopGrid.hidden = isEmpty;
  if (dom.scheduleMobileTabs) dom.scheduleMobileTabs.hidden = isEmpty;
  if (dom.scheduleMobileList) dom.scheduleMobileList.hidden = isEmpty;
  if (isEmpty) return;

  // Desktop Grid (Senin - Sabtu, opsional Minggu)
  const visibleDesktopDays = showSunday
    ? SCHEDULE_DAYS
    : SCHEDULE_DAYS.filter((d) => d.day !== 7);

  if (dom.scheduleDesktopGrid) {
    dom.scheduleDesktopGrid.classList.toggle('has-sunday', showSunday);
    dom.scheduleDesktopGrid.replaceChildren();

    visibleDesktopDays.forEach((dayMeta) => {
      const dayItems = getScheduleByDay(dayMeta.day, items);
      const col = document.createElement('section');
      col.className = `schedule-day-col${dayMeta.day === todayDay ? ' is-today' : ''}`;
      col.dataset.day = String(dayMeta.day);
      col.setAttribute('aria-label', `Jadwal hari ${dayMeta.full}`);

      const colHeader = document.createElement('div');
      colHeader.className = 'schedule-day-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'schedule-day-title-wrap';

      const dayName = document.createElement('h3');
      dayName.className = 'schedule-day-name';
      dayName.textContent = dayMeta.full;
      titleWrap.appendChild(dayName);

      if (dayMeta.day === todayDay) {
        const todayTag = document.createElement('span');
        todayTag.className = 'schedule-today-tag';
        todayTag.textContent = 'Hari Ini';
        titleWrap.appendChild(todayTag);
      }

      const rightWrap = document.createElement('div');
      rightWrap.className = 'schedule-day-header-actions';

      const countSpan = document.createElement('span');
      countSpan.className = 'schedule-day-count mono';
      countSpan.textContent = String(dayItems.length);
      rightWrap.appendChild(countSpan);

      const quickAddBtn = document.createElement('button');
      quickAddBtn.type = 'button';
      quickAddBtn.className = 'icon-btn schedule-day-add-btn';
      quickAddBtn.dataset.scheduleAction = 'add-day';
      quickAddBtn.dataset.day = String(dayMeta.day);
      quickAddBtn.title = `Tambah jadwal hari ${dayMeta.full}`;
      quickAddBtn.setAttribute('aria-label', `Tambah jadwal hari ${dayMeta.full}`);
      quickAddBtn.appendChild(iconPlus(14));
      rightWrap.appendChild(quickAddBtn);

      colHeader.appendChild(titleWrap);
      colHeader.appendChild(rightWrap);
      col.appendChild(colHeader);

      const cardsWrap = document.createElement('div');
      cardsWrap.className = 'schedule-day-cards';
      if (dayItems.length === 0) {
        const emptyCol = document.createElement('div');
        emptyCol.className = 'schedule-day-empty';
        emptyCol.textContent = 'Kosong';
        cardsWrap.appendChild(emptyCol);
      } else {
        dayItems.forEach((cls) => {
          cardsWrap.appendChild(
            createScheduleCardElement(cls, {
              todayItems,
              conflictIds,
              compact: false,
            })
          );
        });
      }
      col.appendChild(cardsWrap);
      dom.scheduleDesktopGrid.appendChild(col);
    });
  }

  // Mobile Day Tabs & Vertical List (<= 768px)
  const includeMobileSunday = showSunday || sundayItemsCount > 0 || todayDay === 7;
  const visibleMobileDays = includeMobileSunday
    ? SCHEDULE_DAYS
    : SCHEDULE_DAYS.filter((d) => d.day !== 7);

  if (!visibleMobileDays.some((d) => d.day === ui.scheduleSelectedDay)) {
    ui.scheduleSelectedDay = todayDay <= 6 ? todayDay : 1;
  }

  if (dom.scheduleMobileTabs) {
    dom.scheduleMobileTabs.classList.toggle('has-sunday', includeMobileSunday);
    dom.scheduleMobileTabs.replaceChildren();

    visibleMobileDays.forEach((dayMeta) => {
      const hasClasses = items.some((c) => c.day === dayMeta.day);
      const isSelected = ui.scheduleSelectedDay === dayMeta.day;
      const isToday = dayMeta.day === todayDay;

      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = `schedule-mobile-tab${isSelected ? ' is-active' : ''}${isToday ? ' is-today' : ''}`;
      tab.dataset.scheduleAction = 'select-day';
      tab.dataset.day = String(dayMeta.day);
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(isSelected));

      const shortLbl = document.createElement('span');
      shortLbl.textContent = dayMeta.short;
      tab.appendChild(shortLbl);

      if (hasClasses) {
        const dot = document.createElement('span');
        dot.className = 'schedule-tab-dot';
        dot.setAttribute('aria-hidden', 'true');
        tab.appendChild(dot);
      }
      dom.scheduleMobileTabs.appendChild(tab);
    });
  }

  if (dom.scheduleMobileList) {
    dom.scheduleMobileList.replaceChildren();
    const activeDayMeta = getDayMeta(ui.scheduleSelectedDay);
    const activeDayItems = getScheduleByDay(ui.scheduleSelectedDay, items);

    if (activeDayItems.length === 0) {
      const emptyDay = document.createElement('div');
      emptyDay.className = 'schedule-mobile-empty';

      const msg = document.createElement('p');
      msg.className = 'schedule-mobile-empty-text';
      msg.textContent = `Belum ada kelas pada hari ${activeDayMeta.full}.`;
      emptyDay.appendChild(msg);

      const addDayBtn = document.createElement('button');
      addDayBtn.type = 'button';
      addDayBtn.className = 'btn-outline';
      addDayBtn.dataset.scheduleAction = 'add-day';
      addDayBtn.dataset.day = String(activeDayMeta.day);
      addDayBtn.appendChild(iconPlus(14));
      const lbl = document.createElement('span');
      lbl.textContent = `Tambah Jadwal ${activeDayMeta.full}`;
      addDayBtn.appendChild(lbl);
      emptyDay.appendChild(addDayBtn);

      dom.scheduleMobileList.appendChild(emptyDay);
    } else {
      activeDayItems.forEach((cls) => {
        dom.scheduleMobileList.appendChild(
          createScheduleCardElement(cls, {
            todayItems,
            conflictIds,
            compact: false,
          })
        );
      });
    }
  }
}

// =========================================
// Schedule Side Peek Drawer (Detail & Form)
// =========================================
export function openSchedulePeekDrawer(scheduleId) {
  const cls = (state.classSchedule || []).find((c) => c.id === scheduleId);
  if (!cls) return;

  hooks.closePopover();
  hooks.closePeekDrawer();
  window.clearTimeout(ui.schedulePeekCloseTimer);

  ui.scheduleFormState = {
    open: false,
    mode: 'create',
    editingId: null,
    initialDay: null,
  };
  ui.activeSchedulePeekId = scheduleId;

  if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.hidden = false;
  if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.hidden = false;
  renderSchedulePeekDrawer();

  window.requestAnimationFrame(() => {
    if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.classList.add('is-open');
    if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.classList.add('is-open');
  });
}

export function openScheduleFormDrawer({ mode = 'create', scheduleId = null, initialDay = null } = {}) {
  hooks.closePopover();
  hooks.closePeekDrawer();
  window.clearTimeout(ui.schedulePeekCloseTimer);

  ui.activeSchedulePeekId = null;
  ui.scheduleFormState = {
    open: true,
    mode: mode === 'edit' && scheduleId ? 'edit' : 'create',
    editingId: mode === 'edit' ? scheduleId : null,
    initialDay: initialDay || ui.scheduleSelectedDay || getLocalDayOfWeek(),
  };

  if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.hidden = false;
  if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.hidden = false;
  renderSchedulePeekDrawer();

  window.requestAnimationFrame(() => {
    if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.classList.add('is-open');
    if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.classList.add('is-open');
    const courseInput = dom.schedulePeekBody
      ? dom.schedulePeekBody.querySelector('#schedule-form-course')
      : null;
    if (courseInput) courseInput.focus();
  });
}

export function closeSchedulePeekDrawer() {
  if (!ui.activeSchedulePeekId && !ui.scheduleFormState.open && dom.schedulePeekDrawer?.hidden) return;
  hooks.closePopover();
  ui.activeSchedulePeekId = null;
  ui.scheduleFormState = {
    open: false,
    mode: 'create',
    editingId: null,
    initialDay: null,
  };

  if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.classList.remove('is-open');
  if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.classList.remove('is-open');
  window.clearTimeout(ui.schedulePeekCloseTimer);
  ui.schedulePeekCloseTimer = window.setTimeout(() => {
    if (!ui.activeSchedulePeekId && !ui.scheduleFormState.open) {
      if (dom.schedulePeekBackdrop) dom.schedulePeekBackdrop.hidden = true;
      if (dom.schedulePeekDrawer) dom.schedulePeekDrawer.hidden = true;
    }
  }, 200);
}

function createPropRow(iconEl, labelText, valueNode) {
  const row = document.createElement('div');
  row.className = 'prop-row';

  const label = document.createElement('div');
  label.className = 'prop-label';
  label.appendChild(iconEl);
  const lblSpan = document.createElement('span');
  lblSpan.textContent = labelText;
  label.appendChild(lblSpan);

  const val = document.createElement('div');
  val.className = 'prop-value';
  val.appendChild(valueNode);

  row.appendChild(label);
  row.appendChild(val);
  return row;
}

function renderScheduleDetailBody(cls) {
  if (!dom.schedulePeekBody) return;
  dom.schedulePeekBody.replaceChildren();

  const colorStyle = resolveScheduleColorStyle(cls.color, state.theme);
  const todayItems = getTodayScheduleItems();
  const rtInfo = getClassRealTimeInfo(cls, todayItems);
  const dayMeta = getDayMeta(cls.day);
  const roomInfo = formatRoomInfo(cls.room);
  const conflicts = findScheduleConflicts({
    day: cls.day,
    startTime: cls.startTime,
    endTime: cls.endTime,
    excludeId: cls.id,
  });

  // Header: Color dot + Course Title + Live badge
  const titleWrap = document.createElement('div');
  titleWrap.className = 'schedule-peek-header';

  const titleTop = document.createElement('div');
  titleTop.className = 'schedule-peek-title-row';

  const colorDot = document.createElement('span');
  colorDot.className = 'schedule-peek-color-dot';
  colorDot.style.backgroundColor = colorStyle.barColor;
  colorDot.setAttribute('aria-hidden', 'true');
  titleTop.appendChild(colorDot);

  const titleEl = document.createElement('h2');
  titleEl.id = 'schedule-peek-title';
  titleEl.className = 'peek-title schedule-peek-title';
  titleEl.textContent = cls.courseName;
  titleTop.appendChild(titleEl);
  titleWrap.appendChild(titleTop);

  const liveBadge = createLiveBadgeElement(rtInfo);
  if (liveBadge) {
    const badgeRow = document.createElement('div');
    badgeRow.className = 'schedule-peek-status-row';
    badgeRow.appendChild(liveBadge);
    titleWrap.appendChild(badgeRow);
  }
  dom.schedulePeekBody.appendChild(titleWrap);

  // Soft Conflict Warning Banner if overlapping
  if (conflicts.length > 0) {
    const banner = document.createElement('div');
    banner.className = 'schedule-banner schedule-banner--warning';
    banner.setAttribute('role', 'status');
    banner.appendChild(iconAlertTriangle(16));
    const names = conflicts.map((c) => `${c.courseName} (${c.startTime}–${c.endTime})`).join(', ');
    const txt = document.createElement('span');
    txt.textContent = `Jadwal ini bentrok dengan: ${names}.`;
    banner.appendChild(txt);
    dom.schedulePeekBody.appendChild(banner);
  }

  // 2-Column Properties
  const props = document.createElement('section');
  props.className = 'page-properties peek-props';
  props.setAttribute('aria-label', 'Properti jadwal kelas');

  const timeVal = document.createElement('span');
  timeVal.className = 'mono';
  timeVal.textContent = `${dayMeta.full}, ${cls.startTime} – ${cls.endTime}`;
  props.appendChild(createPropRow(iconClock(14), 'Hari & Jam', timeVal));

  // Room / Link
  const roomWrap = document.createElement('div');
  roomWrap.className = 'schedule-room-actions';
  if (!roomInfo.text) {
    const emptyRoom = document.createElement('span');
    emptyRoom.className = 'schedule-muted-val';
    emptyRoom.textContent = 'Belum diatur';
    roomWrap.appendChild(emptyRoom);
  } else if (roomInfo.isLink) {
    const linkVal = document.createElement('span');
    linkVal.className = 'schedule-room-url mono';
    linkVal.textContent = roomInfo.shortLabel;
    linkVal.title = roomInfo.href;
    roomWrap.appendChild(linkVal);

    const openAnchor = document.createElement('a');
    openAnchor.className = 'btn-outline schedule-inline-btn';
    openAnchor.href = roomInfo.href;
    openAnchor.target = '_blank';
    openAnchor.rel = 'noopener noreferrer';
    openAnchor.appendChild(iconExternalLink(14));
    const openLbl = document.createElement('span');
    openLbl.textContent = 'Buka Link';
    openAnchor.appendChild(openLbl);
    roomWrap.appendChild(openAnchor);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-outline schedule-inline-btn';
    copyBtn.appendChild(iconCopy(14));
    const copyLbl = document.createElement('span');
    copyLbl.textContent = 'Salin';
    copyBtn.appendChild(copyLbl);
    copyBtn.addEventListener('click', async () => {
      const ok = await copyTextToClipboard(roomInfo.href);
      hooks.showToast(ok ? 'Link kelas disalin ke clipboard.' : 'Gagal menyalin link.', ok ? 'success' : 'warning');
    });
    roomWrap.appendChild(copyBtn);
  } else {
    const roomTxt = document.createElement('span');
    roomTxt.textContent = roomInfo.text;
    roomWrap.appendChild(roomTxt);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-outline schedule-inline-btn';
    copyBtn.appendChild(iconCopy(14));
    const copyLbl = document.createElement('span');
    copyLbl.textContent = 'Salin';
    copyBtn.appendChild(copyLbl);
    copyBtn.addEventListener('click', async () => {
      const ok = await copyTextToClipboard(roomInfo.text);
      hooks.showToast(ok ? 'Info ruang disalin ke clipboard.' : 'Gagal menyalin.', ok ? 'success' : 'warning');
    });
    roomWrap.appendChild(copyBtn);
  }
  props.appendChild(createPropRow(iconMapPin(14), 'Ruang / Link', roomWrap));

  const lecturerVal = document.createElement('span');
  if (cls.lecturer) {
    lecturerVal.textContent = cls.lecturer;
  } else {
    lecturerVal.className = 'schedule-muted-val';
    lecturerVal.textContent = 'Belum diisi';
  }
  props.appendChild(createPropRow(iconUser(14), 'Pengajar', lecturerVal));

  const creditsVal = document.createElement('span');
  if (cls.credits) {
    creditsVal.className = 'mono';
    creditsVal.textContent = `${formatCredits(cls.credits)} SKS`;
  } else {
    creditsVal.className = 'schedule-muted-val';
    creditsVal.textContent = 'Tidak diisi';
  }
  props.appendChild(createPropRow(iconBookOpen(14), 'Bobot SKS', creditsVal));

  const folderVal = document.createElement('span');
  const linkedFolder = cls.folderId ? state.folders.find((f) => f.id === cls.folderId) : null;
  if (linkedFolder) {
    folderVal.className = 'schedule-folder-badge';
    folderVal.appendChild(createFolderDot(linkedFolder.color));
    const fTxt = document.createElement('span');
    fTxt.textContent = linkedFolder.name;
    folderVal.appendChild(fTxt);
  } else {
    folderVal.className = 'schedule-muted-val';
    folderVal.textContent = 'Tidak ditautkan';
  }
  props.appendChild(createPropRow(iconFile(14), 'Folder', folderVal));

  dom.schedulePeekBody.appendChild(props);

  // Quick Workspace Actions (+ Buat Tugas & + Buat Catatan)
  const hr1 = document.createElement('hr');
  hr1.className = 'notion-divider';
  dom.schedulePeekBody.appendChild(hr1);

  const quickSec = document.createElement('section');
  quickSec.className = 'peek-section';
  quickSec.setAttribute('aria-label', 'Aksi cepat workspace');

  const quickTitle = document.createElement('h3');
  quickTitle.className = 'peek-section-title';
  quickTitle.textContent = 'Aksi Cepat Workspace';
  quickSec.appendChild(quickTitle);

  const quickActions = document.createElement('div');
  quickActions.className = 'schedule-quick-actions';

  const makeTaskBtn = document.createElement('button');
  makeTaskBtn.type = 'button';
  makeTaskBtn.id = 'schedule-create-task-btn';
  makeTaskBtn.className = 'btn-notion-new';
  makeTaskBtn.appendChild(iconCheckSquare(14));
  const taskLbl = document.createElement('span');
  taskLbl.textContent = '+ Buat Tugas';
  makeTaskBtn.appendChild(taskLbl);
  makeTaskBtn.addEventListener('click', () => createTaskFromSchedule(cls.id));

  const makeNoteBtn = document.createElement('button');
  makeNoteBtn.type = 'button';
  makeNoteBtn.id = 'schedule-create-note-btn';
  makeNoteBtn.className = 'btn-outline';
  makeNoteBtn.appendChild(iconFile(14));
  const noteLbl = document.createElement('span');
  noteLbl.textContent = '+ Buat Catatan';
  makeNoteBtn.appendChild(noteLbl);
  makeNoteBtn.addEventListener('click', () => createNoteFromSchedule(cls.id));

  quickActions.appendChild(makeTaskBtn);
  quickActions.appendChild(makeNoteBtn);
  quickSec.appendChild(quickActions);
  dom.schedulePeekBody.appendChild(quickSec);

  // Notes section
  const hr2 = document.createElement('hr');
  hr2.className = 'notion-divider';
  dom.schedulePeekBody.appendChild(hr2);

  const notesSec = document.createElement('section');
  notesSec.className = 'peek-section';
  const notesTitle = document.createElement('h3');
  notesTitle.className = 'peek-section-title';
  notesTitle.appendChild(iconFile(14));
  const nLbl = document.createElement('span');
  nLbl.textContent = 'Catatan Kelas';
  notesTitle.appendChild(nLbl);
  notesSec.appendChild(notesTitle);

  const notesBox = document.createElement('div');
  notesBox.className = `schedule-peek-notes${cls.notes && cls.notes.trim() ? '' : ' is-empty'}`;
  notesBox.textContent =
    cls.notes && cls.notes.trim()
      ? cls.notes
      : 'Belum ada catatan untuk mata kuliah ini. Klik Edit untuk menambahkan silabus ringkas atau pengingat.';
  notesSec.appendChild(notesBox);
  dom.schedulePeekBody.appendChild(notesSec);
}

function renderScheduleFormBody() {
  if (!dom.schedulePeekBody) return;
  dom.schedulePeekBody.replaceChildren();

  const isEdit = ui.scheduleFormState.mode === 'edit';
  const editingCls = isEdit
    ? (state.classSchedule || []).find((c) => c.id === ui.scheduleFormState.editingId)
    : null;
  if (isEdit && !editingCls) {
    closeSchedulePeekDrawer();
    return;
  }

  const draft = {
    courseName: editingCls ? editingCls.courseName : '',
    day: editingCls ? editingCls.day : (ui.scheduleFormState.initialDay || getLocalDayOfWeek()),
    startTime: editingCls ? editingCls.startTime : '08:00',
    endTime: editingCls ? editingCls.endTime : '09:40',
    room: editingCls ? editingCls.room : '',
    lecturer: editingCls ? editingCls.lecturer : '',
    credits: editingCls && editingCls.credits ? String(editingCls.credits) : '',
    color: editingCls ? editingCls.color : 'ocean',
    folderId:
      editingCls
        ? editingCls.folderId
        : state.activeFolderId !== 'all' && state.folders.some((f) => f.id === state.activeFolderId)
          ? state.activeFolderId
          : null,
    notes: editingCls ? editingCls.notes : '',
  };

  const form = document.createElement('form');
  form.className = 'schedule-form';
  form.noValidate = true;

  // Heading inside drawer
  const formHeading = document.createElement('h2');
  formHeading.id = 'schedule-peek-title';
  formHeading.className = 'peek-title schedule-form-heading';
  formHeading.textContent = isEdit ? 'Edit Jadwal Kelas' : 'Tambah Jadwal Kelas';
  form.appendChild(formHeading);

  // Course Name
  const courseField = document.createElement('div');
  courseField.className = 'schedule-field';
  const courseLabel = document.createElement('label');
  courseLabel.className = 'schedule-field-label';
  courseLabel.htmlFor = 'schedule-form-course';
  courseLabel.textContent = 'Nama Mata Kuliah *';
  const courseInput = document.createElement('input');
  courseInput.type = 'text';
  courseInput.id = 'schedule-form-course';
  courseInput.className = 'schedule-input';
  courseInput.maxLength = 80;
  courseInput.placeholder = 'Contoh: Algoritma & Struktur Data';
  courseInput.autocomplete = 'off';
  courseInput.value = draft.courseName;
  courseField.appendChild(courseLabel);
  courseField.appendChild(courseInput);
  form.appendChild(courseField);

  // Day Selector (7 Pills, custom controls only)
  const dayField = document.createElement('div');
  dayField.className = 'schedule-field';
  const dayLabel = document.createElement('span');
  dayLabel.className = 'schedule-field-label';
  dayLabel.textContent = 'Hari *';
  const dayPills = document.createElement('div');
  dayPills.className = 'schedule-day-pills';
  dayPills.setAttribute('role', 'radiogroup');
  dayPills.setAttribute('aria-label', 'Pilih hari kelas');

  // Banners (Validation & Conflict)
  const errorBanner = document.createElement('div');
  errorBanner.id = 'schedule-form-error';
  errorBanner.className = 'schedule-banner schedule-banner--error';
  errorBanner.setAttribute('role', 'alert');
  errorBanner.hidden = true;

  const conflictBanner = document.createElement('div');
  conflictBanner.id = 'schedule-form-conflict';
  conflictBanner.className = 'schedule-banner schedule-banner--warning';
  conflictBanner.setAttribute('role', 'status');
  conflictBanner.hidden = true;

  function updateDayPillsUI() {
    dayPills.querySelectorAll('[data-day-choice]').forEach((btn) => {
      const active = Number(btn.dataset.dayChoice) === draft.day;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  // Time fields (Formatted HH:MM + Custom Time Popover)
  const timeRow = document.createElement('div');
  timeRow.className = 'schedule-time-row';

  function buildTimeField({ id, label, initialValue, isEnd }) {
    const wrap = document.createElement('div');
    wrap.className = 'schedule-field';

    const lbl = document.createElement('label');
    lbl.className = 'schedule-field-label';
    lbl.htmlFor = id;
    lbl.textContent = label;

    const inputWrap = document.createElement('div');
    inputWrap.className = 'schedule-time-input-wrap';

    const input = document.createElement('input');
    input.type = 'text';
    input.id = id;
    input.className = 'schedule-input schedule-time-input mono';
    input.maxLength = 5;
    input.placeholder = isEnd ? '09:40' : '08:00';
    input.autocomplete = 'off';
    input.setAttribute('inputmode', 'numeric');
    input.value = initialValue;

    const popBtn = document.createElement('button');
    popBtn.type = 'button';
    popBtn.className = 'icon-btn schedule-time-pop-btn';
    popBtn.title = `Pilih ${label.toLowerCase()} dari daftar`;
    popBtn.setAttribute('aria-label', `Pilih ${label.toLowerCase()}`);
    popBtn.setAttribute('aria-haspopup', 'menu');
    popBtn.appendChild(iconClock(14));

    inputWrap.appendChild(input);
    inputWrap.appendChild(popBtn);
    wrap.appendChild(lbl);
    wrap.appendChild(inputWrap);
    return { wrap, input, popBtn };
  }

  const startFieldObj = buildTimeField({
    id: 'schedule-form-start',
    label: 'Jam Mulai *',
    initialValue: draft.startTime,
    isEnd: false,
  });
  const endFieldObj = buildTimeField({
    id: 'schedule-form-end',
    label: 'Jam Selesai *',
    initialValue: draft.endTime,
    isEnd: true,
  });

  function refreshFormChecks(showTimeError = false) {
    const sNorm = normalizeTimeHHMM(startFieldObj.input.value);
    const eNorm = normalizeTimeHHMM(endFieldObj.input.value);

    errorBanner.hidden = true;
    errorBanner.replaceChildren();

    if (showTimeError && (!sNorm || !eNorm)) {
      errorBanner.hidden = false;
      errorBanner.appendChild(iconAlertTriangle(16));
      const msg = document.createElement('span');
      msg.textContent = 'Format jam harus HH:MM yang valid (00:00 – 23:59).';
      errorBanner.appendChild(msg);
    } else if (sNorm && eNorm) {
      const sM = parseTimeToMinutes(sNorm);
      const eM = parseTimeToMinutes(eNorm);
      if (eM <= sM) {
        errorBanner.hidden = false;
        errorBanner.appendChild(iconAlertTriangle(16));
        const msg = document.createElement('span');
        msg.textContent = 'Jam selesai harus lebih besar dari jam mulai.';
        errorBanner.appendChild(msg);
      }
    }

    const conflicts =
      sNorm && eNorm
        ? findScheduleConflicts({
            day: draft.day,
            startTime: sNorm,
            endTime: eNorm,
            excludeId: editingCls ? editingCls.id : null,
          })
        : [];

    conflictBanner.replaceChildren();
    if (conflicts.length > 0) {
      conflictBanner.hidden = false;
      conflictBanner.appendChild(iconAlertTriangle(16));
      const names = conflicts.map((c) => `${c.courseName} (${c.startTime}–${c.endTime})`).join(', ');
      const txt = document.createElement('span');
      txt.textContent = `Peringatan bentrok di hari ${getDayMeta(draft.day).full}: bertabrakan dengan ${names}.`;
      conflictBanner.appendChild(txt);
    } else {
      conflictBanner.hidden = true;
    }
  }

  SCHEDULE_DAYS.forEach((d) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'schedule-day-pill';
    btn.dataset.dayChoice = String(d.day);
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-label', d.full);
    btn.textContent = d.short;
    btn.addEventListener('click', () => {
      draft.day = d.day;
      updateDayPillsUI();
      refreshFormChecks(false);
    });
    dayPills.appendChild(btn);
  });
  updateDayPillsUI();
  dayField.appendChild(dayLabel);
  dayField.appendChild(dayPills);
  form.appendChild(dayField);

  timeRow.appendChild(startFieldObj.wrap);
  timeRow.appendChild(endFieldObj.wrap);
  form.appendChild(timeRow);

  // Quick Duration Chips
  const durRow = document.createElement('div');
  durRow.className = 'schedule-duration-chips';
  const durLabel = document.createElement('span');
  durLabel.className = 'schedule-duration-label';
  durLabel.textContent = 'Durasi cepat:';
  durRow.appendChild(durLabel);

  [50, 90, 100, 120].forEach((mins) => {
    const dBtn = document.createElement('button');
    dBtn.type = 'button';
    dBtn.className = 'schedule-duration-chip mono';
    dBtn.textContent = `+${mins}m`;
    dBtn.addEventListener('click', () => {
      const sNorm = normalizeTimeHHMM(startFieldObj.input.value) || '08:00';
      startFieldObj.input.value = sNorm;
      draft.startTime = sNorm;
      const sM = parseTimeToMinutes(sNorm) ?? 480;
      const nextEnd = formatMinutesToHHMM(Math.min(1439, sM + mins));
      endFieldObj.input.value = nextEnd;
      draft.endTime = nextEnd;
      refreshFormChecks(true);
    });
    durRow.appendChild(dBtn);
  });
  form.appendChild(durRow);

  [startFieldObj, endFieldObj].forEach((fieldObj, idx) => {
    const isEnd = idx === 1;
    fieldObj.input.addEventListener('input', () => {
      refreshFormChecks(false);
    });
    fieldObj.input.addEventListener('blur', () => {
      const norm = normalizeTimeHHMM(fieldObj.input.value);
      if (norm) {
        fieldObj.input.value = norm;
        if (isEnd) draft.endTime = norm;
        else draft.startTime = norm;
      }
      refreshFormChecks(true);
    });
    fieldObj.popBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hooks.openScheduleTimePopover({
        triggerEl: fieldObj.popBtn,
        currentValue: normalizeTimeHHMM(fieldObj.input.value) || (isEnd ? '09:40' : '08:00'),
        referenceStartTime: isEnd ? normalizeTimeHHMM(startFieldObj.input.value) : null,
        onSelect: (pickedHHMM) => {
          fieldObj.input.value = pickedHHMM;
          if (isEnd) draft.endTime = pickedHHMM;
          else draft.startTime = pickedHHMM;
          refreshFormChecks(true);
        },
      });
    });
  });

  form.appendChild(errorBanner);
  form.appendChild(conflictBanner);

  // Room / Online Link
  const roomField = document.createElement('div');
  roomField.className = 'schedule-field';
  const roomLabel = document.createElement('label');
  roomLabel.className = 'schedule-field-label';
  roomLabel.htmlFor = 'schedule-form-room';
  roomLabel.textContent = 'Ruang / Link Kelas Online';
  const roomInput = document.createElement('input');
  roomInput.type = 'text';
  roomInput.id = 'schedule-form-room';
  roomInput.className = 'schedule-input';
  roomInput.maxLength = 200;
  roomInput.placeholder = 'Contoh: Lab Komputer 2 atau https://meet.google.com/...';
  roomInput.autocomplete = 'off';
  roomInput.value = draft.room;
  roomField.appendChild(roomLabel);
  roomField.appendChild(roomInput);
  form.appendChild(roomField);

  // Lecturer & SKS Row
  const twoCol = document.createElement('div');
  twoCol.className = 'schedule-time-row';

  const lecField = document.createElement('div');
  lecField.className = 'schedule-field';
  const lecLabel = document.createElement('label');
  lecLabel.className = 'schedule-field-label';
  lecLabel.htmlFor = 'schedule-form-lecturer';
  lecLabel.textContent = 'Pengajar (Opsional)';
  const lecInput = document.createElement('input');
  lecInput.type = 'text';
  lecInput.id = 'schedule-form-lecturer';
  lecInput.className = 'schedule-input';
  lecInput.maxLength = 80;
  lecInput.placeholder = 'Nama dosen / pengajar';
  lecInput.autocomplete = 'off';
  lecInput.value = draft.lecturer;
  lecField.appendChild(lecLabel);
  lecField.appendChild(lecInput);

  const sksField = document.createElement('div');
  sksField.className = 'schedule-field';
  const sksLabel = document.createElement('label');
  sksLabel.className = 'schedule-field-label';
  sksLabel.htmlFor = 'schedule-form-credits';
  sksLabel.textContent = 'SKS (Opsional)';
  const sksInput = document.createElement('input');
  sksInput.type = 'number';
  sksInput.id = 'schedule-form-credits';
  sksInput.className = 'schedule-input mono';
  sksInput.min = '0.5';
  sksInput.max = '24';
  sksInput.step = '0.5';
  sksInput.placeholder = '3';
  sksInput.value = draft.credits;
  sksField.appendChild(sksLabel);
  sksField.appendChild(sksInput);

  twoCol.appendChild(lecField);
  twoCol.appendChild(sksField);
  form.appendChild(twoCol);

  // Color Picker (6 Matte + Custom <input type="color"> & Hex)
  const colorField = document.createElement('div');
  colorField.className = 'schedule-field';
  const colorLabel = document.createElement('span');
  colorLabel.className = 'schedule-field-label';
  colorLabel.textContent = 'Warna Kelas';
  colorField.appendChild(colorLabel);

  const colorPickerWrap = document.createElement('div');
  colorPickerWrap.className = 'folder-picker-row';
  const colorRow = document.createElement('div');
  colorRow.className = 'folder-color-row';
  colorRow.setAttribute('role', 'radiogroup');
  colorRow.setAttribute('aria-label', 'Pilih warna kelas');

  const customGroup = document.createElement('div');
  customGroup.className = 'inline-custom-color-group';
  const customWrap = document.createElement('label');
  customWrap.className = 'inline-color-picker-wrap';
  customWrap.title = 'Warna kustom kelas';

  const colorInput = document.createElement('input');
  colorInput.type = 'color';
  colorInput.className = 'inline-color-picker';
  colorInput.value = (normalizeHexColor(draft.color) || '#2383E2').toLowerCase();
  colorInput.setAttribute('aria-label', 'Pilih warna kustom kelas');
  customWrap.appendChild(colorInput);

  const hexInput = document.createElement('input');
  hexInput.type = 'text';
  hexInput.id = 'schedule-form-hex';
  hexInput.className = 'inline-hex-input mono';
  hexInput.maxLength = 7;
  hexInput.placeholder = '#2383E2';
  hexInput.value = normalizeHexColor(draft.color) || '';
  hexInput.autocomplete = 'off';
  hexInput.spellcheck = false;
  hexInput.setAttribute('aria-label', 'Kode Hex warna kelas');

  function syncColorSelection() {
    colorRow.querySelectorAll('.folder-color-choice').forEach((btn) => {
      const active = btn.dataset.schedColorChoice === draft.color;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', String(active));
    });
    const hex = normalizeHexColor(draft.color);
    customWrap.classList.toggle('is-selected', Boolean(hex));
    if (hex) {
      colorInput.value = hex.toLowerCase();
      if (document.activeElement !== hexInput) hexInput.value = hex;
    }
  }

  SCHEDULE_COLORS.forEach((col) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'folder-color-choice';
    btn.dataset.schedColorChoice = col.key;
    btn.title = col.label;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-label', col.label);
    const dot = document.createElement('span');
    dot.className = `cat-color-dot cat-color-dot--${col.key}`;
    btn.appendChild(dot);
    btn.addEventListener('click', () => {
      draft.color = col.key;
      hexInput.value = '';
      syncColorSelection();
    });
    colorRow.appendChild(btn);
  });

  colorInput.addEventListener('input', () => {
    const norm = normalizeHexColor(colorInput.value);
    if (norm) {
      draft.color = norm;
      hexInput.value = norm;
      syncColorSelection();
    }
  });
  hexInput.addEventListener('input', () => {
    const norm = normalizeHexColor(hexInput.value);
    if (norm) {
      draft.color = norm;
      colorInput.value = norm.toLowerCase();
      syncColorSelection();
    }
  });

  customGroup.appendChild(customWrap);
  customGroup.appendChild(hexInput);
  syncColorSelection();
  colorPickerWrap.appendChild(colorRow);
  colorPickerWrap.appendChild(customGroup);
  colorField.appendChild(colorPickerWrap);
  form.appendChild(colorField);

  // Folder Link Pills (custom pills)
  const folderField = document.createElement('div');
  folderField.className = 'schedule-field';
  const folderLabel = document.createElement('span');
  folderLabel.className = 'schedule-field-label';
  folderLabel.textContent = 'Tautkan ke Folder (Opsional)';
  folderField.appendChild(folderLabel);

  const folderPills = document.createElement('div');
  folderPills.className = 'schedule-folder-pills';

  function syncFolderPills() {
    folderPills.querySelectorAll('[data-folder-choice]').forEach((btn) => {
      const targetVal = btn.dataset.folderChoice === 'none' ? null : btn.dataset.folderChoice;
      const active = draft.folderId === targetVal;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  const noneFolderBtn = document.createElement('button');
  noneFolderBtn.type = 'button';
  noneFolderBtn.className = 'schedule-folder-pill';
  noneFolderBtn.dataset.folderChoice = 'none';
  noneFolderBtn.textContent = 'Tidak ada';
  noneFolderBtn.addEventListener('click', () => {
    draft.folderId = null;
    syncFolderPills();
  });
  folderPills.appendChild(noneFolderBtn);

  state.folders.forEach((f) => {
    const fBtn = document.createElement('button');
    fBtn.type = 'button';
    fBtn.className = 'schedule-folder-pill';
    fBtn.dataset.folderChoice = f.id;
    fBtn.appendChild(createFolderDot(f.color));
    const lbl = document.createElement('span');
    lbl.textContent = f.name;
    fBtn.appendChild(lbl);
    fBtn.addEventListener('click', () => {
      draft.folderId = f.id;
      syncFolderPills();
    });
    folderPills.appendChild(fBtn);
  });
  syncFolderPills();
  folderField.appendChild(folderPills);
  form.appendChild(folderField);

  // Notes
  const notesField = document.createElement('div');
  notesField.className = 'schedule-field';
  const notesLabel = document.createElement('label');
  notesLabel.className = 'schedule-field-label';
  notesLabel.htmlFor = 'schedule-form-notes';
  notesLabel.textContent = 'Catatan (Opsional)';
  const notesTextarea = document.createElement('textarea');
  notesTextarea.id = 'schedule-form-notes';
  notesTextarea.className = 'notion-doc-textarea schedule-notes-textarea';
  notesTextarea.rows = 3;
  notesTextarea.maxLength = 2000;
  notesTextarea.placeholder = 'Catatan kelas, kode kelas, atau link materi...';
  notesTextarea.value = draft.notes;
  notesTextarea.addEventListener('input', () => autoResizeTextarea(notesTextarea, 84));
  notesField.appendChild(notesLabel);
  notesField.appendChild(notesTextarea);
  form.appendChild(notesField);

  // Actions
  const actions = document.createElement('div');
  actions.className = 'schedule-form-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-outline';
  cancelBtn.textContent = 'Batal';
  cancelBtn.addEventListener('click', () => {
    if (isEdit && editingCls) {
      openSchedulePeekDrawer(editingCls.id);
    } else {
      closeSchedulePeekDrawer();
    }
  });

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.id = 'schedule-form-submit';
  saveBtn.className = 'btn-notion-new';
  saveBtn.textContent = isEdit ? 'Simpan Perubahan' : 'Simpan Jadwal';

  actions.appendChild(cancelBtn);
  actions.appendChild(saveBtn);
  form.appendChild(actions);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const typedHex = normalizeHexColor(hexInput.value);
    if (typedHex) draft.color = typedHex;

    const payload = {
      courseName: courseInput.value,
      day: draft.day,
      startTime: startFieldObj.input.value,
      endTime: endFieldObj.input.value,
      room: roomInput.value,
      lecturer: lecInput.value,
      credits: sksInput.value,
      color: draft.color,
      folderId: draft.folderId,
      notes: notesTextarea.value,
    };

    const validation = validateScheduleInput(payload);
    if (!validation.valid) {
      errorBanner.hidden = false;
      errorBanner.replaceChildren();
      errorBanner.appendChild(iconAlertTriangle(16));
      const msg = document.createElement('span');
      msg.textContent = validation.error;
      errorBanner.appendChild(msg);
      return;
    }

    if (isEdit && editingCls) {
      const updated = updateScheduleItem(editingCls.id, payload);
      if (updated) {
        openSchedulePeekDrawer(updated.id);
      }
    } else {
      const created = createScheduleItem(payload);
      if (created) {
        closeSchedulePeekDrawer();
      }
    }
  });

  dom.schedulePeekBody.appendChild(form);
  refreshFormChecks(false);
  window.requestAnimationFrame(() => autoResizeTextarea(notesTextarea, 84));
}

export function renderSchedulePeekDrawer() {
  if (!dom.schedulePeekDrawer || !dom.schedulePeekBody) return;

  if (ui.scheduleFormState.open) {
    const isEdit = ui.scheduleFormState.mode === 'edit';
    if (dom.schedulePeekCrumbLabel) {
      dom.schedulePeekCrumbLabel.textContent = isEdit ? 'Edit Jadwal Kelas' : 'Tambah Jadwal Kelas';
    }
    if (dom.schedulePeekEditBtn) dom.schedulePeekEditBtn.hidden = true;
    if (dom.schedulePeekDeleteBtn) dom.schedulePeekDeleteBtn.hidden = true;
    renderScheduleFormBody();
    return;
  }

  if (!ui.activeSchedulePeekId) return;
  const cls = (state.classSchedule || []).find((c) => c.id === ui.activeSchedulePeekId);
  if (!cls) {
    closeSchedulePeekDrawer();
    return;
  }

  if (dom.schedulePeekCrumbLabel) dom.schedulePeekCrumbLabel.textContent = 'Detail Jadwal Kelas';
  if (dom.schedulePeekEditBtn) dom.schedulePeekEditBtn.hidden = false;
  if (dom.schedulePeekDeleteBtn) dom.schedulePeekDeleteBtn.hidden = false;
  renderScheduleDetailBody(cls);
}

// =========================================
// Custom Time Picker Popover
// =========================================
export function buildScheduleTimePopover(
  popoverEl,
  { currentValue = '08:00', referenceStartTime = null, onSelect }
) {
  if (!popoverEl) return;
  popoverEl.replaceChildren();

  const normCurrent = normalizeTimeHHMM(String(currentValue || '')) || '08:00';
  let [selHour, selMinute] = normCurrent.split(':');

  const header = document.createElement('div');
  header.className = 'popover-heading';
  header.textContent = referenceStartTime ? 'Pilih jam selesai' : 'Pilih jam mulai';
  popoverEl.appendChild(header);

  if (referenceStartTime) {
    const refMins = parseTimeToMinutes(referenceStartTime);
    if (refMins !== null) {
      const quickDurWrap = document.createElement('div');
      quickDurWrap.className = 'tp-quick-durations';
      [50, 90, 100, 120].forEach((dur) => {
        const targetTime = formatMinutesToHHMM(Math.min(1439, refMins + dur));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-quick-btn mono';
        btn.textContent = `+${dur}m (${targetTime})`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (typeof onSelect === 'function') onSelect(targetTime);
          hooks.closePopover();
        });
        quickDurWrap.appendChild(btn);
      });
      popoverEl.appendChild(quickDurWrap);
    }
  }

  const previewRow = document.createElement('div');
  previewRow.className = 'tp-preview-row';
  const previewLbl = document.createElement('span');
  previewLbl.textContent = 'Terpilih';
  const previewVal = document.createElement('span');
  previewVal.className = 'tp-preview-val mono';
  previewVal.textContent = `${selHour}:${selMinute}`;
  previewRow.appendChild(previewLbl);
  previewRow.appendChild(previewVal);
  popoverEl.appendChild(previewRow);

  const hourHeading = document.createElement('div');
  hourHeading.className = 'tp-sub-label';
  hourHeading.textContent = 'Jam';
  popoverEl.appendChild(hourHeading);

  const hourGrid = document.createElement('div');
  hourGrid.className = 'tp-hour-grid';
  const hoursOrder = [
    '06', '07', '08', '09', '10', '11',
    '12', '13', '14', '15', '16', '17',
    '18', '19', '20', '21', '22', '23',
    '00', '01', '02', '03', '04', '05',
  ];

  function syncSelection() {
    previewVal.textContent = `${selHour}:${selMinute}`;
    hourGrid.querySelectorAll('.tp-cell').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.hour === selHour);
    });
    minGrid.querySelectorAll('.tp-cell').forEach((b) => {
      b.classList.toggle('is-selected', b.dataset.minute === selMinute);
    });
  }

  hoursOrder.forEach((hh) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tp-cell mono';
    btn.dataset.hour = hh;
    btn.textContent = hh;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selHour = hh;
      syncSelection();
      if (typeof onSelect === 'function') onSelect(`${selHour}:${selMinute}`);
    });
    hourGrid.appendChild(btn);
  });
  popoverEl.appendChild(hourGrid);

  const minHeading = document.createElement('div');
  minHeading.className = 'tp-sub-label';
  minHeading.textContent = 'Menit';
  popoverEl.appendChild(minHeading);

  const minGrid = document.createElement('div');
  minGrid.className = 'tp-min-grid';
  ['00', '10', '15', '20', '30', '40', '45', '50'].forEach((mm) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tp-cell mono';
    btn.dataset.minute = mm;
    btn.textContent = `:${mm}`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selMinute = mm;
      syncSelection();
      if (typeof onSelect === 'function') onSelect(`${selHour}:${selMinute}`);
      hooks.closePopover();
    });
    minGrid.appendChild(btn);
  });
  popoverEl.appendChild(minGrid);

  const footer = document.createElement('div');
  footer.className = 'tp-footer';
  const applyBtn = document.createElement('button');
  applyBtn.type = 'button';
  applyBtn.className = 'btn-notion-new tp-apply-btn';
  applyBtn.appendChild(iconCheck(14));
  const applyLbl = document.createElement('span');
  applyLbl.textContent = 'Terapkan';
  applyBtn.appendChild(applyLbl);
  applyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof onSelect === 'function') onSelect(`${selHour}:${selMinute}`);
    hooks.closePopover();
  });
  footer.appendChild(applyBtn);
  popoverEl.appendChild(footer);

  syncSelection();
}

// =========================================
// Events & 1-Minute Real-Time Ticker
// =========================================
export function refreshScheduleRealTimeUI() {
  renderTodayScheduleWidget();
  if (state.activePage === 'schedule') {
    renderSchedulePage();
  }
  if (ui.activeSchedulePeekId && !ui.scheduleFormState.open) {
    renderSchedulePeekDrawer();
  }
}

export function bindScheduleEvents() {
  if (dom.todayScheduleWidget) {
    dom.todayScheduleWidget.addEventListener('click', (e) => {
      const openPageBtn = e.target.closest('[data-schedule-action="open-page"]');
      if (openPageBtn) {
        setPage('schedule');
        return;
      }
      const card = e.target.closest('[data-schedule-id]');
      if (card && card.dataset.scheduleId) {
        openSchedulePeekDrawer(card.dataset.scheduleId);
      }
    });
  }

  if (dom.pageSchedule) {
    dom.pageSchedule.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-schedule-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.scheduleAction;
        if (action === 'add-new') {
          openScheduleFormDrawer({ mode: 'create', initialDay: ui.scheduleSelectedDay });
        } else if (action === 'add-day') {
          const dayNum = Number.parseInt(actionBtn.dataset.day, 10) || getLocalDayOfWeek();
          openScheduleFormDrawer({ mode: 'create', initialDay: dayNum });
        } else if (action === 'toggle-sunday') {
          toggleScheduleSunday();
        } else if (action === 'select-day') {
          const dayNum = Number.parseInt(actionBtn.dataset.day, 10);
          if (dayNum >= 1 && dayNum <= 7 && ui.scheduleSelectedDay !== dayNum) {
            ui.scheduleSelectedDay = dayNum;
            renderSchedulePage();
          }
        }
        return;
      }

      const card = e.target.closest('[data-schedule-id]');
      if (card && card.dataset.scheduleId) {
        openSchedulePeekDrawer(card.dataset.scheduleId);
      }
    });
  }

  if (dom.schedulePeekBackdrop) {
    dom.schedulePeekBackdrop.addEventListener('click', closeSchedulePeekDrawer);
  }
  if (dom.schedulePeekCloseBtn) {
    dom.schedulePeekCloseBtn.addEventListener('click', closeSchedulePeekDrawer);
  }
  if (dom.schedulePeekEditBtn) {
    dom.schedulePeekEditBtn.addEventListener('click', () => {
      if (!ui.activeSchedulePeekId) return;
      openScheduleFormDrawer({ mode: 'edit', scheduleId: ui.activeSchedulePeekId });
    });
  }
  if (dom.schedulePeekDeleteBtn) {
    dom.schedulePeekDeleteBtn.addEventListener('click', () => {
      if (!ui.activeSchedulePeekId) return;
      deleteScheduleItem(ui.activeSchedulePeekId);
    });
  }
}

export function startScheduleLiveTicker() {
  if (scheduleTickerId !== null) {
    window.clearInterval(scheduleTickerId);
  }
  scheduleTickerId = window.setInterval(refreshScheduleRealTimeUI, 60000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshScheduleRealTimeUI();
    }
  });
}
