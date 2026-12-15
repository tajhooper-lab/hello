import "./style.css";
import { TaskStore, applyFilter, futureTasks, type Filter, type Task } from "./store";
import { addMonths, formatHeading, formatShort, fromKey, startOfMonth, todayKey } from "./dates";
import { renderCalendar } from "./calendar";
import { initThemeToggle } from "./theme";

type View = "tasks" | "calendar" | "future";
const VIEWS: readonly View[] = ["tasks", "calendar", "future"];

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app element not found");

app.innerHTML = `
  <main class="card">
    <header class="top">
      <h1>Tasks</h1>
      <button id="theme-toggle" class="icon-btn" type="button"></button>
    </header>

    <form id="new-task">
      <input id="title" type="text" placeholder="What needs doing?" autocomplete="off" aria-label="New task" />
      <input id="due" type="date" aria-label="Due date (optional)" title="Due date (optional)" />
      <button type="submit">Add</button>
    </form>

    <nav class="tabs" role="tablist" aria-label="Views">
      <button role="tab" data-view="tasks" type="button">Tasks</button>
      <button role="tab" data-view="calendar" type="button">Calendar</button>
      <button role="tab" data-view="future" type="button">Future <span id="future-count" class="badge"></span></button>
    </nav>

    <section data-panel="tasks" role="tabpanel">
      <div class="filters" role="group" aria-label="Filter tasks">
        <button data-filter="active" type="button">To do</button>
        <button data-filter="done" type="button">Done <span id="done-count" class="badge"></span></button>
      </div>
      <ul id="list" class="task-list"></ul>
      <footer>
        <span id="count"></span>
        <button id="clear-done" class="link" type="button">Clear completed</button>
      </footer>
    </section>

    <section data-panel="calendar" role="tabpanel" hidden>
      <div class="cal-header">
        <button id="prev-month" class="icon-btn" type="button" aria-label="Previous month">‹</button>
        <h2 id="month-label"></h2>
        <button id="next-month" class="icon-btn" type="button" aria-label="Next month">›</button>
        <button id="go-today" type="button" class="small">Today</button>
      </div>
      <div id="cal" class="cal-grid"></div>
      <h3 id="day-heading" class="group"></h3>
      <ul id="day-list" class="task-list"></ul>
    </section>

    <section data-panel="future" role="tabpanel" hidden>
      <div id="future"></div>
    </section>
  </main>
`;

function $<T extends HTMLElement>(selector: string): T {
  const el = app!.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

const store = new TaskStore();
const form = $<HTMLFormElement>("#new-task");
const titleInput = $<HTMLInputElement>("#title");
const dueInput = $<HTMLInputElement>("#due");
const list = $<HTMLUListElement>("#list");
const count = $<HTMLSpanElement>("#count");
const clearDone = $<HTMLButtonElement>("#clear-done");
const futureCount = $<HTMLSpanElement>("#future-count");
const doneCountEl = $<HTMLSpanElement>("#done-count");
const monthLabel = $<HTMLHeadingElement>("#month-label");
const cal = $<HTMLDivElement>("#cal");
const dayHeading = $<HTMLHeadingElement>("#day-heading");
const dayList = $<HTMLUListElement>("#day-list");
const futureEl = $<HTMLDivElement>("#future");
const filterButtons = app.querySelectorAll<HTMLButtonElement>("[data-filter]");
const tabButtons = app.querySelectorAll<HTMLButtonElement>("[data-view]");
const panels = app.querySelectorAll<HTMLElement>("[data-panel]");

initThemeToggle($<HTMLButtonElement>("#theme-toggle"));

let view: View = "tasks";
let filter: Filter = "active";
let current: readonly Task[] = [];
let month = startOfMonth(new Date());
let selectedDay = todayKey();

function renderTask(task: Task, showDate: boolean): HTMLLIElement {
  const li = document.createElement("li");
  li.dataset.id = task.id;
  li.className = task.done ? "done" : "";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as done`);

  const label = document.createElement("span");
  label.className = "title";
  label.textContent = task.title; // textContent avoids HTML injection

  li.append(checkbox, label);

  if (showDate && task.due) {
    const due = document.createElement("span");
    due.className = "due";
    if (!task.done && task.due < todayKey()) due.classList.add("overdue");
    due.textContent = formatShort(task.due);
    due.title = formatHeading(task.due);
    li.append(due);
  }

  const del = document.createElement("button");
  del.type = "button";
  del.className = "delete";
  del.textContent = "×";
  del.setAttribute("aria-label", `Delete "${task.title}"`);
  li.append(del);

  return li;
}

function fillList(ul: HTMLUListElement, tasks: readonly Task[], emptyText: string, showDate = true): void {
  ul.replaceChildren(...tasks.map((t) => renderTask(t, showDate)));
  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = emptyText;
    ul.append(empty);
  }
}

function renderTasksView(): void {
  const remaining = current.filter((t) => !t.done).length;
  const doneCount = current.length - remaining;
  const empty =
    filter === "done"
      ? "No completed tasks yet."
      : doneCount
        ? "All done! Nothing left to do."
        : "No tasks yet.";
  fillList(list, applyFilter(current, filter), empty);
  count.textContent =
    filter === "done"
      ? `${doneCount} completed`
      : `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;
  doneCountEl.textContent = doneCount ? String(doneCount) : "";
  clearDone.hidden = filter !== "done" || doneCount === 0;
  filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.filter === filter));
}

function renderCalendarView(today: string): void {
  monthLabel.textContent = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const open = applyFilter(current, "active"); // done tasks live only under Done
  cal.replaceChildren(renderCalendar(month, open, selectedDay, today));
  dayHeading.textContent = formatHeading(selectedDay);
  fillList(dayList, open.filter((t) => t.due === selectedDay), "Nothing scheduled for this day.", false);
}

function renderFutureView(upcoming: Task[]): void {
  futureEl.replaceChildren();
  if (upcoming.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No upcoming tasks. Give a task a future date and it will show up here.";
    futureEl.append(empty);
    return;
  }
  const groups = new Map<string, Task[]>();
  for (const t of upcoming) {
    const key = t.due!;
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  for (const [key, tasks] of groups) {
    const heading = document.createElement("h3");
    heading.className = "group";
    heading.textContent = formatHeading(key);
    const ul = document.createElement("ul");
    ul.className = "task-list";
    fillList(ul, tasks, "", false);
    futureEl.append(heading, ul);
  }
}

function render(): void {
  const today = todayKey();
  const upcoming = futureTasks(current, today);

  tabButtons.forEach((b) => {
    const active = b.dataset.view === view;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  panels.forEach((p) => (p.hidden = p.dataset.panel !== view));
  futureCount.textContent = upcoming.length ? String(upcoming.length) : "";

  if (view === "tasks") renderTasksView();
  else if (view === "calendar") renderCalendarView(today);
  else renderFutureView(upcoming);
}

function selectDay(key: string): void {
  selectedDay = key;
  dueInput.value = key; // new tasks added now land on this day
  const d = fromKey(key);
  if (d.getMonth() !== month.getMonth() || d.getFullYear() !== month.getFullYear()) month = startOfMonth(d);
  render();
}

store.subscribe((tasks) => {
  current = tasks;
  render();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  store.add(titleInput.value, dueInput.value || undefined);
  titleInput.value = "";
  if (view !== "calendar") dueInput.value = "";
  titleInput.focus();
});

// One listener handles task rows in every view, plus calendar day cells.
app.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;

  const dayCell = target.closest<HTMLElement>(".day[data-date]");
  if (dayCell) return selectDay(dayCell.dataset.date!);

  const id = target.closest<HTMLLIElement>("li[data-id]")?.dataset.id;
  if (!id) return;
  if (target.matches("input[type=checkbox]")) store.toggle(id);
  else if (target.matches("button.delete")) store.remove(id);
});

tabButtons.forEach((button) =>
  button.addEventListener("click", () => {
    view = button.dataset.view as View;
    if (!VIEWS.includes(view)) view = "tasks";
    if (view === "calendar") dueInput.value = selectedDay;
    else dueInput.value = "";
    render();
  }),
);

filterButtons.forEach((button) =>
  button.addEventListener("click", () => {
    filter = button.dataset.filter as Filter;
    render();
  }),
);

clearDone.addEventListener("click", () => store.clearDone());
$<HTMLButtonElement>("#prev-month").addEventListener("click", () => {
  month = addMonths(month, -1);
  render();
});
$<HTMLButtonElement>("#next-month").addEventListener("click", () => {
  month = addMonths(month, 1);
  render();
});
$<HTMLButtonElement>("#go-today").addEventListener("click", () => selectDay(todayKey()));

// Re-render when the tab comes back into view, so "today" stays correct past midnight.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) render();
});
