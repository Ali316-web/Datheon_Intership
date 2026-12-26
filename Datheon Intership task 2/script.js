/* ==========================================================================
   Taskflow — Task Manager & Productivity Tracker
   Vanilla JavaScript (ES6+) · no dependencies · localStorage persistence
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants & small helpers
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'taskflow-tasks-v1';
  const THEME_KEY = 'taskflow-theme';
  const MAX_TITLE = 120;
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const CATEGORIES = {
    work: { label: 'Work', icon: 'i-briefcase' },
    personal: { label: 'Personal', icon: 'i-user' },
    study: { label: 'Study', icon: 'i-graduation' },
  };
  const CATEGORY_IDS = Object.keys(CATEGORIES);
  const STATUS_IDS = ['all', 'active', 'completed'];

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  const createEl = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  /* Build an <svg class="icon"><use href="#id"></use></svg> node without innerHTML. */
  const icon = (id) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', `#${id}`);
    svg.appendChild(use);
    return svg;
  };

  const cleanTitle = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

  const makeId = () => {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return `t-${window.crypto.randomUUID()}`;
      }
    } catch (error) {
      /* fall through to the timestamp-based id */
    }
    return `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  };

  const escapeSelectorValue = (value) => {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(String(value));
    return String(value).replace(/["\\]/g, '\\$&');
  };

  /* ------------------------------------------------------------------------
     Date helpers (all dates are local-time YYYY-MM-DD strings)
     ------------------------------------------------------------------------ */
  const pad2 = (value) => String(value).padStart(2, '0');

  const toDateString = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

  const startOfToday = () => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  };

  const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

  const parseDateString = (value) => {
    if (typeof value !== 'string' || !DATE_RE.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  };

  const daysUntil = (dateString) => {
    const date = parseDateString(dateString);
    if (!date) return null;
    return Math.round((date - startOfToday()) / 86400000);
  };

  const isOverdue = (task) => {
    if (task.completed) return false;
    const diff = daysUntil(task.dueDate);
    return diff !== null && diff < 0;
  };

  /* Turn a task's due date into a short label + visual state. */
  const formatDue = (task) => {
    const date = parseDateString(task.dueDate);
    if (!date) return null;
    const diff = daysUntil(task.dueDate);
    const today = startOfToday();
    const sameYear = date.getFullYear() === today.getFullYear();
    const short = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      ...(sameYear ? {} : { year: 'numeric' }),
    });
    if (task.completed) return { text: `Due ${short}`, state: 'done' };
    if (diff < 0) return { text: diff === -1 ? 'Overdue · yesterday' : `Overdue · ${short}`, state: 'overdue' };
    if (diff === 0) return { text: 'Due today', state: 'today' };
    if (diff === 1) return { text: 'Due tomorrow', state: 'soon' };
    return { text: `Due ${short}`, state: 'normal' };
  };

  /* ------------------------------------------------------------------------
     Sample data (seeded only when no saved tasks exist yet)
     ------------------------------------------------------------------------ */
  const createSampleTasks = () => {
    const today = startOfToday();
    const due = (offsetDays) => toDateString(addDays(today, offsetDays));
    const hoursAgo = (hours) => new Date(Date.now() - hours * 3600 * 1000).toISOString();
    return [
      {
        id: 'sample-01',
        title: 'Prepare slides for the team sync',
        category: 'work',
        dueDate: due(0),
        completed: false,
        createdAt: hoursAgo(22),
        completedAt: null,
      },
      {
        id: 'sample-02',
        title: 'Review and merge open pull requests',
        category: 'work',
        dueDate: due(2),
        completed: false,
        createdAt: hoursAgo(21),
        completedAt: null,
      },
      {
        id: 'sample-03',
        title: 'Send the weekly status update',
        category: 'work',
        dueDate: due(-1),
        completed: true,
        createdAt: hoursAgo(30),
        completedAt: hoursAgo(18),
      },
      {
        id: 'sample-04',
        title: 'Book dentist appointment',
        category: 'personal',
        dueDate: due(-1),
        completed: false,
        createdAt: hoursAgo(26),
        completedAt: null,
      },
      {
        id: 'sample-05',
        title: 'Plan a weekend hike with friends',
        category: 'personal',
        dueDate: due(4),
        completed: false,
        createdAt: hoursAgo(25),
        completedAt: null,
      },
      {
        id: 'sample-06',
        title: 'Renew library books',
        category: 'personal',
        dueDate: due(1),
        completed: true,
        createdAt: hoursAgo(28),
        completedAt: hoursAgo(4),
      },
      {
        id: 'sample-07',
        title: 'Finish JavaScript closures module',
        category: 'study',
        dueDate: due(0),
        completed: false,
        createdAt: hoursAgo(20),
        completedAt: null,
      },
      {
        id: 'sample-08',
        title: 'Summarize chapter 4 notes',
        category: 'study',
        dueDate: due(3),
        completed: false,
        createdAt: hoursAgo(19),
        completedAt: null,
      },
    ];
  };

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  const state = {
    tasks: [],
    status: 'all',
    category: 'all',
    query: '',
    editingId: null,
  };

  let storageOk = true;
  let pendingFocus = null;
  let listTimer = null;
  let toastTimer = null;
  let toastAction = null;
  let dragEl = null;
  let dragId = null;
  let dragArmed = false;

  /* ------------------------------------------------------------------------
     DOM references
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeMeta = $('#theme-color-meta');
  const themeToggle = $('#theme-toggle');
  const saveStatusEl = $('#save-status');
  const saveStatusText = $('#save-status-text');
  const todayDateEl = $('#today-date');
  const footYearEl = $('#foot-year');

  const overviewProgress = $('#overview-progress');
  const ringProgress = $('#ring-progress');
  const ringValue = $('#ring-value');
  const overviewTitle = $('#overview-title');
  const overviewSub = $('#overview-sub');
  const statTotal = $('#stat-total');
  const statActive = $('#stat-active');
  const statCompleted = $('#stat-completed');
  const statOverdue = $('#stat-overdue');
  const statOverdueWrap = $('#stat-overdue-wrap');

  const taskForm = $('#task-form');
  const titleInput = $('#task-title');
  const dueInput = $('#task-due');
  const taskError = $('#task-error');

  const resultSummary = $('#result-summary');
  const searchInput = $('#search-input');
  const searchClear = $('#search-clear');
  const statusTabs = $$('.status-tab');
  const categoryChips = $$('.category-chip');
  const taskList = $('#task-list');
  const emptyState = $('#empty-state');
  const emptyIconUse = $('#empty-icon-use');
  const emptyTitle = $('#empty-title');
  const emptyText = $('#empty-text');
  const emptyAction = $('#empty-action');
  const boardFoot = $('#board-foot');
  const clearCompletedBtn = $('#clear-completed');
  const clearCompletedLabel = $('#clear-completed-label');

  const editDialog = $('#edit-dialog');
  const editForm = $('#edit-form');
  const editTitleInput = $('#edit-title');
  const editDueInput = $('#edit-due');
  const editError = $('#edit-error');
  const editCloseBtn = $('#edit-close');
  const editCancelBtn = $('#edit-cancel');

  const toastEl = $('#toast');
  const toastMsgEl = $('#toast-msg');
  const toastIconUse = $('#toast-icon-use');
  const toastActionBtn = $('#toast-action');
  const toastCloseBtn = $('#toast-close');
  const announcer = $('#sr-announcer');

  const RING_CIRCUMFERENCE = 2 * Math.PI * 54;
  if (ringProgress) {
    ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
  }

  /* ------------------------------------------------------------------------
     Theme (persisted separately from tasks, respects system preference)
     ------------------------------------------------------------------------ */
  const themeColors = { light: '#f4f1e8', dark: '#07110e' };

  const getStoredTheme = () => {
    try {
      const stored = window.localStorage.getItem(THEME_KEY);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch (error) {
      return null;
    }
  };

  const applyTheme = (theme) => {
    const next = theme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    if (themeMeta) themeMeta.setAttribute('content', themeColors[next]);
    if (themeToggle) {
      const label = next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
  };

  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', (event) => {
      if (!getStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
    });
  }

  /* ------------------------------------------------------------------------
     localStorage persistence
     ------------------------------------------------------------------------ */
  const normalizeTask = (raw, seenIds) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const title = cleanTitle(raw.title).slice(0, MAX_TITLE);
    if (!title) return null;

    let id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id || seenIds.has(id)) id = makeId();
    seenIds.add(id);

    const category = typeof raw.category === 'string' && hasOwn(CATEGORIES, raw.category) ? raw.category : 'personal';
    const dueDate = parseDateString(raw.dueDate) ? raw.dueDate : '';
    const completed = raw.completed === true;

    const createdMs = typeof raw.createdAt === 'string' ? Date.parse(raw.createdAt) : NaN;
    const createdAt = Number.isNaN(createdMs) ? new Date().toISOString() : new Date(createdMs).toISOString();

    let completedAt = null;
    if (completed) {
      const completedMs = typeof raw.completedAt === 'string' ? Date.parse(raw.completedAt) : NaN;
      completedAt = Number.isNaN(completedMs) ? new Date().toISOString() : new Date(completedMs).toISOString();
    }

    return { id, title, category, dueDate, completed, createdAt, completedAt };
  };

  /* Returns null when the key does not exist, otherwise { tasks, repaired }. */
  const loadFromLocalStorage = () => {
    let raw;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      storageOk = false;
      return null;
    }
    if (raw === null) return null;

    try {
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.tasks) ? parsed.tasks : null;
      if (!list) return { tasks: [], repaired: true };

      const seenIds = new Set();
      const tasks = [];
      let repaired = false;
      list.forEach((item) => {
        const task = normalizeTask(item, seenIds);
        if (task) tasks.push(task);
        else repaired = true;
      });
      return { tasks, repaired };
    } catch (error) {
      return { tasks: [], repaired: true };
    }
  };

  const updateSaveStatus = () => {
    if (!saveStatusEl) return;
    saveStatusEl.classList.toggle('is-warning', !storageOk);
    if (saveStatusText) saveStatusText.textContent = storageOk ? 'Saved locally' : 'Storage unavailable';
    saveStatusEl.title = storageOk
      ? 'Tasks are stored in this browser via localStorage.'
      : 'This browser is blocking localStorage — changes last only for this visit.';
  };

  const saveToLocalStorage = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
      storageOk = true;
    } catch (error) {
      storageOk = false;
    }
    updateSaveStatus();
    if (saveStatusEl && storageOk && !reduceMotion.matches) {
      saveStatusEl.classList.remove('is-pulsing');
      void saveStatusEl.offsetWidth;
      saveStatusEl.classList.add('is-pulsing');
    }
  };

  /* ------------------------------------------------------------------------
     Derived data (filters, counts)
     ------------------------------------------------------------------------ */
  const plural = (count, singular, pluralForm = `${singular}s`) => (count === 1 ? singular : pluralForm);

  const matchesQuery = (task) => {
    const query = state.query.trim().toLowerCase();
    if (!query) return true;
    return task.title.toLowerCase().includes(query);
  };

  const byStatus = (task, status) => {
    if (status === 'active') return !task.completed;
    if (status === 'completed') return task.completed;
    return true;
  };

  const byCategory = (task, category) => category === 'all' || task.category === category;

  const getVisibleTasks = () => state.tasks.filter(
    (task) => byCategory(task, state.category) && matchesQuery(task) && byStatus(task, state.status),
  );

  /* ------------------------------------------------------------------------
     Screen-reader announcements & toast notifications
     ------------------------------------------------------------------------ */
  let announceTimer = null;

  const announce = (message) => {
    if (!announcer) return;
    if (announceTimer) clearTimeout(announceTimer);
    announcer.textContent = '';
    announceTimer = window.setTimeout(() => {
      announcer.textContent = message;
      announceTimer = null;
    }, 60);
  };

  let toastKind = '';

  const hideToast = () => {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastAction = null;
    toastKind = '';
    if (!toastEl) return;
    toastEl.classList.remove('is-visible');
    toastEl.setAttribute('aria-hidden', 'true');
  };

  const showToast = ({ message, iconId = 'i-check', actionLabel = '', onAction = null, duration, kind = '' } = {}) => {
    if (!toastEl) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastMsgEl.textContent = message;
    if (toastIconUse) toastIconUse.setAttribute('href', `#${iconId}`);
    toastAction = typeof onAction === 'function' ? onAction : null;
    toastKind = kind;
    if (toastActionBtn) {
      const hasAction = Boolean(actionLabel && toastAction);
      toastActionBtn.hidden = !hasAction;
      toastActionBtn.textContent = hasAction ? actionLabel : '';
    }
    toastEl.setAttribute('aria-hidden', 'false');
    toastEl.classList.add('is-visible');
    const ms = typeof duration === 'number' ? duration : toastAction ? 7000 : 3400;
    toastTimer = window.setTimeout(hideToast, ms);
  };

  /* ------------------------------------------------------------------------
     Focus management helpers
     ------------------------------------------------------------------------ */
  const focusTaskControl = (id, selectors) => {
    const item = taskList.querySelector(`.task[data-id="${escapeSelectorValue(id)}"]`);
    if (!item) return false;
    const list = Array.isArray(selectors) ? selectors : [selectors];
    for (const selector of list) {
      const control = item.querySelector(selector);
      if (control && !control.disabled && control.getClientRects().length > 0) {
        control.focus();
        return true;
      }
    }
    return false;
  };

  const focusAfterRender = (focus) => {
    const active = document.activeElement;
    const guardOk = !focus.guard
      || active === focus.guard
      || active === document.body
      || active === null
      || active === document.documentElement;
    if (!guardOk) return;
    if (focusTaskControl(focus.id, focus.selector)) return;
    if (taskList.children.length > 0) taskList.focus({ preventScroll: true });
    else if (emptyTitle) emptyTitle.focus({ preventScroll: true });
  };

  const cancelScheduledRender = () => {
    if (listTimer) {
      clearTimeout(listTimer);
      listTimer = null;
    }
  };

  const setFieldError = (input, errorEl, message) => {
    if (errorEl) {
      errorEl.textContent = message || '';
      errorEl.hidden = !message;
    }
    if (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  };

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  const renderToday = () => {
    const now = new Date();
    if (todayDateEl) {
      todayDateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    }
    if (footYearEl) footYearEl.textContent = String(now.getFullYear());
  };

  const renderOverview = () => {
    const total = state.tasks.length;
    const completed = state.tasks.filter((task) => task.completed).length;
    const active = total - completed;
    const overdue = state.tasks.filter(isOverdue).length;
    const dueToday = state.tasks.filter((task) => !task.completed && daysUntil(task.dueDate) === 0).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

    if (statTotal) statTotal.textContent = String(total);
    if (statActive) statActive.textContent = String(active);
    if (statCompleted) statCompleted.textContent = String(completed);
    if (statOverdue) statOverdue.textContent = String(overdue);
    if (statOverdueWrap) statOverdueWrap.classList.toggle('is-alert', overdue > 0);

    if (ringProgress) ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - percent / 100));
    if (ringValue) ringValue.textContent = `${percent}%`;
    if (overviewProgress) {
      overviewProgress.setAttribute('aria-valuenow', String(percent));
      overviewProgress.setAttribute(
        'aria-valuetext',
        total === 0 ? 'No tasks yet' : `${completed} of ${total} tasks complete (${percent}%)`,
      );
    }

    if (overviewTitle) {
      if (total === 0) overviewTitle.textContent = 'No tasks yet';
      else if (percent === 100) overviewTitle.textContent = 'All tasks complete';
      else overviewTitle.textContent = `${completed} of ${total} ${plural(total, 'task')} complete`;
    }

    if (overviewSub) {
      let text;
      if (total === 0) text = 'Add a task to start tracking your progress.';
      else if (active === 0) text = 'Everything is checked off — enjoy the win.';
      else if (overdue > 0 && dueToday > 0) text = `${overdue} overdue and ${dueToday} due today — tackle those first.`;
      else if (overdue > 0) text = `${overdue} ${plural(overdue, 'task is', 'tasks are')} overdue — start there.`;
      else if (dueToday > 0) text = `${dueToday} ${plural(dueToday, 'task is', 'tasks are')} due today.`;
      else text = `${active} ${plural(active, 'task is', 'tasks are')} left to finish.`;
      overviewSub.textContent = text;
    }
  };

  const renderToolbar = () => {
    const baseForTabs = state.tasks.filter((task) => byCategory(task, state.category) && matchesQuery(task));
    const tabCounts = {
      all: baseForTabs.length,
      active: baseForTabs.filter((task) => !task.completed).length,
      completed: baseForTabs.filter((task) => task.completed).length,
    };
    statusTabs.forEach((tab) => {
      const status = tab.dataset.status;
      const isActive = status === state.status;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-pressed', String(isActive));
      const countEl = tab.querySelector('.tab-count');
      if (countEl) countEl.textContent = String(tabCounts[status] ?? 0);
    });

    const baseForChips = state.tasks.filter((task) => matchesQuery(task) && byStatus(task, state.status));
    const chipCounts = { all: baseForChips.length };
    CATEGORY_IDS.forEach((id) => {
      chipCounts[id] = baseForChips.filter((task) => task.category === id).length;
    });
    categoryChips.forEach((chip) => {
      const category = chip.dataset.category;
      const isActive = category === state.category;
      chip.classList.toggle('is-active', isActive);
      chip.setAttribute('aria-pressed', String(isActive));
      const countEl = chip.querySelector('.chip-count');
      if (countEl) countEl.textContent = String(chipCounts[category] ?? 0);
    });

    const hasQuery = state.query.trim().length > 0;
    if (searchClear) searchClear.hidden = !hasQuery;

    const visible = getVisibleTasks();
    if (resultSummary) {
      resultSummary.textContent = `Showing ${visible.length} of ${state.tasks.length} ${plural(state.tasks.length, 'task')}`;
    }

    const total = state.tasks.length;
    const completedCount = state.tasks.filter((task) => task.completed).length;
    if (boardFoot) boardFoot.hidden = total === 0;
    if (clearCompletedBtn) clearCompletedBtn.disabled = completedCount === 0;
    if (clearCompletedLabel) clearCompletedLabel.textContent = completedCount > 0 ? `Clear completed (${completedCount})` : 'Clear completed';
  };

  const renderEmptyState = (visibleCount) => {
    const show = visibleCount === 0;
    if (emptyState) emptyState.hidden = !show;
    if (taskList) taskList.hidden = show;
    if (!emptyState || !show) return;

    const noTasks = state.tasks.length === 0;
    if (emptyIconUse) emptyIconUse.setAttribute('href', noTasks ? '#i-list-check' : '#i-search');
    if (emptyTitle) emptyTitle.textContent = noTasks ? 'Your list is clear' : 'No matching tasks';
    if (emptyText) {
      emptyText.textContent = noTasks
        ? 'Add your first task with the form and start tracking what matters. Or load a few sample tasks to explore.'
        : 'Nothing matches your current search or filters. Try a different keyword or reset the filters.';
    }
    if (emptyAction) {
      emptyAction.dataset.action = noTasks ? 'samples' : 'clear';
      emptyAction.textContent = noTasks ? 'Add sample tasks' : 'Clear filters';
    }
  };

  const buildTaskItem = (task, index, visible, isSearching) => {
    const item = createEl('li', 'task');
    item.dataset.id = task.id;
    item.dataset.category = task.category;
    if (task.completed) item.classList.add('is-done');
    item.draggable = !isSearching;

    const handle = createEl('button', 'drag-handle');
    handle.type = 'button';
    handle.disabled = isSearching;
    handle.setAttribute('aria-label', `Reorder "${task.title}". Press Arrow Up or Arrow Down to move.`);
    handle.title = isSearching ? 'Clear the search to reorder tasks' : 'Drag to reorder — or press ↑ / ↓';
    handle.appendChild(icon('i-grip'));

    const move = createEl('div', 'task-move');
    const upBtn = createEl('button', 'task-move-btn');
    upBtn.type = 'button';
    upBtn.dataset.action = 'move-up';
    upBtn.disabled = index === 0;
    upBtn.setAttribute('aria-label', `Move "${task.title}" up`);
    upBtn.title = 'Move up';
    upBtn.appendChild(icon('i-arrow-up'));
    const downBtn = createEl('button', 'task-move-btn');
    downBtn.type = 'button';
    downBtn.dataset.action = 'move-down';
    downBtn.disabled = index === visible.length - 1;
    downBtn.setAttribute('aria-label', `Move "${task.title}" down`);
    downBtn.title = 'Move down';
    downBtn.appendChild(icon('i-arrow-down'));
    move.append(upBtn, downBtn);

    const checkWrap = createEl('label', 'task-check-wrap');
    const checkbox = createEl('input', 'task-check');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', task.completed ? `Mark "${task.title}" as active` : `Mark "${task.title}" as complete`);
    const checkBox = createEl('span', 'task-check-box');
    checkBox.setAttribute('aria-hidden', 'true');
    checkBox.appendChild(icon('i-check'));
    checkWrap.append(checkbox, checkBox);

    const body = createEl('div', 'task-body');
    body.appendChild(createEl('p', 'task-title', task.title));

    const meta = createEl('div', 'task-meta');
    const category = CATEGORIES[task.category];
    const tag = createEl('span', `task-tag task-tag--${task.category}`);
    tag.appendChild(icon(category.icon));
    tag.appendChild(document.createTextNode(category.label));
    meta.appendChild(tag);

    const due = formatDue(task);
    if (due) {
      const dueEl = createEl('span', `task-due task-due--${due.state}`);
      dueEl.appendChild(icon('i-calendar'));
      dueEl.appendChild(document.createTextNode(due.text));
      meta.appendChild(dueEl);
    }
    body.appendChild(meta);

    const actions = createEl('div', 'task-actions');
    const editBtn = createEl('button', 'icon-btn task-edit');
    editBtn.type = 'button';
    editBtn.dataset.action = 'edit';
    editBtn.setAttribute('aria-label', `Edit task: ${task.title}`);
    editBtn.title = 'Edit task';
    editBtn.appendChild(icon('i-pencil'));
    const deleteBtn = createEl('button', 'icon-btn icon-btn--danger task-delete');
    deleteBtn.type = 'button';
    deleteBtn.dataset.action = 'delete';
    deleteBtn.setAttribute('aria-label', `Delete task: ${task.title}`);
    deleteBtn.title = 'Delete task';
    deleteBtn.appendChild(icon('i-trash'));
    actions.append(editBtn, deleteBtn);

    item.append(handle, move, checkWrap, body, actions);
    return item;
  };

  const renderList = () => {
    const visible = getVisibleTasks();
    const isSearching = state.query.trim().length > 0;
    const fragment = document.createDocumentFragment();
    visible.forEach((task, index) => {
      fragment.appendChild(buildTaskItem(task, index, visible, isSearching));
    });
    taskList.replaceChildren(fragment);
    taskList.classList.toggle('is-locked', isSearching);
    renderEmptyState(visible.length);

    if (pendingFocus) {
      const focus = pendingFocus;
      pendingFocus = null;
      focusAfterRender(focus);
    }
  };

  const render = () => {
    renderOverview();
    renderToolbar();
    renderList();
  };

  /* ------------------------------------------------------------------------
     Actions: add
     ------------------------------------------------------------------------ */
  const handleAddSubmit = (event) => {
    event.preventDefault();
    const title = cleanTitle(titleInput.value);
    if (!title) {
      setFieldError(titleInput, taskError, 'Give your task a short title before adding it.');
      titleInput.focus();
      return;
    }
    if (title.length > MAX_TITLE) {
      setFieldError(titleInput, taskError, `Keep titles to ${MAX_TITLE} characters or fewer.`);
      titleInput.focus();
      return;
    }
    setFieldError(titleInput, taskError, '');

    const categoryInput = taskForm.querySelector('input[name="category"]:checked');
    const category = categoryInput && hasOwn(CATEGORIES, categoryInput.value) ? categoryInput.value : 'work';
    const dueValue = dueInput.value;
    const dueDate = parseDateString(dueValue) ? dueValue : '';

    const task = {
      id: makeId(),
      title,
      category,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    cancelScheduledRender();
    state.tasks.unshift(task);

    // Never let the active view hide a task the user just created.
    let filtersAdjusted = false;
    if (state.status === 'completed') {
      state.status = 'all';
      filtersAdjusted = true;
    }
    if (state.category !== 'all' && state.category !== category) {
      state.category = 'all';
      filtersAdjusted = true;
    }
    const query = state.query.trim().toLowerCase();
    if (query && !title.toLowerCase().includes(query)) {
      state.query = '';
      searchInput.value = '';
      filtersAdjusted = true;
    }

    saveToLocalStorage();
    taskForm.reset();
    setFieldError(titleInput, taskError, '');
    pendingFocus = null;
    render();
    titleInput.focus();
    announce(`Task added: ${title}.${filtersAdjusted ? ' Filters were adjusted so the new task is visible.' : ''}`);
    if (filtersAdjusted) showToast({ message: 'Filters adjusted to show your new task.', iconId: 'i-sparkles' });
  };

  /* ------------------------------------------------------------------------
     Actions: complete / uncomplete (with completion animation)
     ------------------------------------------------------------------------ */
  const handleToggle = (checkbox) => {
    const item = checkbox.closest('.task');
    if (!item) return;
    const task = state.tasks.find((entry) => entry.id === item.dataset.id);
    if (!task) return;

    const completed = checkbox.checked;
    task.completed = completed;
    task.completedAt = completed ? new Date().toISOString() : null;

    checkbox.setAttribute('aria-label', completed ? `Mark "${task.title}" as active` : `Mark "${task.title}" as complete`);
    item.classList.toggle('is-done', completed);
    item.classList.toggle('is-completing', completed);
    if (completed) {
      window.setTimeout(() => item.classList.remove('is-completing'), 760);
    }

    saveToLocalStorage();
    renderOverview();
    renderToolbar();
    announce(completed ? `"${task.title}" marked complete.` : `"${task.title}" marked active.`);

    const allDone = completed && state.tasks.length > 0 && state.tasks.every((entry) => entry.completed);
    if (allDone) {
      showToast({ message: 'All tasks complete. Beautiful work!', iconId: 'i-sparkles', kind: 'celebration' });
    } else if (!completed && toastKind === 'celebration') {
      hideToast();
    }

    if (listTimer) clearTimeout(listTimer);
    const delay = reduceMotion.matches ? 0 : 560;
    const focus = { id: task.id, selector: '.task-check', guard: checkbox };

    if (delay === 0) {
      pendingFocus = focus;
      renderList();
      return;
    }
    listTimer = window.setTimeout(() => {
      listTimer = null;
      pendingFocus = focus;
      renderList();
    }, delay);
  };

  /* ------------------------------------------------------------------------
     Actions: edit (native <dialog>)
     ------------------------------------------------------------------------ */
  const openEditDialog = (id) => {
    const task = state.tasks.find((entry) => entry.id === id);
    if (!task || !editDialog || !editForm) return;

    state.editingId = id;
    editForm.reset();
    editTitleInput.value = task.title;
    editDueInput.value = task.dueDate || '';
    const radio = editForm.querySelector(`input[name="edit-category"][value="${escapeSelectorValue(task.category)}"]`);
    if (radio) radio.checked = true;
    setFieldError(editTitleInput, editError, '');

    if (typeof editDialog.showModal === 'function') {
      if (!editDialog.open) editDialog.showModal();
    } else {
      editDialog.setAttribute('open', '');
    }
    document.body.classList.add('modal-open');
    editTitleInput.focus();
    editTitleInput.select();
  };

  const closeEditDialog = () => {
    state.editingId = null;
    document.body.classList.remove('modal-open');
    if (!editDialog) return;
    if (typeof editDialog.close === 'function' && editDialog.open) editDialog.close();
    else editDialog.removeAttribute('open');
  };

  const handleEditSubmit = (event) => {
    event.preventDefault();
    const task = state.tasks.find((entry) => entry.id === state.editingId);
    if (!task) {
      closeEditDialog();
      return;
    }

    const title = cleanTitle(editTitleInput.value);
    if (!title) {
      setFieldError(editTitleInput, editError, 'Give your task a short title.');
      editTitleInput.focus();
      return;
    }

    const categoryInput = editForm.querySelector('input[name="edit-category"]:checked');
    const category = categoryInput && hasOwn(CATEGORIES, categoryInput.value) ? categoryInput.value : task.category;
    const dueValue = editDueInput.value;
    const dueDate = parseDateString(dueValue) ? dueValue : '';
    const changed = task.title !== title || task.category !== category || task.dueDate !== dueDate;

    if (!changed) {
      closeEditDialog();
      return;
    }

    task.title = title;
    task.category = category;
    task.dueDate = dueDate;

    cancelScheduledRender();
    closeEditDialog();
    saveToLocalStorage();
    pendingFocus = { id: task.id, selector: '.task-edit' };
    render();
    announce(`Task updated: ${title}.`);
    showToast({ message: 'Task updated.', iconId: 'i-check' });
  };

  /* ------------------------------------------------------------------------
     Actions: delete, clear completed, undo
     ------------------------------------------------------------------------ */
  const deleteTask = (id) => {
    const index = state.tasks.findIndex((task) => task.id === id);
    if (index < 0) return;

    const visibleBefore = getVisibleTasks();
    const visibleIndex = visibleBefore.findIndex((task) => task.id === id);
    const neighbor = visibleBefore[visibleIndex + 1] || visibleBefore[visibleIndex - 1] || null;

    cancelScheduledRender();
    const [removed] = state.tasks.splice(index, 1);
    saveToLocalStorage();
    pendingFocus = neighbor ? { id: neighbor.id, selector: '[data-action="delete"]' } : null;
    render();
    if (!neighbor) {
      if (taskList.children.length > 0) taskList.focus({ preventScroll: true });
      else if (emptyTitle) emptyTitle.focus({ preventScroll: true });
    }

    announce(`Deleted "${removed.title}". Undo is available in the notification.`);
    showToast({
      message: `Deleted "${removed.title}"`,
      iconId: 'i-trash',
      actionLabel: 'Undo',
      onAction: () => {
        if (state.tasks.some((task) => task.id === removed.id)) return;
        const insertAt = Math.min(index, state.tasks.length);
        state.tasks.splice(insertAt, 0, removed);
        saveToLocalStorage();
        pendingFocus = { id: removed.id, selector: '.task-edit' };
        render();
        announce(`Restored "${removed.title}".`);
      },
    });
  };

  const clearCompleted = () => {
    const removedEntries = [];
    state.tasks.forEach((task, index) => {
      if (task.completed) removedEntries.push({ task, index });
    });
    if (removedEntries.length === 0) return;

    cancelScheduledRender();
    pendingFocus = null;
    state.tasks = state.tasks.filter((task) => !task.completed);
    saveToLocalStorage();
    render();

    const label = `${removedEntries.length} completed ${plural(removedEntries.length, 'task')}`;
    if (taskList.children.length > 0) taskList.focus({ preventScroll: true });
    else if (emptyTitle) emptyTitle.focus({ preventScroll: true });

    announce(`Cleared ${label}. Undo is available in the notification.`);
    showToast({
      message: `Cleared ${label}.`,
      iconId: 'i-trash',
      actionLabel: 'Undo',
      onAction: () => {
        const existingIds = new Set(state.tasks.map((task) => task.id));
        let restored = 0;
        removedEntries.forEach(({ task, index }) => {
          if (existingIds.has(task.id)) return;
          state.tasks.splice(Math.min(index, state.tasks.length), 0, task);
          existingIds.add(task.id);
          restored += 1;
        });
        if (restored === 0) return;
        saveToLocalStorage();
        pendingFocus = { id: removedEntries[0].task.id, selector: '.task-check' };
        render();
        announce(`Restored ${label}.`);
      },
    });
  };

  /* ------------------------------------------------------------------------
     Actions: reorder (visible subset ordering merged back into the full list)
     ------------------------------------------------------------------------ */
  const applyVisibleOrder = (visibleIds) => {
    const visibleSet = new Set(visibleIds);
    const byId = new Map(state.tasks.map((task) => [task.id, task]));
    const next = [];
    let cursor = 0;
    for (const task of state.tasks) {
      if (!visibleSet.has(task.id)) {
        next.push(task);
        continue;
      }
      const moved = byId.get(visibleIds[cursor]);
      cursor += 1;
      if (!moved) return false;
      next.push(moved);
    }
    if (cursor !== visibleIds.length || next.length !== state.tasks.length) return false;
    state.tasks = next;
    return true;
  };

  const moveVisibleTask = (id, offset) => {
    const visibleIds = getVisibleTasks().map((task) => task.id);
    const from = visibleIds.indexOf(id);
    if (from < 0) return;
    const to = from + offset;
    if (to < 0 || to >= visibleIds.length) {
      announce(offset < 0 ? 'This task is already first in the list.' : 'This task is already last in the list.');
      return;
    }

    const nextIds = visibleIds.slice();
    nextIds.splice(from, 1);
    nextIds.splice(to, 0, id);

    cancelScheduledRender();
    if (!applyVisibleOrder(nextIds)) return;
    saveToLocalStorage();
    pendingFocus = { id, selector: ['.drag-handle', '.task-move-btn:not([disabled])'] };
    render();
    const task = state.tasks.find((entry) => entry.id === id);
    if (task) announce(`Moved "${task.title}" to position ${to + 1} of ${nextIds.length}.`);
  };

  const finishDrag = () => {
    if (dragEl) dragEl.classList.remove('is-dragging');
    if (taskList) taskList.classList.remove('is-dragging');
    document.body.classList.remove('is-reordering');
    dragEl = null;
    dragId = null;
    dragArmed = false;
  };

  const startDraggingItem = (item) => {
    dragEl = item;
    dragId = item.dataset.id;
    document.body.classList.add('is-reordering');
    // Delay the visual "dragging" class so the browser captures a solid drag image.
    window.setTimeout(() => {
      if (dragEl === item) {
        item.classList.add('is-dragging');
        taskList.classList.add('is-dragging');
      }
    }, 0);
  };

  /* ------------------------------------------------------------------------
     Event wiring
     ------------------------------------------------------------------------ */
  themeToggle.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      /* Theme still switches for this visit when storage is blocked. */
    }
  });

  taskForm.addEventListener('submit', handleAddSubmit);
  titleInput.addEventListener('input', () => {
    if (titleInput.getAttribute('aria-invalid') === 'true' && cleanTitle(titleInput.value)) {
      setFieldError(titleInput, taskError, '');
    }
  });

  const syncSearch = () => {
    const nextQuery = searchInput.value;
    if (nextQuery === state.query) return;
    cancelScheduledRender();
    pendingFocus = null;
    state.query = nextQuery;
    render();
  };
  searchInput.addEventListener('input', syncSearch);
  searchInput.addEventListener('search', syncSearch);
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    syncSearch();
    searchInput.focus();
  });

  statusTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const status = tab.dataset.status;
      if (!STATUS_IDS.includes(status) || status === state.status) return;
      cancelScheduledRender();
      pendingFocus = null;
      state.status = status;
      render();
    });
  });

  categoryChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const category = chip.dataset.category;
      if ((category !== 'all' && !hasOwn(CATEGORIES, category)) || category === state.category) return;
      cancelScheduledRender();
      pendingFocus = null;
      state.category = category;
      render();
    });
  });

  taskList.addEventListener('change', (event) => {
    const checkbox = event.target.closest ? event.target.closest('.task-check') : null;
    if (checkbox) handleToggle(checkbox);
  });

  taskList.addEventListener('click', (event) => {
    const button = event.target.closest ? event.target.closest('button[data-action]') : null;
    if (!button) return;
    const item = button.closest('.task');
    if (!item) return;
    const id = item.dataset.id;
    const action = button.dataset.action;
    if (action === 'edit') openEditDialog(id);
    else if (action === 'delete') deleteTask(id);
    else if (action === 'move-up') moveVisibleTask(id, -1);
    else if (action === 'move-down') moveVisibleTask(id, 1);
  });

  taskList.addEventListener('keydown', (event) => {
    const handle = event.target.closest ? event.target.closest('.drag-handle') : null;
    if (!handle || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    const item = handle.closest('.task');
    if (!item || handle.disabled) return;
    moveVisibleTask(item.dataset.id, event.key === 'ArrowUp' ? -1 : 1);
  });

  taskList.addEventListener('pointerdown', (event) => {
    if (event.target.closest && event.target.closest('.drag-handle')) dragArmed = true;
  });
  document.addEventListener('pointerup', () => {
    dragArmed = false;
  });
  document.addEventListener('pointercancel', () => {
    dragArmed = false;
  });

  taskList.addEventListener('dragstart', (event) => {
    const item = event.target.closest ? event.target.closest('.task') : null;
    if (!item || !dragArmed || state.query.trim()) {
      event.preventDefault();
      return;
    }
    startDraggingItem(item);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      try {
        event.dataTransfer.setData('text/plain', dragId);
      } catch (error) {
        /* Some browsers restrict custom drag data — DOM order still carries the move. */
      }
    }
  });

  taskList.addEventListener('dragover', (event) => {
    if (!dragEl) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    const target = event.target.closest ? event.target.closest('.task') : null;
    if (!target || target === dragEl || target.parentElement !== taskList) return;
    const rect = target.getBoundingClientRect();
    const insertAfter = event.clientY > rect.top + rect.height / 2;
    if (insertAfter) {
      if (target.nextElementSibling !== dragEl) taskList.insertBefore(dragEl, target.nextElementSibling);
    } else if (dragEl.nextElementSibling !== target) {
      taskList.insertBefore(dragEl, target);
    }
  });

  taskList.addEventListener('drop', (event) => {
    if (!dragEl) return;
    event.preventDefault();
    const movedId = dragId;
    const domIds = $$('.task', taskList).map((item) => item.dataset.id);
    finishDrag();
    cancelScheduledRender();
    if (applyVisibleOrder(domIds)) {
      saveToLocalStorage();
      pendingFocus = { id: movedId, selector: ['.drag-handle', '.task-move-btn:not([disabled])'] };
      render();
      const visibleNow = getVisibleTasks();
      const position = visibleNow.findIndex((task) => task.id === movedId) + 1;
      announce(`Task moved to position ${position} of ${visibleNow.length}.`);
    } else {
      render();
    }
  });

  taskList.addEventListener('dragend', () => {
    if (!dragEl) return;
    finishDrag();
    render();
  });

  emptyAction.addEventListener('click', () => {
    const action = emptyAction.dataset.action;
    if (action === 'clear') {
      cancelScheduledRender();
      pendingFocus = null;
      state.status = 'all';
      state.category = 'all';
      state.query = '';
      searchInput.value = '';
      render();
      searchInput.focus();
      announce('Filters cleared.');
    } else if (action === 'samples') {
      cancelScheduledRender();
      const samples = createSampleTasks().filter(
        (task) => !state.tasks.some((entry) => entry.id === task.id || entry.title === task.title),
      );
      if (samples.length === 0) return;
      state.tasks = [...samples, ...state.tasks];
      state.status = 'all';
      state.category = 'all';
      state.query = '';
      searchInput.value = '';
      pendingFocus = { id: samples[0].id, selector: '.task-check' };
      saveToLocalStorage();
      render();
      announce(`${samples.length} sample tasks added.`);
      showToast({ message: 'Sample tasks added.', iconId: 'i-sparkles' });
    }
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  editForm.addEventListener('submit', handleEditSubmit);
  editCloseBtn.addEventListener('click', closeEditDialog);
  editCancelBtn.addEventListener('click', closeEditDialog);
  editDialog.addEventListener('click', (event) => {
    if (event.target === editDialog) closeEditDialog();
  });
  editDialog.addEventListener('close', () => {
    state.editingId = null;
    document.body.classList.remove('modal-open');
  });
  editDialog.addEventListener('cancel', () => {
    state.editingId = null;
  });
  editTitleInput.addEventListener('input', () => {
    if (editTitleInput.getAttribute('aria-invalid') === 'true' && cleanTitle(editTitleInput.value)) {
      setFieldError(editTitleInput, editError, '');
    }
  });

  toastActionBtn.addEventListener('click', () => {
    const action = toastAction;
    hideToast();
    if (action) action();
  });
  toastCloseBtn.addEventListener('click', hideToast);

  /* ------------------------------------------------------------------------
     Initialise
     ------------------------------------------------------------------------ */
  const init = () => {
    applyTheme(root.getAttribute('data-theme'));

    const loaded = loadFromLocalStorage();
    let notice = '';
    if (loaded === null) {
      // First visit (or storage blocked): start with sample tasks so the app is never blank.
      state.tasks = createSampleTasks();
      saveToLocalStorage();
    } else if (loaded.repaired) {
      // Keep whatever was salvageable; if nothing could be read, start fresh with samples.
      const hasSalvaged = loaded.tasks.length > 0;
      state.tasks = hasSalvaged ? loaded.tasks : createSampleTasks();
      saveToLocalStorage();
      notice = hasSalvaged
        ? 'Some saved tasks could not be read and were repaired.'
        : 'Saved data could not be read, so sample tasks were loaded.';
    } else {
      state.tasks = loaded.tasks;
      updateSaveStatus();
    }

    renderToday();
    render();

    if (notice) showToast({ message: notice, iconId: 'i-alert', duration: 5500 });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
