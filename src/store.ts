import { isValidKey } from "./dates";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  createdAt: number;
  /** Optional due date as a local YYYY-MM-DD string. */
  due?: string;
}

export type Filter = "all" | "active" | "done";

const STORAGE_KEY = "ts-web-app:tasks";

type Listener = (tasks: readonly Task[]) => void;

export class TaskStore {
  private tasks: Task[];
  private listeners = new Set<Listener>();

  constructor() {
    this.tasks = TaskStore.load();
  }

  private static load(): Task[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(isTask) : [];
    } catch {
      return [];
    }
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.tasks);
    return () => this.listeners.delete(listener);
  }

  add(title: string, due?: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title: trimmed,
      done: false,
      createdAt: Date.now(),
    };
    if (due && isValidKey(due)) task.due = due;
    this.update([...this.tasks, task]);
  }

  toggle(id: string): void {
    this.update(this.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  remove(id: string): void {
    this.update(this.tasks.filter((t) => t.id !== id));
  }

  clearDone(): void {
    this.update(this.tasks.filter((t) => !t.done));
  }

  private update(next: Task[]): void {
    this.tasks = next;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.listeners.forEach((l) => l(next));
  }
}

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.title === "string" &&
    typeof v.done === "boolean" &&
    typeof v.createdAt === "number" &&
    (v.due === undefined || (typeof v.due === "string" && isValidKey(v.due)))
  );
}

export function applyFilter(tasks: readonly Task[], filter: Filter): Task[] {
  switch (filter) {
    case "active":
      return tasks.filter((t) => !t.done);
    case "done":
      return tasks.filter((t) => t.done);
    case "all":
      return [...tasks];
  }
}

/** Tasks due after today that are not done yet, soonest first. */
export function futureTasks(tasks: readonly Task[], today: string): Task[] {
  return tasks
    .filter((t): t is Task & { due: string } => !t.done && !!t.due && t.due > today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.createdAt - b.createdAt);
}
