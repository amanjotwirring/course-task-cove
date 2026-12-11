import { describe, it, expect } from "vitest";
import { countTasks, filterTasks, validateTask, type Task } from "@/lib/tasks";

const t = (id: string, completed: boolean): Task => ({ id, title: id, course: "C", dueDate: "2026-12-12", priority: "Low", completed });
const tasks = [t("a", true), t("b", false), t("c", false)];

describe("tasks", () => {
  it("counts total, pending and completed", () => {
    expect(countTasks(tasks)).toEqual({ total: 3, completed: 1, pending: 2 });
  });
  it("filters by status", () => {
    expect(filterTasks(tasks, "pending").map((x) => x.id)).toEqual(["b", "c"]);
    expect(filterTasks(tasks, "completed").map((x) => x.id)).toEqual(["a"]);
    expect(filterTasks(tasks, "all")).toHaveLength(3);
  });
  it("requires all fields", () => {
    expect(Object.keys(validateTask({ title: " ", course: "", dueDate: "", priority: "" }))).toHaveLength(4);
    expect(validateTask({ title: "Essay", course: "INFT2100", dueDate: "2026-12-12", priority: "High" })).toEqual({});
  });
});
