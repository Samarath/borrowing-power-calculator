'use client';

import { useState } from 'react';
import { Bot, Send, Sparkles, Wrench, AlertCircle } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from '@/lib/api';
import type { ChatMessage, ClientInputs } from '@/types/calculator';

interface AiAssistantPanelProps {
  inputs: ClientInputs;
  scenarioId?: string;
}

const STARTER_PROMPTS = [
  'Why can this client borrow more from one lender than the others?',
  'What if they paid off the existing loan completely?',
  'How much would the limit change if the credit card limit dropped to $5,000?',
  'Which input is holding this client back the most?',
];

export function AiAssistantPanel({
  inputs,
  scenarioId,
}: AiAssistantPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    setSending(true);

    try {
      const response = await api.askAi({
        question: trimmed,
        inputs,
        scenarioId,
        history: messages
          .filter((m) => !m.isError)
          .slice(-6)
          .map(({ role, content }) => ({
            role,
            content: content.slice(0, 4000),
          })),
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: response.answer,
          toolsCalled: response.toolsCalled,
        },
      ]);
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'AI assistant is temporarily unavailable. Your calculator still works normally.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: errorMessage,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendQuestion(draft);
  }

  return (
    <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Ask About This Scenario
            </h2>
            <p className="text-xs text-slate-500">
              Every what-if number is computed live by the backend calculator
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="text-xs font-medium text-slate-500 transition hover:text-slate-900"
          >
            Clear chat
          </button>
        )}
      </div>

      {/* Messages Area */}
      <div className="min-h-[260px] max-h-[420px] space-y-3 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Try asking a plain-English question about the current client
              profile:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendQuestion(prompt)}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-left text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  “{prompt}”
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : msg.isError
                      ? 'border border-red-200 bg-red-50 text-red-800'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    {msg.isError ? (
                      <span className="inline-flex items-center gap-1 text-red-700">
                        <AlertCircle className="h-3.5 w-3.5" />
                        Assistant unavailable
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Bot className="h-3.5 w-3.5" />
                        Broker Assistant
                      </span>
                    )}

                    {msg.toolsCalled && msg.toolsCalled.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        <Wrench className="h-3 w-3" />
                        Verified via{' '}
                        {Array.from(new Set(msg.toolsCalled)).join(', ')}
                      </span>
                    )}
                  </div>
                )}

                {msg.role === 'user' || msg.isError ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <div className="space-y-2 overflow-x-auto [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-100 [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-slate-200 [&_td]:px-2.5 [&_td]:py-1.5 [&_strong]:font-semibold">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content.replace(/<br\s*\/?>/gi, ' · ')}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
              Running calculator &amp; preparing explanation...
            </div>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-100 px-4 py-3"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={sending}
          placeholder="Ask a what-if question (e.g. What if credit card limits drop to $5,000?)"
          className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </section>
  );
}