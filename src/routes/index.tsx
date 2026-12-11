import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, Circle, ClipboardList, Clock, GraduationCap, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  countTasks, filterTasks, loadTasks, validateTask, STORAGE_KEY,
  type Filter, type Priority, type Task, type TaskInput,
} from "@/lib/tasks";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { filter?: Filter } => {
    const f = search["filter"];
    return f === "pending" || f === "completed" ? { filter: f } : {};
  },
  head: () => ({
    meta: [
      { title: "Campus Task Planner" },
      { name: "description", content: "Manage college assignments, deadlines and academic tasks." },
      { property: "og:title", content: "Campus Task Planner" },
      { property: "og:description", content: "Manage college assignments, deadlines and academic tasks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const empty: TaskInput = { title: "", course: "", dueDate: "", priority: "Medium" };
const priorityStyle: Record<Priority, string> = {
  Low: "bg-secondary text-secondary-foreground",
  Medium: "bg-warning/15 text-foreground",
  High: "bg-destructive/10 text-destructive",
};

function Index() {
  const { filter = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState<TaskInput>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof TaskInput, string>>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setTasks(loadTasks()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }, [tasks, loaded]);

  const counts = useMemo(() => countTasks(tasks), [tasks]);
  const visible = useMemo(
    () => [...filterTasks(tasks, filter)].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, filter],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateTask(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const data = { title: form.title.trim(), course: form.course.trim(), dueDate: form.dueDate, priority: form.priority as Priority };
    if (editingId) {
      setTasks((ts) => ts.map((t) => (t.id === editingId ? { ...t, ...data } : t)));
    } else {
      setTasks((ts) => [...ts, { ...data, id: crypto.randomUUID(), completed: false }]);
    }
    setForm(empty);
    setEditingId(null);
  };

  const startEdit = (t: Task) => {
    setEditingId(t.id);
    setForm({ title: t.title, course: t.course, dueDate: t.dueDate, priority: t.priority });
    setErrors({});
    titleRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    titleRef.current?.focus();
  };
  const cancelEdit = () => { setEditingId(null); setForm(empty); setErrors({}); };
  const toggle = (id: string) => setTasks((ts) => ts.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)));
  const confirmDelete = () => {
    if (deleteId === editingId) cancelEdit();
    setTasks((ts) => ts.filter((t) => t.id !== deleteId));
    setDeleteId(null);
  };
  const toDelete = tasks.find((t) => t.id === deleteId);

  const stats = [
    { label: "Total Tasks", value: counts.total, icon: ClipboardList, tone: "text-primary bg-primary/10" },
    { label: "Pending", value: counts.pending, icon: Clock, tone: "text-warning bg-warning/15" },
    { label: "Completed", value: counts.completed, icon: CheckCircle2, tone: "text-success bg-success/15" },
  ];
  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" }, { key: "pending", label: "Pending" }, { key: "completed", label: "Completed" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-5">
          <GraduationCap className="size-8 shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-bold sm:text-2xl">Campus Task Planner</h1>
            <p className="text-sm opacity-80">Amanjot Wirring · INFT2100 Final Project</p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Dashboard">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-4 rounded-xl border border-t-4 border-t-primary bg-card p-5 shadow-xs">
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${s.tone}`}>
                <s.icon className="size-6" />
              </span>
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="text-3xl font-bold text-primary" data-testid={`count-${s.label}`}>{s.value}</p>
              </div>
            </div>
          ))}
        </section>

        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <section className="h-fit rounded-xl border bg-card p-5 shadow-xs">
            <h2 className="mb-4 text-lg font-semibold text-primary">{editingId ? "Edit Task" : "Add New Task"}</h2>
            <form onSubmit={submit} noValidate className="space-y-4">
              <Field label="Task Title" id="title" error={errors.title}>
                <Input id="title" ref={titleRef} value={form.title} placeholder="e.g. Lab Report 3"
                  aria-invalid={!!errors.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </Field>
              <Field label="Course Name" id="course" error={errors.course}>
                <Input id="course" value={form.course} placeholder="e.g. INFT2100"
                  aria-invalid={!!errors.course} onChange={(e) => setForm({ ...form, course: e.target.value })} />
              </Field>
              <Field label="Due Date" id="dueDate" error={errors.dueDate}>
                <Input id="dueDate" type="date" value={form.dueDate}
                  aria-invalid={!!errors.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </Field>
              <Field label="Priority" id="priority" error={errors.priority}>
                <select id="priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden">
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </Field>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">{editingId ? "Save Changes" : "Add Task"}</Button>
                {editingId && <Button type="button" variant="outline" onClick={cancelEdit}>Cancel</Button>}
              </div>
            </form>
          </section>

          <section className="rounded-xl border bg-card p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-lg font-semibold text-primary">My Tasks</h2>
              <div className="flex gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Filter tasks">
                {filters.map((f) => (
                  <button key={f.key} type="button" aria-pressed={filter === f.key}
                    onClick={() => navigate({ to: ".", search: f.key === "all" ? {} : { filter: f.key } })}
                    className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${filter === f.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 ? (
              <p className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                {tasks.length === 0 ? "No tasks yet. Add your first task using the form." : "No tasks match this filter."}
              </p>
            ) : (
              <ul className="space-y-3">
                {visible.map((t) => (
                  <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border p-4 sm:flex sm:items-center">
                    <button type="button" onClick={() => toggle(t.id)} aria-label={t.completed ? `Mark ${t.title} as pending` : `Mark ${t.title} as completed`}
                      className="shrink-0 text-primary">
                      {t.completed ? <CheckCircle2 className="size-6 text-success" /> : <Circle className="size-6" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-medium ${t.completed ? "text-muted-foreground line-through" : ""}`}>{t.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-primary">{t.course}</span>
                        <span>Due {new Date(t.dueDate + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span>
                        <span className={`rounded-full px-2 py-0.5 font-medium ${priorityStyle[t.priority]}`}>{t.priority}</span>
                        <span className={`rounded-full px-2 py-0.5 font-medium ${t.completed ? "bg-success/15 text-success" : "bg-muted"}`}>{t.completed ? "Completed" : "Pending"}</span>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => toggle(t.id)}>{t.completed ? "Mark Pending" : "Complete"}</Button>
                      <Button size="icon" variant="ghost" aria-label={`Edit ${t.title}`} onClick={() => startEdit(t)}><Pencil /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${t.title}`} className="text-destructive" onClick={() => setDeleteId(t.id)}><Trash2 /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t py-5 text-center text-sm text-muted-foreground">
        Campus Task Planner | Academic Project by Amanjot Wirring
      </footer>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>"{toDelete?.title}" will be permanently removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, id, error, children }: { label: string; id: string; error?: string | undefined; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label} <span className="text-destructive">*</span></Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
