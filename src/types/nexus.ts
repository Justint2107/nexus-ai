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
  category: EventCategory;
  dateISO: string; // YYYY-MM-DD format
  dateLabel: string;
  timeRange: string;
  location?: string;
  travelBufferMinutes?: number;
  isFixed: boolean;
  priority: 'high' | 'medium' | 'low';
  sourceLabel: string;
}

export interface NexusTask {
  id: string;
  title: string;
  dueLabel: string;
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  proposalSummary?: string;
}

export type ActiveSection = 'dashboard' | 'calendar' | 'tasks' | 'sources';