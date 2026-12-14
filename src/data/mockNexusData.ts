import { ChatMessage, NexusEvent, NexusTask } from '@/types/nexus';

function toLocalISODate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const MOCK_EVENTS: NexusEvent[] = [
  {
    id: 'evt-1',
    title: 'Biology Revision — Cell Respiration',
    category: 'study',
    dateISO: toLocalISODate(0),
    dateLabel: 'Today',
    timeRange: '10:00 – 12:00',
    location: 'Home Desk',
    isFixed: false,
    priority: 'high',
    sourceLabel: 'Manual',
  },
  {
    id: 'evt-2',
    title: 'Dental Checkup',
    category: 'appointment',
    dateISO: toLocalISODate(0),
    dateLabel: 'Today',
    timeRange: '14:30 – 15:30',
    location: 'City Health Clinic',
    travelBufferMinutes: 25,
    isFixed: true,
    priority: 'high',
    sourceLabel: 'Google Calendar',
  },
  {
    id: 'evt-3',
    title: 'Evening Gym Session',
    category: 'gym',
    dateISO: toLocalISODate(0),
    dateLabel: 'Today',
    timeRange: '17:30 – 18:45',
    location: 'Campus Fitness Centre',
    travelBufferMinutes: 15,
    isFixed: false,
    priority: 'medium',
    sourceLabel: 'Manual',
  },
  {
    id: 'evt-4',
    title: 'Retail Floor Shift',
    category: 'shift',
    dateISO: toLocalISODate(3),
    dateLabel: 'In 3 days',
    timeRange: '16:00 – 21:00',
    location: 'High Street Store',
    travelBufferMinutes: 20,
    isFixed: true,
    priority: 'high',
    sourceLabel: 'Imported Shift',
  },
  {
    id: 'evt-5',
    title: 'Computer Science Lecture',
    category: 'class',
    dateISO: toLocalISODate(4),
    dateLabel: 'In 4 days',
    timeRange: '09:30 – 11:00',
    location: 'Block B, Room 204',
    travelBufferMinutes: 20,
    isFixed: true,
    priority: 'high',
    sourceLabel: 'Timetable',
  },
  {
    id: 'evt-6',
    title: 'Weekend Shift',
    category: 'shift',
    dateISO: toLocalISODate(5),
    dateLabel: 'In 5 days',
    timeRange: '11:00 – 17:00',
    location: 'High Street Store',
    travelBufferMinutes: 20,
    isFixed: true,
    priority: 'high',
    sourceLabel: 'Imported Shift',
  },
  {
    id: 'evt-7',
    title: 'Physics Mock Paper Review',
    category: 'study',
    dateISO: toLocalISODate(8),
    dateLabel: 'Next week',
    timeRange: '13:00 – 15:00',
    location: 'Library Quiet Zone',
    isFixed: false,
    priority: 'high',
    sourceLabel: 'Manual',
  },
  {
    id: 'evt-8',
    title: 'Evening Shift',
    category: 'shift',
    dateISO: toLocalISODate(11),
    dateLabel: 'Next week',
    timeRange: '17:00 – 21:30',
    location: 'High Street Store',
    travelBufferMinutes: 20,
    isFixed: true,
    priority: 'high',
    sourceLabel: 'Imported Shift',
  },
  {
    id: 'evt-9',
    title: 'Strength & Cardio Session',
    category: 'gym',
    dateISO: toLocalISODate(15),
    dateLabel: 'Week 3',
    timeRange: '18:00 – 19:15',
    location: 'Campus Fitness Centre',
    isFixed: false,
    priority: 'medium',
    sourceLabel: 'Manual',
  },
];

export const MOCK_TASKS: NexusTask[] = [
  {
    id: 'tsk-1',
    title: 'Complete Past Paper Set 3',
    dueLabel: 'Due in 2 days',
    estimatedMinutes: 90,
    priority: 'high',
    completed: false,
  },
  {
    id: 'tsk-2',
    title: 'Organise Lab Notes',
    dueLabel: 'Due Friday',
    estimatedMinutes: 45,
    priority: 'medium',
    completed: false,
  },
  {
    id: 'tsk-3',
    title: 'Renew Bus Pass',
    dueLabel: 'Due Sunday',
    estimatedMinutes: 15,
    priority: 'low',
    completed: true,
  },
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    role: 'assistant',
    content:
      'Hi! I am your NEXUS companion (currently running in UI preview mode with sample data). Ask me about your day, upcoming shifts, or how you might fit in study time.',
  },
];