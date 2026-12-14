'use client';

import { useState } from 'react';
import { Check, Eye, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { AiCompanionPanel } from '@/components/AiCompanionPanel';
import { CalendarPreview } from '@/components/CalendarPreview';
import { NexusSidebar } from '@/components/NexusSidebar';
import {
  SideOverviewPanel,
  WidgetConfig,
  WidgetId,
} from '@/components/SideOverviewPanel';
import { INITIAL_MESSAGES, MOCK_EVENTS, MOCK_TASKS } from '@/data/mockNexusData';
import { ActiveSection, ChatMessage, NexusTask } from '@/types/nexus';

const SECTION_TITLES: Record<ActiveSection, string> = {
  dashboard: 'Overview Dashboard',
  calendar: 'Schedule & Calendar',
  tasks: 'Tasks & Deadlines',
  sources: 'Event Sources',
};

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: 'daily', label: 'Daily Overview', zone: 'sidebar', visible: true },
  { id: 'shifts', label: 'Upcoming Shifts', zone: 'sidebar', visible: true },
  { id: 'tasks', label: 'Tasks & Deadlines', zone: 'sidebar', visible: true },
  { id: 'travel', label: 'Travel & Buffers', zone: 'bottom', visible: true },
];

export default function NexusHomePage() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [tasks, setTasks] = useState<NexusTask[]>(MOCK_TASKS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [aiOpen, setAiOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [widgets, setWidgets] = useState<WidgetConfig[]>(DEFAULT_WIDGETS);

  const initialDateISO = MOCK_EVENTS[0]?.dateISO ?? '2026-12-14';

  function handleToggleTask(taskId: string) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  }

  function handleSendMessage(userText: string, reply: ChatMessage) {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
    };
    setMessages((prev) => [...prev, userMsg, reply]);
  }

  function handleMoveWidget(id: WidgetId, direction: -1 | 1) {
    setWidgets((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target) return prev;

      const sameZone = prev.filter((w) => w.zone === target.zone && w.visible);
      const posInZone = sameZone.findIndex((w) => w.id === id);
      const swapTarget = sameZone[posInZone + direction];
      if (!swapTarget) return prev;

      const idxA = prev.findIndex((w) => w.id === id);
      const idxB = prev.findIndex((w) => w.id === swapTarget.id);
      const copy = [...prev];
      [copy[idxA], copy[idxB]] = [copy[idxB], copy[idxA]];
      return copy;
    });
  }

  function handleToggleZone(id: WidgetId) {
    setWidgets((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, zone: w.zone === 'sidebar' ? 'bottom' : 'sidebar' }
          : w
      )
    );
  }

  function handleToggleVisibility(id: WidgetId) {
    setWidgets((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  }

  const hiddenWidgets = widgets.filter((w) => !w.visible);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 text-slate-100">
      <NexusSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        aiOpen={aiOpen}
        onToggleAi={() => setAiOpen((prev) => !prev)}
      />

      <main className="flex-1 p-4 sm:p-6 max-w-[1800px] w-full mx-auto pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-400">
            {editMode ? (
              <span className="text-indigo-300 font-medium">
                Edit Layout Mode — use arrows on any tile to reorder or move between sidebar and bottom row.
              </span>
            ) : (
              <span>Welcome back to NEXUS</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {editMode && (
              <button
                type="button"
                onClick={() => setWidgets(DEFAULT_WIDGETS)}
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
            <CalendarPreview
              events={MOCK_EVENTS}
              activeSectionTitle={SECTION_TITLES[activeSection]}
              initialDateISO={initialDateISO}
            />

            <SideOverviewPanel
              widgets={widgets}
              zone="bottom"
              editMode={editMode}
              events={MOCK_EVENTS}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onMoveWidget={handleMoveWidget}
              onToggleZone={handleToggleZone}
              onToggleVisibility={handleToggleVisibility}
            />
          </div>

          <div className="xl:col-span-3">
            <SideOverviewPanel
              widgets={widgets}
              zone="sidebar"
              editMode={editMode}
              events={MOCK_EVENTS}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onMoveWidget={handleMoveWidget}
              onToggleZone={handleToggleZone}
              onToggleVisibility={handleToggleVisibility}
            />
          </div>
        </div>
      </main>

      <AiCompanionPanel
        isOpen={aiOpen}
        onToggleOpen={() => setAiOpen((prev) => !prev)}
        messages={messages}
        events={MOCK_EVENTS}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}