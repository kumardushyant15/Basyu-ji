import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  BookmarkRecord,
  ExamAttempt,
  ExamRequestRecord,
  ReminderSettings,
} from '../types/exam';
import { db, handleFirestoreError, OperationType } from './firebase';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function ensureSafeId(id: string, label: string): string {
  const cleaned = id.trim();
  if (!SAFE_ID_REGEX.test(cleaned)) {
    throw new Error(`Invalid ${label} ID`);
  }
  return cleaned;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string,
  defaults: ReminderSettings,
): Promise<ReminderSettings> {
  const safeUid = ensureSafeId(uid, 'user');
  const path = `users/${safeUid}`;
  try {
    const ref = doc(db, 'users', safeUid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        enabled: Boolean(data.reminderEnabled),
        time: typeof data.reminderTime === 'string' ? data.reminderTime : defaults.time,
        days: Array.isArray(data.reminderDays)
          ? data.reminderDays.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6).slice(0, 7)
          : defaults.days,
        focusSubject: typeof data.focusSubject === 'string' ? (data.focusSubject as ReminderSettings['focusSubject']) : 'all',
        targetScore: typeof data.targetScore === 'number' ? data.targetScore : 200,
        streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
        lastCompletedDate: typeof data.lastCompletedDate === 'string' ? data.lastCompletedDate : '',
        updatedAtMs: Date.now(),
      };
    }

    await setDoc(ref, {
      userId: safeUid,
      displayName: displayName.slice(0, 100),
      email: email.slice(0, 160),
      reminderEnabled: defaults.enabled,
      reminderTime: defaults.time,
      reminderDays: defaults.days.slice(0, 7),
      focusSubject: defaults.focusSubject.slice(0, 40),
      targetScore: Math.min(300, Math.max(0, Math.round(defaults.targetScore))),
      streakDays: Math.max(0, Math.round(defaults.streakDays)),
      lastCompletedDate: defaults.lastCompletedDate.slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return defaults;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserReminderSettings(
  uid: string,
  settings: ReminderSettings,
): Promise<void> {
  const safeUid = ensureSafeId(uid, 'user');
  const path = `users/${safeUid}`;
  try {
    const ref = doc(db, 'users', safeUid);
    await updateDoc(ref, {
      reminderEnabled: settings.enabled,
      reminderTime: settings.time,
      reminderDays: settings.days.slice(0, 7),
      focusSubject: settings.focusSubject.slice(0, 40),
      targetScore: Math.min(300, Math.max(0, Math.round(settings.targetScore))),
      streakDays: Math.max(0, Math.round(settings.streakDays)),
      lastCompletedDate: settings.lastCompletedDate.slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserAttempts(uid: string): Promise<ExamAttempt[]> {
  const safeUid = ensureSafeId(uid, 'user');
  const path = `users/${safeUid}/attempts`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'attempts'),
      where('userId', '==', safeUid),
      orderBy('createdAtMs', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        examId: String(data.examId),
        mode: data.mode as ExamAttempt['mode'],
        title: String(data.title),
        totalQuestions: Number(data.totalQuestions),
        correctCount: Number(data.correctCount),
        wrongCount: Number(data.wrongCount),
        skippedCount: Number(data.skippedCount),
        blankCount: Number(data.blankCount),
        score: Number(data.score),
        maxMarks: Number(data.maxMarks),
        accuracyPct: Number(data.accuracyPct),
        timeUsedSec: Number(data.timeUsedSec),
        durationLimitSec: Number(data.durationLimitSec),
        subjectStats: [],
        answerMap: (data.answerMap as ExamAttempt['answerMap']) || {},
        createdAtMs: Number(data.createdAtMs),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserAttempt(uid: string, attempt: ExamAttempt): Promise<void> {
  const safeUid = ensureSafeId(uid, 'user');
  const safeAttemptId = ensureSafeId(attempt.id, 'attempt');
  const path = `users/${safeUid}/attempts/${safeAttemptId}`;
  try {
    const ref = doc(db, 'users', safeUid, 'attempts', safeAttemptId);
    await setDoc(ref, {
      userId: safeUid,
      examId: attempt.examId.slice(0, 64),
      mode: attempt.mode,
      title: attempt.title.slice(0, 120),
      totalQuestions: Math.round(attempt.totalQuestions),
      correctCount: Math.round(attempt.correctCount),
      wrongCount: Math.round(attempt.wrongCount),
      skippedCount: Math.round(attempt.skippedCount),
      blankCount: Math.round(attempt.blankCount),
      score: Number(attempt.score.toFixed(2)),
      maxMarks: Number(attempt.maxMarks),
      accuracyPct: Number(attempt.accuracyPct.toFixed(2)),
      timeUsedSec: Math.max(0, Math.round(attempt.timeUsedSec)),
      durationLimitSec: Math.max(60, Math.round(attempt.durationLimitSec)),
      answerMap: attempt.answerMap,
      createdAtMs: attempt.createdAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkRecord[]> {
  const safeUid = ensureSafeId(uid, 'user');
  const path = `users/${safeUid}/bookmarks`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'bookmarks'),
      where('userId', '==', safeUid),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        questionId: String(data.questionId),
        examId: String(data.examId),
        subject: data.subject as BookmarkRecord['subject'],
        note: String(data.note || ''),
        createdAtMs: Number(data.createdAtMs || Date.now()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserBookmark(uid: string, bookmark: BookmarkRecord): Promise<void> {
  const safeUid = ensureSafeId(uid, 'user');
  const safeQid = ensureSafeId(bookmark.questionId, 'question');
  const path = `users/${safeUid}/bookmarks/${safeQid}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'bookmarks', safeQid), {
      userId: safeUid,
      questionId: safeQid,
      examId: bookmark.examId.slice(0, 64),
      subject: bookmark.subject.slice(0, 40),
      note: bookmark.note.slice(0, 300),
      createdAtMs: bookmark.createdAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserBookmark(uid: string, questionId: string): Promise<void> {
  const safeUid = ensureSafeId(uid, 'user');
  const safeQid = ensureSafeId(questionId, 'question');
  const path = `users/${safeUid}/bookmarks/${safeQid}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'bookmarks', safeQid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserExamRequests(uid: string): Promise<ExamRequestRecord[]> {
  const safeUid = ensureSafeId(uid, 'user');
  const path = `users/${safeUid}/examRequests`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'examRequests'),
      where('userId', '==', safeUid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        examName: String(data.examName),
        board: String(data.board),
        notes: String(data.notes || ''),
        createdAtMs: Number(data.createdAtMs || Date.now()),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserExamRequest(uid: string, req: ExamRequestRecord): Promise<void> {
  const safeUid = ensureSafeId(uid, 'user');
  const safeReqId = ensureSafeId(req.id, 'request');
  const path = `users/${safeUid}/examRequests/${safeReqId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'examRequests', safeReqId), {
      userId: safeUid,
      examName: req.examName.slice(0, 80),
      board: req.board.slice(0, 80),
      notes: req.notes.slice(0, 300),
      createdAtMs: req.createdAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
