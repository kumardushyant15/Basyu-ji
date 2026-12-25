import React, { useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  CalendarPlus,
  CheckCircle2,
  Flame,
  History,
  Trash2,
} from 'lucide-react';
import { ACTIVE_EXAM, getSubjectMeta, SUBJECTS } from '../data/examsAndAnalysis';
import { QUESTION_MAP } from '../data/questions';
import {
  buildReminderIcs,
  formatClock,
  getNextReminderLabel,
} from '../lib/examEngine';
import {
  BookmarkRecord,
  ExamAttempt,
  ReminderSettings,
  SubjectId,
} from '../types/exam';

interface RemindersViewProps {
  reminders: ReminderSettings;
  bookmarks: BookmarkRecord[];
  attempts: ExamAttempt[];
  onSaveReminders: (next: ReminderSettings) => void;
  onRemoveBookmark: (questionId: string) => void;
  onOpenAttempt: (attempt: ExamAttempt) => void;
  onTriggerTestAlert: () => void;
}

const DAY_LABELS = [
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
  { id: 0, short: 'Sun' },
];

export const RemindersView: React.FC<RemindersViewProps> = ({
  reminders,
  bookmarks,
  attempts,
  onSaveReminders,
  onRemoveBookmark,
  onOpenAttempt,
  onTriggerTestAlert,
}) => {
  const [draft, setDraft] = useState<ReminderSettings>(reminders);
  const [savedBanner, setSavedBanner] = useState('');
  const [notifStatus, setNotifStatus] = useState<string>('default');
  const [expandedBookmarkId, setExpandedBookmarkId] = useState<string | null>(null);

  useEffect(() => {
    setDraft(reminders);
  }, [reminders]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifStatus(Notification.permission);
    } else {
      setNotifStatus('unsupported');
    }
  }, []);

  const toggleDay = (dayId: number) => {
    setDraft((prev) => {
      const exists = prev.days.includes(dayId);
      const nextDays = exists
        ? prev.days.filter((d) => d !== dayId)
        : [...prev.days, dayId];
      return { ...prev, days: nextDays };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedScore = Math.min(300, Math.max(50, Math.round(draft.targetScore || 200)));
    const next: ReminderSettings = {
      ...draft,
      targetScore: clampedScore,
      updatedAtMs: Date.now(),
    };
    onSaveReminders(next);
    setSavedBanner('Daily reminder preferences saved.');
    window.setTimeout(() => setSavedBanner(''), 4000);
  };

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onTriggerTestAlert();
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifStatus(result);
      if (result === 'granted') {
        new Notification('200 / 200 Score Reminder Enabled', {
          body: `Daily practice alert set for ${draft.time}.`,
        });
      } else {
        onTriggerTestAlert();
      }
    } catch {
      onTriggerTestAlert();
    }
  };

  const handleDownloadIcs = () => {
    const ics = buildReminderIcs(draft, ACTIVE_EXAM.name);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '200-score-daily-cet-reminder.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
            Consistency &amp; Revision Hub
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            Daily Reminders, Bookmarks &amp; History
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Next scheduled alert: <strong className="text-[#0F172A]">{getNextReminderLabel(draft)}</strong>
          </p>
        </div>
        <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 flex items-center gap-2.5">
          <Flame className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-medium text-[#92400E]">Study Streak</p>
            <p className="text-lg font-bold text-[#78350F] tabular-nums">
              {reminders.streakDays} {reminders.streakDays === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
      </section>

      {/* Reminder Settings Form */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">Daily Practice Reminder</h2>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4">
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">Enable Daily Reminder</p>
              <p className="text-xs text-[#64748B]">
                Shows an in-app study banner (and browser alert if allowed) at your chosen time.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.enabled}
                onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1D4ED8]"
              />
              <span>{draft.enabled ? 'On' : 'Paused'}</span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="reminder-time" className="block text-xs font-medium text-[#334155] mb-1.5">
                Reminder Time
              </label>
              <input
                id="reminder-time"
                type="time"
                value={draft.time}
                onChange={(e) => setDraft((prev) => ({ ...prev, time: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="reminder-subject" className="block text-xs font-medium text-[#334155] mb-1.5">
                Focus Subject
              </label>
              <select
                id="reminder-subject"
                value={draft.focusSubject}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    focusSubject: e.target.value as SubjectId | 'all',
                  }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              >
                <option value="all">All 12 Subjects (Balanced)</option>
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reminder-target" className="block text-xs font-medium text-[#334155] mb-1.5">
                Target Score (out of 300)
              </label>
              <input
                id="reminder-target"
                type="number"
                min={50}
                max={300}
                value={draft.targetScore}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    targetScore: Number(e.target.value),
                  }))
                }
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#334155] mb-2">Repeat Days</p>
            <div className="flex flex-wrap gap-2">
              {DAY_LABELS.map((day) => {
                const selected = draft.days.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    aria-pressed={selected}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      selected
                        ? 'border-[#1E3A5F] bg-[#1E3A5F] text-white'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Save Reminder</span>
            </button>

            <button
              type="button"
              onClick={handleRequestPermission}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <Bell className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              <span>
                {notifStatus === 'granted' ? 'Send Test Alert' : 'Enable Browser Alert'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <CalendarPlus className="h-4 w-4 text-[#475569]" aria-hidden="true" />
              <span>Download .ics Calendar</span>
            </button>

            {savedBanner && (
              <span role="status" className="text-xs font-semibold text-[#059669]">
                {savedBanner}
              </span>
            )}
          </div>
        </form>
      </section>

      {/* Saved Bookmarks */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bookmark className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Saved Bookmarks ({bookmarks.length})
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B]">
            Bookmark tricky questions during any mock test or results review to revise them here.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {bookmarks.map((bm) => {
              const q = QUESTION_MAP.get(bm.questionId);
              if (!q) return null;
              const meta = getSubjectMeta(q.subject);
              const isOpen = expandedBookmarkId === bm.questionId;
              return (
                <div key={bm.questionId} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBookmarkId(isOpen ? null : bm.questionId)
                      }
                      className="text-left flex-1 min-w-0 space-y-1"
                    >
                      <p className="text-[11px] font-medium text-[#64748B]">
                        Q{q.number} · {meta.nameEn} · {q.sourceLabel}
                      </p>
                      <p className="text-sm font-medium text-[#0F172A] leading-snug">
                        {q.textEn}
                      </p>
                      <p className="text-xs text-[#475569] font-hindi leading-snug">
                        {q.textHi}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.questionId)}
                      aria-label={`Remove bookmark for Q${q.number}`}
                      className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] shrink-0 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {isOpen && (
                    <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5">
                      <p className="font-semibold text-[#059669]">
                        Answer ({q.correct}): {q.options[q.correct].en} ({q.options[q.correct].hi})
                      </p>
                      <p className="text-[#1E293B] leading-relaxed">{q.explanationEn}</p>
                      <p className="text-[#334155] font-hindi leading-relaxed">{q.explanationHi}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Past Attempts Table */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          <History className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Attempt History ({attempts.length})
          </h2>
        </div>

        {attempts.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#64748B]">
            Complete a mock test or daily drill to track your progress over time.
          </p>
        ) : (
          <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[600px]">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-[#64748B]">
                <th className="py-2.5 pr-3 font-semibold">Test</th>
                <th className="py-2.5 px-3 font-semibold">Score</th>
                <th className="py-2.5 px-3 font-semibold">Accuracy</th>
                <th className="py-2.5 px-3 font-semibold">Time Used</th>
                <th className="py-2.5 px-3 font-semibold">Date</th>
                <th className="py-2.5 pl-3 font-semibold text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {attempts.map((att) => (
                <tr key={att.id}>
                  <td className="py-3 pr-3 font-medium text-[#0F172A]">{att.title}</td>
                  <td className="py-3 px-3 font-bold tabular-nums text-[#1E3A5F]">
                    {att.score}/{att.maxMarks}
                  </td>
                  <td className="py-3 px-3 tabular-nums text-[#059669] font-medium">
                    {att.accuracyPct}%
                  </td>
                  <td className="py-3 px-3 tabular-nums font-mono text-[#475569]">
                    {formatClock(att.timeUsedSec)}
                  </td>
                  <td className="py-3 px-3 text-[#64748B]">
                    {new Date(att.createdAtMs).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenAttempt(att)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A5F]"
                    >
                      Open report →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
};
