import type { Task } from "./store";
import { toKey } from "./dates";

const MAX_CHIPS = 2;

/**
 * Builds a Monday-first, 6-week month grid. Each day is a button carrying
 * `data-date`, so the caller can handle selection with one delegated listener.
 */
export function renderCalendar(
  month: Date,
  tasks: readonly Task[],
  selected: string,
  today: string,
): DocumentFragment {
  const frag = document.createDocumentFragment();

  const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
  for (let i = 0; i < 7; i++) {
    const head = document.createElement("div");
    head.className = "weekday";
    head.textContent = weekday.format(new Date(2024, 0, 1 + i)); // 1 Jan 2024 was a Monday
    frag.append(head);
  }

  const byDate = new Map<string, Task[]>();
  for (const t of tasks) {
    if (!t.due) continue;
    const list = byDate.get(t.due);
    if (list) list.push(t);
    else byDate.set(t.due, [t]);
  }

  const offset = (month.getDay() + 6) % 7; // days before the 1st, Monday-first
  const longDate = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });

  for (let i = 0; i < 42; i++) {
    const date = new Date(month.getFullYear(), month.getMonth(), 1 - offset + i);
    const key = toKey(date);
    const dayTasks = byDate.get(key) ?? [];

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "day";
    cell.dataset.date = key;
    cell.classList.toggle("outside", date.getMonth() !== month.getMonth());
    cell.classList.toggle("today", key === today);
    cell.classList.toggle("selected", key === selected);
    cell.setAttribute("aria-pressed", String(key === selected));
    const count = dayTasks.length;
    cell.setAttribute(
      "aria-label",
      `${longDate.format(date)}${count ? `, ${count} ${count === 1 ? "task" : "tasks"}` : ""}`,
    );

    const num = document.createElement("span");
    num.className = "num";
    num.textContent = String(date.getDate());
    cell.append(num);

    for (const t of dayTasks.slice(0, MAX_CHIPS)) {
      const chip = document.createElement("span");
      chip.className = t.done ? "chip done" : "chip";
      chip.textContent = t.title;
      cell.append(chip);
    }
    if (count > MAX_CHIPS) {
      const more = document.createElement("span");
      more.className = "more";
      more.textContent = `+${count - MAX_CHIPS} more`;
      cell.append(more);
    }
    if (count) {
      const dot = document.createElement("span");
      dot.className = "dot"; // shown instead of chips on narrow screens
      cell.append(dot);
    }

    frag.append(cell);
  }

  return frag;
}
