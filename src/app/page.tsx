'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Check,
  Database,
  Eye,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { AiCompanionPanel } from '@/components/AiCompanionPanel';
import { AuthGate } from '@/components/AuthGate';
import { CalendarPreview } from '@/components/CalendarPreview';
import { EventEditorModal } from '@/components/EventEditorModal';
import { NexusSidebar } from '@/components/NexusSidebar';
import {
  SideOverviewPanel,
  WidgetConfig,
  WidgetId,
} from '@/components/SideOverviewPanel';
import { TaskEditorModal } from '@/components/TaskEditorModal';
import { TasksWorkspace } from '@/components/TasksWorkspace';
import { TimetablesWorkspace } from '@/components/TimetablesWorkspace';
import { INITIAL_MESSAGES } from '@/data/mockNexusData';
import {
  AcademicPeriodInput,
  createAcademicPeriodInDb,
  createEventInDb,
  createQuickTaskInDb,
  createRecurringRuleInDb,
  createTaskInDb,
  deleteAcademicPeriodInDb,
  deleteEventInDb,
  deleteRecurringExceptionInDb,
  deleteRecurringRuleInDb,
  deleteTaskInDb,
  EventUpsertInput,
  fetchUserDashboardData,
  materializeRecurringRulesForHorizon,
  RecurringExceptionInput,
  RecurringRuleInput,
  saveWidgetLayoutInDb,
  seedStarterDataForUser,
  TaskUpsertInput,
  toggleTaskCompletionInDb,
  updateEventInDb,
  updateRecurringRuleInDb,
  updateTaskInDb,
  upsertRecurringExceptionInDb,
} from '@/lib/nexusDb';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  AcademicPeriod,
  ActiveSection,
  ChatMessage,
  NexusEvent,
  NexusTask,
  RecurringException,
  RecurringRule,
} from '@/types/nexus';

const SECTION_TITLES: Record<ActiveSection, string> = {
  dashboard: 'Overview Dashboard',
  calendar: 'Timetables & Recurring Rules',
  tasks: 'Tasks & Deadlines',
  sources: 'Event Sources',
};

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'daily', label: 'Daily Overview', zone: 'sidebar', visible: true },
  { id: 'shifts', label: 'Upcoming Shifts', zone: 'sidebar', visible: true },
  { id: 'tasks', label: 'Tasks & Deadlines', zone: 'sidebar', visible: true },
  { id: 'travel', label: 'Travel & Buffers', zone: 'bottom', visible: true },
];

function formatErrorMessage(err: unknown, fallback: string): string {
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

function sortEventsByStart(list: NexusEvent[]): NexusEvent[] {
  return [...list].sort(
    (a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()
  );
}

export default function NexusHomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [events, setEvents] = useState<NexusEvent[]>([]);
  const [tasks, setTasks] = useState<NexusTask[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [academicPeriods, setAcademicPeriods] = useState<AcademicPeriod[]>([]);
  const [recurringExceptions, setRecurringExceptions] = useState<
    RecurringException[]
  >([]);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [aiOpen, setAiOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGETS);
  const [todayISO, setTodayISO] = useState<string>('2026-12-15');

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<NexusEvent | null>(null);
  const [linkingTask, setLinkingTask] = useState<NexusTask | null>(null);
  const [modalDefaultDateISO, setModalDefaultDateISO] =
    useState<string>('2026-12-15');

  // Task modal state
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<NexusTask | null>(null);

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const formatted = `${y}-${m}-${d}`;
    setTodayISO(formatted);
    setModalDefaultDateISO(formatted);
  }, []);

  const syncRecurringOccurrences = useCallback(
    async (
      userId: string,
      nextRules: RecurringRule[],
      nextPeriods: AcademicPeriod[],
      nextExceptions: RecurringException[],
      currentEvents: NexusEvent[]
    ) => {
      const mergedEvents = await materializeRecurringRulesForHorizon(userId, {
        rules: nextRules,
        periods: nextPeriods,
        exceptions: nextExceptions,
        existingEvents: currentEvents,
        horizonDays: 28,
      });
      setEvents(sortEventsByStart(mergedEvents));
    },
    []
  );

  const loadDashboard = useCallback(async (userId: string) => {
    setDataLoading(true);
    setDbError(null);
    try {
      const result = await fetchUserDashboardData(userId);
      setRecurringRules(result.recurringRules);
      setAcademicPeriods(result.academicPeriods);
      setRecurringExceptions(result.recurringExceptions);
      setTasks(result.tasks);
      if (result.widgetLayout) {
        setWidgets(result.widgetLayout);
      }

      const mergedEvents = await materializeRecurringRulesForHorizon(userId, {
        rules: result.recurringRules,
        periods: result.academicPeriods,
        exceptions: result.recurringExceptions,
        existingEvents: result.events,
        horizonDays: 28,
      });
      setEvents(sortEventsByStart(mergedEvents));
    } catch (err) {
      setDbError(formatErrorMessage(err, 'Failed to load Supabase data.'));
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setAuthChecking(false);
      if (data.user) {
        loadDashboard(data.user.id);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthChecking(false);
      if (nextUser) {
        loadDashboard(nextUser.id);
      } else {
        setEvents([]);
        setTasks([]);
        setRecurringRules([]);
        setAcademicPeriods([]);
        setRecurringExceptions([]);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadDashboard]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
  }

  async function handleSeedSampleData() {
    if (!user) return;
    setSeeding(true);
    setDbError(null);
    try {
      await seedStarterDataForUser(user.id);
      await loadDashboard(user.id);
    } catch (err) {
      setDbError(formatErrorMessage(err, 'Could not insert starter data.'));
    } finally {
      setSeeding(false);
    }
  }

  // Event handlers
  function handleOpenNewEventModal(dateISO: string) {
    setEditingEvent(null);
    setLinkingTask(null);
    setModalDefaultDateISO(dateISO);
    setEventModalOpen(true);
  }

  function handleOpenEditEventModal(event: NexusEvent) {
    setEditingEvent(event);
    setLinkingTask(null);
    setModalDefaultDateISO(event.dateISO);
    setEventModalOpen(true);
  }

  function handleScheduleTaskSession(task: NexusTask) {
    setEditingEvent(null);
    setLinkingTask(task);
    setModalDefaultDateISO(todayISO);
    setEventModalOpen(true);
  }

  async function handleSaveEvent(input: EventUpsertInput, eventId?: string) {
    if (!user) return;
    setDbError(null);

    if (eventId) {
      const updated = await updateEventInDb(eventId, input);
      setEvents((prev) =>
        sortEventsByStart(
          prev.map((evt) => (evt.id === eventId ? updated : evt))
        )
      );
    } else {
      const created = await createEventInDb(user.id, input);
      setEvents((prev) => sortEventsByStart([...prev, created]));
    }
  }

  async function handleDeleteEvent(eventId: string) {
    setDbError(null);
    await deleteEventInDb(eventId);
    setEvents((prev) => prev.filter((evt) => evt.id !== eventId));
  }

  // Task handlers
  function handleOpenNewTaskModal() {
    setEditingTask(null);
    setTaskModalOpen(true);
  }

  function handleOpenEditTaskModal(task: NexusTask) {
    setEditingTask(task);
    setTaskModalOpen(true);
  }

  async function handleSaveTask(input: TaskUpsertInput, taskId?: string) {
    if (!user) return;
    setDbError(null);

    if (taskId) {
      const updated = await updateTaskInDb(taskId, input);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    } else {
      const created = await createTaskInDb(user.id, input);
      setTasks((prev) => [...prev, created]);
    }
  }

  async function handleDeleteTask(taskId: string) {
    setDbError(null);
    await deleteTaskInDb(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  async function handleToggleTask(taskId: string) {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nextCompleted = !target.completed;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: nextCompleted } : task
      )
    );

    try {
      await toggleTaskCompletionInDb(taskId, nextCompleted);
    } catch (err) {
      setDbError(formatErrorMessage(err, 'Failed to update task.'));
    }
  }

  async function handleAddQuickTask(e: FormEvent) {
    e.preventDefault();
    if (!user || !newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      const created = await createQuickTaskInDb(
        user.id,
        newTaskTitle.trim(),
        'No deadline',
        45
      );
      setTasks((prev) => [...prev, created]);
      setNewTaskTitle('');
    } catch (err) {
      setDbError(formatErrorMessage(err, 'Failed to create task.'));
    } finally {
      setAddingTask(false);
    }
  }

  // Phase 6: Recurring rule, period & exception handlers
  async function handleCreateRule(input: RecurringRuleInput) {
    if (!user) return;
    const created = await createRecurringRuleInDb(user.id, input);
    const nextRules = [...recurringRules, created];
    setRecurringRules(nextRules);
    await syncRecurringOccurrences(
      user.id,
      nextRules,
      academicPeriods,
      recurringExceptions,
      events
    );
  }

  async function handleUpdateRule(ruleId: string, input: RecurringRuleInput) {
    if (!user) return;
    const updated = await updateRecurringRuleInDb(ruleId, input);
    const nextRules = recurringRules.map((r) => (r.id === ruleId ? updated : r));
    setRecurringRules(nextRules);
    await syncRecurringOccurrences(
      user.id,
      nextRules,
      academicPeriods,
      recurringExceptions,
      events
    );
  }

  async function handleDeleteRule(ruleId: string) {
    if (!user) return;
    await deleteRecurringRuleInDb(ruleId);
    setRecurringRules((prev) => prev.filter((r) => r.id !== ruleId));
  }

  async function handleCreatePeriod(
    input: AcademicPeriodInput
  ): Promise<number> {
    if (!user) return 0;
    const created = await createAcademicPeriodInDb(user.id, input);
    const nextPeriods = [...academicPeriods, created];
    setAcademicPeriods(nextPeriods);

    // If adding a holiday/break, remove already-generated recurring rule events inside those dates
    if (created.periodType === 'holiday') {
      const ruleEventsInHoliday = events.filter(
        (evt) =>
          Boolean(evt.recurringRuleId) &&
          evt.dateISO >= created.startDate &&
          evt.dateISO <= created.endDate
      );

      for (const evt of ruleEventsInHoliday) {
        await deleteEventInDb(evt.id);
      }

      if (ruleEventsInHoliday.length > 0) {
        const removedIds = new Set(ruleEventsInHoliday.map((e) => e.id));
        setEvents((prev) => prev.filter((evt) => !removedIds.has(evt.id)));
      }

      return ruleEventsInHoliday.length;
    }

    return 0;
  }

  async function handleDeletePeriod(periodId: string) {
    if (!user) return;
    const removed = academicPeriods.find((p) => p.id === periodId);
    await deleteAcademicPeriodInDb(periodId);
    const nextPeriods = academicPeriods.filter((p) => p.id !== periodId);
    setAcademicPeriods(nextPeriods);

    // If a holiday was deleted, re-sync recurring rules so dates fill back in
    if (removed?.periodType === 'holiday') {
      await syncRecurringOccurrences(
        user.id,
        recurringRules,
        nextPeriods,
        recurringExceptions,
        events
      );
    }
  }

  async function handleAddException(input: RecurringExceptionInput) {
    if (!user) return;
    const created = await upsertRecurringExceptionInDb(user.id, input);
    const nextExceptions = [
      ...recurringExceptions.filter(
        (e) =>
          !(
            e.ruleId === created.ruleId &&
            e.exceptionDate === created.exceptionDate
          )
      ),
      created,
    ];
    setRecurringExceptions(nextExceptions);

    if (created.action === 'skip') {
      const matching = events.filter(
        (evt) =>
          evt.recurringRuleId === created.ruleId &&
          evt.occurrenceDate === created.exceptionDate
      );
      for (const m of matching) {
        await deleteEventInDb(m.id);
      }
      setEvents((prev) =>
        prev.filter(
          (evt) =>
            !(
              evt.recurringRuleId === created.ruleId &&
              evt.occurrenceDate === created.exceptionDate
            )
        )
      );
    }
  }

  async function handleDeleteException(exceptionId: string) {
    if (!user) return;
    await deleteRecurringExceptionInDb(exceptionId);
    const nextExceptions = recurringExceptions.filter(
      (e) => e.id !== exceptionId
    );
    setRecurringExceptions(nextExceptions);
    await syncRecurringOccurrences(
      user.id,
      recurringRules,
      academicPeriods,
      nextExceptions,
      events
    );
  }

  function persistLayout(nextWidgets: WidgetConfig[]) {
    setWidgets(nextWidgets);
    if (user) {
      saveWidgetLayoutInDb(user.id, nextWidgets).catch((err) => {
        setDbError(formatErrorMessage(err, 'Failed to save layout.'));
      });
    }
  }

  function handleMoveWidget(id: WidgetId, direction: -1 | 1) {
    const target = widgets.find((w) => w.id === id);
    if (!target) return;

    const sameZone = widgets.filter((w) => w.zone === target.zone && w.visible);
    const posInZone = sameZone.findIndex((w) => w.id === id);
    const swapTarget = sameZone[posInZone + direction];
    if (!swapTarget) return;

    const idxA = widgets.findIndex((w) => w.id === id);
    const idxB = widgets.findIndex((w) => w.id === swapTarget.id);
    const copy = [...widgets];
    [copy[idxA], copy[idxB]] = [copy[idxB], copy[idxA]];
    persistLayout(copy);
  }

  function handleToggleZone(id: WidgetId) {
    const next = widgets.map((w) =>
      w.id === id
        ? { ...w, zone: w.zone === 'sidebar' ? 'bottom' : 'sidebar' }
        : w
    ) as WidgetConfig[];
    persistLayout(next);
  }

  function handleToggleVisibility(id: WidgetId) {
    const next = widgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w
    );
    persistLayout(next);
  }

  function handleSendMessage(userText: string, reply: ChatMessage) {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
    };
    setMessages((prev) => [...prev, userMsg, reply]);
  }

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400 text-sm">
        Checking NEXUS session...
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const hiddenWidgets = widgets.filter((w) => !w.visible);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 text-slate-100">
      <NexusSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen((prev) => !prev)}
        userEmail={user.email}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 p-4 sm:p-6 max-w-[1800px] w-full mx-auto pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-400">
            {editMode ? (
              <span className="text-indigo-300 font-medium">
                Edit Layout Mode — layout changes automatically save to your Supabase profile.
              </span>
            ) : dataLoading ? (
              <span>Syncing schedule from Supabase...</span>
            ) : (
              <span>
                Connected as{' '}
                <strong className="text-slate-200">{user.email}</strong>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenNewTaskModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5 text-indigo-400" />
              New Task
            </button>

            {editMode && (
              <button
                type="button"
                onClick={() => persistLayout(DEFAULT_WIDGETS)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                editMode
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {editMode ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Done Editing
                </>
              ) : (
                <>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Edit Layout
                </>
              )}
            </button>
          </div>
        </div>

        {dbError && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">
            Database notice: {dbError}
          </div>
        )}

        {!dataLoading && events.length === 0 && tasks.length === 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/30 p-4 text-xs">
            <div className="flex items-center gap-2.5 text-slate-200">
              <Database className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>
                Your private NEXUS database is empty. Load starter sample events &amp; tasks to test live PostgreSQL persistence?
              </span>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSampleData}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {seeding ? 'Loading...' : 'Load Sample Schedule'}
            </button>
          </div>
        )}

        {editMode && hiddenWidgets.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-3 text-xs">
            <span className="text-slate-400">Hidden tiles:</span>
            {hiddenWidgets.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => handleToggleVisibility(w.id)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-slate-200 hover:bg-indigo-600 hover:text-white"
              >
                <Eye className="h-3 w-3" /> Show {w.label}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-9 space-y-5">
            {activeSection === 'tasks' ? (
              <TasksWorkspace
                tasks={tasks}
                events={events}
                onNewTaskClick={handleOpenNewTaskModal}
                onEditTaskClick={handleOpenEditTaskModal}
                onToggleTask={handleToggleTask}
                onScheduleTaskSession={handleScheduleTaskSession}
              />
            ) : activeSection === 'calendar' ? (
              <TimetablesWorkspace
                rules={recurringRules}
                periods={academicPeriods}
                exceptions={recurringExceptions}
                defaultDateISO={todayISO}
                onCreateRule={handleCreateRule}
                onUpdateRule={handleUpdateRule}
                onDeleteRule={handleDeleteRule}
                onCreatePeriod={handleCreatePeriod}
                onDeletePeriod={handleDeletePeriod}
                onAddException={handleAddException}
                onDeleteException={handleDeleteException}
              />
            ) : (
              <CalendarPreview
                events={events}
                periods={academicPeriods}
                activeSectionTitle={SECTION_TITLES[activeSection]}
                initialDateISO={todayISO}
                onAddEventClick={handleOpenNewEventModal}
                onEditEventClick={handleOpenEditEventModal}
              />
            )}

            <SideOverviewPanel
              widgets={widgets}
              zone="bottom"
              editMode={editMode}
              events={events}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onMoveWidget={handleMoveWidget}
              onToggleZone={handleToggleZone}
              onToggleVisibility={handleToggleVisibility}
            />
          </div>

          <div className="xl:col-span-3 space-y-4">
            <form
              onSubmit={handleAddQuickTask}
              className="flex gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Quick add task..."
                className="flex-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={addingTask || !newTaskTitle.trim()}
                aria-label="Add task"
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            <SideOverviewPanel
              widgets={widgets}
              zone="sidebar"
              editMode={editMode}
              events={events}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onMoveWidget={handleMoveWidget}
              onToggleZone={handleToggleZone}
              onToggleVisibility={handleToggleVisibility}
            />
          </div>
        </div>
      </main>

      <EventEditorModal
        key={
          editingEvent?.id ??
          (linkingTask
            ? `task-${linkingTask.id}-${eventModalOpen}`
            : `new-${modalDefaultDateISO}-${eventModalOpen}`)
        }
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        existingEvents={events}
        editingEvent={editingEvent}
        linkingTask={linkingTask}
        defaultDateISO={modalDefaultDateISO}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
      />

      <TaskEditorModal
        key={editingTask?.id ?? `task-new-${taskModalOpen}`}
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        editingTask={editingTask}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      <AiCompanionPanel
        isOpen={aiOpen}
        onToggleOpen={() => setAiOpen((prev) => !prev)}
        messages={messages}
        events={events}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}