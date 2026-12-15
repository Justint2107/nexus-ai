'use client';

import { FormEvent, useMemo, useState } from 'react';
import { AlertTriangle, Link2, Trash2, X } from 'lucide-react';
import { EventUpsertInput } from '@/lib/nexusDb';
import { EventCategory, NexusEvent, NexusTask } from '@/types/nexus';

interface EventEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingEvents: NexusEvent[];
  editingEvent?: NexusEvent | null;
  linkingTask?: NexusTask | null;
  defaultDateISO: string;
  onSave: (input: EventUpsertInput, eventId?: string) => Promise<void>;
  onDelete?: (eventId: string) => Promise<void>;
}

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'shift', label: 'Work Shift' },
  { value: 'study', label: 'Revision / Study' },
  { value: 'class', label: 'Class / Timetable' },
  { value: 'appointment', label: 'Appointment' },
  { value: 'gym', label: 'Gym & Exercise' },
  { value: 'personal', label: 'Personal' },
];

function extractHHMM(isoTimestamp?: string, fallback = '09:00'): string {
  if (!isoTimestamp) return fallback;
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return fallback;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function addMinutesToHHMM(startHHMM: string, durationMinutes: number): string {
  const [h, m] = startHHMM.split(':').map(Number);
  const total = ((h || 9) * 60 + (m || 0) + Math.max(15, durationMinutes)) % (24 * 60);
  const endH = String(Math.floor(total / 60)).padStart(2, '0');
  const endM = String(total % 60).padStart(2, '0');
  return `${endH}:${endM}`;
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

export function EventEditorModal({
  isOpen,
  onClose,
  existingEvents,
  editingEvent,
  linkingTask,
  defaultDateISO,
  onSave,
  onDelete,
}: EventEditorModalProps) {
  const defaultTaskEnd = linkingTask
    ? addMinutesToHHMM('16:00', linkingTask.estimatedMinutes)
    : '10:00';

  const [title, setTitle] = useState(
    editingEvent?.title ?? linkingTask?.title ?? ''
  );
  const [description, setDescription] = useState(
    editingEvent?.description ?? linkingTask?.description ?? ''
  );
  const [category, setCategory] = useState<EventCategory>(
    editingEvent?.category ?? linkingTask?.category ?? 'study'
  );
  const [dateISO, setDateISO] = useState(
    editingEvent?.dateISO ?? defaultDateISO
  );
  const [startTime, setStartTime] = useState(() =>
    extractHHMM(editingEvent?.startAt, linkingTask ? '16:00' : '09:00')
  );
  const [endTime, setEndTime] = useState(() =>
    extractHHMM(editingEvent?.endAt, defaultTaskEnd)
  );
  const [location, setLocation] = useState(editingEvent?.location ?? '');
  const [travelBufferMinutes, setTravelBufferMinutes] = useState<number>(
    editingEvent?.travelBufferMinutes ?? 0
  );
  const [isFixed, setIsFixed] = useState<boolean>(
    editingEvent?.isFixed ?? false
  );
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>(
    editingEvent?.priority ?? linkingTask?.priority ?? 'medium'
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeTaskId = editingEvent?.taskId ?? linkingTask?.id;

  const conflicts = useMemo(() => {
    if (!dateISO || !startTime || !endTime || startTime === endTime) return [];

    const candidateStart = new Date(`${dateISO}T${startTime}:00`);
    const candidateEnd = new Date(`${dateISO}T${endTime}:00`);
    if (Number.isNaN(candidateStart.getTime()) || Number.isNaN(candidateEnd.getTime())) {
      return [];
    }

    if (candidateEnd <= candidateStart) {
      candidateEnd.setDate(candidateEnd.getDate() + 1);
    }

    const bufferMs = Math.max(0, Number(travelBufferMinutes) || 0) * 60_000;
    const candidateEffectiveStart = candidateStart.getTime() - bufferMs;
    const candidateEffectiveEnd = candidateEnd.getTime();

    return existingEvents.filter((evt) => {
      if (editingEvent && evt.id === editingEvent.id) return false;

      const evtStartMs = new Date(evt.startAt).getTime();
      const evtEndMs = new Date(evt.endAt).getTime();
      if (Number.isNaN(evtStartMs) || Number.isNaN(evtEndMs)) return false;

      const evtBufferMs = (evt.travelBufferMinutes || 0) * 60_000;
      const evtEffectiveStart = evtStartMs - evtBufferMs;

      return (
        candidateEffectiveStart < evtEndMs &&
        candidateEffectiveEnd > evtEffectiveStart
      );
    });
  }, [
    existingEvents,
    editingEvent,
    dateISO,
    startTime,
    endTime,
    travelBufferMinutes,
  ]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError('Please enter an event title.');
      return;
    }
    if (startTime === endTime) {
      setFormError('End time must be different from start time.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim() || undefined,
          category,
          dateISO,
          startTime,
          endTime,
          location: location.trim() || undefined,
          travelBufferMinutes: Math.max(0, Number(travelBufferMinutes) || 0),
          isFixed,
          priority,
          sourceLabel:
            editingEvent?.sourceLabel ?? (linkingTask ? 'Task Session' : 'Manual'),
          taskId: activeTaskId,
        },
        editingEvent?.id
      );
      onClose();
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to save event.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClick() {
    if (!editingEvent || !onDelete) return;
    setDeleting(true);
    setFormError(null);
    try {
      await onDelete(editingEvent.id);
      onClose();
    } catch (err) {
      setFormError(formatSupabaseError(err, 'Failed to delete event.'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5 mb-4">
          <h2 className="text-base font-semibold">
            {editingEvent
              ? 'Edit Event'
              : linkingTask
              ? 'Schedule Task Session'
              : 'New Schedule Event'}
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

        {activeTaskId && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-950/40 px-3 py-2 text-xs text-indigo-200">
            <Link2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span>
              Linked to task:{' '}
              <strong>{linkingTask?.title ?? title}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-300 mb-1">
              Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Retail Shift, Algorithms Revision, Dentist"
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                Date
              </label>
              <input
                type="date"
                required
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Start
              </label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                End
              </label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Travel Buffer (m)
              </label>
              <input
                type="number"
                min={0}
                max={240}
                step={5}
                value={travelBufferMinutes}
                onChange={(e) => setTravelBufferMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-300 mb-1">
                Location (optional)
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Campus Library, Store #4"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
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
          </div>

          <div>
            <label className="block font-medium text-slate-300 mb-1">
              Notes / Description (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Any details, checklist items, or room numbers..."
              className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isFixed}
              onChange={(e) => setIsFixed(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 accent-indigo-500"
            />
            <div>
              <span className="font-medium text-slate-200">
                Fixed commitment (protected from automatic rescheduling)
              </span>
              <p className="text-[11px] text-slate-400">
                Enable for work shifts, lessons, and appointments that should not move automatically.
              </p>
            </div>
          </label>

          {conflicts.length > 0 && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/40 p-3 text-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Schedule overlap detected:</p>
                <ul className="mt-1 list-disc list-inside text-[11px] text-amber-100/90">
                  {conflicts.map((c) => (
                    <li key={c.id}>
                      {c.title} ({c.dateLabel}, {c.timeRange})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {formError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 p-3 text-rose-200">
              {formError}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            {editingEvent && onDelete ? (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteClick}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? 'Deleting...' : 'Delete Event'}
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
                  : editingEvent
                  ? 'Save Changes'
                  : 'Add to Schedule'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}