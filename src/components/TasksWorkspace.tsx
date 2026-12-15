'use client';

import { useMemo, useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Pencil,
  Plus,
} from 'lucide-react';
import { NexusEvent, NexusTask } from '@/types/nexus';

interface TasksWorkspaceProps {
  tasks: NexusTask[];
  events: NexusEvent[];
  onNewTaskClick: () => void;
  onEditTaskClick: (task: NexusTask) => void;
  onToggleTask: (taskId: string) => void;
  onScheduleTaskSession: (task: NexusTask) => void;
}

type TaskFilter = 'open' | 'all' | 'high' | 'completed';

const PRIORITY_BADGE: Record<'high' | 'medium' | 'low', string> = {
  high: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  low: 'bg-slate-800 text-slate-300 border-slate-700',
};

export function TasksWorkspace({
  tasks,
  events,
  onNewTaskClick,
  onEditTaskClick,
  onToggleTask,
  onScheduleTaskSession,
}: TasksWorkspaceProps) {
  const [filter, setFilter] = useState<TaskFilter>('open');

  const linkedEventsCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const evt of events) {
      if (evt.taskId) {
        counts[evt.taskId] = (counts[evt.taskId] || 0) + 1;
      }
    }
    return counts;
  }, [events]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'open') return !t.completed;
      if (filter === 'completed') return t.completed;
      if (filter === 'high') return !t.completed && t.priority === 'high';
      return true;
    });
  }, [tasks, filter]);

  const openCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium">
            <CheckSquare className="h-3.5 w-3.5" />
            <span>Tasks &amp; Deadlines</span>
          </div>
          <h1 className="mt-0.5 text-lg sm:text-xl font-semibold text-slate-100">
            {openCount} Open {openCount === 1 ? 'Task' : 'Tasks'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onNewTaskClick}
          className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          New Task
        </button>
      </div>

      {/* Filter pills */}
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'open', label: `Open (${openCount})` },
            { id: 'high', label: 'High Priority' },
            { id: 'completed', label: `Completed (${completedCount})` },
            { id: 'all', label: `All (${tasks.length})` },
          ] as { id: TaskFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              filter === tab.id
                ? 'bg-slate-800 text-slate-100 border-slate-600'
                : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Task cards */}
      <div className="mt-4 space-y-2.5">
        {filteredTasks.map((task) => {
          const completedSubs = task.subtasks.filter((s) => s.completed).length;
          const sessions = linkedEventsCount[task.id] || 0;

          return (
            <div
              key={task.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-950/80 p-3.5 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  aria-label="Toggle task completion"
                  className="mt-0.5 text-slate-400 hover:text-emerald-400 shrink-0"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <Circle className="h-5 w-5" />
                  )}
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-semibold truncate ${
                        task.completed
                          ? 'line-through text-slate-500'
                          : 'text-slate-100'
                      }`}
                    >
                      {task.title}
                    </h3>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        PRIORITY_BADGE[task.priority]
                      }`}
                    >
                      {task.priority}
                    </span>
                    {sessions > 0 && (
                      <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        {sessions} {sessions === 1 ? 'session' : 'sessions'} scheduled
                      </span>
                    )}
                  </div>

                  {task.description && (
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    <span>Due: {task.dueLabel}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {task.estimatedMinutes}m est.
                    </span>
                    {task.subtasks.length > 0 && (
                      <span className="text-indigo-300">
                        Subtasks: {completedSubs}/{task.subtasks.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {!task.completed && (
                  <button
                    type="button"
                    onClick={() => onScheduleTaskSession(task)}
                    title="Block out a calendar session for this task"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Schedule Session
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEditTaskClick(task)}
                  aria-label="Edit task"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
            </div>
          );
        })}

        {filteredTasks.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
            No tasks in this view. Click{' '}
            <button
              type="button"
              onClick={onNewTaskClick}
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              + New Task
            </button>{' '}
            to add one.
          </div>
        )}
      </div>
    </section>
  );
}