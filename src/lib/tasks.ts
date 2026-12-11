export type Priority = "Low" | "Medium" | "High";
export type Filter = "all" | "pending" | "completed";
export interface Task {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  priority: Priority;
  completed: boolean;
}
export interface TaskInput {
  title: string;
  course: string;
  dueDate: string;
  priority: string;
}
export const STORAGE_KEY = "campus-task-planner.tasks";

export function validateTask(input: TaskInput): Partial<Record<keyof TaskInput, string>> {
  const errors: Partial<Record<keyof TaskInput, string>> = {};
  if (!input.title.trim()) errors.title = "Task title is required.";
  if (!input.course.trim()) errors.course = "Course name is required.";
  if (!input.dueDate) errors.dueDate = "Due date is required.";
  if (!["Low", "Medium", "High"].includes(input.priority)) errors.priority = "Select a priority.";
  return errors;
}

export function countTasks(tasks: Task[]) {
  const completed = tasks.filter((t) => t.completed).length;
  return { total: tasks.length, completed, pending: tasks.length - completed };
}

export function filterTasks(tasks: Task[], filter: Filter) {
  if (filter === "pending") return tasks.filter((t) => !t.completed);
  if (filter === "completed") return tasks.filter((t) => t.completed);
  return tasks;
}

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Task[]) : [];
  } catch {
    return [];
  }
}
