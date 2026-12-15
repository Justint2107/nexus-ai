'use client';

import {
  Bot,
  CalendarDays,
  CheckSquare,
  Database,
  LayoutDashboard,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { ActiveSection } from '@/types/nexus';

interface NexusSidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  userEmail?: string;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: ActiveSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: 'Schedule', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'sources', label: 'Sources', icon: Database },
];

export function NexusSidebar({
  activeSection,
  onSelectSection,
  aiOpen,
  onToggleAi,
  userEmail,
  onSignOut,
}: NexusSidebarProps) {
  return (
    <aside className="flex flex-row md:flex-col items-center md:items-stretch justify-between border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/90 px-3 py-2.5 md:w-52 md:p-4 shrink-0">
      <div className="flex items-center gap-2.5 md:mb-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-400">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <span className="text-base font-semibold tracking-wide text-slate-100">
            NEXUS
          </span>
          <p className="hidden md:block text-[11px] text-emerald-400">
            Supabase Connected
          </p>
        </div>
      </div>

      <nav className="flex flex-row md:flex-col gap-1" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 md:flex-col md:items-stretch md:mt-auto md:pt-4 md:border-t md:border-slate-800/80">
        <button
          type="button"
          onClick={onToggleAi}
          className="flex items-center justify-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
        >
          <Bot className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">
            {aiOpen ? 'Close Copilot' : 'NEXUS Copilot'}
          </span>
        </button>

        {userEmail && (
          <div className="hidden md:block rounded-lg bg-slate-900/70 border border-slate-800/80 px-2.5 py-2">
            <p className="truncate text-[11px] text-slate-400" title={userEmail}>
              {userEmail}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onSignOut}
          title="Sign out"
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-400 hover:border-rose-500/30 hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}