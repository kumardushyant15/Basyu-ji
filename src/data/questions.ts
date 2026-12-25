import { Question } from '../types/exam';
import { QUESTIONS_PART_1 } from './questionsPart1';
import { QUESTIONS_PART_2 } from './questionsPart2';
import { QUESTIONS_PART_3 } from './questionsPart3';

export const ALL_QUESTIONS: Question[] = [
  ...QUESTIONS_PART_1,
  ...QUESTIONS_PART_2,
  ...QUESTIONS_PART_3,
];

export const QUESTION_MAP = new Map<string, Question>(ALL_QUESTIONS.map((q) => [q.id, q]));
