import "./style.css";
import { TaskStore, applyFilter, type Filter, type Task } from "./store";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app element not found");

app.innerHTML = `
  <main class="card">
    <h1>Tasks</h1>
    <form id="new-task">
      <input id="title" type="text" placeholder="What needs doing?" autocomplete="off" aria-label="New task" />
      <button type="submit">Add</button>
    </form>
    <nav class="filters" aria-label="Filter tasks">
      <button data-filter="all" class="active">All</button>
      <button data-filter="active">Active</button>
      <button data-filter="done">Done</button>
    </nav>
    <ul id="list"></ul>
    <footer>
      <span id="count"></span>
      <button id="clear-done" class="link">Clear completed</button>
    </footer>
  </main>
`;

function $<T extends HTMLElement>(selector: string): T {
  const el = app!.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

const store = new TaskStore();
const form = $<HTMLFormElement>("#new-task");
const input = $<HTMLInputElement>("#title");
const list = $<HTMLUListElement>("#list");
const count = $<HTMLSpanElement>("#count");
const clearDone = $<HTMLButtonElement>("#clear-done");
const filterButtons = app.querySelectorAll<HTMLButtonElement>("[data-filter]");

let filter: Filter = "all";
let current: readonly Task[] = [];

function renderTask(task: Task): HTMLLIElement {
  const li = document.createElement("li");
  li.dataset.id = task.id;
  li.className = task.done ? "done" : "";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", `Mark "${task.title}" as done`);

  const label = document.createElement("span");
  label.textContent = task.title; // textContent avoids HTML injection

  const del = document.createElement("button");
  del.className = "delete";
  del.textContent = "×";
  del.setAttribute("aria-label", `Delete "${task.title}"`);

  li.append(checkbox, label, del);
  return li;
}

function render(): void {
  const visible = applyFilter(current, filter);
  list.replaceChildren(...visible.map(renderTask));
  if (visible.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = current.length === 0 ? "No tasks yet." : "Nothing here.";
    list.append(empty);
  }
  const remaining = current.filter((t) => !t.done).length;
  count.textContent = `${remaining} ${remaining === 1 ? "task" : "tasks"} left`;
  clearDone.hidden = !current.some((t) => t.done);
  filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.filter === filter));
}

store.subscribe((tasks) => {
  current = tasks;
  render();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  store.add(input.value);
  input.value = "";
  input.focus();
});

list.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;
  const id = target.closest<HTMLLIElement>("li")?.dataset.id;
  if (!id) return;
  if (target.matches("input[type=checkbox]")) store.toggle(id);
  else if (target.matches("button.delete")) store.remove(id);
});

filterButtons.forEach((button) =>
  button.addEventListener("click", () => {
    filter = button.dataset.filter as Filter;
    render();
  }),
);

clearDone.addEventListener("click", () => store.clearDone());
