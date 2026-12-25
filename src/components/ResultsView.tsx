import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  MinusCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ACTIVE_EXAM, getSubjectMeta, SUBJECTS } from '../data/examsAndAnalysis';
import { calculateScoreSummary, formatClock } from '../lib/examEngine';
import {
  ExamAttempt,
  LanguageMode,
  OptionKey,
  Question,
  SubjectId,
} from '../types/exam';

interface ResultsViewProps {
  attempt: ExamAttempt;
  questions: Question[];
  bookmarkedIds: Set<string>;
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  onToggleBookmark: (question: Question) => void;
  onRetake: () => void;
  onBackOverview: () => void;
}

type ReviewFilter = 'all' | 'wrong' | 'correct' | 'skipped' | 'bookmarked' | 'new-2026';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const ResultsView: React.FC<ResultsViewProps> = ({
  attempt,
  questions,
  bookmarkedIds,
  language,
  onChangeLanguage,
  onToggleBookmark,
  onRetake,
  onBackOverview,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [applyBlankPenalty, setApplyBlankPenalty] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);

  const summary = useMemo(
    () => calculateScoreSummary(questions, attempt.answerMap, ACTIVE_EXAM, applyBlankPenalty),
    [questions, attempt.answerMap, applyBlankPenalty],
  );

  const chartData = useMemo(
    () =>
      summary.subjectStats.map((st) => {
        const meta = getSubjectMeta(st.subject);
        return {
          name: meta.shortName,
          fullName: meta.nameEn,
          accuracy: st.accuracyPct,
          marks: st.marks,
          maxMarks: st.maxMarks,
          correct: st.correct,
          wrong: st.wrong,
          skipped: st.skipped,
          color: meta.color,
        };
      }),
    [summary.subjectStats],
  );

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (subjectFilter !== 'all' && q.subject !== subjectFilter) return false;
      const choice = attempt.answerMap[q.id];
      const isCorrect = Boolean(choice && choice !== 'E' && choice === q.correct);
      const isWrong = Boolean(choice && choice !== 'E' && choice !== q.correct);
      const isSkipped = !choice || choice === 'E';

      if (filter === 'wrong') return isWrong;
      if (filter === 'correct') return isCorrect;
      if (filter === 'skipped') return isSkipped;
      if (filter === 'bookmarked') return bookmarkedIds.has(q.id);
      if (filter === 'new-2026') {
        return q.sourceType === 'new-2026' || q.sourceType === 'current-2026';
      }
      return true;
    });
  }, [questions, attempt.answerMap, filter, subjectFilter, bookmarkedIds]);

  const presentSubjects = useMemo(() => {
    const ids = new Set(questions.map((q) => q.subject));
    return SUBJECTS.filter((s) => ids.has(s.id));
  }, [questions]);

  const filterTabs: { id: ReviewFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: questions.length },
    { id: 'wrong', label: 'Wrong', count: summary.wrongCount },
    { id: 'correct', label: 'Correct', count: summary.correctCount },
    { id: 'skipped', label: 'Skipped / E', count: summary.skippedCount + summary.blankCount },
    {
      id: 'bookmarked',
      label: 'Bookmarked',
      count: questions.filter((q) => bookmarkedIds.has(q.id)).length,
    },
    {
      id: 'new-2026',
      label: '2026 New',
      count: questions.filter((q) => q.sourceType === 'new-2026' || q.sourceType === 'current-2026').length,
    },
  ];

  const attemptDate = new Date(attempt.createdAtMs).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const showEn = language === 'both' || language === 'en';
  const showHi = language === 'both' || language === 'hi';

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackOverview}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Overview</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white p-0.5 text-xs font-medium">
            {([
              { id: 'both', label: 'EN + HI' },
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिन्दी' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeLanguage(item.id)}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  language === item.id
                    ? 'bg-[#1E3A5F] text-white'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162C49] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retake Test</span>
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Score Report · {attemptDate}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {attempt.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-[#1D4ED8]">{summary.readinessBand}</p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-4xl font-bold text-[#0F172A] tabular-nums">
              {summary.score}
              <span className="text-lg font-medium text-[#64748B]"> / {summary.maxMarks}</span>
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              +{summary.rawPositiveMarks} correct · −{summary.negativeDeduction} negative
              {applyBlankPenalty && summary.blankDeduction > 0
                ? ` · −${summary.blankDeduction} blank`
                : ''}
            </p>
          </div>
        </div>

        {/* Stat Grid */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#059669]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Correct (+2)</span>
            </div>
            <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
              {summary.correctCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#DC2626]">
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Wrong (−0.67)</span>
            </div>
            <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
              {summary.wrongCount}
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#475569]">
              <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Option E / Blank</span>
            </div>
            <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums">
              {summary.skippedCount}
              <span className="text-xs font-normal text-[#64748B]"> + {summary.blankCount}</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5">
            <p className="text-xs font-medium text-[#64748B]">Accuracy</p>
            <p className="mt-1 text-xl font-bold text-[#1E3A5F] tabular-nums">
              {summary.accuracyPct}%
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-3.5 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Time Used</span>
            </div>
            <p className="mt-1 text-xl font-bold text-[#0F172A] tabular-nums font-mono">
              {formatClock(attempt.timeUsedSec)}
            </p>
          </div>
        </div>

        {/* RSSB Blank Bubble Warning */}
        {summary.blankCount > 0 && (
          <div
            className={`mt-5 rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              summary.disqualificationRisk
                ? 'border-[#FECACA] bg-[#FEF2F2]'
                : 'border-[#FDE68A] bg-[#FFFBEB]'
            }`}
          >
            <div className="flex items-start gap-2.5 text-xs sm:text-sm">
              <AlertTriangle
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  summary.disqualificationRisk ? 'text-[#DC2626]' : 'text-[#B45309]'
                }`}
                aria-hidden="true"
              />
              <p className={summary.disqualificationRisk ? 'text-[#991B1B]' : 'text-[#92400E]'}>
                <strong>{summary.blankCount} questions ({summary.blankPct}%)</strong> were left
                completely blank (without marking Option E).{' '}
                {summary.disqualificationRisk
                  ? 'Exceeds the 10% RSSB OMR limit — would risk disqualification in the real exam.'
                  : 'Always bubble Option E to avoid the 1/3 blank penalty in the real exam.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={applyBlankPenalty}
                onChange={(e) => setApplyBlankPenalty(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#1E3A5F] focus:ring-[#1D4ED8]"
              />
              <span>Apply −1/3 blank penalty</span>
            </label>
          </div>
        )}
      </section>

      {/* Subject Accuracy Chart */}
      {chartData.length > 0 && (
        <section className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">Subject-wise Accuracy (%)</h2>
            <span className="text-xs text-[#64748B]">
              Percentage of attempted questions answered correctly
            </span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  formatter={(value) => [`${value}%`, 'Accuracy']}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.fullName ?? ''
                  }
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E4E7EC',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="accuracy" radius={[6, 6, 0, 0]} maxBarSize={38} isAnimationActive={false}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.accuracy >= 70
                          ? '#059669'
                          : entry.accuracy >= 45
                          ? '#1E3A5F'
                          : '#DC2626'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Solutions Review Section */}
      <section className="space-y-4">
        <div className="bg-white border border-[#E4E7EC] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  setVisibleCount(10);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors tabular-nums ${
                  filter === tab.id
                    ? 'bg-[#1E3A5F] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>

          <select
            aria-label="Filter solutions by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as SubjectId | 'all');
              setVisibleCount(10);
            }}
            className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          >
            <option value="all">All Subjects ({presentSubjects.length})</option>
            {presentSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameEn}
              </option>
            ))}
          </select>
        </div>

        {filteredQuestions.length === 0 ? (
          <div className="bg-white border border-[#E4E7EC] rounded-2xl p-8 text-center text-sm text-[#64748B]">
            No questions match this filter. Try switching to another tab or subject.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.slice(0, visibleCount).map((q) => {
              const userChoice = attempt.answerMap[q.id];
              const isCorrect = Boolean(userChoice && userChoice !== 'E' && userChoice === q.correct);
              const isWrong = Boolean(userChoice && userChoice !== 'E' && userChoice !== q.correct);
              const isBookmarked = bookmarkedIds.has(q.id);
              const meta = getSubjectMeta(q.subject);

              return (
                <article
                  key={q.id}
                  className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#64748B]">
                        <span className="font-bold text-[#0F172A] tabular-nums">Q{q.number}</span>
                        {' · '}
                        <span>{meta.nameEn}</span>
                        {' · '}
                        <span>{q.topic}</span>
                        {' · '}
                        <span>{q.sourceLabel}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                        {isCorrect && (
                          <span className="inline-flex items-center gap-1 text-[#059669]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Correct (+2.00)
                          </span>
                        )}
                        {isWrong && (
                          <span className="inline-flex items-center gap-1 text-[#DC2626]">
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Wrong (−0.67) · Your choice: {userChoice}
                          </span>
                        )}
                        {!isCorrect && !isWrong && (
                          <span className="inline-flex items-center gap-1 text-[#475569]">
                            <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {userChoice === 'E' ? 'Marked Option E (0.00)' : 'Left Blank'}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors shrink-0 ${
                        isBookmarked
                          ? 'border-[#1E3A5F] bg-[#EEF2F6] text-[#1E3A5F]'
                          : 'border-[#E4E7EC] bg-white text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {isBookmarked ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Bookmark</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Question Statement */}
                  <div className="space-y-1.5">
                    {showEn && (
                      <p className="text-[15px] font-medium text-[#0F172A] leading-relaxed">
                        {q.textEn}
                      </p>
                    )}
                    {showHi && (
                      <p className="text-[15px] text-[#334155] font-hindi leading-relaxed">
                        {q.textHi}
                      </p>
                    )}
                  </div>

                  {/* Options Grid */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {OPTION_KEYS.map((opt) => {
                      const isAnswer = opt === q.correct;
                      const isUserWrong = userChoice === opt && !isAnswer;
                      let styleClass = 'border-[#E4E7EC] bg-[#F8FAFC] text-[#334155]';
                      if (isAnswer) styleClass = 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]';
                      if (isUserWrong) styleClass = 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]';

                      return (
                        <div
                          key={opt}
                          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2.5 ${styleClass}`}
                        >
                          <span className="font-bold shrink-0">{opt}.</span>
                          <div className="min-w-0 space-y-0.5">
                            {showEn && <p className="leading-snug">{q.options[opt].en}</p>}
                            {showHi && (
                              <p className="leading-snug font-hindi opacity-90">
                                {q.options[opt].hi}
                              </p>
                            )}
                          </div>
                          {isAnswer && (
                            <CheckCircle2
                              className="h-4 w-4 shrink-0 ml-auto text-[#059669]"
                              aria-label="Correct option"
                            />
                          )}
                          {isUserWrong && (
                            <XCircle
                              className="h-4 w-4 shrink-0 ml-auto text-[#DC2626]"
                              aria-label="Your wrong selection"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Bilingual Explanation Box */}
                  <div className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4 space-y-2 text-xs sm:text-sm">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E3A5F]">
                      Verified Answer: Option {q.correct}
                    </p>
                    {showEn && (
                      <p className="text-[#1E293B] leading-relaxed">{q.explanationEn}</p>
                    )}
                    {showHi && (
                      <p className="text-[#334155] font-hindi leading-relaxed">{q.explanationHi}</p>
                    )}
                    <p className="pt-2 border-t border-[#E4E7EC] text-xs text-[#475569]">
                      <strong className="text-[#0F172A]">Key Fact:</strong> {q.keyFact}
                    </p>
                    {q.trapNote && (
                      <p className="text-xs text-[#92400E]">
                        <strong>Exam Trap:</strong> {q.trapNote}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}

            {filteredQuestions.length > visibleCount && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 15)}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  Load 15 More ({filteredQuestions.length - visibleCount} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredQuestions.length)}
                  className="rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162C49] transition-colors"
                >
                  Show All ({filteredQuestions.length})
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
