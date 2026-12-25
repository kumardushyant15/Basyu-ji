import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScoreSummary,
  formatClock,
  computeNextStreak,
  isReminderDueNow,
  getNextReminderLabel,
  buildReminderIcs,
  filterQuestionsByMode,
  getDurationSecondsForMode,
  computeWeakSubjects,
  buildAttemptRecord,
} from './examEngine';
import { ACTIVE_EXAM, SUBJECTS } from '../data/examsAndAnalysis';
import { ALL_QUESTIONS } from '../data/questions';
import { ReminderSettings, AnswerChoice, OptionKey } from '../types/exam';

test('150-question bank integrity: exact count, unique IDs, numbers, and bilingual explanations', () => {
  assert.equal(ALL_QUESTIONS.length, 150, 'Total question count must be exactly 150');

  const ids = new Set<string>();
  const nums = new Set<number>();
  const optionKeys: OptionKey[] = ['A', 'B', 'C', 'D'];

  for (const q of ALL_QUESTIONS) {
    assert.ok(!ids.has(q.id), `Duplicate ID: ${q.id}`);
    ids.add(q.id);
    assert.ok(!nums.has(q.number), `Duplicate number: ${q.number}`);
    nums.add(q.number);

    assert.equal(q.examId, ACTIVE_EXAM.id);
    assert.ok(q.textEn.trim().length > 5, `${q.id} missing textEn`);
    assert.ok(q.textHi.trim().length > 5, `${q.id} missing textHi`);
    assert.ok(optionKeys.includes(q.correct), `${q.id} invalid correct option: ${q.correct}`);
    assert.ok(q.explanationEn.trim().length > 10, `${q.id} missing explanationEn`);
    assert.ok(q.explanationHi.trim().length > 10, `${q.id} missing explanationHi`);
    assert.ok(q.keyFact.trim().length > 4, `${q.id} missing keyFact`);
    assert.ok(q.sourceLabel.trim().length > 3, `${q.id} missing sourceLabel`);

    for (const k of optionKeys) {
      assert.ok(q.options[k].en.trim().length > 0, `${q.id} option ${k} missing en`);
      assert.ok(q.options[k].hi.trim().length > 0, `${q.id} option ${k} missing hi`);
    }
  }
});

test('subject distribution sums to 150 and matches SUBJECTS metadata exactly', () => {
  const counts = new Map<string, number>();
  for (const q of ALL_QUESTIONS) {
    counts.set(q.subject, (counts.get(q.subject) ?? 0) + 1);
  }
  let targetSum = 0;
  for (const s of SUBJECTS) {
    targetSum += s.targetQuestions2026;
    assert.equal(
      counts.get(s.id) ?? 0,
      s.targetQuestions2026,
      `Subject ${s.id} count mismatch: got ${counts.get(s.id) ?? 0}, expected ${s.targetQuestions2026}`,
    );
  }
  assert.equal(targetSum, 150);
});

test('scoring engine applies +2 correct, -2/3 wrong, 0 on Option E, and blank-limit check', () => {
  const sample = ALL_QUESTIONS.slice(0, 10);
  const answers: Record<string, AnswerChoice> = {};
  // 5 correct, 3 wrong, 1 marked E, 1 blank (10% exactly -> not > 10%)
  for (let i = 0; i < 5; i++) answers[sample[i].id] = sample[i].correct;
  const wrongOpt = (ans: OptionKey): OptionKey => (ans === 'A' ? 'B' : 'A');
  for (let i = 5; i < 8; i++) answers[sample[i].id] = wrongOpt(sample[i].correct);
  answers[sample[8].id] = 'E';

  const summary = calculateScoreSummary(sample, answers, ACTIVE_EXAM, false);
  assert.equal(summary.correctCount, 5);
  assert.equal(summary.wrongCount, 3);
  assert.equal(summary.skippedCount, 1);
  assert.equal(summary.blankCount, 1);
  assert.equal(summary.rawPositiveMarks, 10);
  assert.equal(summary.negativeDeduction, 2); // 3 * 2/3 = 2
  assert.equal(summary.score, 8);
  assert.equal(summary.accuracyPct, 62.5); // 5 / 8
  assert.equal(summary.disqualificationRisk, false);

  // With 2 blanks out of 10 (20% > 10%) -> triggers RSSB disqualification warning
  delete answers[sample[9].id];
  delete answers[sample[8].id];
  const risky = calculateScoreSummary(sample, answers, ACTIVE_EXAM, true);
  assert.equal(risky.blankCount, 2);
  assert.equal(risky.disqualificationRisk, true);
  assert.equal(risky.blankDeduction, 1.33);
  assert.equal(risky.score, 6.67);
});

test('timer formatting and mode durations match real CET exam rules', () => {
  assert.equal(formatClock(10800), '03:00:00');
  assert.equal(formatClock(3661), '01:01:01');
  assert.equal(formatClock(-5), '00:00:00');
  assert.equal(getDurationSecondsForMode(ACTIVE_EXAM, 'full-mock', 150), 10800);
  assert.equal(getDurationSecondsForMode(ACTIVE_EXAM, 'quick-30', 30), 2160);
});

test('mode filters return valid non-empty question sets', () => {
  assert.equal(filterQuestionsByMode(ALL_QUESTIONS, 'full-mock').length, 150);
  assert.equal(filterQuestionsByMode(ALL_QUESTIONS, 'quick-30').length, 30);
  assert.ok(filterQuestionsByMode(ALL_QUESTIONS, 'new-2026').length >= 10);
  assert.ok(filterQuestionsByMode(ALL_QUESTIONS, 'repeated-pyq').length >= 20);
  assert.equal(filterQuestionsByMode(ALL_QUESTIONS, 'subject-drill', 'math-reasoning').length, 16);
});

test('reminder streak, schedule labels, and ICS export work reliably', () => {
  const base: ReminderSettings = {
    enabled: true,
    time: '07:00',
    days: [1, 2, 3, 4, 5],
    focusSubject: 'all',
    targetScore: 200,
    lastCompletedDate: '2026-12-24',
    streakDays: 3,
    updatedAtMs: 0,
  };
  const next = computeNextStreak(base, '2026-12-25');
  assert.equal(next.streakDays, 4);
  const broken = computeNextStreak(base, '2026-12-27');
  assert.equal(broken.streakDays, 1);

  const mondayAt7 = new Date('2026-12-21T07:00:00'); // Monday
  assert.equal(isReminderDueNow(base, mondayAt7), true);
  assert.equal(isReminderDueNow(base, new Date('2026-12-20T07:00:00')), false); // Sunday
  assert.ok(getNextReminderLabel(base, new Date('2026-12-21T06:00:00')).includes('Today'));

  const ics = buildReminderIcs(base, ACTIVE_EXAM.name);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('weak-subject ranking aggregates attempt history correctly', () => {
  const qMath = ALL_QUESTIONS.filter((q) => q.subject === 'math-reasoning').slice(0, 2);
  const qHindi = ALL_QUESTIONS.filter((q) => q.subject === 'hindi').slice(0, 2);
  const sample = [...qMath, ...qHindi];
  const answers: Record<string, AnswerChoice> = {
    [qMath[0].id]: qMath[0].correct === 'A' ? 'B' : 'A',
    [qMath[1].id]: qMath[1].correct === 'A' ? 'B' : 'A',
    [qHindi[0].id]: qHindi[0].correct,
    [qHindi[1].id]: qHindi[1].correct,
  };
  const att = buildAttemptRecord(sample, answers, ACTIVE_EXAM, 'quick-30', 'Test', 120, 600, 1000);
  const weak = computeWeakSubjects([att]);
  assert.equal(weak[0].subject, 'math-reasoning');
  assert.equal(weak[0].accuracyPct, 0);
  assert.equal(weak[1].subject, 'hindi');
  assert.equal(weak[1].accuracyPct, 100);
});

test('verified math PYQ spot-checks match exact analytical solutions', () => {
  const qById = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));
  assert.equal(qById.get('q102')?.correct, 'D'); // 2133 1/3 cm
  assert.equal(qById.get('q103')?.correct, 'B'); // 18 km/hr
  assert.equal(qById.get('q104')?.correct, 'D'); // ₹9,920
  assert.equal(qById.get('q105')?.correct, 'A'); // ₹138.25
  assert.equal(qById.get('q106')?.correct, 'C'); // 1.5 yrs
  assert.equal(qById.get('q108')?.correct, 'C'); // 1% loss
  assert.equal(qById.get('q110')?.correct, 'C'); // 17 m
  assert.equal(qById.get('q111')?.correct, 'B'); // 119 m
  assert.equal(qById.get('q114')?.correct, 'D'); // ₹1,440
  assert.equal(qById.get('q115')?.correct, 'A'); // 38 yrs
  assert.equal(qById.get('q116')?.correct, 'C'); // ₹10,000
  assert.equal(qById.get('q117')?.correct, 'A'); // North-East
});
