import { FOCUS_PRESETS } from './constants.js';
import {
  getTodayYMD,
  getStatusLabel,
  formatShortDueDate,
  parseYMD,
  isTaskOverdue,
  formatTimerMMSS,
  createCategoryPillContent,
  iconCheck,
  iconPlay,
  iconPause,
  iconCalendar,
  iconCheckCircle,
  iconVolume2,
  iconVolumeX,
} from './utils.js';
import {
  dom,
  state,
  ui,
  hooks,
  saveState,
  getTodayFocusStats,
} from './state.js';

let focusAudioCtx = null;

export const focusTimer = {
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

export function clearFocusTaskIfDeleted(taskId) {
  if (focusTimer.taskId === taskId) {
    focusTimer.taskId = null;
  }
}

export function syncFocusTaskAfterImport() {
  if (focusTimer.taskId && !state.tasks.some((t) => t.id === focusTimer.taskId)) {
    focusTimer.taskId = null;
  }
}

export function unlockFocusAudio() {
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

export function playFocusChime() {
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

export function stopFocusInterval() {
  if (focusTimer.intervalId !== null) {
    window.clearInterval(focusTimer.intervalId);
    focusTimer.intervalId = null;
  }
}

export function recordFocusCompletion(minutes) {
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
  hooks.renderDashboardStats();
}

export function completeFocusSession() {
  stopFocusInterval();
  focusTimer.status = 'idle';
  focusTimer.endTimestamp = null;
  focusTimer.remainingSeconds = focusTimer.durationSeconds;

  const completedMinutes = Math.max(1, Math.round(focusTimer.durationSeconds / 60));
  if (focusTimer.presetKey !== 'break') {
    recordFocusCompletion(completedMinutes);
    hooks.showToast(`Sesi ${focusTimer.sessionLabel} selesai (${completedMinutes} menit tercatat).`);
  } else {
    hooks.showToast('Waktu istirahat selesai.');
  }

  playFocusChime();
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusMode();
  }
}

export function tickFocusTimer() {
  if (focusTimer.status !== 'running' || !focusTimer.endTimestamp) return;
  const remaining = Math.max(0, Math.ceil((focusTimer.endTimestamp - Date.now()) / 1000));
  if (remaining !== focusTimer.remainingSeconds) {
    focusTimer.remainingSeconds = remaining;
    hooks.updateDocumentTitle();
    renderFocusMiniPill();
    if (focusTimer.isOpen) {
      renderFocusTimerUI();
    }
  }
  if (remaining <= 0) {
    completeFocusSession();
  }
}

export function startFocusTimer() {
  if (focusTimer.status === 'running') return;
  unlockFocusAudio();
  if (focusTimer.remainingSeconds <= 0) {
    focusTimer.remainingSeconds = focusTimer.durationSeconds;
  }
  focusTimer.status = 'running';
  focusTimer.endTimestamp = Date.now() + focusTimer.remainingSeconds * 1000;
  stopFocusInterval();
  focusTimer.intervalId = window.setInterval(tickFocusTimer, 250);
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusTimerUI();
  }
}

export function pauseFocusTimer() {
  if (focusTimer.status !== 'running') return;
  if (focusTimer.endTimestamp) {
    focusTimer.remainingSeconds = Math.max(0, Math.ceil((focusTimer.endTimestamp - Date.now()) / 1000));
  }
  stopFocusInterval();
  focusTimer.status = 'paused';
  focusTimer.endTimestamp = null;
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusTimerUI();
  }
}

export function resetFocusTimer() {
  stopFocusInterval();
  focusTimer.status = 'idle';
  focusTimer.endTimestamp = null;
  focusTimer.remainingSeconds = focusTimer.durationSeconds;
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusTimerUI();
  }
}

export function applyFocusPreset(presetKey) {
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
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusTimerUI();
  }
}

export function applyCustomFocusMinutes() {
  if (!dom.focusCustomMinutes) return;
  const rawVal = Number.parseInt(dom.focusCustomMinutes.value, 10);
  if (!Number.isFinite(rawVal) || rawVal < 1 || rawVal > 120) {
    hooks.showToast('Masukkan durasi antara 1 hingga 120 menit.', 'warning');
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
  hooks.updateDocumentTitle();
  renderFocusMiniPill();
  if (focusTimer.isOpen) {
    renderFocusTimerUI();
  }
}

export function renderFocusMiniPill() {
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

export function renderFocusTaskSection() {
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

export function renderFocusTimerUI() {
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

export function renderFocusMode() {
  renderFocusTaskSection();
  renderFocusTimerUI();
  renderFocusMiniPill();
}

export function openFocusMode(taskId) {
  hooks.closePopover();
  hooks.closeCommandPalette();
  hooks.closeShortcutsModal();
  hooks.closePeekDrawer();
  hooks.closeMobileSidebar();

  if (taskId !== undefined) {
    focusTimer.taskId = taskId || null;
  } else if (focusTimer.taskId && !state.tasks.some((t) => t.id === focusTimer.taskId)) {
    focusTimer.taskId = null;
  }

  ui.focusPreviousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  focusTimer.isOpen = true;
  dom.focusOverlay.hidden = false;
  renderFocusMode();
  window.requestAnimationFrame(() => {
    if (dom.focusStartPauseBtn) dom.focusStartPauseBtn.focus();
  });
}

export function closeFocusMode(restoreFocus = false) {
  if (!focusTimer.isOpen) return;
  hooks.closePopover();
  focusTimer.isOpen = false;
  dom.focusOverlay.hidden = true;
  renderFocusMiniPill();
  if (restoreFocus && ui.focusPreviousFocus && ui.focusPreviousFocus.isConnected) {
    ui.focusPreviousFocus.focus();
  }
  ui.focusPreviousFocus = null;
}
