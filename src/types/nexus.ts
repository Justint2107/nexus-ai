export type EventCategory =
  | 'shift'
  | 'study'
  | 'class'
  | 'appointment'
  | 'gym'
  | 'personal';

export type RecurrenceFrequency = 'daily' | 'weekly' | 'biweekly';

export interface NexusEvent {
  id: string;
  title: string;
  description?: string;
  category: EventCategory;
  dateISO: string; // YYYY-MM-DD format
  dateLabel: string;
  timeRange: string;
  startAt: string; // ISO timestamp
  endAt: string;   // ISO timestamp
  location?: string;
  travelBufferMinutes?: number;
  isFixed: boolean;
  priority: 'high' | 'medium' | 'low';
  sourceLabel: string;
  taskId?: string;
  recurringRuleId?: string;
  occurrenceDate?: string;
}

export interface NexusSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface NexusTask {
  id: string;
  title: string;
  description?: string;
  category: EventCategory;
  dueAt?: string; // ISO timestamp
  dueLabel: string;
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  subtasks: NexusSubtask[];
}

export interface RecurringRule {
  id: string;
  title: string;
  description?: string;
  category: EventCategory;
  location?: string;
  travelBufferMinutes: number;
  isFixed: boolean;
  priority: 'high' | 'medium' | 'low';
  sourceLabel: string;
  frequency: RecurrenceFrequency;
  daysOfWeek: number[]; // 0 = Sun, 1 = Mon .. 6 = Sat
  startTime: string; // HH:MM
  endTime: string;   // HH:MM
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD
  isActive: boolean;
}

export interface AcademicPeriod {
  id: string;
  name: string;
  periodType: 'term' | 'holiday' | 'custom';
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

export interface RecurringException {
  id: string;
  ruleId: string;
  exceptionDate: string; // YYYY-MM-DD
  action: 'skip' | 'override';
  overrideStartTime?: string;
  overrideEndTime?: string;
  reason?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposalSummary?: string;
}

export type ActiveSection = 'dashboard' | 'calendar' | 'tasks' | 'sources';