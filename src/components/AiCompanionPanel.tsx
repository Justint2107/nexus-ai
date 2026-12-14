'use client';

import { FormEvent, useState } from 'react';
import { MessageSquare, Send, ShieldCheck, Sparkles, X } from 'lucide-react';
import { ChatMessage, NexusEvent } from '@/types/nexus';

interface AiCompanionPanelProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  messages: ChatMessage[];
  events: NexusEvent[];
  onSendMessage: (userText: string, reply: ChatMessage) => void;
}

function buildMockAssistantReply(prompt: string, events: NexusEvent[]): ChatMessage {
  const lower = prompt.toLowerCase();

  if (lower.includes('shift')) {
    const shifts = events.filter((e) => e.category === 'shift');
    const summary = shifts.length
      ? shifts.map((s) => `${s.title} (${s.dateLabel}, ${s.timeRange})`).join('; ')
      : 'no shifts in the current sample schedule';
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: `Based on your sample schedule, here is what I see for shifts: ${summary}. Once Gemini and Supabase are connected in Phases 3 and 7, I will read live database records.`,
    };
  }

  if (lower.includes('revise') || lower.includes('study') || lower.includes('free')) {
    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content:
        'Looking at today’s sample commitments, you have a gap between 12:00 and 14:30 before your Dental Checkup (which includes a 25-minute travel buffer).',
      proposalSummary:
        'Proposal (Preview Only): Add a 90-minute study block from 12:15 to 13:45 today. No changes are made until the scheduling engine and approval flow are built.',
    };
  }

  return {
    id: `msg-${Date.now()}`,
    role: 'assistant',
    content:
      'I noted your message in preview mode. In NEXUS, I will interpret requests and propose options, while the backend scheduling engine checks availability and asks for your approval before changing your calendar.',
  };
}

export function AiCompanionPanel({
  isOpen,
  onToggleOpen,
  messages,
  events,
  onSendMessage,
}: AiCompanionPanelProps) {
  const [input, setInput] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const reply = buildMockAssistantReply(trimmed, events);
    onSendMessage(trimmed, reply);
    setInput('');
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Expanded Chat Window */}
      {isOpen && (
        <div className="mb-3 flex h-[440px] w-[340px] sm:w-[380px] flex-col rounded-2xl border border-slate-700/80 bg-slate-950/95 shadow-2xl backdrop-blur">
          <div className="flex items-center justify-between rounded-t-2xl border-b border-slate-800 bg-slate-900/90 px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">
                NEXUS Copilot
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span
                title="AI proposes actions; backend & approval protect your schedule"
                className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300"
              >
                <ShieldCheck className="h-3 w-3 text-emerald-400" />
                Guarded
              </span>
              <button
                type="button"
                onClick={onToggleOpen}
                aria-label="Close NEXUS Copilot"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-8 bg-indigo-600 text-white'
                    : 'mr-3 bg-slate-900 border border-slate-800 text-slate-200'
                }`}
              >
                <p>{msg.content}</p>
                {msg.proposalSummary && (
                  <div className="mt-2 rounded-lg border border-indigo-500/30 bg-indigo-950/50 p-2 text-[11px] text-indigo-200">
                    {msg.proposalSummary}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t border-slate-800 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your schedule..."
              className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="flex items-center justify-center rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Circular Launcher Button */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label={isOpen ? 'Close AI assistant' : 'Open AI assistant'}
        className="flex h-13 w-13 items-center justify-center rounded-full border-2 border-sky-400 bg-sky-950 text-white shadow-lg shadow-sky-950/50 hover:bg-sky-900 transition-transform hover:scale-105"
      >
        {isOpen ? (
          <X className="h-5 w-5 text-sky-300" />
        ) : (
          <MessageSquare className="h-5 w-5 text-sky-300" />
        )}
      </button>
    </div>
  );
}