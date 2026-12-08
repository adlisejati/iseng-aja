import {
  SVG_NS,
  STATUSES,
  RECURRENCE_OPTIONS,
  MONTHS_SHORT_ID,
  FOLDER_COLORS,
  CATEGORY_COLORS,
  DEFAULT_ACCENT_HEX,
} from './constants.js?v=8';

// =========================================
// General & Validation Helpers
// =========================================
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `t_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Returns the normalized href for http(s) URLs, '' for empty input, or null when invalid.
 */
export function sanitizeLinkURL(value) {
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

export function getStatusLabel(statusKey) {
  const found = STATUSES.find((s) => s.key === statusKey);
  return found ? found.label : 'To Do';
}

export function isMobileViewport() {
  return window.matchMedia('(max-width: 768px)').matches;
}

export function autoResizeTextarea(el, minHeight) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${Math.max(el.scrollHeight, minHeight)}px`;
}

export function isEditableTarget(el) {
  if (!(el instanceof Element)) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(el.isContentEditable || el.closest('[contenteditable="true"]'));
}

// =========================================
// Local Date & Time Helpers (Zero UTC Shift)
// =========================================
export function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayYMD() {
  return toYMD(new Date());
}

export function isValidYMD(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseYMD(str) {
  if (!isValidYMD(str)) return new Date();
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysYMD(ymd, offsetDays) {
  const dt = parseYMD(ymd);
  dt.setDate(dt.getDate() + offsetDays);
  return toYMD(dt);
}

export function addMonthsYMD(ymd, offsetMonths) {
  const dt = parseYMD(ymd);
  const origDay = dt.getDate();
  const targetMonthIndex = dt.getMonth() + offsetMonths;
  const targetYear = dt.getFullYear() + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  return toYMD(new Date(targetYear, normalizedMonth, Math.min(origDay, maxDayInMonth)));
}

export function getNextRecurrenceDueDate(currentDueDate, recurrence) {
  if (!recurrence || recurrence === 'none') return currentDueDate || null;
  const base = isValidYMD(currentDueDate) ? currentDueDate : getTodayYMD();
  if (recurrence === 'daily') return addDaysYMD(base, 1);
  if (recurrence === 'weekly') return addDaysYMD(base, 7);
  if (recurrence === 'monthly') return addMonthsYMD(base, 1);
  return currentDueDate || null;
}

export function getRecurrenceLabel(key) {
  const found = RECURRENCE_OPTIONS.find((r) => r.key === key);
  return found ? found.label : 'Sekali';
}

export function isTaskOverdue(task) {
  return Boolean(task.dueDate && task.status !== 'done' && task.dueDate < getTodayYMD());
}

export function formatShortDueDate(ymd) {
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

export function getMonthGridCells(year, month) {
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

export function formatIndonesianDate(date) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTimeHHMM(timestamp) {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatIndonesianDate(d)}, ${hh}:${mm}`;
}

export function formatTimerMMSS(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTimeOfDayGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

// =========================================
// Class Schedule Time & Clipboard Helpers
// =========================================
export function parseTimeToMinutes(str) {
  if (typeof str !== 'string') return null;
  const trimmed = str.trim();
  const match = /^(\d{2}):(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatMinutesToHHMM(totalMinutes) {
  if (!Number.isFinite(totalMinutes)) return '08:00';
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function normalizeTimeHHMM(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let hh = null;
  let mm = null;
  const sepMatch = /^(\d{1,2})[:.](\d{2})$/.exec(trimmed);
  if (sepMatch) {
    hh = Number.parseInt(sepMatch[1], 10);
    mm = Number.parseInt(sepMatch[2], 10);
  } else {
    const compactMatch = /^(\d{2})(\d{2})$/.exec(trimmed);
    if (compactMatch) {
      hh = Number.parseInt(compactMatch[1], 10);
      mm = Number.parseInt(compactMatch[2], 10);
    }
  }
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getLocalDayOfWeek(date = new Date()) {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return jsDay === 0 ? 7 : jsDay;
}

export function getCurrentLocalMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

export async function copyTextToClipboard(text) {
  if (typeof text !== 'string' || !text) return false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

export function resolveQuickDueDate(preset) {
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

// =========================================
// Safe DOM Element Builder (XSS-safe textContent)
// =========================================
export function createEl(tag, options = {}, ...children) {
  const el = document.createElement(tag);
  if (options && typeof options === 'object') {
    if (options.className) el.className = options.className;
    if (options.id) el.id = options.id;
    if (options.type && 'type' in el) el.type = options.type;
    if (options.title) el.title = options.title;
    if (options.text !== undefined) el.textContent = String(options.text);
    if (options.dataset && typeof options.dataset === 'object') {
      Object.entries(options.dataset).forEach(([k, v]) => {
        if (v !== undefined && v !== null) el.dataset[k] = String(v);
      });
    }
    if (options.attrs && typeof options.attrs === 'object') {
      Object.entries(options.attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) el.setAttribute(k, String(v));
      });
    }
  }
  children.flat().forEach((child) => {
    if (child === null || child === undefined || child === false) return;
    if (child instanceof Node) {
      el.appendChild(child);
    } else {
      el.appendChild(document.createTextNode(String(child)));
    }
  });
  return el;
}

export function createCategoryPillContent(category) {
  const frag = document.createDocumentFragment();
  frag.appendChild(createEl('span', { className: 'status-dot' }));
  frag.appendChild(createEl('span', { text: category }));
  return frag;
}

// =========================================
// Lucide SVG Icon Builders
// =========================================
export function createSvgIcon(shapes, size = 16) {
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

export function iconCheck(size = 12) {
  return createSvgIcon([{ tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }], size);
}

export function iconPlus(size = 14) {
  return createSvgIcon(
    [
      { tag: 'line', attrs: { x1: '12', y1: '5', x2: '12', y2: '19' } },
      { tag: 'line', attrs: { x1: '5', y1: '12', x2: '19', y2: '12' } },
    ],
    size
  );
}

export function iconGrip(size = 14) {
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

export function iconPin(size = 14) {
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

export function iconTrash(size = 14) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M3 6h18' } },
      { tag: 'path', attrs: { d: 'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2' } },
      { tag: 'path', attrs: { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' } },
    ],
    size
  );
}

export function iconRotateCcw(size = 14) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '1 4 1 10 7 10' } },
      { tag: 'path', attrs: { d: 'M3.51 15a9 9 0 1 0 2.13-9.36L1 10' } },
    ],
    size
  );
}

export function iconFile(size = 14) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' } },
      { tag: 'polyline', attrs: { points: '14 2 14 8 20 8' } },
    ],
    size
  );
}

export function iconLayout(size = 14) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' } },
      { tag: 'line', attrs: { x1: '3', y1: '9', x2: '21', y2: '9' } },
      { tag: 'line', attrs: { x1: '9', y1: '21', x2: '9', y2: '9' } },
    ],
    size
  );
}

export function iconCalendar(size = 12) {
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

export function iconChevronLeft(size = 14) {
  return createSvgIcon([{ tag: 'polyline', attrs: { points: '15 18 9 12 15 6' } }], size);
}

export function iconChevronRight(size = 14) {
  return createSvgIcon([{ tag: 'polyline', attrs: { points: '9 18 15 12 9 6' } }], size);
}

export function iconCheckCircle(size = 14) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M22 11.08V12a10 10 0 1 1-5.93-9.14' } },
      { tag: 'polyline', attrs: { points: '22 4 12 14.01 9 11.01' } },
    ],
    size
  );
}

export function iconAlertCircle(size = 14) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'line', attrs: { x1: '12', y1: '8', x2: '12', y2: '12' } },
      { tag: 'line', attrs: { x1: '12', y1: '16', x2: '12.01', y2: '16' } },
    ],
    size
  );
}

export function iconPanelRight(size = 14) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '3', y: '3', width: '18', height: '18', rx: '2' } },
      { tag: 'line', attrs: { x1: '15', y1: '3', x2: '15', y2: '21' } },
    ],
    size
  );
}

export function iconCheckSquare(size = 12) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '9 11 12 14 22 4' } },
      { tag: 'path', attrs: { d: 'M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' } },
    ],
    size
  );
}

export function iconPlay(size = 14) {
  return createSvgIcon([{ tag: 'polygon', attrs: { points: '5 3 19 12 5 21 5 3' } }], size);
}

export function iconPause(size = 16) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '6', y: '4', width: '4', height: '16' } },
      { tag: 'rect', attrs: { x: '14', y: '4', width: '4', height: '16' } },
    ],
    size
  );
}

export function iconTarget(size = 14) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '6' } },
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '2' } },
    ],
    size
  );
}

export function iconVolume2(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polygon', attrs: { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' } },
      { tag: 'path', attrs: { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' } },
      { tag: 'path', attrs: { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' } },
    ],
    size
  );
}

export function iconVolumeX(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polygon', attrs: { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' } },
      { tag: 'line', attrs: { x1: '23', y1: '9', x2: '17', y2: '15' } },
      { tag: 'line', attrs: { x1: '17', y1: '9', x2: '23', y2: '15' } },
    ],
    size
  );
}

export function iconHelpCircle(size = 14) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'path', attrs: { d: 'M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3' } },
      { tag: 'line', attrs: { x1: '12', y1: '17', x2: '12.01', y2: '17' } },
    ],
    size
  );
}

export function iconFolder(size = 16) {
  return createSvgIcon(
    [{ tag: 'path', attrs: { d: 'M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z' } }],
    size
  );
}

export function iconBookOpen(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z' } },
      { tag: 'path', attrs: { d: 'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z' } },
    ],
    size
  );
}

export function iconBriefcase(size = 16) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '2', y: '7', width: '20', height: '14', rx: '2', ry: '2' } },
      { tag: 'path', attrs: { d: 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' } },
    ],
    size
  );
}

export function iconCode(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '16 18 22 12 16 6' } },
      { tag: 'polyline', attrs: { points: '8 6 2 12 8 18' } },
    ],
    size
  );
}

export function iconHome(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' } },
      { tag: 'polyline', attrs: { points: '9 22 9 12 15 12 15 22' } },
    ],
    size
  );
}

export function iconLayers(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polygon', attrs: { points: '12 2 2 7 12 12 22 7 12 2' } },
      { tag: 'polyline', attrs: { points: '2 17 12 22 22 17' } },
      { tag: 'polyline', attrs: { points: '2 12 12 17 22 12' } },
    ],
    size
  );
}

export function iconMoreHorizontal(size = 16) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '1' } },
      { tag: 'circle', attrs: { cx: '19', cy: '12', r: '1' } },
      { tag: 'circle', attrs: { cx: '5', cy: '12', r: '1' } },
    ],
    size
  );
}

export function iconEdit(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' } },
      { tag: 'path', attrs: { d: 'M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z' } },
    ],
    size
  );
}

export function iconUpload(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' } },
      { tag: 'polyline', attrs: { points: '17 8 12 3 7 8' } },
      { tag: 'line', attrs: { x1: '12', y1: '3', x2: '12', y2: '15' } },
    ],
    size
  );
}

export function iconRepeat(size = 14) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '17 1 21 5 17 9' } },
      { tag: 'path', attrs: { d: 'M3 11V9a4 4 0 0 1 4-4h14' } },
      { tag: 'polyline', attrs: { points: '7 23 3 19 7 15' } },
      { tag: 'path', attrs: { d: 'M21 13v2a4 4 0 0 1-4 4H3' } },
    ],
    size
  );
}

export function iconBell(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' } },
      { tag: 'path', attrs: { d: 'M13.73 21a2 2 0 0 1-3.46 0' } },
    ],
    size
  );
}

export function iconBellOff(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M13.73 21a2 2 0 0 1-3.46 0' } },
      { tag: 'path', attrs: { d: 'M18.63 13A17.89 17.89 0 0 1 18 8' } },
      { tag: 'path', attrs: { d: 'M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14' } },
      { tag: 'path', attrs: { d: 'M18 8a6 6 0 0 0-9.33-5' } },
      { tag: 'line', attrs: { x1: '1', y1: '1', x2: '23', y2: '23' } },
    ],
    size
  );
}

export function iconX(size = 14) {
  return createSvgIcon(
    [
      { tag: 'line', attrs: { x1: '18', y1: '6', x2: '6', y2: '18' } },
      { tag: 'line', attrs: { x1: '6', y1: '6', x2: '18', y2: '18' } },
    ],
    size
  );
}

export function iconArrowUpRight(size = 14) {
  return createSvgIcon(
    [
      { tag: 'line', attrs: { x1: '7', y1: '17', x2: '17', y2: '7' } },
      { tag: 'polyline', attrs: { points: '7 7 17 7 17 17' } },
    ],
    size
  );
}

export function iconTag(size = 14) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z' } },
      { tag: 'line', attrs: { x1: '7', y1: '7', x2: '7.01', y2: '7' } },
    ],
    size
  );
}

export function iconSearch(size = 16) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '11', cy: '11', r: '8' } },
      { tag: 'line', attrs: { x1: '21', y1: '21', x2: '16.65', y2: '16.65' } },
    ],
    size
  );
}

export function iconTasksDoc(size = 32) {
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

export function iconNotesDoc(size = 32) {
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

export function iconCalendarDays(size = 16) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '3', y: '4', width: '18', height: '18', rx: '2', ry: '2' } },
      { tag: 'line', attrs: { x1: '16', y1: '2', x2: '16', y2: '6' } },
      { tag: 'line', attrs: { x1: '8', y1: '2', x2: '8', y2: '6' } },
      { tag: 'line', attrs: { x1: '3', y1: '10', x2: '21', y2: '10' } },
      { tag: 'path', attrs: { d: 'M8 14h.01' } },
      { tag: 'path', attrs: { d: 'M12 14h.01' } },
      { tag: 'path', attrs: { d: 'M16 14h.01' } },
      { tag: 'path', attrs: { d: 'M8 18h.01' } },
      { tag: 'path', attrs: { d: 'M12 18h.01' } },
      { tag: 'path', attrs: { d: 'M16 18h.01' } },
    ],
    size
  );
}

export function iconClock(size = 16) {
  return createSvgIcon(
    [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'polyline', attrs: { points: '12 6 12 12 16 14' } },
    ],
    size
  );
}

export function iconMapPin(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z' } },
      { tag: 'circle', attrs: { cx: '12', cy: '10', r: '3' } },
    ],
    size
  );
}

export function iconUser(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' } },
      { tag: 'circle', attrs: { cx: '12', cy: '7', r: '4' } },
    ],
    size
  );
}

export function iconCopy(size = 16) {
  return createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '9', y: '9', width: '13', height: '13', rx: '2', ry: '2' } },
      { tag: 'path', attrs: { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' } },
    ],
    size
  );
}

export function iconExternalLink(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' } },
      { tag: 'polyline', attrs: { points: '15 3 21 3 21 9' } },
      { tag: 'line', attrs: { x1: '10', y1: '14', x2: '21', y2: '3' } },
    ],
    size
  );
}

export function iconAlertTriangle(size = 16) {
  return createSvgIcon(
    [
      { tag: 'path', attrs: { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z' } },
      { tag: 'line', attrs: { x1: '12', y1: '9', x2: '12', y2: '13' } },
      { tag: 'line', attrs: { x1: '12', y1: '17', x2: '12.01', y2: '17' } },
    ],
    size
  );
}

export function iconMinimize2(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '4 14 10 14 10 20' } },
      { tag: 'polyline', attrs: { points: '20 10 14 10 14 4' } },
      { tag: 'line', attrs: { x1: '14', y1: '10', x2: '21', y2: '3' } },
      { tag: 'line', attrs: { x1: '3', y1: '21', x2: '10', y2: '14' } },
    ],
    size
  );
}

export function iconMaximize2(size = 16) {
  return createSvgIcon(
    [
      { tag: 'polyline', attrs: { points: '15 3 21 3 21 9' } },
      { tag: 'polyline', attrs: { points: '9 21 3 21 3 15' } },
      { tag: 'line', attrs: { x1: '21', y1: '3', x2: '14', y2: '10' } },
      { tag: 'line', attrs: { x1: '3', y1: '21', x2: '10', y2: '14' } },
    ],
    size
  );
}

export function iconScheduleDoc(size = 32) {
  const svg = createSvgIcon(
    [
      { tag: 'rect', attrs: { x: '3', y: '4', width: '18', height: '18', rx: '2', ry: '2' } },
      { tag: 'line', attrs: { x1: '16', y1: '2', x2: '16', y2: '6' } },
      { tag: 'line', attrs: { x1: '8', y1: '2', x2: '8', y2: '6' } },
      { tag: 'line', attrs: { x1: '3', y1: '10', x2: '21', y2: '10' } },
      { tag: 'path', attrs: { d: 'M8 14h.01' } },
      { tag: 'path', attrs: { d: 'M12 14h.01' } },
      { tag: 'path', attrs: { d: 'M16 14h.01' } },
      { tag: 'path', attrs: { d: 'M8 18h.01' } },
      { tag: 'path', attrs: { d: 'M12 18h.01' } },
      { tag: 'path', attrs: { d: 'M16 18h.01' } },
    ],
    size
  );
  svg.setAttribute('class', 'icon page-icon-svg');
  svg.setAttribute('stroke-width', '1.5');
  return svg;
}

export function createFolderIcon(iconKey, size = 16) {
  if (iconKey === 'book-open') return iconBookOpen(size);
  if (iconKey === 'briefcase') return iconBriefcase(size);
  if (iconKey === 'code') return iconCode(size);
  if (iconKey === 'home') return iconHome(size);
  if (iconKey === 'layers') return iconLayers(size);
  return iconFolder(size);
}

// =========================================
// Color Math, Contrast & Dynamic Styles
// =========================================
export function normalizeHexColor(value) {
  if (typeof value !== 'string') return null;
  let cleaned = value.trim();
  if (!cleaned) return null;
  if (!cleaned.startsWith('#')) cleaned = `#${cleaned}`;
  if (/^#[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [, r, g, b] = cleaned;
    cleaned = `#${r}${r}${g}${g}${b}${b}`;
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return cleaned.toUpperCase();
}

export function isValidHexColor(value) {
  return Boolean(normalizeHexColor(value));
}

export function hexToRgb(hex) {
  const norm = normalizeHexColor(hex);
  if (!norm) return null;
  return {
    r: Number.parseInt(norm.slice(1, 3), 16),
    g: Number.parseInt(norm.slice(3, 5), 16),
    b: Number.parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixRgb(rgbA, rgbB, weightA) {
  const wA = Math.max(0, Math.min(1, weightA));
  const wB = 1 - wA;
  return {
    r: rgbA.r * wA + rgbB.r * wB,
    g: rgbA.g * wA + rgbB.g * wB,
    b: rgbA.b * wA + rgbB.b * wB,
  };
}

export function getRelativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const linearize = (channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(rgb.r) + 0.7152 * linearize(rgb.g) + 0.0722 * linearize(rgb.b);
}

export function getContrastTextColor(hex) {
  return getRelativeLuminance(hex) > 0.32 ? '#191919' : '#FFFFFF';
}

export function getReadableColorForSurface(hex, isLightTheme = false) {
  let current = normalizeHexColor(hex);
  if (!current) return isLightTheme ? '#37352F' : '#EFEFED';
  let rgb = hexToRgb(current);
  if (!rgb) return current;

  if (isLightTheme) {
    const darkAnchor = { r: 25, g: 25, b: 25 };
    for (let i = 0; i < 8 && getRelativeLuminance(current) > 0.30; i += 1) {
      rgb = mixRgb(rgb, darkAnchor, 0.82);
      current = rgbToHex(rgb.r, rgb.g, rgb.b);
    }
  } else {
    const lightAnchor = { r: 245, g: 245, b: 245 };
    for (let i = 0; i < 8 && getRelativeLuminance(current) < 0.22; i += 1) {
      rgb = mixRgb(rgb, lightAnchor, 0.80);
      current = rgbToHex(rgb.r, rgb.g, rgb.b);
    }
  }
  return current;
}

export function computeAccentTokens(hex) {
  const norm = normalizeHexColor(hex) || DEFAULT_ACCENT_HEX;
  const rgb = hexToRgb(norm);
  const lum = getRelativeLuminance(norm);
  const hoverRgb =
    lum <= 0.12
      ? mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.84)
      : mixRgb(rgb, { r: 0, g: 0, b: 0 }, 0.86);

  return {
    hex: norm,
    rgb: `${rgb.r}, ${rgb.g}, ${rgb.b}`,
    hover: rgbToHex(hoverRgb.r, hoverRgb.g, hoverRgb.b),
    soft: `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.15)`,
    contrast: getContrastTextColor(norm),
    textDark: getReadableColorForSurface(norm, false),
    textLight: getReadableColorForSurface(norm, true),
  };
}

export function isPresetFolderColor(color) {
  return FOLDER_COLORS.some((c) => c.key === color);
}

export function normalizeFolderColor(color, fallback = 'slate') {
  if (isPresetFolderColor(color)) return color;
  return normalizeHexColor(color) || fallback;
}

export function isPresetCategoryColor(color) {
  return CATEGORY_COLORS.some((c) => c.key === color);
}

export function normalizeCategoryColor(color, fallback = 'slate') {
  if (isPresetCategoryColor(color)) return color;
  return normalizeHexColor(color) || fallback;
}

export function applyFolderDotStyle(el, colorValue) {
  if (!el) return;
  if (isPresetFolderColor(colorValue)) {
    el.className = `folder-color-dot folder-dot--${colorValue}`;
    el.style.backgroundColor = '';
    return;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    el.className = 'folder-color-dot';
    el.style.backgroundColor = hex;
    return;
  }
  el.className = 'folder-color-dot folder-dot--slate';
  el.style.backgroundColor = '';
}

export function createFolderDot(colorKey) {
  const dot = createEl('span', {
    className: 'folder-color-dot',
    attrs: { 'aria-hidden': 'true' },
  });
  applyFolderDotStyle(dot, colorKey);
  return dot;
}

export function applyCategoryPillStyle(el, colorValue, theme = 'warm-dark', extraClass = '') {
  if (!el) return;
  const suffix = extraClass ? ` ${extraClass}` : '';
  if (isPresetCategoryColor(colorValue)) {
    el.className = `category-pill category-pill--color-${colorValue}${suffix}`;
    el.style.color = '';
    el.style.backgroundColor = '';
    return;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    const isLight = theme === 'warm-light';
    const readable = getReadableColorForSurface(hex, isLight);
    const rgb = hexToRgb(readable);
    el.className = `category-pill category-pill--custom${suffix}`;
    el.style.color = readable;
    el.style.backgroundColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLight ? 0.15 : 0.17})`;
    return;
  }
  el.className = `category-pill category-pill--color-slate${suffix}`;
  el.style.color = '';
  el.style.backgroundColor = '';
}

export function applyCategoryDotStyle(el, colorValue, theme = 'warm-dark', baseClass = 'cal-cat-dot') {
  if (!el) return;
  if (isPresetCategoryColor(colorValue)) {
    el.className = `${baseClass} ${baseClass}--color-${colorValue}`;
    el.style.backgroundColor = '';
    return;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    el.className = baseClass;
    el.style.backgroundColor = getReadableColorForSurface(hex, theme === 'warm-light');
    return;
  }
  el.className = `${baseClass} ${baseClass}--color-slate`;
  el.style.backgroundColor = '';
}

export function resolveCategoryColorValue(colorValue, theme = 'warm-dark') {
  if (isPresetCategoryColor(colorValue)) {
    return `var(--cat-color-${colorValue})`;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    return getReadableColorForSurface(hex, theme === 'warm-light');
  }
  return 'var(--cat-color-slate)';
}

export function applyCategoryBarStyle(el, colorValue, theme = 'warm-dark', baseClass = 'cat-bar-fill') {
  if (!el) return;
  if (isPresetCategoryColor(colorValue)) {
    el.className = `${baseClass} cat-bar-fill--color-${colorValue}`;
    el.style.backgroundColor = '';
    return;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    el.className = baseClass;
    el.style.backgroundColor = getReadableColorForSurface(hex, theme === 'warm-light');
    return;
  }
  el.className = `${baseClass} cat-bar-fill--color-slate`;
  el.style.backgroundColor = '';
}

export function applyCategoryQuickChipStyle(btn, dotEl, colorValue, isActive, theme = 'warm-dark') {
  if (!btn) return;
  if (isPresetCategoryColor(colorValue)) {
    btn.className = `quick-chip quick-chip--cat-color-${colorValue}${isActive ? ' is-active' : ''}`;
    btn.style.backgroundColor = '';
    btn.style.borderColor = '';
    btn.style.color = '';
    if (dotEl) dotEl.style.backgroundColor = '';
    return;
  }
  const hex = normalizeHexColor(colorValue);
  if (hex) {
    const isLight = theme === 'warm-light';
    const readable = getReadableColorForSurface(hex, isLight);
    const rgb = hexToRgb(readable);
    btn.className = `quick-chip${isActive ? ' is-active' : ''}`;
    if (dotEl) dotEl.style.backgroundColor = readable;
    if (isActive) {
      btn.style.backgroundColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${isLight ? 0.15 : 0.18})`;
      btn.style.borderColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.42)`;
      btn.style.color = readable;
    } else {
      btn.style.backgroundColor = '';
      btn.style.borderColor = '';
      btn.style.color = '';
    }
    return;
  }
  btn.className = `quick-chip quick-chip--cat-color-slate${isActive ? ' is-active' : ''}`;
  btn.style.backgroundColor = '';
  btn.style.borderColor = '';
  btn.style.color = '';
  if (dotEl) dotEl.style.backgroundColor = '';
}

// =========================================
// Viewport Clamping for Floating Popovers
// =========================================
export function clampPopoverPosition(popoverEl, triggerEl, pad = 12) {
  const docW = document.documentElement.clientWidth || window.innerWidth;
  const docH = document.documentElement.clientHeight || window.innerHeight;
  const vv = window.visualViewport;
  const vw = vv ? Math.min(docW, vv.width) : docW;
  const vh = vv ? Math.min(docH, vv.height) : docH;

  popoverEl.style.top = '0px';
  popoverEl.style.left = '0px';
  popoverEl.style.maxHeight = '';
  popoverEl.style.overflowY = '';
  popoverEl.style.visibility = 'hidden';
  popoverEl.hidden = false;

  const rect = triggerEl.getBoundingClientRect();
  let popRect = popoverEl.getBoundingClientRect();

  if (popRect.height > vh - pad * 2) {
    popoverEl.style.maxHeight = `${Math.max(160, vh - pad * 2)}px`;
    popoverEl.style.overflowY = 'auto';
    popRect = popoverEl.getBoundingClientRect();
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

  popoverEl.style.top = `${Math.round(top)}px`;
  popoverEl.style.left = `${Math.round(left)}px`;
  popoverEl.style.visibility = '';
}
