const STORAGE_KEY = "daymark-habits-v1";
const VALID_CATEGORIES = new Set(["Mind", "Body", "Growth", "Life"]);

const defaultHabits = [
  { id: 1, name: "Drink 2 litres of water", category: "Body", completed: [] },
  { id: 2, name: "Read for 20 minutes", category: "Mind", completed: [] },
  { id: 3, name: "Exercise", category: "Body", completed: [] },
  { id: 4, name: "Learn something new", category: "Growth", completed: [] }
];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

function loadHabits() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultHabits.map((habit) => ({ ...habit, completed: [] }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultHabits.map((habit) => ({ ...habit, completed: [] }));

    return parsed
      .filter((item) => item && typeof item.name === "string" && item.name.trim())
      .map((item) => ({
        id: Number(item.id) || Date.now() + Math.floor(Math.random() * 1000),
        name: item.name.trim(),
        category: VALID_CATEGORIES.has(item.category) ? item.category : "Life",
        completed: Array.isArray(item.completed)
          ? item.completed.filter((d) => typeof d === "string")
          : []
      }));
  } catch {
    return defaultHabits.map((habit) => ({ ...habit, completed: [] }));
  }
}

let habits = loadHabits();
let selectedDate = startOfDay(new Date());
let currentFilter = "all";
let toastTimer = null;

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSameDay(a, b) {
  return dateKey(a) === dateKey(b);
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2400);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function isCompleted(habit, date) {
  return habit.completed.includes(dateKey(date));
}

function calculateStreak(habit) {
  const completedDates = new Set(habit.completed);
  const checkDate = startOfDay(new Date());

  if (!completedDates.has(dateKey(checkDate))) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  let streak = 0;
  while (completedDates.has(dateKey(checkDate))) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

function toggleHabit(id) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;

  const key = dateKey(selectedDate);
  const wasCompleted = habit.completed.includes(key);

  if (wasCompleted) {
    habit.completed = habit.completed.filter((date) => date !== key);
  } else {
    habit.completed.push(key);
  }

  saveHabits();
  render();

  if (!wasCompleted) {
    const doneCount = habits.filter((item) => isCompleted(item, selectedDate)).length;
    if (habits.length > 0 && doneCount === habits.length) {
      showToast("Every habit done for this day.");
    }
  }
}

function addHabit(name, category) {
  const trimmed = name.trim();
  if (!trimmed) return;

  habits.push({
    id: Date.now(),
    name: trimmed,
    category: VALID_CATEGORIES.has(category) ? category : "Life",
    completed: []
  });

  saveHabits();
  render();
  showToast(`Added "${trimmed}".`);
}

function deleteHabit(id) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;
  if (!confirm(`Delete "${habit.name}"?`)) return;

  habits = habits.filter((item) => item.id !== id);
  saveHabits();
  render();
  showToast("Habit removed.");
}

function renderDateHeader() {
  const isToday = isSameDay(selectedDate, new Date());
  const todayDate = $("#todayDate");
  if (todayDate) {
    const formatted = selectedDate.toLocaleDateString("en", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    }).toUpperCase();
    todayDate.textContent = isToday ? `TODAY — ${formatted}` : formatted;
  }

  const stampDay = $("#stampDay");
  const stampMonth = $("#stampMonth");
  const stampYear = $("#stampYear");
  if (stampDay) stampDay.textContent = String(selectedDate.getDate()).padStart(2, "0");
  if (stampMonth) {
    stampMonth.textContent = selectedDate.toLocaleDateString("en", { month: "short" }).toUpperCase();
  }
  if (stampYear) stampYear.textContent = String(selectedDate.getFullYear());

  const resetBtn = $("#resetDayBtn");
  if (resetBtn) {
    resetBtn.textContent = isToday ? "Reset today ↺" : "Reset day ↺";
    resetBtn.title = isToday ? "Clear today's completions" : "Clear this day's completions";
  }
}

function getProgressMessage(total, completed) {
  if (total === 0) return "Add your first habit to start building momentum.";
  if (completed === 0) return "Start small. Your first check is waiting.";
  if (completed === total) return "Every promise kept. Nicely done.";
  if (completed / total >= 0.5) return "Over halfway there. Keep the rhythm going.";
  return "Good start. One small step at a time.";
}

function renderStats() {
  const total = habits.length;
  const completed = habits.filter((habit) => isCompleted(habit, selectedDate)).length;
  const remaining = Math.max(0, total - completed);
  const percentage = total ? Math.round((completed / total) * 100) : 0;

  const completedEl = $("#completedCount");
  const totalEl = $("#totalCount");
  const percentEl = $("#progressPercent");
  const fillEl = $("#progressFill");
  const messageEl = $("#progressMessage");
  const remainingEl = $("#remainingCount");
  const navTodayCount = $("#navTodayCount");
  const footerHabitCount = $("#footerHabitCount");

  if (completedEl) completedEl.textContent = String(completed);
  if (totalEl) totalEl.textContent = String(total);
  if (percentEl) percentEl.textContent = `${percentage}%`;
  if (fillEl) fillEl.style.width = `${percentage}%`;
  if (messageEl) messageEl.textContent = getProgressMessage(total, completed);
  if (remainingEl) remainingEl.textContent = total > 0 && remaining === 0 ? "ALL DONE" : `${remaining} LEFT`;
  if (navTodayCount) navTodayCount.textContent = String(remaining);
  if (footerHabitCount) {
    footerHabitCount.textContent = `${total} ${total === 1 ? "HABIT" : "HABITS"} IN YOUR LIST`;
  }
}

function renderWeek() {
  const grid = $("#weekGrid");
  if (!grid) return;

  const start = startOfDay(selectedDate);
  const dayOfWeek = start.getDay();
  start.setDate(start.getDate() - ((dayOfWeek + 6) % 7)); // Monday start

  const todayKey = dateKey(new Date());
  const selectedKey = dateKey(selectedDate);

  grid.innerHTML = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);

    const key = dateKey(date);
    const total = habits.length;
    const done = habits.filter((habit) => isCompleted(habit, date)).length;
    const classes = ["week-day"];

    if (key === selectedKey) classes.push("selected");
    if (key === todayKey) classes.push("today");
    if (total > 0 && done === total) {
      classes.push("complete");
    } else if (done > 0) {
      classes.push("has-progress");
    }

    const weekday = date.toLocaleDateString("en", { weekday: "short" });
    const fullLabel = `${date.toLocaleDateString("en", {
      weekday: "long",
      month: "short",
      day: "numeric"
    })} — ${done} of ${total} completed`;

    return `
      <button
        class="${classes.join(" ")}"
        type="button"
        data-date="${key}"
        aria-label="${escapeHTML(fullLabel)}"
        aria-pressed="${key === selectedKey}"
      >
        <span class="week-day-name">${escapeHTML(weekday)}</span>
        <span class="week-day-number">${date.getDate()}</span>
        <span class="week-day-mark" aria-hidden="true"></span>
      </button>
    `;
  }).join("");

  const rangeLabel = $("#weekRange");
  if (rangeLabel) {
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const startText = start.toLocaleDateString("en", { month: "short", day: "numeric" });
    const endText = end.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
    rangeLabel.textContent = `${startText} – ${endText}`;
  }
}

function renderHabits() {
  const list = $("#habitList");
  const emptyState = $("#emptyState");
  if (!list) return;

  if (habits.length === 0) {
    list.innerHTML = "";
    if (emptyState) emptyState.hidden = false;
    return;
  }

  if (emptyState) emptyState.hidden = true;

  let filtered = habits;
  if (currentFilter === "open") {
    filtered = habits.filter((habit) => !isCompleted(habit, selectedDate));
  } else if (currentFilter === "done") {
    filtered = habits.filter((habit) => isCompleted(habit, selectedDate));
  }

  if (filtered.length === 0) {
    const emptyMessage = currentFilter === "open"
      ? "All caught up for this day."
      : "Nothing completed yet for this day.";
    list.innerHTML = `<div class="empty-state"><p>${escapeHTML(emptyMessage)}</p></div>`;
    return;
  }

  list.innerHTML = filtered.map((habit) => {
    const completed = isCompleted(habit, selectedDate);
    const streak = calculateStreak(habit);
    const safeCategory = VALID_CATEGORIES.has(habit.category) ? habit.category : "Life";
    const safeName = escapeHTML(habit.name);

    return `
      <article class="habit-row${completed ? " completed" : ""}">
        <button
          class="check-button"
          type="button"
          data-action="toggle"
          data-id="${habit.id}"
          aria-label="${completed ? "Mark incomplete" : "Mark complete"}: ${safeName}"
          aria-pressed="${completed}"
        >${completed ? "✓" : ""}</button>
        <div class="habit-copy">
          <h3 class="habit-name">${safeName}</h3>
          <div class="habit-meta">
            <span class="category-dot ${safeCategory}"></span>${escapeHTML(safeCategory)}
          </div>
        </div>
        <div class="habit-streak"><strong>${streak}d</strong> streak</div>
        <button
          class="delete-button"
          type="button"
          data-action="delete"
          data-id="${habit.id}"
          aria-label="Delete ${safeName}"
        >×</button>
      </article>
    `;
  }).join("");
}

function render() {
  renderDateHeader();
  renderStats();
  renderWeek();
  renderHabits();
}

function openDialog() {
  const dialog = $("#habitDialog");
  if (!dialog) return;
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  $("#habitName")?.focus();
}

function closeDialog() {
  const dialog = $("#habitDialog");
  if (!dialog) return;
  if (typeof dialog.close === "function") {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
  }
}

function bindEvents() {
  // Habit row actions (toggle / delete)
  $("#habitList")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = Number(button.dataset.id);
    if (button.dataset.action === "toggle") {
      toggleHabit(id);
    } else if (button.dataset.action === "delete") {
      deleteHabit(id);
    }
  });

  // Week calendar day selection
  $("#weekGrid")?.addEventListener("click", (event) => {
    const dayButton = event.target.closest(".week-day");
    if (!dayButton || !dayButton.dataset.date) return;

    const [year, month, day] = dayButton.dataset.date.split("-").map(Number);
    selectedDate = new Date(year, month - 1, day);
    render();
  });

  // Week navigation
  $("#prevWeekBtn")?.addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() - 7);
    render();
  });

  $("#nextWeekBtn")?.addEventListener("click", () => {
    selectedDate.setDate(selectedDate.getDate() + 7);
    render();
  });

  $("#todayBtn")?.addEventListener("click", () => {
    selectedDate = startOfDay(new Date());
    render();
  });

  // Filter chips
  $$(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      currentFilter = chip.dataset.filter || "all";
      $$(".filter-chip").forEach((item) => {
        item.classList.toggle("selected", item === chip);
      });
      renderHabits();
    });
  });

  // Open/close add habit dialog
  $("#openAddBtn")?.addEventListener("click", openDialog);
  $("#emptyAddBtn")?.addEventListener("click", openDialog);
  $("#closeDialogBtn")?.addEventListener("click", closeDialog);
  $("#cancelDialogBtn")?.addEventListener("click", closeDialog);

  $("#habitDialog")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) {
      closeDialog();
    }
  });

  // Add habit form submit
  $("#habitForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const nameInput = $("#habitName");
    const categorySelect = $("#habitCategory");
    const name = nameInput?.value || "";
    const category = categorySelect?.value || "Mind";

    if (!name.trim()) return;

    addHabit(name, category);
    event.target.reset();
    closeDialog();
  });

  // Reset selected day completions
  $("#resetDayBtn")?.addEventListener("click", () => {
    const key = dateKey(selectedDate);
    const hasAny = habits.some((habit) => habit.completed.includes(key));
    if (!hasAny) {
      showToast("Nothing to reset for this day.");
      return;
    }

    const label = isSameDay(selectedDate, new Date()) ? "today" : "this day";
    if (!confirm(`Reset all completions for ${label}?`)) return;

    habits.forEach((habit) => {
      habit.completed = habit.completed.filter((date) => date !== key);
    });

    saveHabits();
    render();
    showToast("Completions cleared.");
  });

  // Sidebar navigation active state
  $$(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      $$(".nav-link").forEach((item) => item.classList.toggle("active", item === link));
    });
  });
}

function init() {
  bindEvents();
  render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
