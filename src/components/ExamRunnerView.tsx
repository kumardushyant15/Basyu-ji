import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Send,
  XCircle,
  Grid3X3,
  X,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import { ACTIVE_EXAM, getSubjectMeta } from '../data/examsAndAnalysis';
import { formatClock } from '../lib/examEngine';
import { AnswerChoice, LanguageMode, OptionKey, Question } from '../types/exam';

interface ExamRunnerViewProps {
  title: string;
  questions: Question[];
  answers: Record<string, AnswerChoice>;
  markedIds: string[];
  bookmarkedIds: Set<string>;
  remainingSec: number;
  isPaused: boolean;
  instantMode: boolean;
  language: LanguageMode;
  currentIndex: number;
  onSelectAnswer: (questionId: string, choice: AnswerChoice | null) => void;
  onToggleMark: (questionId: string) => void;
  onToggleBookmark: (question: Question) => void;
  onTogglePause: () => void;
  onToggleInstantMode: () => void;
  onChangeLanguage: (lang: LanguageMode) => void;
  onChangeIndex: (index: number) => void;
  onSubmit: () => void;
  onExit: () => void;
}

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export const ExamRunnerView: React.FC<ExamRunnerViewProps> = ({
  title,
  questions,
  answers,
  markedIds,
  bookmarkedIds,
  remainingSec,
  isPaused,
  instantMode,
  language,
  currentIndex,
  onSelectAnswer,
  onToggleMark,
  onToggleBookmark,
  onTogglePause,
  onToggleInstantMode,
  onChangeLanguage,
  onChangeIndex,
  onSubmit,
  onExit,
}) => {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);

  const q = questions[currentIndex] ?? questions[0];
  const selected = q ? answers[q.id] : undefined;
  const isMarked = q ? markedIds.includes(q.id) : false;
  const isBookmarked = q ? bookmarkedIds.has(q.id) : false;
  const subjectMeta = q ? getSubjectMeta(q.subject) : null;

  const answeredCount = questions.filter((item) => {
    const a = answers[item.id];
    return a && a !== 'E';
  }).length;
  const optionECount = questions.filter((item) => answers[item.id] === 'E').length;
  const blankCount = questions.length - answeredCount - optionECount;
  const blankPct = questions.length > 0 ? Math.round((blankCount / questions.length) * 1000) / 10 : 0;
  const showSolution = instantMode && Boolean(selected);

  // Keyboard shortcuts: A-E select, Arrows prev/next, M mark for review
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (confirmSubmitOpen || exitConfirmOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!q || isPaused) return;

      const key = e.key.toUpperCase();
      if (key === 'A' || key === 'B' || key === 'C' || key === 'D' || key === 'E') {
        e.preventDefault();
        onSelectAnswer(q.id, key as AnswerChoice);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentIndex < questions.length - 1) onChangeIndex(currentIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIndex > 0) onChangeIndex(currentIndex - 1);
      } else if (key === 'M') {
        e.preventDefault();
        onToggleMark(q.id);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [q, isPaused, currentIndex, questions.length, confirmSubmitOpen, exitConfirmOpen, onSelectAnswer, onChangeIndex, onToggleMark]);

  if (!q) {
    return (
      <div className="bg-white border border-[#E4E7EC] rounded-xl p-8 text-center">
        <p className="text-sm text-[#475569]">No questions loaded for this session.</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-lg bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white"
        >
          Back to Overview
        </button>
      </div>
    );
  }

  const isLowTime = remainingSec <= 600;

  return (
    <div className="space-y-4">
      {/* Exam Top Control Strip */}
      <div className="bg-white border border-[#E4E7EC] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExitConfirmOpen(true)}
              className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] whitespace-nowrap shrink-0"
            >
              ← Exit
            </button>
            <span className="text-[#CBD5E1]">/</span>
            <h1 className="text-sm sm:text-base font-semibold text-[#0F172A] truncate">{title}</h1>
          </div>
          <p className="text-[11px] text-[#64748B] tabular-nums mt-0.5">
            Q {currentIndex + 1} of {questions.length} · Answered {answeredCount} · Opt E {optionECount} · Blank {blankCount}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Language Switcher */}
          <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-0.5" role="group" aria-label="Language mode">
            {([
              { id: 'both', label: 'EN+HI' },
              { id: 'en', label: 'EN' },
              { id: 'hi', label: 'हिन्दी' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLanguage(opt.id)}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  language === opt.id ? 'bg-white text-[#1E3A5F] shadow-xs' : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Instant Study Mode */}
          <button
            type="button"
            onClick={onToggleInstantMode}
            aria-pressed={instantMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              instantMode
                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                : 'border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Instant Answer</span>
          </button>

          {/* Timer + Pause */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-xs sm:text-sm font-semibold tabular-nums ${
              isLowTime
                ? 'border-[#DC2626]/40 bg-red-50 text-[#DC2626]'
                : 'border-[#E4E7EC] bg-[#F8FAFC] text-[#0F172A]'
            }`}
            aria-live="polite"
            aria-label="Time remaining"
          >
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{formatClock(remainingSec)}</span>
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label={isPaused ? 'Resume timer' : 'Pause timer'}
            className="inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] bg-white p-1.5 text-[#334155] hover:bg-[#F8FAFC]"
          >
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
          >
            <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Map</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#047857] whitespace-nowrap shrink-0 transition-colors"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Submit</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Question Card + Palette Sidebar */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 xl:col-span-9 bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-7">
          {isPaused ? (
            <div className="py-16 text-center">
              <Pause className="h-10 w-10 mx-auto text-[#1E3A5F] mb-3" aria-hidden="true" />
              <h2 className="text-xl font-bold text-[#0F172A]">Test Paused</h2>
              <p className="mt-2 text-sm text-[#475569]">
                Your timer is frozen at <span className="font-mono font-semibold tabular-nums">{formatClock(remainingSec)}</span>. Your answers are safely kept.
              </p>
              <button
                type="button"
                onClick={onTogglePause}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume Practice
              </button>
            </div>
          ) : (
            <>
              {/* Question Header Meta (zero pills — clean separator text) */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E4E7EC]">
                <div>
                  <p className="text-xs font-semibold text-[#1E3A5F] tabular-nums">
                    Question {currentIndex + 1} · {subjectMeta?.nameEn} · {q.topic}
                  </p>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    {q.sourceLabel} · {q.difficulty} · +2 correct / −0.67 wrong
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(q)}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                    aria-pressed={isBookmarked}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isBookmarked
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#E4E7EC] bg-white text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {isBookmarked ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleMark(q.id)}
                    aria-pressed={isMarked}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      isMarked
                        ? 'border-[#D97706] bg-amber-50 text-[#B45309]'
                        : 'border-[#E4E7EC] bg-white text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{isMarked ? 'Marked' : 'Review'}</span>
                  </button>
                </div>
              </div>

              {/* Question Stem */}
              <div className="mt-5 space-y-3">
                {(language === 'both' || language === 'en') && (
                  <p className="text-[16px] sm:text-[17px] font-medium text-[#0F172A] leading-relaxed whitespace-pre-line">
                    {q.textEn}
                  </p>
                )}
                {(language === 'both' || language === 'hi') && (
                  <p
                    className={`font-hindi leading-relaxed whitespace-pre-line ${
                      language === 'both'
                        ? 'text-[15px] text-[#334155] pt-2 border-t border-dashed border-[#E4E7EC]'
                        : 'text-[16px] sm:text-[17px] font-medium text-[#0F172A]'
                    }`}
                  >
                    {q.textHi}
                  </p>
                )}
              </div>

              {/* Options A–D + Official Option E */}
              <div className="mt-6 space-y-2.5" role="radiogroup" aria-label={`Options for question ${currentIndex + 1}`}>
                {OPTION_KEYS.map((optKey) => {
                  const isChosen = selected === optKey;
                  const isCorrectOpt = q.correct === optKey;
                  let styleClass = 'border-[#E4E7EC] bg-white hover:border-[#94A3B8] hover:bg-[#F8FAFC]';

                  if (showSolution) {
                    if (isCorrectOpt) {
                      styleClass = 'border-[#059669] bg-emerald-50/70';
                    } else if (isChosen && !isCorrectOpt) {
                      styleClass = 'border-[#DC2626] bg-red-50/70';
                    }
                  } else if (isChosen) {
                    styleClass = 'border-[#1D4ED8] bg-[#EFF6FF]';
                  }

                  return (
                    <button
                      key={optKey}
                      type="button"
                      role="radio"
                      aria-checked={isChosen}
                      onClick={() => onSelectAnswer(q.id, optKey)}
                      className={`w-full text-left flex items-start gap-3 rounded-xl border p-3.5 transition-colors ${styleClass}`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${
                          showSolution && isCorrectOpt
                            ? 'border-[#059669] bg-[#059669] text-white'
                            : showSolution && isChosen && !isCorrectOpt
                            ? 'border-[#DC2626] bg-[#DC2626] text-white'
                            : isChosen
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-[#CBD5E1] bg-white text-[#334155]'
                        }`}
                      >
                        {optKey}
                      </span>
                      <div className="flex-1 min-w-0">
                        {(language === 'both' || language === 'en') && (
                          <span className="block text-sm sm:text-[15px] text-[#0F172A] leading-snug">
                            {q.options[optKey].en}
                          </span>
                        )}
                        {(language === 'both' || language === 'hi') && q.options[optKey].hi !== q.options[optKey].en && (
                          <span
                            className={`block font-hindi leading-snug ${
                              language === 'both' ? 'text-xs sm:text-sm text-[#475569] mt-0.5' : 'text-sm sm:text-[15px] text-[#0F172A]'
                            }`}
                          >
                            {q.options[optKey].hi}
                          </span>
                        )}
                        {language === 'hi' && q.options[optKey].hi === q.options[optKey].en && (
                          <span className="block text-sm sm:text-[15px] text-[#0F172A] leading-snug">
                            {q.options[optKey].hi}
                          </span>
                        )}
                      </div>
                      {showSolution && isCorrectOpt && (
                        <CheckCircle2 className="h-5 w-5 text-[#059669] shrink-0 mt-0.5" aria-label="Correct answer" />
                      )}
                      {showSolution && isChosen && !isCorrectOpt && (
                        <XCircle className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" aria-label="Your wrong choice" />
                      )}
                    </button>
                  );
                })}

                {/* Official RSSB Option E */}
                {ACTIVE_EXAM.hasOptionE && (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected === 'E'}
                    onClick={() => onSelectAnswer(q.id, 'E')}
                    className={`w-full text-left flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                      selected === 'E'
                        ? 'border-[#64748B] bg-[#F1F5F9]'
                        : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                        selected === 'E'
                          ? 'border-[#475569] bg-[#475569] text-white'
                          : 'border-[#94A3B8] bg-white text-[#475569]'
                      }`}
                    >
                      E
                    </span>
                    <span className="text-xs sm:text-sm text-[#475569]">
                      Question not attempted · <span className="font-hindi">अनुत्तरित प्रश्न</span> (avoids 1/3 blank-bubble penalty)
                    </span>
                  </button>
                )}
              </div>

              {/* Instant Explanation Panel (Study Mode) */}
              {showSolution && (
                <div className="mt-6 rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4 sm:p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                        selected === q.correct
                          ? 'text-[#059669]'
                          : selected === 'E'
                          ? 'text-[#475569]'
                          : 'text-[#DC2626]'
                      }`}
                    >
                      {selected === q.correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Correct (+2 marks) · Answer: {q.correct}
                        </>
                      ) : selected === 'E' ? (
                        <>Skipped (Option E, 0 marks) · Correct Answer: {q.correct}</>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Incorrect (−0.67 marks) · Correct Answer: {q.correct}
                        </>
                      )}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">{q.sourceLabel}</span>
                  </div>
                  <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-line">{q.explanationEn}</p>
                  <p className="text-sm font-hindi text-[#334155] leading-relaxed whitespace-pre-line pt-2 border-t border-[#E4E7EC]">
                    {q.explanationHi}
                  </p>
                  <p className="text-xs font-medium text-[#1E3A5F] pt-1">
                    <strong>Key Fact:</strong> {q.keyFact}
                  </p>
                  {q.trapNote && (
                    <p className="text-xs text-[#B45309]">
                      <strong>Exam Trap:</strong> {q.trapNote}
                    </p>
                  )}
                </div>
              )}

              {/* Footer Controls */}
              <div className="mt-7 pt-4 border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onSelectAnswer(q.id, null)}
                  disabled={!selected}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Response
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeIndex(Math.max(0, currentIndex - 1))}
                    disabled={currentIndex === 0}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Prev
                  </button>
                  {currentIndex < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => onChangeIndex(currentIndex + 1)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162C49]"
                    >
                      Save &amp; Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
                    >
                      Finish &amp; Submit
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#94A3B8]">
                Shortcuts: A–E select option · ← / → navigate · M mark for review
              </p>
            </>
          )}
        </div>

        {/* Desktop Question Palette */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 bg-white border border-[#E4E7EC] rounded-2xl p-4 sticky top-20">
          <PaletteContent
            questions={questions}
            answers={answers}
            markedIds={markedIds}
            currentIndex={currentIndex}
            answeredCount={answeredCount}
            optionECount={optionECount}
            blankCount={blankCount}
            onJump={(idx) => onChangeIndex(idx)}
          />
        </aside>
      </div>

      {/* Mobile Palette Drawer */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40 lg:hidden" role="dialog" aria-modal="true" aria-label="Question palette">
          <div className="w-80 max-w-[90vw] bg-white h-full p-5 overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-[#0F172A]">Question Navigator</h2>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close question navigator"
                className="p-1.5 rounded-md text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <PaletteContent
              questions={questions}
              answers={answers}
              markedIds={markedIds}
              currentIndex={currentIndex}
              answeredCount={answeredCount}
              optionECount={optionECount}
              blankCount={blankCount}
              onJump={(idx) => {
                onChangeIndex(idx);
                setPaletteOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4" role="dialog" aria-modal="true" aria-label="Confirm submit">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E4E7EC] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#0F172A]">Submit test &amp; view solutions?</h2>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Score uses official CET rules: +2 correct, −0.67 wrong (1/3 negative).
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                <p className="text-lg font-bold text-[#059669] tabular-nums">{answeredCount}</p>
                <p className="text-[11px] text-[#065F46]">Answered</p>
              </div>
              <div className="rounded-lg bg-[#F1F5F9] border border-[#CBD5E1] p-2.5">
                <p className="text-lg font-bold text-[#334155] tabular-nums">{optionECount}</p>
                <p className="text-[11px] text-[#475569]">Option E</p>
              </div>
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5">
                <p className="text-lg font-bold text-[#B45309] tabular-nums">{blankCount}</p>
                <p className="text-[11px] text-[#92400E]">Blank</p>
              </div>
            </div>

            {blankPct > 10 && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-[#92400E]">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
                <span>
                  <strong>RSSB OMR Warning:</strong> {blankPct}% questions are left blank (above 10% limit). In the real exam, mark Option E to avoid disqualification or blank-bubble penalty.
                </span>
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmit();
                }}
                className="rounded-lg bg-[#059669] px-4 py-2 text-sm font-semibold text-white hover:bg-[#047857]"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {exitConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4" role="dialog" aria-modal="true" aria-label="Confirm exit">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-[#E4E7EC] p-6 shadow-xl">
            <h2 className="text-base font-bold text-[#0F172A]">Leave this test?</h2>
            <p className="mt-2 text-xs text-[#475569] leading-relaxed">
              Your current progress stays saved so you can resume anytime from the top bar.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#334155]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitConfirmOpen(false);
                  onExit();
                }}
                className="rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Go to Overview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface PaletteProps {
  questions: Question[];
  answers: Record<string, AnswerChoice>;
  markedIds: string[];
  currentIndex: number;
  answeredCount: number;
  optionECount: number;
  blankCount: number;
  onJump: (index: number) => void;
}

const PaletteContent: React.FC<PaletteProps> = ({
  questions,
  answers,
  markedIds,
  currentIndex,
  answeredCount,
  optionECount,
  blankCount,
  onJump,
}) => (
  <div>
    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#475569] mb-3">
      Question Palette
    </h2>
    <div className="grid grid-cols-3 gap-1.5 text-[11px] mb-3 tabular-nums">
      <div className="rounded-md bg-emerald-50 text-[#065F46] px-2 py-1 text-center font-medium">
        {answeredCount} Ans
      </div>
      <div className="rounded-md bg-[#F1F5F9] text-[#475569] px-2 py-1 text-center font-medium">
        {optionECount} Opt E
      </div>
      <div className="rounded-md bg-white border border-[#E4E7EC] text-[#64748B] px-2 py-1 text-center font-medium">
        {blankCount} Blank
      </div>
    </div>
    <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-1.5 max-h-[55vh] overflow-y-auto pr-1">
      {questions.map((item, idx) => {
        const ans = answers[item.id];
        const marked = markedIds.includes(item.id);
        const isCurrent = idx === currentIndex;
        let cls = 'border-[#E4E7EC] bg-white text-[#475569] hover:border-[#94A3B8]';
        if (marked) cls = 'border-[#D97706] bg-amber-50 text-[#B45309] font-semibold';
        else if (ans === 'E') cls = 'border-[#94A3B8] bg-[#E2E8F0] text-[#334155] font-medium';
        else if (ans) cls = 'border-[#059669] bg-[#059669] text-white font-semibold';
        if (isCurrent) cls += ' ring-2 ring-[#1D4ED8] ring-offset-1';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onJump(idx)}
            aria-label={`Jump to question ${idx + 1}${ans ? `, answered ${ans}` : ''}${marked ? ', marked for review' : ''}`}
            className={`h-8 rounded-md border text-xs tabular-nums transition-colors ${cls}`}
          >
            {idx + 1}
          </button>
        );
      })}
    </div>
  </div>
);
