export type EventCategory =
  | 'shift'
  | 'study'
  | 'class'
  | 'appointment'
  | 'gym'
  | 'personal';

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

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposalSummary?: string;
}

export type ActiveSection = 'dashboard' | 'calendar' | 'tasks' | 'sources';