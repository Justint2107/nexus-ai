'use client';

import { FormEvent, useState } from 'react';
import { CheckSquare, Plus, Square, Trash2, X } from 'lucide-react';
import { TaskUpsertInput } from '@/lib/nexusDb';
import { EventCategory, NexusSubtask, NexusTask } from '@/types/nexus';

interface TaskEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingTask?: NexusTask | null;
  onSave: (input: TaskUpsertInput, taskId?: string) => Promise<void>;
  onDelete?: (taskId: string) => Promise<void>;
}

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'study', label: 'Revision / Study' },
  { value: 'personal', label: 'Personal' },
  { value: 'shift', label: 'Work / Shift' },
  { value: 'class', label: 'Class / Coursework' },
  { value: 'appointment', label: 'Appointment / Admin' },
  { value: 'gym', label: 'Gym & Health' },
];

function extractDateAndTime(iso?: string): { date: string; time: string } {
  if (!iso) return { date: '', time: '17:00' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '', time: '17:00' };

  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');

  return { date: `${y}-${m}-${day}`, time: `${hh}:${mm}` };
}

function formatSupabaseError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;
    const msg = typeof record.message === 'string' ? record.message : '';
    const details = typeof record.details === 'string' ? record.details : '';
    const code = typeof record.code === 'string' ? record.code : '';
    const combined = [msg, details, code ? `(${code})` : '']
      .filter(Boolean)
      .join(' ');
    if (combined) return combined;
  }
  return fallback;
}

export function TaskEditorModal({
  isOpen,
  onClose,
  editingTask,
  onSave,
  onDelete,
}: TaskEditorModalProps) {
  const initialDue = extractDateAndTime(editingTask?.dueAt);

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [description, setDescription] = useState(
    editingTask?.description ?? ''
  );
  const [category, setCategory] = useState<EventCategory>(
    editingTask?.category ?? 'study'
  );
  const [dueDate, setDueDate] = useState(initialDue.date);
  const [dueTime, setDueTime] = useState(initialDue.time);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(
    editingTask?.estimatedMinutes ?? 45
  );
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>(
    editingTask?.priority ?? 'medium'
  );
  const [completed, setCompleted] = useState<boolean>(
    editingTask?.completed ?? false
  );
  const [subtasks, setSubtasks] = useState<NexusSubtask[]>(
    editingTask?.subtasks ?? []
  );
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleAddSubtask() {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, completed: false },
    ]);
    setNewSubtaskTitle('');
  }

  function handleToggleSubtask(id: string) {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s))
    );
  }

  function handleRemoveSubtask(id: string) {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please enter a task title.');
      return;
    }

    let dueAtIso: string | undefined = undefined;
    if (dueDate) {
      const combined = new Date(`${dueDate}T${dueTime || '17:00'}:00`);
      if (!Number.isNaN(combined.getTime())) {
        dueAtIso = combined.toISOString();
      }
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          dueAt: dueAtIso,
          estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 30),
          priority,
          completed,
          subtasks,
        },
        editingTask?.id
      );
      onClose();
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to save task.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClick() {
    if (!editingTask || !onDelete) return;
    setDeleting(true);
    setFormError(null);
    try {
      await onDelete(editingTask.id);
      onClose();
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5 mb-4">
          <h2 className="text-base font-semibold">
            {editingTask ? 'Edit Task' : 'New Task & Deadline'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-300 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Biology Past Paper, Submit Timesheet"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as 'high' | 'medium' | 'low')
                }
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Est. Minutes
              </label>
              <input
                type="number"
                min={5}
                max={600}
                step={5}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Deadline Date (optional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Deadline Time
              </label>
              <input
                type="time"
                disabled={!dueDate}
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none disabled:opacity-40"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-300 mb-1">
              Notes / Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add requirements, links, or details..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Subtasks checklist */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-300">
                Subtasks ({subtasks.filter((s) => s.completed).length}/{subtasks.length})
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add a step or subtask..."
                className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-indigo-600 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {subtasks.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {subtasks.map((sub) => (
                  <li
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-2.5 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(sub.id)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      {sub.completed ? (
                        <CheckSquare className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <Square className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                      )}
                      <span
                        className={`truncate ${
                          sub.completed
                            ? 'line-through text-slate-500'
                            : 'text-slate-200'
                        }`}
                      >
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(sub.id)}
                      aria-label="Remove subtask"
                      className="text-slate-500 hover:text-rose-400 p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {editingTask && (
            <label className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="h-4 w-4 rounded border-slate-700 accent-emerald-500"
              />
              <span className="font-medium text-slate-200">
                Mark entire task as completed
              </span>
            </label>
          )}

          {formError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-rose-200">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            {editingTask && onDelete ? (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Deleting...' : 'Delete Task'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 font-medium text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingTask
                  ? 'Save Changes'
                  : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}