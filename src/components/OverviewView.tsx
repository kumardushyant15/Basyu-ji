import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Clock,
  Layers,
  Sparkles,
  Target,
  BarChart3,
  Flame,
  ChevronRight,
} from 'lucide-react';
import { ACTIVE_EXAM, PATTERN_COMPARISON, SUBJECTS } from '../data/examsAndAnalysis';
import { getNextReminderLabel, computeWeakSubjects } from '../lib/examEngine';
import { AppView, ExamAttempt, ReminderSettings, SubjectId, TestMode } from '../types/exam';

interface OverviewViewProps {
  attempts: ExamAttempt[];
  reminders: ReminderSettings;
  bookmarkCount: number;
  hasActiveSession: boolean;
  onStartMode: (mode: TestMode, subject?: SubjectId) => void;
  onResumeSession: () => void;
  onNavigate: (view: AppView) => void;
  onOpenAttempt: (attempt: ExamAttempt) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  attempts,
  reminders,
  bookmarkCount,
  hasActiveSession,
  onStartMode,
  onResumeSession,
  onNavigate,
  onOpenAttempt,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('raj-history-culture');

  const bestAttempt = attempts.reduce<ExamAttempt | null>(
    (best, curr) => (!best || (curr.score / curr.maxMarks) > (best.score / best.maxMarks) ? curr : best),
    null,
  );
  const latestAttempt = attempts[0] ?? null;
  const fullAttempts = attempts.filter((a) => a.totalQuestions === 150);
  const avgAccuracy =
    attempts.length > 0
      ? Math.round(attempts.reduce((s, a) => s + a.accuracyPct, 0) / attempts.length)
      : 0;
  const weakSubjects = computeWeakSubjects(attempts).slice(0, 2);
  const nextReminder = getNextReminderLabel(reminders);

  const quickLaunchers: {
    mode: TestMode;
    title: string;
    meta: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      mode: 'full-mock',
      title: 'Full 2026 Model Paper',
      meta: '150 Qs · 300 Marks · 3:00 Hours',
      desc: 'Exact RSSB exam simulator with 1/3 negative marking and mandatory Option E.',
      icon: <Target className="h-5 w-5 text-[#1E3A5F]" aria-hidden="true" />,
    },
    {
      mode: 'new-2026',
      title: '2026 New Syllabus Special',
      meta: 'Public Health · VB-G RAM G · AI · Civic Act',
      desc: 'Focus purely on newly added 2026 topics and current affairs likely to appear.',
      icon: <Sparkles className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />,
    },
    {
      mode: 'quick-30',
      title: 'Quick 30-Q Daily Drill',
      meta: '30 Qs · 60 Marks · 36 Min',
      desc: 'Balanced mix across all 12 subjects built for fast daily revision streaks.',
      icon: <Clock className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />,
    },
    {
      mode: 'repeated-pyq',
      title: 'Top Repeated PYQs',
      meta: '40 High-Prob Qs · 2022 & 2024',
      desc: 'Most frequently repeated questions across all 8 uploaded master booklets.',
      icon: <Layers className="h-5 w-5 text-[#9A3412]" aria-hidden="true" />,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero + Target Readiness Split */}
      <section className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
              RSSB CET Graduate Level 2026 · Bilingual (EN + हिन्दी)
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
              Train on real CET patterns. Hit your{' '}
              <span className="text-[#1D4ED8] tabular-nums">{reminders.targetScore}+</span> / 300 goal.
            </h1>
            <p className="mt-3 text-[15px] text-[#475569] leading-relaxed max-w-2xl">
              Built from analysis of all 8 unique past master booklets (2022 &amp; 2024) and the official 2026 syllabus. Every question carries verified bilingual explanations, key facts, and real exam timing.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (hasActiveSession ? onResumeSession() : onStartMode('full-mock'))}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] transition-colors"
            >
              <span>{hasActiveSession ? 'Resume In-Progress Test' : 'Start Full 150-Q Mock'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <BarChart3 className="h-4 w-4 text-[#475569]" aria-hidden="true" />
              <span>View 8-Paper Analysis</span>
            </button>
          </div>

          <p className="mt-5 pt-4 border-t border-[#E4E7EC] text-xs text-[#64748B] tabular-nums">
            150 MCQs · 300 Max Marks · 3:00 Hours · −0.67 Negative (1/3) · Option E enabled
          </p>
        </div>

        {/* Target Readiness Panel */}
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#475569]">
                Your Readiness
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309] tabular-nums">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                {reminders.streakDays} day streak
              </span>
            </div>

            {attempts.length === 0 ? (
              <div className="mt-6">
                <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
                  0 / {ACTIVE_EXAM.maxMarks}
                </p>
                <p className="mt-1 text-sm text-[#475569] leading-relaxed">
                  No mock attempts recorded yet. Take a quick 30-question drill or the full 150-question paper to unlock your baseline score and weak-subject map.
                </p>
                <button
                  type="button"
                  onClick={() => onStartMode('quick-30')}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#1E3A5F]"
                >
                  <span>Take your first 30-Q baseline</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E4E7EC] p-3">
                    <p className="text-[11px] font-medium text-[#64748B]">Best Score</p>
                    <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                      {fullAttempts.length > 0
                        ? `${Math.max(...fullAttempts.map((a) => a.score))}`
                        : bestAttempt
                        ? `${bestAttempt.score}`
                        : '0'}
                      <span className="text-xs font-normal text-[#64748B]">
                        /{fullAttempts.length > 0 ? 300 : bestAttempt?.maxMarks ?? 300}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E4E7EC] p-3">
                    <p className="text-[11px] font-medium text-[#64748B]">Avg Accuracy</p>
                    <p className="mt-1 text-lg font-bold text-[#059669] tabular-nums">{avgAccuracy}%</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-[#E4E7EC] p-3">
                    <p className="text-[11px] font-medium text-[#64748B]">Attempts</p>
                    <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">{attempts.length}</p>
                  </div>
                </div>

                {weakSubjects.length > 0 && (
                  <div className="pt-2 border-t border-[#E4E7EC]">
                    <p className="text-xs font-medium text-[#64748B]">Focus next</p>
                    <div className="mt-1.5 space-y-1">
                      {weakSubjects.map((ws) => {
                        const meta = SUBJECTS.find((s) => s.id === ws.subject);
                        return (
                          <div key={ws.subject} className="flex items-center justify-between text-xs">
                            <span className="text-[#0F172A] font-medium truncate pr-2">
                              {meta?.nameEn ?? ws.subject}
                            </span>
                            <span className="text-[#DC2626] font-semibold tabular-nums shrink-0">
                              {ws.accuracyPct}% acc
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {latestAttempt && (
                  <button
                    type="button"
                    onClick={() => onOpenAttempt(latestAttempt)}
                    className="w-full flex items-center justify-between rounded-lg border border-[#E4E7EC] px-3 py-2 text-xs text-[#334155] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <span className="truncate pr-2">
                      Review last: <strong className="text-[#0F172A]">{latestAttempt.title}</strong>
                    </span>
                    <span className="tabular-nums font-semibold text-[#1D4ED8] shrink-0">
                      {latestAttempt.score}/{latestAttempt.maxMarks}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#E4E7EC] flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[#475569] min-w-0">
              <Bell className="h-3.5 w-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span className="truncate">{nextReminder}</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="font-semibold text-[#1E3A5F] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              Manage ({bookmarkCount} saved)
            </button>
          </div>
        </div>
      </section>

      {/* Practice Launchers */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-lg font-bold text-[#0F172A]">Practice Modes</h2>
          <span className="text-xs text-[#64748B]">
            Switch EN + HI or Instant Solutions anytime inside a test
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickLaunchers.map((card) => (
            <button
              key={card.mode}
              type="button"
              onClick={() => onStartMode(card.mode)}
              className="group text-left bg-white border border-[#E4E7EC] rounded-xl p-5 hover:border-[#94A3B8] transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9]">
                  {card.icon}
                </div>
                <h3 className="text-[15px] font-semibold text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors">
                  {card.title}
                </h3>
                <p className="mt-1 text-[11px] font-medium text-[#64748B] tabular-nums">{card.meta}</p>
                <p className="mt-2.5 text-xs text-[#475569] leading-relaxed">{card.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] group-hover:translate-x-0.5 transition-transform">
                Start session <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Subject-wise Drill + 2022 vs 2024 vs 2026 Pattern Strip */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F172A]">Subject-wise Practice Drill</h2>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Pick any of the 12 CET syllabus sections for focused bilingual practice.
          </p>
          <div className="mt-4">
            <label htmlFor="overview-subject-select" className="block text-xs font-medium text-[#334155] mb-1.5">
              Select Subject
            </label>
            <select
              id="overview-subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value as SubjectId)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameEn} ({s.targetQuestions2026} Qs){s.newIn2026 ? ' · 2026 Updated' : ''}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => onStartMode('subject-drill', selectedSubject)}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
          >
            <span>Practice Selected Subject</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6 overflow-x-auto">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-[#0F172A]">2022 vs 2024 vs 2026 Exam Pattern</h2>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A5F] whitespace-nowrap shrink-0"
            >
              Full breakdown →
            </button>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4E7EC] text-[#64748B]">
                <th className="py-2 pr-3 font-semibold">Rule</th>
                <th className="py-2 px-3 font-semibold">2022</th>
                <th className="py-2 px-3 font-semibold">2024</th>
                <th className="py-2 pl-3 font-semibold text-[#1E3A5F]">2026 Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {PATTERN_COMPARISON.slice(0, 5).map((row) => (
                <tr key={row.metric}>
                  <td className="py-2.5 pr-3 font-medium text-[#0F172A]">{row.metric}</td>
                  <td className="py-2.5 px-3 text-[#64748B]">{row.y2022}</td>
                  <td className="py-2.5 px-3 text-[#475569]">{row.y2024}</td>
                  <td className="py-2.5 pl-3 font-semibold text-[#1E3A5F]">{row.y2026}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
