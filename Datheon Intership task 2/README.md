# Taskflow — Dynamic Task Manager & Productivity Tracker

A local-first task manager built from scratch with semantic HTML5, modern CSS3, and vanilla JavaScript (ES6+) — no frameworks, no build step, no server. Add, edit, categorise, schedule, complete, search, filter, and reorder tasks; every change is saved instantly to `localStorage` so your list is still there after a reload.

> **Status:** Source-complete and browser-verified. Not deployed and not committed to Git — it runs entirely from this folder.
>
> - **Live demo:** open `index.html` (see [Preview Locally](#preview-locally))
> - **Storage:** 100% browser-side (`localStorage`) — no accounts, no network requests, no tracking

---

## Features

### Task management (CRUD)

- **Create** — Quick-add card with a title field (max 120 characters), a Work / Personal / Study category selector, an optional due date, and inline validation. Press `Enter` or click **Add task**; the new task appears at the top and the form resets with focus back in the title field.
- **Read** — Task cards show title, category tag, due-date badge (with *Overdue*, *Due today*, *Due tomorrow*, and formatted date states), and a completion checkbox.
- **Update** — An accessible native `<dialog>` edit form for title, category, and due date. Closes on **Save**, **Cancel**, `Escape`, or backdrop click without losing data.
- **Delete** — Delete any task, or remove all completed ones at once. Both show an **Undo** toast that restores the task(s) at their original position.

### Organisation & progress

- **Categories** — Work, Personal, Study, each with its own colour accent and SVG icon.
- **Due dates** — Optional date picker; overdue active tasks are highlighted in red and counted in the overview.
- **Mark complete** — Animated checkbox with a drawn check, completion pulse, and an animated strike-through on the title. The list re-renders after the animation so tasks can leave the *Active* view gracefully, and focus stays on the same control.
- **Overview panel** — SVG progress ring, completion headline, and live counters for Total, Active, Completed, and Overdue, plus a context-aware nudge (e.g. *"1 overdue and 2 due today"*).

### Filtering, search & ordering

- **Status tabs** — All / Active / Completed with live counts, scoped to the current category and search.
- **Category chips** — All / Work / Personal / Study with live counts, scoped to the current status and search.
- **Instant search** — Case-insensitive title search with a clear button (`Escape` also clears it). Reordering is temporarily locked while a search is active so results are never rearranged by accident.
- **Drag-and-drop reordering** — Grab the dotted handle (pointer drag only, so text selection in inputs still works). Works inside filtered views too: only the visible tasks are re-ordered and hidden tasks keep their slots.
- **Keyboard reordering** — Focus a handle and press `ArrowUp` / `ArrowDown`; each move is announced to screen readers.
- **Touch reordering** — On coarse pointers (phones/tablets) the drag handle is replaced by ↑ / ↓ move buttons.

### Persistence & resilience

- **Instant save** — Every add, edit, delete, toggle, reorder, clear, and undo writes the full task array to `localStorage` immediately. The header status shows **Saved locally** and pulses briefly on each save.
- **First run** — Seeds eight realistic sample tasks (clearly marked as sample data below) so the app is never empty on first visit. They are only seeded when no saved key exists; deleting them all leaves a valid empty list (`[]`) that stays empty after reload.
- **Corrupt or partial data** — Malformed JSON falls back to fresh sample tasks with a notice; partially valid data is normalised item by item (invalid entries dropped, unknown categories defaulted, bad dates cleared, duplicate ids regenerated, timestamps repaired) and saved back.
- **Storage blocked** — If the browser blocks `localStorage`, the app still works in memory for the visit and the header switches to **Storage unavailable** with an explanatory tooltip.
- **Safe rendering** — User text is only ever inserted with `textContent` / `createTextNode`; titles containing HTML or script payloads render as plain text and never execute.

### Design & accessibility

- **Design system** — Continues the Task 1 visual language: warm cream light theme / deep forest dark theme, emerald and lime accents, Space Grotesk display type, Inter body text, JetBrains Mono labels.
- **Theme toggle** — Header button remembers light/dark in `localStorage`, respects `prefers-color-scheme` on first visit, and a tiny inline script applies the theme before first paint (no flash). An event listener follows live system-theme changes when no explicit choice is stored.
- **Responsive** — Two-column workspace on desktop, stacked layout on tablet/mobile, tested from 320 px to 1440 px with no horizontal overflow. The edit dialog and toast stay inside the viewport at every size.
- **Accessibility** — Skip link, landmarks, single `<h1>`, labelled controls, visible focus styles, focus restoration after add/edit/delete/clear/reorder, `aria-live` toast and `#sr-announcer` status region, `aria-pressed` filter states, `aria-valuenow` on the progress ring, and `prefers-reduced-motion` support (animations and the completion delay are removed).
- **Zero dependencies** — Hand-written HTML, CSS, and JS. Fonts are self-hosted (embedded as data URIs) and no network requests are made at runtime.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Markup | Semantic HTML5, inline SVG icon sprite, native `<dialog>` |
| Styling | Modern CSS3 — custom properties, Flexbox, CSS Grid, keyframes, transitions, media queries |
| Interactivity | Vanilla JavaScript (ES6+), IIFE-scoped modules, event delegation, HTML5 drag-and-drop |
| Persistence | `localStorage` API with `JSON.stringify` / `JSON.parse` and schema normalisation |
| Fonts | Space Grotesk, Inter, JetBrains Mono — self-hosted variable WOFF2 (SIL OFL) |
| Build step | None — zero dependencies, zero bundler |

---

## Preview Locally

No install or build step is required.

**Option 1 — open the file directly**

Double-click `index.html` (or open it in your editor with Live Server). Everything, including fonts and icons, works from `file://`.

**Option 2 — serve it locally** (optional)

```bash
# Using Node.js
npx serve .

# Or using Python
python -m http.server 5500
```

Then visit `http://localhost:5500` (or the URL printed by `serve`).

---

## Project Structure

```text
.
├── index.html                  # App shell: header, hero, overview, composer, board, dialog, toast
├── styles.css                  # Theme tokens, layout, components, animations, responsive rules
├── script.js                   # State, localStorage, rendering, CRUD, filters, search, reorder, undo
├── README.md
├── .gitignore
└── assets/
    ├── favicon.svg             # Taskflow check-mark favicon
    └── fonts/
        ├── fonts.css           # @font-face rules (fonts embedded as data URIs)
        ├── inter-latin-var.woff2
        ├── jetbrains-mono-latin-var.woff2
        ├── space-grotesk-latin-var.woff2
        └── OFL-*.txt           # Font license files
```

---

## How It Works

### State

All UI is rendered from one plain object inside `script.js`:

```js
const state = {
  tasks: [],          // array of task objects, in display order
  status: 'all',      // 'all' | 'active' | 'completed'
  category: 'all',    // 'all' | 'work' | 'personal' | 'study'
  query: '',          // search text
  editingId: null,    // id of the task open in the edit dialog
};
```

`loadFromLocalStorage()` and `saveToLocalStorage()` handle persistence, `renderOverview()`, `renderToolbar()`, and `renderList()` redraw from state, and `applyVisibleOrder()` merges a reordered filtered subset back into the full list. Task elements are built with `document.createElement` / `textContent` — never `innerHTML`.

### `localStorage` keys

| Key | Contents |
| --- | --- |
| `taskflow-tasks-v1` | JSON array of task objects, stored directly (e.g. `[{ "id": "t-…", … }]`) |
| `taskflow-theme` | `"light"` or `"dark"` — only written after you click the theme toggle |

### Task schema

```json
{
  "id": "t-3f2c9a1b-…",
  "title": "Draft the launch checklist",
  "category": "work",
  "dueDate": "2026-12-30",
  "completed": false,
  "createdAt": "2026-12-26T09:15:00.000Z",
  "completedAt": null
}
```

| Field | Notes |
| --- | --- |
| `id` | Sample tasks use `sample-01`…`sample-08`; new tasks use `t-<uuid>` |
| `title` | Trimmed single-line text, 1–120 characters |
| `category` | `work`, `personal`, or `study` |
| `dueDate` | Local `YYYY-MM-DD` date or `""` when none is set |
| `completed` | Boolean; `completedAt` is an ISO timestamp or `null` |

### Sample data (first run only)

The eight starter tasks in `createSampleTasks()` are **sample content**, not real user data. Their dates are computed relative to today so the overdue/today states always look right:

| Task | Category | Due | State |
| --- | --- | --- | --- |
| Prepare slides for the team sync | Work | Today | Active |
| Review and merge open pull requests | Work | +2 days | Active |
| Send the weekly status update | Work | Yesterday | Completed |
| Book dentist appointment | Personal | −1 day | Active (overdue) |
| Plan a weekend hike with friends | Personal | +4 days | Active |
| Renew library books | Personal | +1 day | Completed |
| Finish JavaScript closures module | Study | Today | Active |
| Summarize chapter 4 notes | Study | +3 days | Active |

Remove or edit `createSampleTasks()` in `script.js` if you'd rather start with an empty list — then also remove the seed call in `init()` and handle the `null` (first-run) case as `[]`.

### Keyboard shortcuts

| Where | Keys | Action |
| --- | --- | --- |
| Add form | `Enter` | Submit the task (or save the edit in the dialog) |
| Edit dialog | `Escape` | Close without saving |
| Search box | `Escape` | Clear the search |
| Task handle (`.drag-handle`) | `ArrowUp` / `ArrowDown` | Move the task up or down in the current view |
| Anywhere | `Tab` | Move through checkboxes, edit, delete, and reorder controls |

---

## Customise

| What to change | Where to look |
| --- | --- |
| Brand name, tagline, hero copy, footer text | `index.html` (header brand, hero, page footer) |
| Brand colours, radii, fonts, dark theme | `styles.css` → `:root` tokens and `[data-theme="dark"]` block |
| Category names, colours, icons | `CATEGORIES` in `script.js` + the composer/edit radio labels in `index.html` + `--cat-*` tokens in `styles.css` |
| Sample starter tasks | `createSampleTasks()` in `script.js` |
| Title length limit | `MAX_TITLE` in `script.js` (update the matching `maxlength` attributes in `index.html`) |
| Storage key / schema version | `STORAGE_KEY` in `script.js` |

**Reset everything:** run `localStorage.removeItem('taskflow-tasks-v1'); localStorage.removeItem('taskflow-theme'); location.reload();` in the browser console, or clear site data for the page.

---

## Task 2 Requirements Checklist

| Requirement | Where it lives |
| --- | --- |
| Full CRUD (create, read, update, delete tasks) | `handleAddSubmit`, `buildTaskItem`, `openEditDialog` / `handleEditSubmit`, `deleteTask` in `script.js` |
| Categories (Work, Personal, Study) | Category radio pills in `#task-form` and `#edit-form`; `CATEGORIES` + `.task-tag--*` styles |
| Due dates | `#task-due` / `#edit-due` date inputs; `formatDue()` + `.task-due--*` states |
| Mark tasks complete | `.task-check` checkbox → `handleToggle()` with completion animation |
| Status filter (All / Active / Completed) | `.status-tab` buttons in the board toolbar → `state.status` |
| Persist tasks with `localStorage` across reloads | `saveToLocalStorage()` / `loadFromLocalStorage()` using `taskflow-tasks-v1` |
| Intuitive input bar + category selector + task list | Composer card (`#task-form`), category pills, `#task-list` task cards |
| JS state array `tasks = []` with save/load helpers | `state.tasks` in `script.js`, plus the named save/load functions |
| Drag-and-drop reordering **and** quick search | Handle-armed HTML5 DnD + keyboard/touch reorder; `#search-input` with clear button |
| Completion animations | `.is-completing` → `complete-flash`, `check-pop`, `complete-ring` keyframes + animated strike-through |
| Vanilla JS (ES6+), DOM manipulation, `localStorage` API | `script.js` — no libraries, `createElement` / `textContent`, `window.localStorage` |
| CSS transitions / modern CSS3 | `styles.css` — custom properties, Grid/Flexbox, transitions, keyframes |
| Responsive design, zero server dependencies | Breakpoints 1040 / 980 / 720 / 640 / 430 px + coarse-pointer rules; static files only |
| Instant persistence | `saveToLocalStorage()` runs on every mutation (add, edit, toggle, delete, reorder, clear, undo) |
| Filter toggles | Status tabs, category chips, search, and empty-state **Clear filters**; faceted counts in `renderToolbar()` |

---

## Notes

- **No tracking, no analytics, no cookies, no network calls.** The only stored values are your tasks and optional theme preference in this browser's `localStorage`.
- **Data is per-browser and per-origin.** Tasks added from `file://` and from `http://localhost:5500` are stored separately, and clearing browser data removes them. There is no sync or export.
- **Undo window** — toasts with **Undo** stay for about 7 seconds; informational toasts for about 3.4 seconds. Closing the toast keeps the change.
- **Fonts** — Space Grotesk, Inter, and JetBrains Mono are self-hosted under the SIL Open Font License (license texts in `assets/fonts/`). `assets/fonts/fonts.css` embeds the WOFF2 files as data URIs so typography renders when opening `index.html` directly from disk.
- **Browser support** — Current Chrome, Edge, Firefox, and Safari. Uses native `<dialog>` (with a fallback if `showModal()` is unavailable), CSS custom properties, `:focus-visible`, and `prefers-reduced-motion`.
- **Task 2 scope** — This folder is a standalone deliverable alongside Task 1; it does not modify or depend on the Task 1 portfolio.
