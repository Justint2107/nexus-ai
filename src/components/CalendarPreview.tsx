'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Lock,
  MapPin,
  Plus,
  Repeat,
  Sun,
} from 'lucide-react';
import { AcademicPeriod, EventCategory, NexusEvent } from '@/types/nexus';

interface CalendarPreviewProps {
  events: NexusEvent[];
  periods?: AcademicPeriod[];
  activeSectionTitle: string;
  initialDateISO: string;
  onAddEventClick: (dateISO: string) => void;
  onEditEventClick: (event: NexusEvent) => void;
}

type ViewMode = 'Day' | '7-Day' | '3-Week' | 'Month';

const CATEGORY_STYLES: Record<
  EventCategory,
  { borderLeft: string; pillBg: string; dot: string; label: string }
> = {
  shift: {
    borderLeft: 'border-l-4 border-l-amber-400',
    pillBg: 'bg-amber-500/15 text-amber-100 border-l-4 border-l-amber-400',
    dot: 'bg-amber-400',
    label: 'Work Shift',
  },
  study: {
    borderLeft: 'border-l-4 border-l-purple-400',
    pillBg: 'bg-purple-500/15 text-purple-100 border-l-4 border-l-purple-400',
    dot: 'bg-purple-400',
    label: 'Revision',
  },
  class: {
    borderLeft: 'border-l-4 border-l-sky-400',
    pillBg: 'bg-sky-500/15 text-sky-100 border-l-4 border-l-sky-400',
    dot: 'bg-sky-400',
    label: 'Timetable',
  },
  appointment: {
    borderLeft: 'border-l-4 border-l-rose-400',
    pillBg: 'bg-rose-500/15 text-rose-100 border-l-4 border-l-rose-400',
    dot: 'bg-rose-400',
    label: 'Appointment',
  },
  gym: {
    borderLeft: 'border-l-4 border-l-emerald-400',
    pillBg: 'bg-emerald-500/15 text-emerald-100 border-l-4 border-l-emerald-400',
    dot: 'bg-emerald-400',
    label: 'Gym & Exercise',
  },
  personal: {
    borderLeft: 'border-l-4 border-l-indigo-400',
    pillBg: 'bg-indigo-500/15 text-indigo-100 border-l-4 border-l-indigo-400',
    dot: 'bg-indigo-400',
    label: 'Personal',
  },
};

const VIEW_MODES: ViewMode[] = ['Day', '7-Day', '3-Week', 'Month'];
const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

function formatISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function CalendarPreview({
  events,
  periods = [],
  activeSectionTitle,
  initialDateISO,
  onAddEventClick,
  onEditEventClick,
}: CalendarPreviewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('3-Week');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    parseISODate(initialDateISO)
  );

  const todayISO = initialDateISO;

  const filteredEvents = useMemo(
    () =>
      selectedCategory === 'all'
        ? events
        : events.filter((evt) => evt.category === selectedCategory),
    [events, selectedCategory]
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, NexusEvent[]> = {};
    for (const evt of filteredEvents) {
      if (!map[evt.dateISO]) map[evt.dateISO] = [];
      map[evt.dateISO].push(evt);
    }
    return map;
  }, [filteredEvents]);

  function getPeriodForDate(iso: string): AcademicPeriod | undefined {
    // Prefer holiday highlight over term if overlapping
    return (
      periods.find(
        (p) => p.periodType === 'holiday' && iso >= p.startDate && iso <= p.endDate
      ) ?? periods.find((p) => iso >= p.startDate && iso <= p.endDate)
    );
  }

  function handleNavigate(direction: -1 | 1) {
    if (viewMode === 'Day') {
      setAnchorDate((prev) => addDays(prev, direction));
    } else if (viewMode === '7-Day') {
      setAnchorDate((prev) => addDays(prev, direction * 7));
    } else if (viewMode === '3-Week') {
      setAnchorDate((prev) => addDays(prev, direction * 21));
    } else {
      setAnchorDate((prev) => {
        const next = new Date(prev);
        next.setMonth(next.getMonth() + direction);
        return next;
      });
    }
  }

  function handleJumpToday() {
    setAnchorDate(parseISODate(initialDateISO));
  }

  const headerDateTitle = useMemo(() => {
    if (viewMode === 'Day') {
      return anchorDate.toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
      });
    }
    return anchorDate.toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
    });
  }, [anchorDate, viewMode]);

  const weeksGrid = useMemo(() => {
    if (viewMode === '7-Day') {
      const monday = getMondayOfWeek(anchorDate);
      return [Array.from({ length: 7 }, (_, i) => addDays(monday, i))];
    }
    if (viewMode === '3-Week') {
      const monday = getMondayOfWeek(anchorDate);
      return [0, 1, 2].map((weekIdx) =>
        Array.from({ length: 7 }, (_, dayIdx) =>
          addDays(monday, weekIdx * 7 + dayIdx)
        )
      );
    }
    const firstOfMonth = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      1
    );
    const startMonday = getMondayOfWeek(firstOfMonth);
    return [0, 1, 2, 3, 4].map((weekIdx) =>
      Array.from({ length: 7 }, (_, dayIdx) =>
        addDays(startMonday, weekIdx * 7 + dayIdx)
      )
    );
  }, [anchorDate, viewMode]);

  const anchorISO = formatISO(anchorDate);
  const dayEvents = eventsByDate[anchorISO] ?? [];
  const activeDayPeriod = getPeriodForDate(anchorISO);

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{activeSectionTitle}</span>
          </div>
          <h1 className="mt-0.5 text-lg sm:text-xl font-semibold text-slate-100 truncate">
            {headerDateTitle}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          <button
            type="button"
            onClick={() => onAddEventClick(anchorISO)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            New Event
          </button>

          <div className="flex items-center rounded-lg bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => handleNavigate(-1)}
              aria-label="Previous period"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleNavigate(1)}
              aria-label="Next period"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
            {VIEW_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
            selectedCategory === 'all'
              ? 'bg-slate-800 text-slate-100 border-slate-600'
              : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
          }`}
        >
          All ({events.length})
        </button>
        {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
              selectedCategory === cat
                ? 'bg-slate-800 text-slate-100 border-slate-600'
                : 'bg-slate-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${CATEGORY_STYLES[cat].dot}`} />
            {CATEGORY_STYLES[cat].label}
          </button>
        ))}
      </div>

      {viewMode === 'Day' && (
        <div className="mt-4">
          {activeDayPeriod && (
            <div
              className={`mb-3 flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs ${
                activeDayPeriod.periodType === 'holiday'
                  ? 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                  : 'border-sky-500/40 bg-sky-950/35 text-sky-200'
              }`}
            >
              <Sun className="h-4 w-4 shrink-0" />
              <span>
                <strong>{activeDayPeriod.name}</strong> ({activeDayPeriod.startDate} →{' '}
                {activeDayPeriod.endDate})
              </span>
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-200">
              {anchorDate.toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'short',
              })}
            </h2>
            <span className="text-xs text-slate-400">
              {dayEvents.length} {dayEvents.length === 1 ? 'item' : 'items'} · click any item to edit
            </span>
          </div>

          <div className="space-y-2.5">
            {dayEvents.map((evt) => {
              const style = CATEGORY_STYLES[evt.category];
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => onEditEventClick(evt)}
                  className={`w-full text-left flex items-center justify-between gap-4 rounded-lg border border-slate-800/90 bg-slate-950/85 px-4 py-3 hover:border-indigo-500/50 transition-colors ${style.borderLeft}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-100 truncate">
                        {evt.title}
                      </h3>
                      {evt.isFixed ? (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300 shrink-0">
                          <Lock className="h-2.5 w-2.5" /> Fixed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-indigo-950/80 px-1.5 py-0.5 text-[10px] text-indigo-300 shrink-0">
                          <Repeat className="h-2.5 w-2.5" /> Flexible
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wide text-slate-400">
                      <span>{evt.sourceLabel}</span>
                      {evt.location && (
                        <span className="inline-flex items-center gap-1 normal-case tracking-normal text-slate-500">
                          · <MapPin className="h-3 w-3" /> {evt.location}
                        </span>
                      )}
                      {evt.travelBufferMinutes && evt.travelBufferMinutes > 0 && (
                        <span className="normal-case tracking-normal text-amber-400/90">
                          · +{evt.travelBufferMinutes}m buffer
                        </span>
                      )}
                    </div>
                    {evt.description && (
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                        {evt.description}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs sm:text-sm font-medium text-slate-300 tabular-nums">
                      {evt.timeRange}
                    </span>
                  </div>
                </button>
              );
            })}

            {dayEvents.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                No commitments scheduled for this day. Click{' '}
                <button
                  type="button"
                  onClick={() => onAddEventClick(anchorISO)}
                  className="text-indigo-400 underline hover:text-indigo-300"
                >
                  + New Event
                </button>{' '}
                to add one.
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode !== 'Day' && (
        <div className="mt-4 overflow-x-auto">
          <div className="min-w-[680px]">
            <div
              className={`grid gap-1.5 mb-1.5 ${
                viewMode === '3-Week'
                  ? 'grid-cols-[44px_repeat(7,minmax(0,1fr))]'
                  : 'grid-cols-7'
              }`}
            >
              {viewMode === '3-Week' && (
                <div className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500 py-1">
                  W
                </div>
              )}
              {WEEKDAYS.map((dayName) => (
                <div
                  key={dayName}
                  className="text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400 py-1"
                >
                  {dayName}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              {weeksGrid.map((weekDays, weekIdx) => (
                <div
                  key={weekIdx}
                  className={`grid gap-1.5 ${
                    viewMode === '3-Week'
                      ? 'grid-cols-[44px_repeat(7,minmax(0,1fr))]'
                      : 'grid-cols-7'
                  }`}
                >
                  {viewMode === '3-Week' && (
                    <div className="flex items-center justify-center rounded-lg border border-slate-800/70 bg-slate-950/40 text-xs font-bold text-indigo-400">
                      W{weekIdx + 1}
                    </div>
                  )}

                  {weekDays.map((dateObj) => {
                    const iso = formatISO(dateObj);
                    const isToday = iso === todayISO;
                    const isCurrentMonth =
                      dateObj.getMonth() === anchorDate.getMonth();
                    const cellEvents = eventsByDate[iso] ?? [];
                    const period = getPeriodForDate(iso);
                    const isHoliday = period?.periodType === 'holiday';

                    const minHeightClass =
                      viewMode === '7-Day'
                        ? 'min-h-[220px]'
                        : viewMode === '3-Week'
                        ? 'min-h-[135px]'
                        : 'min-h-[96px]';

                    const maxVisible =
                      viewMode === '7-Day' ? 6 : viewMode === '3-Week' ? 4 : 2;

                    const dateBadgeText =
                      isToday || dateObj.getDate() === 1
                        ? dateObj.toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                          })
                        : String(dateObj.getDate());

                    return (
                      <div
                        key={iso}
                        onClick={() => {
                          setAnchorDate(dateObj);
                          setViewMode('Day');
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            setAnchorDate(dateObj);
                            setViewMode('Day');
                          }
                        }}
                        title="Click to open Day view"
                        className={`cursor-pointer flex flex-col items-stretch text-left rounded-lg border p-2 transition-colors ${minHeightClass} ${
                          isToday
                            ? 'border-sky-500/60 bg-slate-950/90'
                            : isHoliday
                            ? 'border-amber-500/35 bg-amber-950/20 hover:border-amber-400/60'
                            : 'border-slate-800/90 bg-slate-950/65 hover:border-slate-700'
                        } ${
                          viewMode === 'Month' && !isCurrentMonth
                            ? 'opacity-45'
                            : ''
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-1">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isToday
                                ? 'bg-sky-500 text-slate-950'
                                : 'text-slate-300'
                            }`}
                          >
                            {dateBadgeText}
                          </span>

                          {period && (
                            <span
                              className={`truncate rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                                isHoliday
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-sky-500/15 text-sky-300'
                              }`}
                            >
                              {period.name}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 overflow-hidden">
                          {cellEvents.slice(0, maxVisible).map((evt) => {
                            const style = CATEGORY_STYLES[evt.category];
                            const startTime = evt.timeRange.split(' – ')[0];
                            return (
                              <div
                                key={evt.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditEventClick(evt);
                                }}
                                title="Click to edit event"
                                className={`truncate rounded px-1.5 py-1 text-[11px] leading-tight hover:brightness-125 ${style.pillBg}`}
                              >
                                <span className="font-semibold opacity-90 mr-1">
                                  {startTime}
                                </span>
                                <span>{evt.title}</span>
                              </div>
                            );
                          })}
                          {cellEvents.length > maxVisible && (
                            <div className="text-[11px] font-medium text-indigo-400 px-1 pt-0.5">
                              +{cellEvents.length - maxVisible} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}