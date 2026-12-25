import {
  AnswerChoice,
  ExamAttempt,
  ExamConfig,
  Question,
  ReminderSettings,
  SubjectId,
  SubjectStat,
  TestMode,
} from '../types/exam';

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export interface ScoreSummary {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number; // Marked E (not attempted)
  blankCount: number; // Neither A-D nor E chosen
  penalizedBlankCount: number; // In RSSB rules, blank bubbles lose 1/3 mark!
  score: number;
  rawPositiveMarks: number;
  negativeDeduction: number;
  blankDeduction: number;
  maxMarks: number;
  accuracyPct: number;
  blankPct: number;
  disqualificationRisk: boolean;
  readinessBand: string;
  subjectStats: SubjectStat[];
}

export function calculateScoreSummary(
  questions: Question[],
  answers: Record<string, AnswerChoice>,
  exam: ExamConfig,
  applyBlankPenalty = false,
): ScoreSummary {
  const marksPerCorrect = exam.marksPerCorrect;
  const penaltyPerWrong = marksPerCorrect * exam.negativeMarkFraction;

  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  let blankCount = 0;

  const subjectBuckets = new Map<SubjectId, { total: number; correct: number; wrong: number; skipped: number }>();

  for (const q of questions) {
    const bucket = subjectBuckets.get(q.subject) ?? { total: 0, correct: 0, wrong: 0, skipped: 0 };
    bucket.total += 1;

    const choice = answers[q.id];
    if (!choice) {
      blankCount += 1;
      bucket.skipped += 1;
    } else if (choice === 'E') {
      skippedCount += 1;
      bucket.skipped += 1;
    } else if (choice === q.correct) {
      correctCount += 1;
      bucket.correct += 1;
    } else {
      wrongCount += 1;
      bucket.wrong += 1;
    }
    subjectBuckets.set(q.subject, bucket);
  }

  const totalQuestions = questions.length;
  const maxMarks = totalQuestions * marksPerCorrect;
  const rawPositiveMarks = correctCount * marksPerCorrect;
  const negativeDeduction = wrongCount * penaltyPerWrong;
  const blankDeduction = applyBlankPenalty ? blankCount * penaltyPerWrong : 0;
  const score = round2(rawPositiveMarks - negativeDeduction - blankDeduction);

  const attemptedCount = correctCount + wrongCount;
  const accuracyPct = attemptedCount > 0 ? round2((correctCount / attemptedCount) * 100) : 0;
  const blankPct = totalQuestions > 0 ? round2((blankCount / totalQuestions) * 100) : 0;
  const disqualificationRisk = exam.hasOptionE && blankPct > exam.blankLimitPct;

  const pct = maxMarks > 0 ? (score / maxMarks) * 100 : 0;
  let readinessBand = 'Needs Foundation';
  if (pct >= 75) readinessBand = 'Top Rank Zone';
  else if (pct >= 66.6) readinessBand = '200/300+ Target Met';
  else if (pct >= 55) readinessBand = 'Safe Qualifying Zone';
  else if (pct >= 40) readinessBand = 'Borderline — Push Accuracy';

  const subjectStats: SubjectStat[] = Array.from(subjectBuckets.entries()).map(([subject, b]) => {
    const sMax = b.total * marksPerCorrect;
    const sMarks = round2(b.correct * marksPerCorrect - b.wrong * penaltyPerWrong);
    const sAttempted = b.correct + b.wrong;
    return {
      subject,
      total: b.total,
      correct: b.correct,
      wrong: b.wrong,
      skipped: b.skipped,
      marks: sMarks,
      maxMarks: sMax,
      accuracyPct: sAttempted > 0 ? round2((b.correct / sAttempted) * 100) : 0,
    };
  });

  return {
    totalQuestions,
    correctCount,
    wrongCount,
    skippedCount,
    blankCount,
    penalizedBlankCount: applyBlankPenalty ? blankCount : 0,
    score,
    rawPositiveMarks: round2(rawPositiveMarks),
    negativeDeduction: round2(negativeDeduction),
    blankDeduction: round2(blankDeduction),
    maxMarks: round2(maxMarks),
    accuracyPct,
    blankPct,
    disqualificationRisk,
    readinessBand,
    subjectStats,
  };
}

export function buildAttemptRecord(
  questions: Question[],
  answers: Record<string, AnswerChoice>,
  exam: ExamConfig,
  mode: TestMode,
  title: string,
  timeUsedSec: number,
  durationLimitSec: number,
  nowMs = Date.now(),
): ExamAttempt {
  const summary = calculateScoreSummary(questions, answers, exam, false);
  const compactAnswers: Record<string, AnswerChoice> = {};
  for (const q of questions) {
    if (answers[q.id]) {
      compactAnswers[q.id] = answers[q.id];
    }
  }
  return {
    id: `att_${nowMs}_${Math.random().toString(36).slice(2, 7)}`,
    examId: exam.id,
    mode,
    title: title.slice(0, 120),
    totalQuestions: summary.totalQuestions,
    correctCount: summary.correctCount,
    wrongCount: summary.wrongCount,
    skippedCount: summary.skippedCount,
    blankCount: summary.blankCount,
    score: summary.score,
    maxMarks: summary.maxMarks,
    accuracyPct: summary.accuracyPct,
    timeUsedSec: Math.max(0, Math.min(durationLimitSec, Math.round(timeUsedSec))),
    durationLimitSec,
    subjectStats: summary.subjectStats,
    answerMap: compactAnswers,
    createdAtMs: nowMs,
  };
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTodayIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function computeNextStreak(current: ReminderSettings, todayIso = getTodayIsoDate()): ReminderSettings {
  if (current.lastCompletedDate === todayIso) {
    return current;
  }
  if (!current.lastCompletedDate) {
    return { ...current, streakDays: 1, lastCompletedDate: todayIso, updatedAtMs: Date.now() };
  }
  const prev = new Date(`${current.lastCompletedDate}T00:00:00`);
  const today = new Date(`${todayIso}T00:00:00`);
  const diffDays = Math.round((today.getTime() - prev.getTime()) / (24 * 3600 * 1000));
  const nextStreak = diffDays === 1 ? current.streakDays + 1 : 1;
  return {
    ...current,
    streakDays: nextStreak,
    lastCompletedDate: todayIso,
    updatedAtMs: Date.now(),
  };
}

export function isReminderDueNow(settings: ReminderSettings, now = new Date()): boolean {
  if (!settings.enabled) return false;
  if (!settings.days.includes(now.getDay())) return false;
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}` === settings.time;
}

export function getNextReminderLabel(settings: ReminderSettings, now = new Date()): string {
  if (!settings.enabled || settings.days.length === 0) return 'Reminders paused';
  const [hhStr, mmStr] = settings.time.split(':');
  const targetH = Number(hhStr);
  const targetM = Number(mmStr);
  if (Number.isNaN(targetH) || Number.isNaN(targetM)) return 'Invalid time';

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(targetH, targetM, 0, 0);
    if (!settings.days.includes(candidate.getDay())) continue;
    if (offset === 0 && candidate.getTime() <= now.getTime()) continue;
    const h12 = targetH % 12 === 0 ? 12 : targetH % 12;
    const ampm = targetH >= 12 ? 'PM' : 'AM';
    const timeFormatted = `${h12}:${String(targetM).padStart(2, '0')} ${ampm}`;
    if (offset === 0) return `Today at ${timeFormatted}`;
    if (offset === 1) return `Tomorrow at ${timeFormatted}`;
    return `${dayNames[candidate.getDay()]} at ${timeFormatted}`;
  }
  return 'Not scheduled';
}

export function buildReminderIcs(settings: ReminderSettings, examName: string): string {
  const [hhStr, mmStr] = settings.time.split(':');
  const hh = String(Number(hhStr) || 7).padStart(2, '0');
  const mm = String(Number(mmStr) || 0).padStart(2, '0');
  const icsDays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const byDay = settings.days
    .filter((d) => d >= 0 && d <= 6)
    .map((d) => icsDays[d])
    .join(',') || 'MO,TU,WE,TH,FR,SA,SU';

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dtStart = `${y}${m}${d}T${hh}${mm}00`;
  const endHour = String((Number(hh) + 1) % 24).padStart(2, '0');
  const dtEnd = `${y}${m}${d}T${endHour}${mm}00`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//200x200Score//StudyReminder//EN',
    'BEGIN:VEVENT',
    `UID:cet-reminder-${y}${m}${d}-${hh}${mm}@200score.app`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
    `SUMMARY:${examName} — Daily Practice (200 / 200 Score)`,
    'DESCRIPTION:Daily timed mock drill and solution review for RSSB CET Graduate Level 2026.',
    'BEGIN:VALARM',
    'TRIGGER:-PT5M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Time for ${examName} practice!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function filterQuestionsByMode(
  allQuestions: Question[],
  mode: TestMode,
  subject?: SubjectId,
): Question[] {
  switch (mode) {
    case 'full-mock':
      return allQuestions;
    case 'new-2026':
      return allQuestions.filter(
        (q) => q.sourceType === 'new-2026' || q.sourceType === 'current-2026' || q.subject === 'current-health-civic',
      );
    case 'repeated-pyq':
      return allQuestions.filter((q) => q.sourceType === 'pyq-repeated' || q.isHighProbability).slice(0, 40);
    case 'subject-drill':
      return subject ? allQuestions.filter((q) => q.subject === subject) : allQuestions.slice(0, 20);
    case 'quick-30': {
      const picks: Question[] = [];
      const seenSubjects = new Map<SubjectId, number>();
      // Prioritize high-probability & balanced mix across all 12 subjects
      const sorted = [...allQuestions].sort((a, b) => Number(b.isHighProbability) - Number(a.isHighProbability));
      for (const q of sorted) {
        if (picks.length >= 30) break;
        const cnt = seenSubjects.get(q.subject) ?? 0;
        if (cnt < 3) {
          picks.push(q);
          seenSubjects.set(q.subject, cnt + 1);
        }
      }
      for (const q of sorted) {
        if (picks.length >= 30) break;
        if (!picks.some((p) => p.id === q.id)) picks.push(q);
      }
      return picks;
    }
    default:
      return allQuestions;
  }
}

export function getDurationSecondsForMode(exam: ExamConfig, mode: TestMode, questionCount: number): number {
  if (mode === 'full-mock') return exam.durationMinutes * 60; // Exact 180 min = 10800s
  // Proportional real-exam pace (72 seconds per question)
  return Math.max(10 * 60, questionCount * Math.round((exam.durationMinutes * 60) / exam.totalQuestions));
}

export function computeWeakSubjects(attempts: ExamAttempt[]): { subject: SubjectId; accuracyPct: number; attempts: number }[] {
  const agg = new Map<SubjectId, { correct: number; attempted: number; count: number }>();
  for (const att of attempts) {
    for (const st of att.subjectStats) {
      const prev = agg.get(st.subject) ?? { correct: 0, attempted: 0, count: 0 };
      prev.correct += st.correct;
      prev.attempted += st.correct + st.wrong;
      prev.count += 1;
      agg.set(st.subject, prev);
    }
  }
  return Array.from(agg.entries())
    .map(([subject, v]) => ({
      subject,
      accuracyPct: v.attempted > 0 ? round2((v.correct / v.attempted) * 100) : 0,
      attempts: v.count,
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct);
}
