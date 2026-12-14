'use client';

import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Briefcase,
  CheckCircle2,
  Circle,
  EyeOff,
  Navigation,
  SunMedium,
} from 'lucide-react';
import { NexusEvent, NexusTask } from '@/types/nexus';

export type WidgetId = 'daily' | 'shifts' | 'tasks' | 'travel';
export type WidgetZone = 'sidebar' | 'bottom';

export interface WidgetConfig {
  id: WidgetId;
  label: string;
  zone: WidgetZone;
  visible: boolean;
}

interface SideOverviewPanelProps {
  widgets: WidgetConfig[];
  zone: WidgetZone;
  editMode: boolean;
  events: NexusEvent[];
  tasks: NexusTask[];
  onToggleTask: (taskId: string) => void;
  onMoveWidget: (id: WidgetId, direction: -1 | 1) => void;
  onToggleZone: (id: WidgetId) => void;
  onToggleVisibility: (id: WidgetId) => void;
}

export function SideOverviewPanel({
  widgets,
  zone,
  editMode,
  events,
  tasks,
  onToggleTask,
  onMoveWidget,
  onToggleZone,
  onToggleVisibility,
}: SideOverviewPanelProps) {
  const zoneWidgets = widgets.filter((w) => w.zone === zone && w.visible);
  const todayEvents = events.filter((e) => e.dateLabel === 'Today');
  const upcomingShifts = events.filter((e) => e.category === 'shift');
  const bufferEvents = events.filter((e) => e.travelBufferMinutes);

  if (zoneWidgets.length === 0 && !editMode) {
    return null;
  }

  const containerClass =
    zone === 'sidebar'
      ? 'space-y-4'
      : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

  return (
    <div className={containerClass}>
      {zoneWidgets.map((widget, index) => (
        <div
          key={widget.id}
          className={`rounded-xl border bg-slate-900/60 p-4 transition-colors ${
            editMode
              ? 'border-indigo-500/50 ring-1 ring-indigo-500/20'
              : 'border-slate-800'
          }`}
        >
          {/* Edit Layout Toolbar */}
          {editMode && (
            <div className="mb-3 flex items-center justify-between gap-1 rounded-lg bg-slate-950 px-2 py-1 border border-slate-800">
              <span className="text-[11px] font-medium text-indigo-300">
                {widget.label}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMoveWidget(widget.id, -1)}
                  title="Move up"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === zoneWidgets.length - 1}
                  onClick={() => onMoveWidget(widget.id, 1)}
                  title="Move down"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleZone(widget.id)}
                  title={
                    zone === 'sidebar'
                      ? 'Move to bottom row'
                      : 'Move to right sidebar'
                  }
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-indigo-300"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleVisibility(widget.id)}
                  title="Hide tile"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Widget 1: Daily Overview */}
          {widget.id === 'daily' && (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <SunMedium className="h-4 w-4 text-amber-400" />
                <span>Daily Overview</span>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                You have{' '}
                <strong className="text-slate-200">{todayEvents.length}</strong>{' '}
                events scheduled today.
              </p>
              <ul className="mt-2.5 space-y-1.5">
                {todayEvents.map((evt) => (
                  <li
                    key={evt.id}
                    className="flex items-center justify-between rounded-md bg-slate-950/70 px-2.5 py-1.5 text-xs"
                  >
                    <span className="truncate text-slate-200 pr-2">
                      {evt.title}
                    </span>
                    <span className="text-slate-400 shrink-0">
                      {evt.timeRange}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Widget 2: Upcoming Shifts */}
          {widget.id === 'shifts' && (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Briefcase className="h-4 w-4 text-indigo-400" />
                <span>Upcoming Shifts</span>
              </div>
              {upcomingShifts.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">No upcoming shifts.</p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {upcomingShifts.map((shift) => (
                    <li
                      key={shift.id}
                      className="rounded-md border border-slate-800/80 bg-slate-950/70 p-2.5 text-xs"
                    >
                      <div className="font-medium text-slate-100">
                        {shift.title}
                      </div>
                      <div className="mt-0.5 text-slate-400">
                        {shift.dateLabel} · {shift.timeRange}
                      </div>
                      {shift.location && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {shift.location}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {/* Widget 3: Tasks & Deadlines */}
          {widget.id === 'tasks' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Tasks &amp; Deadlines
                </span>
                <span className="text-[11px] text-slate-400">
                  {tasks.filter((t) => !t.completed).length} open
                </span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {tasks.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex w-full items-start gap-2 rounded-md bg-slate-950/70 p-2 text-left text-xs hover:bg-slate-900 transition-colors"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={
                            task.completed
                              ? 'line-through text-slate-500'
                              : 'text-slate-200 font-medium'
                          }
                        >
                          {task.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {task.dueLabel} · ~{task.estimatedMinutes} mins
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Widget 4: Travel & Buffers */}
          {widget.id === 'travel' && (
            <>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <Navigation className="h-4 w-4 text-cyan-400" />
                <span>Travel &amp; Buffers</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                {bufferEvents.map((evt) => (
                  <li
                    key={evt.id}
                    className="flex items-center justify-between rounded-md bg-slate-950/70 px-2.5 py-1.5"
                  >
                    <span className="truncate text-slate-300 pr-2">
                      {evt.title}
                    </span>
                    <span className="text-cyan-300 shrink-0">
                      +{evt.travelBufferMinutes}m buffer
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      ))}
    </div>
  );
}