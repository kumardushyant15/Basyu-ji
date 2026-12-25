export type OptionKey = 'A' | 'B' | 'C' | 'D';
export type AnswerChoice = OptionKey | 'E'; // E = Question not attempted (official RSSB rule)
export type LanguageMode = 'both' | 'en' | 'hi';

export type SubjectId =
  | 'indian-history'
  | 'raj-history-culture'
  | 'indian-geography'
  | 'raj-geography'
  | 'polity'
  | 'economy'
  | 'science-tech'
  | 'math-reasoning'
  | 'current-health-civic'
  | 'computer-ai'
  | 'english'
  | 'hindi';

export interface SubjectMeta {
  id: SubjectId;
  nameEn: string;
  nameHi: string;
  shortName: string;
  color: string;
  targetQuestions2026: number;
  avg2022: number;
  avg2024: number;
  newIn2026?: boolean;
}

export type SourceType = 'pyq-repeated' | 'pyq-2024' | 'pyq-2022' | 'new-2026' | 'current-2026';

export interface Question {
  id: string;
  examId: string;
  number: number;
  subject: SubjectId;
  topic: string;
  textEn: string;
  textHi: string;
  options: Record<OptionKey, { en: string; hi: string }>;
  correct: OptionKey;
  explanationEn: string;
  explanationHi: string;
  keyFact: string;
  trapNote?: string;
  sourceType: SourceType;
  sourceLabel: string;
  difficulty: 'Easy' | 'Moderate' | 'Tricky';
  isHighProbability: boolean;
}

export interface ExamConfig {
  id: string;
  name: string;
  shortName: string;
  board: string;
  year: number;
  status: 'active' | 'coming-soon';
  totalQuestions: number;
  maxMarks: number;
  marksPerCorrect: number;
  negativeMarkFraction: number; // 1/3 means deduct (marksPerCorrect * 1/3)
  durationMinutes: number;
  hasOptionE: boolean;
  blankLimitPct: number; // e.g., 10%
  description: string;
  highlights: string[];
}

export type TestMode = 'full-mock' | 'quick-30' | 'new-2026' | 'subject-drill' | 'repeated-pyq';

export interface SubjectStat {
  subject: SubjectId;
  total: number;
  correct: number;
  wrong: number;
  skipped: number;
  marks: number;
  maxMarks: number;
  accuracyPct: number;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  mode: TestMode;
  title: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  blankCount: number;
  score: number;
  maxMarks: number;
  accuracyPct: number;
  timeUsedSec: number;
  durationLimitSec: number;
  subjectStats: SubjectStat[];
  answerMap: Record<string, AnswerChoice>;
  createdAtMs: number;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:MM (24h)
  days: number[]; // 0=Sun..6=Sat
  focusSubject: SubjectId | 'all';
  targetScore: number;
  lastCompletedDate: string; // YYYY-MM-DD
  streakDays: number;
  updatedAtMs: number;
}

export interface BookmarkRecord {
  questionId: string;
  examId: string;
  subject: SubjectId;
  note: string;
  createdAtMs: number;
}

export interface ExamRequestRecord {
  id: string;
  examName: string;
  board: string;
  notes: string;
  createdAtMs: number;
}

export interface PaperAnalysisSummary {
  paperCode: string;
  year: 2022 | 2024;
  shiftLabel: string;
  totalQuestions: number;
  optionsCount: 4 | 5;
  negativeMarking: string;
  statementBasedPct: number;
  matchListCount: number;
  rajasthanSharePct: number;
  note: string;
}

export type AppView = 'overview' | 'practice' | 'results' | 'analysis' | 'exams' | 'reminders';
