export const SCHEMA_VERSION = 8;
export const STORAGE_KEY = 'daily_workspace_notion_v2';
export const MAX_PRIORITIES = 3;
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const DEFAULT_FOLDER_ID = 'umum';
export const MAX_FOLDERS = 50;
export const DEFAULT_SIDEBAR_ACCENT_TINT = true;
export const MAX_SCHEDULE_ITEMS = 200;

export const SCHEDULE_DAYS = [
  { day: 1, short: 'Sen', full: 'Senin' },
  { day: 2, short: 'Sel', full: 'Selasa' },
  { day: 3, short: 'Rab', full: 'Rabu' },
  { day: 4, short: 'Kam', full: 'Kamis' },
  { day: 5, short: 'Jum', full: 'Jumat' },
  { day: 6, short: 'Sab', full: 'Sabtu' },
  { day: 7, short: 'Min', full: 'Minggu' },
];

export const FOLDER_ICONS = [
  { key: 'folder', label: 'Folder' },
  { key: 'book-open', label: 'Buku' },
  { key: 'briefcase', label: 'Kerja' },
  { key: 'code', label: 'Kode' },
  { key: 'home', label: 'Rumah' },
  { key: 'layers', label: 'Lapisan' },
];

export const FOLDER_COLORS = [
  { key: 'slate', label: 'Slate', varName: '--folder-slate' },
  { key: 'ocean', label: 'Biru', varName: '--folder-ocean' },
  { key: 'sage', label: 'Hijau', varName: '--folder-sage' },
  { key: 'amber', label: 'Amber', varName: '--folder-amber' },
  { key: 'terracotta', label: 'Terakota', varName: '--folder-terracotta' },
  { key: 'violet', label: 'Ungu', varName: '--folder-violet' },
];

export const COVER_POSITIONS = [
  { key: 'top', label: 'Atas' },
  { key: 'center', label: 'Tengah' },
  { key: 'bottom', label: 'Bawah' },
];

export const BG_OVERLAY_MIN = 55;
export const BG_OVERLAY_MAX = 95;
export const BG_OVERLAY_DEFAULT = 82;

export const RECURRENCE_OPTIONS = [
  { key: 'none', label: 'Sekali' },
  { key: 'daily', label: 'Harian' },
  { key: 'weekly', label: 'Mingguan' },
  { key: 'monthly', label: 'Bulanan' },
];

export const CATEGORY_COLORS = [
  { key: 'ocean', label: 'Biru', varName: '--cat-color-ocean' },
  { key: 'sage', label: 'Hijau', varName: '--cat-color-sage' },
  { key: 'amber', label: 'Amber', varName: '--cat-color-amber' },
  { key: 'terracotta', label: 'Terakota', varName: '--cat-color-terracotta' },
  { key: 'violet', label: 'Ungu', varName: '--cat-color-violet' },
  { key: 'slate', label: 'Slate', varName: '--cat-color-slate' },
];
export const SCHEDULE_COLORS = CATEGORY_COLORS;

export const MAX_CATEGORIES = 30;
export const DEFAULT_CATEGORIES = [
  { id: 'cat-umum', name: 'Umum', color: 'slate' },
  { id: 'cat-kerja', name: 'Kerja', color: 'ocean' },
  { id: 'cat-pribadi', name: 'Pribadi', color: 'sage' },
];
export const LEGACY_CATEGORY_DEFAULTS = [
  { id: 'cat-kuliah', name: 'Kuliah', color: 'ocean' },
  { id: 'cat-coding', name: 'Coding', color: 'sage' },
  { id: 'cat-harian', name: 'Harian', color: 'amber' },
];
export const CATEGORIES = DEFAULT_CATEGORIES.map((c) => c.name);

export const MAX_QUICK_NOTES = 200;
export const MAX_NOTE_CHECKLIST_ITEMS = 60;
export const BACKUP_REMINDER_DAYS = 7;

export const STATUSES = [
  { key: 'todo', label: 'To Do' },
  { key: 'in-progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export const DAY_STATUSES = ['Fokus', 'Santai', 'Padat', 'Selesai'];

export const COVER_PRESETS = [
  { id: 1, label: 'Graphite Grid', swatch: '#282828' },
  { id: 2, label: 'Slate Mist', swatch: '#2C3747' },
  { id: 3, label: 'Sage Dots', swatch: '#23362F' },
  { id: 4, label: 'Terracotta Dune', swatch: '#3B2A25' },
  { id: 5, label: 'Amber Linen', swatch: '#382F22' },
];

export const THEMES = [
  { key: 'warm-dark', label: 'Warm Dark', bg: '#191919', side: '#202020' },
  { key: 'midnight-slate', label: 'Midnight Slate', bg: '#12151C', side: '#181C25' },
  { key: 'oled-black', label: 'OLED Black', bg: '#000000', side: '#0A0A0A' },
  { key: 'warm-light', label: 'Warm Light', bg: '#FFFFFF', side: '#F7F6F3' },
];

export const DEFAULT_ACCENT_KEY = 'ocean';
export const DEFAULT_ACCENT_HEX = '#2383E2';

export const ACCENTS = [
  { key: 'ocean', label: 'Ocean Blue', hex: '#2383E2' },
  { key: 'sage', label: 'Sage Green', hex: '#2D9D78' },
  { key: 'amber', label: 'Warm Amber', hex: '#D97706' },
  { key: 'terracotta', label: 'Terracotta', hex: '#D95D5D' },
  { key: 'violet', label: 'Muted Violet', hex: '#8B6CE8' },
];

export const SORT_MODES = [
  { key: 'manual', label: 'Manual (Default)' },
  { key: 'due', label: 'Tenggat Terdekat' },
  { key: 'priority', label: 'Prioritas Dulu' },
  { key: 'newest', label: 'Terbaru' },
];

export const DUE_FILTERS = ['all', 'today', 'overdue'];
export const STATUS_FILTERS = ['all', 'active', 'todo', 'in-progress', 'done'];
export const MAX_SUBTASKS = 100;

export const MONTHS_FULL_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const WEEKDAYS_SHORT_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const PROFILE_ROLES = ['Fokus', 'Santai', 'Sibuk', 'Offline'];
export const PROFILE_LINK_KEYS = ['github', 'linkedin', 'website'];

export const AVATAR_SIZE = 256;
export const AVATAR_QUALITY = 0.8;
export const AVATAR_DATA_URL_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const MAX_AVATAR_SOURCE_BYTES = 10 * 1024 * 1024;
export const MAX_AVATAR_STORED_CHARS = 300000;

export const MAX_WORKSPACE_IMG_WIDTH = 1440;
export const MAX_WORKSPACE_IMG_HEIGHT = 2160;
export const WORKSPACE_IMG_QUALITY = 0.78;
export const MAX_WORKSPACE_IMG_SOURCE_BYTES = 15 * 1024 * 1024;
export const MAX_WORKSPACE_IMG_STORED_CHARS = 2200000;

export const MAX_BACKUP_BYTES = 12 * 1024 * 1024;
export const MAX_BACKUP_TASKS = 5000;
export const TOAST_DURATION_MS = 5000;

export const FOCUS_PRESETS = {
  focus: { key: 'focus', label: 'Fokus', minutes: 25 },
  deep: { key: 'deep', label: 'Deep Work', minutes: 50 },
  break: { key: 'break', label: 'Istirahat', minutes: 5 },
};

export const KEYBOARD_SHORTCUTS = {
  newTask: 'n',
  focus: 'f',
  palette: 'k',
  help: '?',
  views: {
    1: 'list',
    2: 'board',
    3: 'calendar',
  },
};
