import React, { useEffect, useRef, useState } from 'react';
import { Send, Plus, Trash2, Check, X, AlertCircle } from 'lucide-react';
import { api, getErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const SUGGESTED_QUESTIONS = [
  'What workout should I do today?',
  'Why has my weight not changed this week?',
  'How much protein did I consume yesterday?',
  'Compare my workout performance this month with last month.',
  'Should I take a rest day today?',
  'Am I progressing toward my target weight?',
];

export default function AiCoachPage() {
  const { systemHealth } = useAuth();
  const { showToast, confirmDialog } = useToast();

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const res = await api.get('/ai-coach/conversations');
      const list = res.data.conversations || [];
      setConversations(list);
      if (list.length > 0 && !activeId) {
        setActiveId(list[0]._id);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to load AI Coach conversations.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const activeConv = conversations.find((c) => c._id === activeId) || null;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeConv?.messages?.length, sending]);

  const handleNewConversation = async () => {
    try {
      const res = await api.post('/ai-coach/conversations', { title: 'New Coaching Thread' });
      const created = res.data.conversation;
      setConversations((prev) => [created, ...prev]);
      setActiveId(created._id);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not start new conversation.'), 'error');
    }
  };

  const handleDeleteConversation = async (id: string) => {
    const ok = await confirmDialog({
      title: 'Clear Coaching Thread?',
      description: 'This permanently deletes this conversation history from your account.',
      confirmLabel: 'Clear Chat',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/ai-coach/conversations/${id}`);
      const remaining = conversations.filter((c) => c._id !== id);
      setConversations(remaining);
      setActiveId(remaining[0]?._id || null);
      showToast('Conversation cleared.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete conversation.'), 'error');
    }
  };

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    try {
      let targetId = activeId;
      if (!targetId) {
        const createdRes = await api.post('/ai-coach/conversations', {
          title: trimmed.slice(0, 50),
        });
        const created = createdRes.data.conversation;
        setConversations((prev) => [created, ...prev]);
        setActiveId(created._id);
        targetId = created._id;
      }

      setInput('');
      const res = await api.post(`/ai-coach/conversations/${targetId}/messages`, {
        message: trimmed,
      });
      const updatedConv = res.data.conversation;
      setConversations((prev) => prev.map((c) => (c._id === updatedConv._id ? updatedConv : c)));
    } catch (err) {
      showToast(getErrorMessage(err, 'FitForge AI Coach could not respond right now.'), 'error');
    } finally {
      setSending(false);
    }
  };

  const handleConfirmAction = async (messageId: string, actionTitle: string) => {
    if (!activeConv) return;
    const ok = await confirmDialog({
      title: `Confirm Coach Suggestion: ${actionTitle}`,
      description: 'FitForge will update your records with this recommendation. No data changes without your confirmation.',
      confirmLabel: 'Apply Change',
    });
    if (!ok) return;

    try {
      const res = await api.post(
        `/ai-coach/conversations/${activeConv._id}/actions/${messageId}/confirm`
      );
      setConversations((prev) =>
        prev.map((c) => (c._id === res.data.conversation._id ? res.data.conversation : c))
      );
      showToast(res.data.message || 'Action applied.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to apply suggested action.'), 'error');
    }
  };

  const handleDismissAction = async (messageId: string) => {
    if (!activeConv) return;
    try {
      const res = await api.post(
        `/ai-coach/conversations/${activeConv._id}/actions/${messageId}/dismiss`
      );
      setConversations((prev) =>
        prev.map((c) => (c._id === res.data.conversation._id ? res.data.conversation : c))
      );
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to dismiss suggestion.'), 'error');
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 h-[calc(100vh-10rem)] min-h-[540px]">
      {/* Thread Sidebar */}
      <div className="lg:col-span-4 xl:col-span-3 rounded-xl bg-[#171E19] border border-[#26332B] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#26332B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <img
              src="/src/assets/images/fitforge_coach_emblem_1796038542328.jpg"
              alt="FitForge Coach"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover bg-[#090B0A]"
            />
            <div>
              <h2 className="font-display text-sm font-bold text-[#F5F7F5]">AI Coach</h2>
              <p className="text-[11px] text-[#929B94]">Grounded in your logs</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNewConversation}
            className="p-2 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878]"
            aria-label="New conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="p-4 text-xs text-[#929B94]">Loading threads...</div>
          ) : conversations.length === 0 ? (
            <div className="p-4 text-xs text-[#929B94]">
              No previous conversations. Ask a question to start.
            </div>
          ) : (
            conversations.map((c) => (
              <div
                key={c._id}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs cursor-pointer transition-colors ${
                  c._id === activeId
                    ? 'bg-[#111613] border border-[#78E6A0]/50 text-[#F5F7F5]'
                    : 'text-[#929B94] hover:bg-[#111613]/60 border border-transparent'
                }`}
                onClick={() => setActiveId(c._id)}
              >
                <span className="truncate font-medium">{c.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(c._id);
                  }}
                  className="text-[#929B94] hover:text-rose-400 shrink-0"
                  aria-label="Clear conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Viewport */}
      <div className="lg:col-span-8 xl:col-span-9 rounded-xl bg-[#171E19] border border-[#26332B] flex flex-col overflow-hidden">
        {systemHealth && !systemHealth.aiCoachConfigured && (
          <div className="bg-[#111613] border-b border-[#26332B] px-4 py-3 flex items-center gap-2.5 text-xs text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              GEMINI_API_KEY is not configured on the server. Add your Gemini API key in .env or Secrets to activate FitForge AI Coach responses.
            </span>
          </div>
        )}

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {!activeConv || activeConv.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center max-w-xl mx-auto text-center">
              <img
                src="/src/assets/images/fitforge_coach_emblem_1796038542328.jpg"
                alt="FitForge AI Coach"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-xl object-cover mb-4 border border-[#26332B]"
              />
              <h3 className="font-display text-xl font-bold text-[#F5F7F5]">FitForge AI Coach</h3>
              <p className="text-xs sm:text-sm text-[#929B94] mt-2 leading-relaxed">
                Ask about today&apos;s workout, nutrition gaps, weight plateaus, or recovery readiness. Every answer references your real MongoDB records and explains why.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessageText(q)}
                    className="px-3 py-2 rounded-lg bg-[#111613] border border-[#26332B] hover:border-[#78E6A0] text-xs text-[#F5F7F5] text-left transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            activeConv.messages.map((msg: any, idx: number) => (
              <div
                key={msg._id || idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#78E6A0] text-[#090B0A] font-medium'
                      : 'bg-[#111613] border border-[#26332B] text-[#F5F7F5]'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Confirmation-Gated Suggested Action */}
                {msg.role === 'assistant' && msg.suggestedAction && (
                  <div className="mt-2 max-w-[85%] rounded-xl bg-[#090B0A] border border-[#78E6A0]/40 p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#78E6A0]">
                      Suggested Adjustment: {msg.suggestedAction.title}
                    </div>
                    <p className="text-xs text-[#929B94]">{msg.suggestedAction.summary}</p>
                    {msg.actionStatus === 'pending' ? (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleConfirmAction(msg._id, msg.suggestedAction.title)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#78E6A0] text-[#090B0A] text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirm & Apply</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDismissAction(msg._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#26332B] text-xs text-[#929B94]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Dismiss</span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] font-mono text-[#929B94] capitalize">
                        Status: {msg.actionStatus}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div className="flex items-start">
              <div className="rounded-xl bg-[#111613] border border-[#26332B] px-4 py-3 text-xs text-[#929B94]">
                Reviewing your training, nutrition, and recovery records...
              </div>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessageText(input);
          }}
          className="p-4 border-t border-[#26332B] bg-[#111613] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask FitForge AI Coach about your workouts, macros, weight, or recovery..."
            className="flex-1 rounded-lg bg-[#090B0A] border border-[#26332B] px-3.5 py-2.5 text-sm text-[#F5F7F5] placeholder-[#929B94]/60 focus:outline-none focus:border-[#78E6A0]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#78E6A0] text-[#090B0A] hover:bg-[#35C878] disabled:opacity-50 text-sm font-semibold"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
