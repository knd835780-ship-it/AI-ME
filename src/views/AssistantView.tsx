import React, { useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import {
  calculateBudgetUsage,
  calculateFinanceSummary,
  calculateGoalProgress,
  calculateHabitStats,
  computeEffectiveTaskStatus,
  getEventsForDate,
  getLocalDateStr,
  getMonthKey,
} from '../utils/lifeOsLogic';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS_EN = [
  'Analyze my daily productivity and overdue items',
  "Generate today's prioritized action plan",
  'Analyze my spending patterns and budget health',
  'Summarize my active goals and habit streaks',
];

const QUICK_PROMPTS_VI = [
  'Phân tích năng suất hôm nay và các việc quá hạn',
  'Lập kế hoạch hành động ưu tiên cho hôm nay',
  'Phân tích chi tiêu và tình trạng ngân sách tháng',
  'Tổng hợp tiến độ mục tiêu và chuỗi thói quen',
];

export function AssistantView() {
  const { state, copy } = useLifeOs();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = getLocalDateStr();
  const monthKey = getMonthKey(today);

  const workspaceContext = useMemo(() => {
    const finance = calculateFinanceSummary(state.transactions, monthKey);
    const budgets = calculateBudgetUsage(state.budgets, state.transactions, monthKey);
    return {
      date: today,
      currency: state.profile.currency,
      tasks: state.tasks.map((t) => ({
        title: t.title,
        category: t.category,
        priority: t.priority,
        status: computeEffectiveTaskStatus(t, today),
        dueDate: t.dueDate,
      })),
      financeSummary: {
        monthlyIncome: finance.monthlyIncome,
        monthlyExpenses: finance.monthlyExpenses,
        balance: finance.balance,
        savingsRate: finance.savingsRate,
        topCategories: finance.categoryBreakdown.slice(0, 5),
      },
      budgets: budgets.map((b) => ({
        category: b.budget.category,
        spent: b.spent,
        limit: b.budget.monthlyLimit,
        status: b.status,
      })),
      todaysEvents: getEventsForDate(state.events, today).map((e) => ({
        title: e.title,
        startTime: e.startTime,
        endTime: e.endTime,
        category: e.category,
      })),
      goals: state.goals.map((g) => ({
        title: g.title,
        horizon: g.horizon,
        progress: calculateGoalProgress(g),
        deadline: g.deadline,
        status: g.status,
      })),
      habits: state.habits.map((h) => {
        const stats = calculateHabitStats(h, today);
        return {
          title: h.title,
          currentStreak: stats.currentStreak,
          weeklyCount: stats.weeklyCount,
          targetPerWeek: h.targetPerWeek,
          doneToday: h.completedDates.includes(today),
        };
      }),
    };
  }, [state, today, monthKey]);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          context: workspaceContext,
          language: state.profile.language,
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Assistant request failed.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach assistant service.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = state.profile.language === 'vi' ? QUICK_PROMPTS_VI : QUICK_PROMPTS_EN;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {copy.assistant.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {copy.assistant.subtitle}
        </p>
      </header>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-4 min-h-[540px]">
        {/* Quick Prompt Buttons */}
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => void sendMessage(prompt)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="flex-1 overflow-y-auto space-y-4 py-2 border-y border-slate-100 dark:border-slate-800">
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Ask for a daily plan, spending audit, or goal check-in.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Insights are grounded in your current tasks, transactions, budgets, events, goals, and habits.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}
          {loading && (
            <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
              {copy.assistant.thinking}
            </p>
          )}
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.assistant.askPlaceholder}
            aria-label={copy.assistant.askPlaceholder}
            className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            {copy.assistant.send}
          </button>
        </form>
      </div>
    </div>
  );
}
