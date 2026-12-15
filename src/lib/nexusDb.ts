'use client';

import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { WidgetConfig } from '@/components/SideOverviewPanel';
import { MOCK_EVENTS, MOCK_TASKS } from '@/data/mockNexusData';
import {
  AcademicPeriod,
  EventCategory,
  NexusEvent,
  NexusSubtask,
  NexusTask,
  RecurrenceFrequency,
  RecurringException,
  RecurringRule,
} from '@/types/nexus';

interface DbEventRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  start_at: string;
  end_at: string;
  location: string | null;
  travel_buffer_minutes: number;
  is_fixed: boolean;
  priority: 'high' | 'medium' | 'low';
  source_label: string;
  task_id: string | null;
  recurring_rule_id: string | null;
  occurrence_date: string | null;
}

interface DbTaskRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: EventCategory | null;
  due_at: string | null;
  due_label: string;
  estimated_minutes: number;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  subtasks: NexusSubtask[] | null;
}

interface DbRecurringRuleRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  location: string | null;
  travel_buffer_minutes: number;
  is_fixed: boolean;
  priority: 'high' | 'medium' | 'low';
  source_label: string;
  frequency: RecurrenceFrequency;
  days_of_week: number[];
  start_time: string;
  end_time: string;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
}

interface DbAcademicPeriodRow {
  id: string;
  user_id: string;
  name: string;
  period_type: 'term' | 'holiday' | 'custom';
  start_date: string;
  end_date: string;
}

interface DbRecurringExceptionRow {
  id: string;
  user_id: string;
  rule_id: string;
  exception_date: string;
  action: 'skip' | 'override';
  override_start_time: string | null;
  override_end_time: string | null;
  reason: string | null;
}

export interface EventUpsertInput {
  title: string;
  description?: string;
  category: EventCategory;
  dateISO: string;
  startTime: string;
  endTime: string;
  location?: string;
  travelBufferMinutes: number;
  isFixed: boolean;
  priority: 'high' | 'medium' | 'low';
  sourceLabel?: string;
  taskId?: string;
  recurringRuleId?: string;
  occurrenceDate?: string;
}

export interface TaskUpsertInput {
  title: string;
  description?: string;
  category: EventCategory;
  dueAt?: string;
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed?: boolean;
  subtasks?: NexusSubtask[];
}

export interface RecurringRuleInput {
  title: string;
  description?: string;
  category: EventCategory;
  location?: string;
  travelBufferMinutes: number;
  isFixed: boolean;
  priority: 'high' | 'medium' | 'low';
  sourceLabel?: string;
  frequency: RecurrenceFrequency;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  startDate: string;
  endDate?: string;
  isActive?: boolean;
}

export interface AcademicPeriodInput {
  name: string;
  periodType: 'term' | 'holiday' | 'custom';
  startDate: string;
  endDate: string;
}

export interface RecurringExceptionInput {
  ruleId: string;
  exceptionDate: string;
  action: 'skip' | 'override';
  overrideStartTime?: string;
  overrideEndTime?: string;
  reason?: string;
}

function formatLocalISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeHHMM(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function buildDateLabel(startDate: Date): string {
  const todayStr = formatLocalISODate(new Date());
  const eventStr = formatLocalISODate(startDate);
  if (eventStr === todayStr) return 'Today';

  return startDate.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function buildTaskDueLabel(dueAtIso: string | null, fallback: string): string {
  if (!dueAtIso) return fallback || 'No deadline';
  const dueDate = new Date(dueAtIso);
  if (Number.isNaN(dueDate.getTime())) return fallback || 'Upcoming';

  const todayStr = formatLocalISODate(new Date());
  const dueStr = formatLocalISODate(dueDate);
  const timePart = formatTimeHHMM(dueDate);

  if (dueStr === todayStr) return `Today, ${timePart}`;

  const datePart = dueDate.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  return `${datePart}, ${timePart}`;
}

function mapRowToNexusEvent(row: DbEventRow): NexusEvent {
  const start = new Date(row.start_at);
  const end = new Date(row.end_at);

  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    dateISO: formatLocalISODate(start),
    dateLabel: buildDateLabel(start),
    timeRange: `${formatTimeHHMM(start)} – ${formatTimeHHMM(end)}`,
    startAt: row.start_at,
    endAt: row.end_at,
    location: row.location ?? undefined,
    travelBufferMinutes:
      row.travel_buffer_minutes > 0 ? row.travel_buffer_minutes : undefined,
    isFixed: row.is_fixed,
    priority: row.priority,
    sourceLabel: row.source_label,
    taskId: row.task_id ?? undefined,
    recurringRuleId: row.recurring_rule_id ?? undefined,
    occurrenceDate: row.occurrence_date ?? undefined,
  };
}

function mapRowToNexusTask(row: DbTaskRow): NexusTask {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category ?? 'personal',
    dueAt: row.due_at ?? undefined,
    dueLabel: buildTaskDueLabel(row.due_at, row.due_label),
    estimatedMinutes: row.estimated_minutes,
    priority: row.priority,
    completed: row.completed,
    subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
  };
}

function mapRowToRecurringRule(row: DbRecurringRuleRow): RecurringRule {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    category: row.category,
    location: row.location ?? undefined,
    travelBufferMinutes: row.travel_buffer_minutes || 0,
    isFixed: row.is_fixed,
    priority: row.priority,
    sourceLabel: row.source_label,
    frequency: row.frequency,
    daysOfWeek: Array.isArray(row.days_of_week) ? row.days_of_week : [],
    startTime: row.start_time,
    endTime: row.end_time,
    startDate: row.start_date,
    endDate: row.end_date ?? undefined,
    isActive: row.is_active,
  };
}

function mapRowToAcademicPeriod(row: DbAcademicPeriodRow): AcademicPeriod {
  return {
    id: row.id,
    name: row.name,
    periodType: row.period_type,
    startDate: row.start_date,
    endDate: row.end_date,
  };
}

function mapRowToRecurringException(
  row: DbRecurringExceptionRow
): RecurringException {
  return {
    id: row.id,
    ruleId: row.rule_id,
    exceptionDate: row.exception_date,
    action: row.action,
    overrideStartTime: row.override_start_time ?? undefined,
    overrideEndTime: row.override_end_time ?? undefined,
    reason: row.reason ?? undefined,
  };
}

function buildTimestampsFromInput(
  dateISO: string,
  startTime: string,
  endTime: string
): { startAt: Date; endAt: Date } {
  const startAt = new Date(`${dateISO}T${startTime}:00`);
  const endAt = new Date(`${dateISO}T${endTime}:00`);

  if (endAt <= startAt && startTime !== endTime) {
    endAt.setDate(endAt.getDate() + 1);
  }

  if (endAt <= startAt) {
    throw new Error('End time must be different from start time.');
  }

  return { startAt, endAt };
}

export async function fetchUserDashboardData(userId: string): Promise<{
  events: NexusEvent[];
  tasks: NexusTask[];
  recurringRules: RecurringRule[];
  academicPeriods: AcademicPeriod[];
  recurringExceptions: RecurringException[];
  widgetLayout: WidgetConfig[] | null;
}> {
  const supabase = createSupabaseBrowserClient();

  const [
    eventsRes,
    tasksRes,
    prefsRes,
    rulesRes,
    periodsRes,
    exceptionsRes,
  ] = await Promise.all([
    supabase
      .from('events')
      .select('*')
      .eq('user_id', userId)
      .order('start_at', { ascending: true }),
    supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('scheduling_preferences')
      .select('widget_layout')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('recurring_rules')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('academic_periods')
      .select('*')
      .eq('user_id', userId)
      .order('start_date', { ascending: true }),
    supabase
      .from('recurring_exceptions')
      .select('*')
      .eq('user_id', userId)
      .order('exception_date', { ascending: true }),
  ]);

  if (eventsRes.error) throw eventsRes.error;
  if (tasksRes.error) throw tasksRes.error;
  if (prefsRes.error) throw prefsRes.error;
  if (rulesRes.error) throw rulesRes.error;
  if (periodsRes.error) throw periodsRes.error;
  if (exceptionsRes.error) throw exceptionsRes.error;

  const events = ((eventsRes.data as DbEventRow[]) ?? []).map(mapRowToNexusEvent);
  const tasks = ((tasksRes.data as DbTaskRow[]) ?? []).map(mapRowToNexusTask);
  const recurringRules = ((rulesRes.data as DbRecurringRuleRow[]) ?? []).map(
    mapRowToRecurringRule
  );
  const academicPeriods = ((periodsRes.data as DbAcademicPeriodRow[]) ?? []).map(
    mapRowToAcademicPeriod
  );
  const recurringExceptions = (
    (exceptionsRes.data as DbRecurringExceptionRow[]) ?? []
  ).map(mapRowToRecurringException);

  const rawLayout = prefsRes.data?.widget_layout;
  const widgetLayout =
    Array.isArray(rawLayout) && rawLayout.length > 0
      ? (rawLayout as WidgetConfig[])
      : null;

  return {
    events,
    tasks,
    recurringRules,
    academicPeriods,
    recurringExceptions,
    widgetLayout,
  };
}

export async function createEventInDb(
  userId: string,
  input: EventUpsertInput
): Promise<NexusEvent> {
  const supabase = createSupabaseBrowserClient();
  const { startAt, endAt } = buildTimestampsFromInput(
    input.dateISO,
    input.startTime,
    input.endTime
  );

  const { data, error } = await supabase
    .from('events')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      location: input.location?.trim() || null,
      travel_buffer_minutes: Math.max(0, input.travelBufferMinutes || 0),
      is_fixed: input.isFixed,
      priority: input.priority,
      source_label: input.sourceLabel?.trim() || 'Manual',
      task_id: input.taskId ?? null,
      recurring_rule_id: input.recurringRuleId ?? null,
      occurrence_date: input.occurrenceDate ?? null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToNexusEvent(data as DbEventRow);
}

export async function updateEventInDb(
  eventId: string,
  input: EventUpsertInput
): Promise<NexusEvent> {
  const supabase = createSupabaseBrowserClient();
  const { startAt, endAt } = buildTimestampsFromInput(
    input.dateISO,
    input.startTime,
    input.endTime
  );

  const { data, error } = await supabase
    .from('events')
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      location: input.location?.trim() || null,
      travel_buffer_minutes: Math.max(0, input.travelBufferMinutes || 0),
      is_fixed: input.isFixed,
      priority: input.priority,
      source_label: input.sourceLabel?.trim() || 'Manual',
      task_id: input.taskId ?? null,
      recurring_rule_id: input.recurringRuleId ?? null,
      occurrence_date: input.occurrenceDate ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', eventId)
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToNexusEvent(data as DbEventRow);
}

export async function deleteEventInDb(eventId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  if (error) throw error;
}

export async function createTaskInDb(
  userId: string,
  input: TaskUpsertInput
): Promise<NexusTask> {
  const supabase = createSupabaseBrowserClient();
  const dueAtIso = input.dueAt ? new Date(input.dueAt).toISOString() : null;
  const dueLabel = buildTaskDueLabel(dueAtIso, 'No deadline');

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category || 'personal',
      due_at: dueAtIso,
      due_label: dueLabel,
      estimated_minutes: Math.max(5, input.estimatedMinutes || 30),
      priority: input.priority || 'medium',
      completed: input.completed ?? false,
      subtasks: input.subtasks ?? [],
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToNexusTask(data as DbTaskRow);
}

export async function updateTaskInDb(
  taskId: string,
  input: TaskUpsertInput
): Promise<NexusTask> {
  const supabase = createSupabaseBrowserClient();
  const dueAtIso = input.dueAt ? new Date(input.dueAt).toISOString() : null;
  const dueLabel = buildTaskDueLabel(dueAtIso, 'No deadline');

  const { data, error } = await supabase
    .from('tasks')
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category || 'personal',
      due_at: dueAtIso,
      due_label: dueLabel,
      estimated_minutes: Math.max(5, input.estimatedMinutes || 30),
      priority: input.priority || 'medium',
      completed: input.completed ?? false,
      subtasks: input.subtasks ?? [],
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId)
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToNexusTask(data as DbTaskRow);
}

export async function deleteTaskInDb(taskId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);
  if (error) throw error;
}

export async function toggleTaskCompletionInDb(
  taskId: string,
  completed: boolean
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('tasks')
    .update({ completed, updated_at: new Date().toISOString() })
    .eq('id', taskId);

  if (error) throw error;
}

export async function createQuickTaskInDb(
  userId: string,
  title: string,
  dueLabel: string,
  estimatedMinutes: number
): Promise<NexusTask> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title,
      description: null,
      category: 'personal',
      due_at: null,
      due_label: dueLabel || 'No deadline',
      estimated_minutes: estimatedMinutes || 30,
      priority: 'medium',
      completed: false,
      subtasks: [],
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToNexusTask(data as DbTaskRow);
}

// Phase 6: Recurring rules, academic periods & exceptions
export async function createRecurringRuleInDb(
  userId: string,
  input: RecurringRuleInput
): Promise<RecurringRule> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      location: input.location?.trim() || null,
      travel_buffer_minutes: Math.max(0, input.travelBufferMinutes || 0),
      is_fixed: input.isFixed,
      priority: input.priority,
      source_label: input.sourceLabel?.trim() || 'Recurring Rule',
      frequency: input.frequency,
      days_of_week: input.daysOfWeek.length > 0 ? input.daysOfWeek : [1],
      start_time: input.startTime,
      end_time: input.endTime,
      start_date: input.startDate,
      end_date: input.endDate || null,
      is_active: input.isActive ?? true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToRecurringRule(data as DbRecurringRuleRow);
}

export async function updateRecurringRuleInDb(
  ruleId: string,
  input: RecurringRuleInput
): Promise<RecurringRule> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('recurring_rules')
    .update({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      location: input.location?.trim() || null,
      travel_buffer_minutes: Math.max(0, input.travelBufferMinutes || 0),
      is_fixed: input.isFixed,
      priority: input.priority,
      source_label: input.sourceLabel?.trim() || 'Recurring Rule',
      frequency: input.frequency,
      days_of_week: input.daysOfWeek.length > 0 ? input.daysOfWeek : [1],
      start_time: input.startTime,
      end_time: input.endTime,
      start_date: input.startDate,
      end_date: input.endDate || null,
      is_active: input.isActive ?? true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', ruleId)
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToRecurringRule(data as DbRecurringRuleRow);
}

export async function deleteRecurringRuleInDb(ruleId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('recurring_rules')
    .delete()
    .eq('id', ruleId);
  if (error) throw error;
}

export async function createAcademicPeriodInDb(
  userId: string,
  input: AcademicPeriodInput
): Promise<AcademicPeriod> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('academic_periods')
    .insert({
      user_id: userId,
      name: input.name.trim(),
      period_type: input.periodType,
      start_date: input.startDate,
      end_date: input.endDate,
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToAcademicPeriod(data as DbAcademicPeriodRow);
}

export async function deleteAcademicPeriodInDb(periodId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('academic_periods')
    .delete()
    .eq('id', periodId);
  if (error) throw error;
}

export async function upsertRecurringExceptionInDb(
  userId: string,
  input: RecurringExceptionInput
): Promise<RecurringException> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from('recurring_exceptions')
    .upsert(
      {
        user_id: userId,
        rule_id: input.ruleId,
        exception_date: input.exceptionDate,
        action: input.action,
        override_start_time: input.overrideStartTime || null,
        override_end_time: input.overrideEndTime || null,
        reason: input.reason?.trim() || null,
      },
      { onConflict: 'rule_id,exception_date' }
    )
    .select('*')
    .single();

  if (error) throw error;
  return mapRowToRecurringException(data as DbRecurringExceptionRow);
}

export async function deleteRecurringExceptionInDb(
  exceptionId: string
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase
    .from('recurring_exceptions')
    .delete()
    .eq('id', exceptionId);
  if (error) throw error;
}

export async function seedStarterDataForUser(userId: string): Promise<void> {
  const supabase = createSupabaseBrowserClient();

  const eventRows = MOCK_EVENTS.map((evt) => {
    const [startStr, endStr] = evt.timeRange.split(' – ');
    const startAt = new Date(`${evt.dateISO}T${startStr || '09:00'}:00`);
    const endAt = new Date(`${evt.dateISO}T${endStr || '10:00'}:00`);

    return {
      user_id: userId,
      title: evt.title,
      description: null,
      category: evt.category,
      start_at: startAt.toISOString(),
      end_at: endAt.toISOString(),
      location: evt.location ?? null,
      travel_buffer_minutes: evt.travelBufferMinutes ?? 0,
      is_fixed: evt.isFixed,
      priority: evt.priority,
      source_label: evt.sourceLabel,
      task_id: null,
      recurring_rule_id: null,
      occurrence_date: null,
    };
  });

  const taskRows = MOCK_TASKS.map((t) => ({
    user_id: userId,
    title: t.title,
    description: null,
    category: 'study',
    due_at: null,
    due_label: t.dueLabel,
    estimated_minutes: t.estimatedMinutes,
    priority: t.priority,
    completed: t.completed,
    subtasks: [],
  }));

  const [evtInsert, taskInsert] = await Promise.all([
    supabase.from('events').insert(eventRows),
    supabase.from('tasks').insert(taskRows),
  ]);

  if (evtInsert.error) throw evtInsert.error;
  if (taskInsert.error) throw taskInsert.error;
}

export async function saveWidgetLayoutInDb(
  userId: string,
  layout: WidgetConfig[]
): Promise<void> {
  const supabase = createSupabaseBrowserClient();
  const { error } = await supabase.from('scheduling_preferences').upsert(
    {
      user_id: userId,
      widget_layout: layout,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (error) throw error;
}

function parseLocalDateOnly(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

function isDateInHolidayPeriod(
  dateISO: string,
  periods: AcademicPeriod[]
): boolean {
  return periods.some(
    (p) =>
      p.periodType === 'holiday' &&
      dateISO >= p.startDate &&
      dateISO <= p.endDate
  );
}

export async function materializeRecurringRulesForHorizon(
  userId: string,
  params: {
    rules: RecurringRule[];
    periods: AcademicPeriod[];
    exceptions: RecurringException[];
    existingEvents: NexusEvent[];
    horizonDays?: number;
  }
): Promise<NexusEvent[]> {
  const supabase = createSupabaseBrowserClient();
  const {
    rules,
    periods,
    exceptions,
    existingEvents,
    horizonDays = 28,
  } = params;

  const activeRules = rules.filter((r) => r.isActive);
  if (activeRules.length === 0) return existingEvents;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const horizonEnd = new Date(today);
  horizonEnd.setDate(horizonEnd.getDate() + horizonDays);

  const existingKeys = new Set<string>();
  for (const evt of existingEvents) {
    if (evt.recurringRuleId && evt.occurrenceDate) {
      existingKeys.add(`${evt.recurringRuleId}::${evt.occurrenceDate}`);
    }
  }

  const exceptionMap = new Map<string, RecurringException>();
  for (const exc of exceptions) {
    exceptionMap.set(`${exc.ruleId}::${exc.exceptionDate}`, exc);
  }

  const rowsToInsert: Record<string, unknown>[] = [];

  for (const rule of activeRules) {
    const ruleStart = parseLocalDateOnly(rule.startDate);
    const ruleEnd = rule.endDate ? parseLocalDateOnly(rule.endDate) : null;

    const iterStart = ruleStart > today ? new Date(ruleStart) : new Date(today);
    const iterEnd =
      ruleEnd && ruleEnd < horizonEnd ? new Date(ruleEnd) : new Date(horizonEnd);

    for (
      const cursor = new Date(iterStart);
      cursor <= iterEnd;
      cursor.setDate(cursor.getDate() + 1)
    ) {
      const dateISO = formatLocalISODate(cursor);
      const key = `${rule.id}::${dateISO}`;

      if (existingKeys.has(key)) continue;
      if (isDateInHolidayPeriod(dateISO, periods)) continue;

      const dayOfWeek = cursor.getDay();
      if (rule.frequency === 'weekly') {
        if (!rule.daysOfWeek.includes(dayOfWeek)) continue;
      } else if (rule.frequency === 'biweekly') {
        if (!rule.daysOfWeek.includes(dayOfWeek)) continue;
        const diffDays = Math.floor(
          (cursor.getTime() - ruleStart.getTime()) / 86_400_000
        );
        const weeksSinceStart = Math.floor(Math.max(0, diffDays) / 7);
        if (weeksSinceStart % 2 !== 0) continue;
      }

      const exc = exceptionMap.get(key);
      if (exc?.action === 'skip') continue;

      const effectiveStart = (
        exc?.action === 'override' && exc.overrideStartTime
          ? exc.overrideStartTime
          : rule.startTime
      ).slice(0, 5);
      const effectiveEnd = (
        exc?.action === 'override' && exc.overrideEndTime
          ? exc.overrideEndTime
          : rule.endTime
      ).slice(0, 5);

      const { startAt, endAt } = buildTimestampsFromInput(
        dateISO,
        effectiveStart,
        effectiveEnd
      );

      rowsToInsert.push({
        user_id: userId,
        title: rule.title,
        description: rule.description ?? null,
        category: rule.category,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        location: rule.location ?? null,
        travel_buffer_minutes: Math.max(0, rule.travelBufferMinutes || 0),
        is_fixed: rule.isFixed,
        priority: rule.priority,
        source_label: rule.sourceLabel || 'Timetable Rule',
        task_id: null,
        recurring_rule_id: rule.id,
        occurrence_date: dateISO,
      });

      existingKeys.add(key);
    }
  }

  if (rowsToInsert.length === 0) return existingEvents;

  const { data, error } = await supabase
    .from('events')
    .insert(rowsToInsert)
    .select('*');

  if (error) throw error;

  const newlyCreated = ((data as DbEventRow[]) ?? []).map(mapRowToNexusEvent);
  return [...existingEvents, ...newlyCreated];
}