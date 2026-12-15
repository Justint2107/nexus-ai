'use client';

import { FormEvent, useState } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Repeat,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AcademicPeriodInput,
  RecurringExceptionInput,
  RecurringRuleInput,
} from '@/lib/nexusDb';
import {
  AcademicPeriod,
  EventCategory,
  RecurrenceFrequency,
  RecurringException,
  RecurringRule,
} from '@/types/nexus';

interface TimetablesWorkspaceProps {
  rules: RecurringRule[];
  periods: AcademicPeriod[];
  exceptions: RecurringException[];
  defaultDateISO: string;
  onCreateRule: (input: RecurringRuleInput) => Promise<void>;
  onUpdateRule: (ruleId: string, input: RecurringRuleInput) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
  onCreatePeriod: (input: AcademicPeriodInput) => Promise<number>;
  onDeletePeriod: (periodId: string) => Promise<void>;
  onAddException: (input: RecurringExceptionInput) => Promise<void>;
  onDeleteException: (exceptionId: string) => Promise<void>;
}

const CATEGORIES: { value: EventCategory; label: string }[] = [
  { value: 'class', label: 'Class / Timetable' },
  { value: 'shift', label: 'Work Shift' },
  { value: 'study', label: 'Revision / Study' },
  { value: 'appointment', label: 'Appointment' },
  { value: 'gym', label: 'Gym & Exercise' },
  { value: 'personal', label: 'Personal' },
];

const WEEKDAY_OPTIONS: { day: number; short: string }[] = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
];

const PERIOD_BADGE: Record<'term' | 'holiday' | 'custom', string> = {
  holiday: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  term: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  custom: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
};

function formatDaysLabel(days: number[]): string {
  if (!days || days.length === 0) return 'None';
  const order = [1, 2, 3, 4, 5, 6, 0];
  return order
    .filter((d) => days.includes(d))
    .map((d) => WEEKDAY_OPTIONS.find((w) => w.day === d)?.short ?? String(d))
    .join(', ');
}

function formatError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return fallback;
}

export function TimetablesWorkspace({
  rules,
  periods,
  exceptions,
  defaultDateISO,
  onCreateRule,
  onUpdateRule,
  onDeleteRule,
  onCreatePeriod,
  onDeletePeriod,
  onAddException,
  onDeleteException,
}: TimetablesWorkspaceProps) {
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [showRuleForm, setShowRuleForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('class');
  const [frequency, setFrequency] = useState<RecurrenceFrequency>('weekly');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [startDate, setStartDate] = useState(defaultDateISO);
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [travelBufferMinutes, setTravelBufferMinutes] = useState(15);
  const [isFixed, setIsFixed] = useState(true);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [savingRule, setSavingRule] = useState(false);

  // Academic / term / holiday period form
  const [periodName, setPeriodName] = useState('');
  const [periodType, setPeriodType] = useState<'term' | 'holiday' | 'custom'>(
    'holiday'
  );
  const [periodStart, setPeriodStart] = useState(defaultDateISO);
  const [periodEnd, setPeriodEnd] = useState(defaultDateISO);
  const [savingPeriod, setSavingPeriod] = useState(false);

  // Exception form
  const [excRuleId, setExcRuleId] = useState('');
  const [excDate, setExcDate] = useState(defaultDateISO);
  const [excAction, setExcAction] = useState<'skip' | 'override'>('skip');
  const [excStart, setExcStart] = useState('10:00');
  const [excEnd, setExcEnd] = useState('11:00');
  const [excReason, setExcReason] = useState('');
  const [savingExc, setSavingExc] = useState(false);

  const [uiError, setUiError] = useState<string | null>(null);
  const [uiSuccess, setUiSuccess] = useState<string | null>(null);

  function resetRuleForm() {
    setEditingRuleId(null);
    setTitle('');
    setCategory('class');
    setFrequency('weekly');
    setDaysOfWeek([1]);
    setStartTime('09:00');
    setEndTime('10:30');
    setStartDate(defaultDateISO);
    setEndDate('');
    setLocation('');
    setTravelBufferMinutes(15);
    setIsFixed(true);
    setPriority('high');
    setShowRuleForm(false);
  }

  function startEditingRule(rule: RecurringRule) {
    setEditingRuleId(rule.id);
    setTitle(rule.title);
    setCategory(rule.category);
    setFrequency(rule.frequency);
    setDaysOfWeek(rule.daysOfWeek.length > 0 ? rule.daysOfWeek : [1]);
    setStartTime(rule.startTime.slice(0, 5));
    setEndTime(rule.endTime.slice(0, 5));
    setStartDate(rule.startDate);
    setEndDate(rule.endDate ?? '');
    setLocation(rule.location ?? '');
    setTravelBufferMinutes(rule.travelBufferMinutes);
    setIsFixed(rule.isFixed);
    setPriority(rule.priority);
    setShowRuleForm(true);
  }

  function toggleWeekday(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day)
        ? prev.length > 1
          ? prev.filter((d) => d !== day)
          : prev
        : [...prev, day]
    );
  }

  async function handleRuleSubmit(e: FormEvent) {
    e.preventDefault();
    setUiError(null);
    setUiSuccess(null);
    if (!title.trim()) {
      setUiError('Please enter a title for the recurring commitment.');
      return;
    }

    setSavingRule(true);
    try {
      const payload: RecurringRuleInput = {
        title: title.trim(),
        category,
        frequency,
        daysOfWeek,
        startTime,
        endTime,
        startDate,
        endDate: endDate || undefined,
        location: location.trim() || undefined,
        travelBufferMinutes: Math.max(0, Number(travelBufferMinutes) || 0),
        isFixed,
        priority,
        sourceLabel: 'Timetable Rule',
        isActive: true,
      };

      if (editingRuleId) {
        await onUpdateRule(editingRuleId, payload);
        setUiSuccess(`Updated recurring rule "${payload.title}" and synced calendar.`);
      } else {
        await onCreateRule(payload);
        setUiSuccess(`Created recurring rule "${payload.title}" and generated occurrences.`);
      }
      resetRuleForm();
    } catch (err) {
      setUiError(formatError(err, 'Failed to save recurring rule.'));
    } finally {
      setSavingRule(false);
    }
  }

  async function handleToggleRuleActive(rule: RecurringRule) {
    setUiError(null);
    setUiSuccess(null);
    try {
      await onUpdateRule(rule.id, {
        title: rule.title,
        description: rule.description,
        category: rule.category,
        location: rule.location,
        travelBufferMinutes: rule.travelBufferMinutes,
        isFixed: rule.isFixed,
        priority: rule.priority,
        sourceLabel: rule.sourceLabel,
        frequency: rule.frequency,
        daysOfWeek: rule.daysOfWeek,
        startTime: rule.startTime.slice(0, 5),
        endTime: rule.endTime.slice(0, 5),
        startDate: rule.startDate,
        endDate: rule.endDate,
        isActive: !rule.isActive,
      });
      setUiSuccess(
        rule.isActive
          ? `Paused "${rule.title}".`
          : `Resumed "${rule.title}" and synced upcoming occurrences.`
      );
    } catch (err) {
      setUiError(formatError(err, 'Failed to toggle rule status.'));
    }
  }

  async function handlePeriodSubmit(e: FormEvent) {
    e.preventDefault();
    setUiError(null);
    setUiSuccess(null);
    if (!periodName.trim()) return;
    if (periodEnd < periodStart) {
      setUiError('End date cannot be earlier than start date.');
      return;
    }

    setSavingPeriod(true);
    try {
      const savedName = periodName.trim();
      const savedType = periodType;
      const clearedCount = await onCreatePeriod({
        name: savedName,
        periodType: savedType,
        startDate: periodStart,
        endDate: periodEnd,
      });
      setPeriodName('');

      if (savedType === 'holiday') {
        setUiSuccess(
          clearedCount > 0
            ? `Added holiday "${savedName}" (${periodStart} to ${periodEnd}) and cleared ${clearedCount} recurring rule ${clearedCount === 1 ? 'session' : 'sessions'} during those dates.`
            : `Added holiday "${savedName}" (${periodStart} to ${periodEnd}). It is now highlighted on your calendar and recurring rules will pause during these dates.`
        );
      } else {
        setUiSuccess(
          `Added ${savedType} window "${savedName}" (${periodStart} to ${periodEnd}).`
        );
      }
    } catch (err) {
      setUiError(formatError(err, 'Failed to save period.'));
    } finally {
      setSavingPeriod(false);
    }
  }

  async function handleExceptionSubmit(e: FormEvent) {
    e.preventDefault();
    setUiError(null);
    setUiSuccess(null);
    const targetRuleId = excRuleId || rules[0]?.id;
    if (!targetRuleId) {
      setUiError('Create a recurring rule first before adding an exception.');
      return;
    }

    setSavingExc(true);
    try {
      await onAddException({
        ruleId: targetRuleId,
        exceptionDate: excDate,
        action: excAction,
        overrideStartTime: excAction === 'override' ? excStart : undefined,
        overrideEndTime: excAction === 'override' ? excEnd : undefined,
        reason: excReason.trim() || undefined,
      });
      setExcReason('');
      setUiSuccess(`Saved ${excAction} exception for ${excDate}.`);
    } catch (err) {
      setUiError(formatError(err, 'Failed to save exception.'));
    } finally {
      setSavingExc(false);
    }
  }

  const ruleTitleById = Object.fromEntries(rules.map((r) => [r.id, r.title]));

  return (
    <div className="space-y-5">
      {uiSuccess && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-4 py-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{uiSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setUiSuccess(null)}
            className="text-emerald-300/80 hover:text-white text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {uiError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
          {uiError}
        </div>
      )}

      {/* Recurring Rules Card */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium">
              <Repeat className="h-3.5 w-3.5" />
              <span>Timetables &amp; Recurring Commitments</span>
            </div>
            <h1 className="mt-0.5 text-lg sm:text-xl font-semibold text-slate-100">
              Recurring Rules ({rules.length})
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (showRuleForm) {
                resetRuleForm();
              } else {
                setEditingRuleId(null);
                setShowRuleForm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            {showRuleForm ? 'Close Rule Form' : 'New Recurring Rule'}
          </button>
        </div>

        {showRuleForm && (
          <form
            onSubmit={handleRuleSubmit}
            className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-4 text-xs"
          >
            <h2 className="text-sm font-semibold text-slate-100">
              {editingRuleId ? 'Edit Recurring Rule' : 'Create Recurring Rule'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Data Structures Lecture, Shift"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as EventCategory)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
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
                  Repeat Cadence
                </label>
                <select
                  value={frequency}
                  onChange={(e) =>
                    setFrequency(e.target.value as RecurrenceFrequency)
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="weekly">Weekly</option>
                  <option value="biweekly">Every 2 Weeks</option>
                  <option value="daily">Daily</option>
                </select>
              </div>
            </div>

            {frequency !== 'daily' && (
              <div>
                <label className="block font-medium text-slate-300 mb-1.5">
                  Days of Week
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_OPTIONS.map((w) => {
                    const active = daysOfWeek.includes(w.day);
                    return (
                      <button
                        key={w.day}
                        type="button"
                        onClick={() => toggleWeekday(w.day)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        {w.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  End Date (optional)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Location (optional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Room B12, Branch #2..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Travel Buffer (mins)
                </label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  step={5}
                  value={travelBufferMinutes}
                  onChange={(e) => setTravelBufferMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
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
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFixed}
                onChange={(e) => setIsFixed(e.target.checked)}
                className="h-4 w-4 accent-indigo-500"
              />
              <span className="text-slate-200 font-medium">
                Fixed commitment (protects time slots from automatic rescheduling)
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={resetRuleForm}
                className="rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRule}
                className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingRule
                  ? 'Saving...'
                  : editingRuleId
                  ? 'Update Rule'
                  : 'Save Rule'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 space-y-2.5">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-950/80 p-3.5 ${
                rule.isActive ? '' : 'opacity-60'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-100">
                    {rule.title}
                  </h3>
                  <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-300">
                    {rule.frequency}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                    {rule.isFixed ? 'Fixed' : 'Flexible'}
                  </span>
                  {!rule.isActive && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-300">
                      Paused
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {rule.frequency === 'daily' ? 'Every day' : formatDaysLabel(rule.daysOfWeek)}{' '}
                  · {rule.startTime.slice(0, 5)} – {rule.endTime.slice(0, 5)} · From{' '}
                  {rule.startDate}
                  {rule.endDate ? ` to ${rule.endDate}` : ''}
                  {rule.location ? ` · ${rule.location}` : ''}
                  {rule.travelBufferMinutes > 0
                    ? ` · +${rule.travelBufferMinutes}m buffer`
                    : ''}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleRuleActive(rule)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  {rule.isActive ? (
                    <>
                      <PauseCircle className="h-3.5 w-3.5 text-amber-400" /> Pause
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-3.5 w-3.5 text-emerald-400" /> Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startEditingRule(rule)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRule(rule.id)}
                  aria-label="Delete rule"
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}

          {rules.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
              No recurring rules yet. Click <strong>+ New Recurring Rule</strong> to add repeating classes, shifts, or routines.
            </div>
          )}
        </div>
      </section>

      {/* Academic Periods & Date Exceptions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Term / Holiday Windows */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <CalendarRange className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Terms, Holidays &amp; Periods ({periods.length})
            </h2>
          </div>

          <form onSubmit={handlePeriodSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={periodName}
                onChange={(e) => setPeriodName(e.target.value)}
                placeholder="e.g., Winter Break, Spring Term"
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              />
              <select
                value={periodType}
                onChange={(e) =>
                  setPeriodType(e.target.value as 'term' | 'holiday' | 'custom')
                }
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              >
                <option value="holiday">Holiday / Break (pauses rules)</option>
                <option value="term">Term / Teaching Block</option>
                <option value="custom">Custom Window</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                required
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              />
              <span className="text-slate-500">to</span>
              <input
                type="date"
                required
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              />
              <button
                type="submit"
                disabled={savingPeriod}
                className="ml-auto rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {savingPeriod ? 'Adding...' : 'Add Period'}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {periods.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-200">{p.name}</span>
                  <span
                    className={`ml-2 rounded border px-1.5 py-0.5 text-[10px] uppercase font-medium ${
                      PERIOD_BADGE[p.periodType]
                    }`}
                  >
                    {p.periodType}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {p.startDate} → {p.endDate}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePeriod(p.id)}
                  aria-label="Delete period"
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {periods.length === 0 && (
              <p className="text-xs text-slate-500">
                No term or holiday windows saved yet.
              </p>
            )}
          </div>
        </section>

        {/* Rule Exceptions */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <XCircle className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              Occurrence Exceptions ({exceptions.length})
            </h2>
          </div>

          <form onSubmit={handleExceptionSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <select
                value={excRuleId || rules[0]?.id || ''}
                onChange={(e) => setExcRuleId(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              >
                {rules.length === 0 ? (
                  <option value="">Create a rule first</option>
                ) : (
                  rules.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))
                )}
              </select>

              <select
                value={excAction}
                onChange={(e) =>
                  setExcAction(e.target.value as 'skip' | 'override')
                }
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              >
                <option value="skip">Skip / Cancel Occurrence</option>
                <option value="override">Override Time on Date</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={excDate}
                onChange={(e) => setExcDate(e.target.value)}
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={excReason}
                onChange={(e) => setExcReason(e.target.value)}
                placeholder="Reason (e.g., Bank holiday, Room change)"
                className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              />
            </div>

            {excAction === 'override' && (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={excStart}
                  onChange={(e) => setExcStart(e.target.value)}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                />
                <span className="text-slate-500">to</span>
                <input
                  type="time"
                  value={excEnd}
                  onChange={(e) => setExcEnd(e.target.value)}
                  className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingExc || rules.length === 0}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-indigo-600 hover:text-white disabled:opacity-40"
              >
                {savingExc ? 'Saving...' : 'Save Exception'}
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {exceptions.map((ex) => (
              <div
                key={ex.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-200">
                    {ruleTitleById[ex.ruleId] ?? 'Rule'}
                  </span>
                  <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] uppercase text-amber-300">
                    {ex.action}
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Date: {ex.exceptionDate}
                    {ex.action === 'override' && ex.overrideStartTime
                      ? ` · ${ex.overrideStartTime} – ${ex.overrideEndTime ?? ''}`
                      : ''}
                    {ex.reason ? ` · ${ex.reason}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteException(ex.id)}
                  aria-label="Delete exception"
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {exceptions.length === 0 && (
              <p className="text-xs text-slate-500">
                No date exceptions added yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}