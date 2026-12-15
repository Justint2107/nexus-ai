'use client';

import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { WidgetConfig } from '@/components/SideOverviewPanel';
import { MOCK_EVENTS, MOCK_TASKS } from '@/data/mockNexusData';
import {
  EventCategory,
  NexusEvent,
  NexusSubtask,
  NexusTask,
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
}

export interface TaskUpsertInput {
  title: string;
  description?: string;
  category: EventCategory;
  dueAt?: string; // ISO string or empty
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed?: boolean;
  subtasks?: NexusSubtask[];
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
  widgetLayout: WidgetConfig[] | null;
}> {
  const supabase = createSupabaseBrowserClient();

  const [eventsRes, tasksRes, prefsRes] = await Promise.all([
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
  ]);

  if (eventsRes.error) throw eventsRes.error;
  if (tasksRes.error) throw tasksRes.error;
  if (prefsRes.error) throw prefsRes.error;

  const events = ((eventsRes.data as DbEventRow[]) ?? []).map(mapRowToNexusEvent);
  const tasks = ((tasksRes.data as DbTaskRow[]) ?? []).map(mapRowToNexusTask);

  const rawLayout = prefsRes.data?.widget_layout;
  const widgetLayout =
    Array.isArray(rawLayout) && rawLayout.length > 0
      ? (rawLayout as WidgetConfig[])
      : null;

  return { events, tasks, widgetLayout };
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