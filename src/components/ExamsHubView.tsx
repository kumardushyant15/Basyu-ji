import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  PlusCircle,
} from 'lucide-react';
import { EXAMS } from '../data/examsAndAnalysis';
import { ExamRequestRecord } from '../types/exam';

interface ExamsHubViewProps {
  requests: ExamRequestRecord[];
  onLaunchActiveMock: () => void;
  onSubmitRequest: (examName: string, board: string, notes: string) => void;
}

export const ExamsHubView: React.FC<ExamsHubViewProps> = ({
  requests,
  onLaunchActiveMock,
  onSubmitRequest,
}) => {
  const [examName, setExamName] = useState('');
  const [board, setBoard] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = examName.trim();
    const cleanedBoard = board.trim();
    const cleanedNotes = notes.trim();

    if (!cleanedName || !cleanedBoard) {
      setError('Please enter both the exam name and conducting board.');
      setSubmittedNotice('');
      return;
    }

    setError('');
    onSubmitRequest(cleanedName, cleanedBoard, cleanedNotes);
    setExamName('');
    setBoard('');
    setNotes('');
    setSubmittedNotice(`Saved request for "${cleanedName}". It is queued for future updates.`);
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
          Multi-Exam Platform Architecture
        </p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
          Exam Library &amp; Upcoming Test Packs
        </h1>
        <p className="mt-2 text-sm text-[#475569] leading-relaxed max-w-2xl">
          200 / 200 Score is built on a modular exam registry so new Rajasthan and national exams
          plug directly into the same timer, Option E evaluator, reminder engine, and cloud sync.
        </p>
      </section>

      {/* Exam Registry Grid */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {EXAMS.map((exam) => {
          const isActive = exam.status === 'active';
          return (
            <article
              key={exam.id}
              className={`rounded-2xl border p-5 sm:p-6 flex flex-col justify-between bg-white ${
                isActive ? 'border-[#1E3A5F]' : 'border-[#E4E7EC]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#64748B]">{exam.board}</span>
                  {isActive ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#64748B]">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Planned Slot
                    </span>
                  )}
                </div>

                <h2 className="mt-2 text-lg font-bold text-[#0F172A]">{exam.name}</h2>
                <p className="mt-1 text-xs font-medium text-[#1E3A5F] tabular-nums">
                  {exam.totalQuestions} Qs · {exam.maxMarks} Marks · {exam.durationMinutes} Min
                </p>
                <p className="mt-3 text-xs sm:text-sm text-[#475569] leading-relaxed">
                  {exam.description}
                </p>

                <ul className="mt-4 space-y-1.5 text-xs text-[#334155]">
                  {exam.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E4E7EC]">
                {isActive ? (
                  <button
                    type="button"
                    onClick={onLaunchActiveMock}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] transition-colors"
                  >
                    <span>Launch Full Mock</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2.5 text-xs font-medium text-[#64748B] cursor-not-allowed"
                  >
                    Ready for future question pack
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Request Next Exam Form + Saved List */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 bg-white border border-[#E4E7EC] rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#0F172A]">Request Next Exam Pack</h2>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Save the exams you want added next (e.g., SSC CGL, REET, Junior Accountant, Sub-Inspector).
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
            <div>
              <label htmlFor="req-exam-name" className="block text-xs font-medium text-[#334155] mb-1">
                Exam Name
              </label>
              <input
                id="req-exam-name"
                type="text"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g., RSSB Junior Accountant"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="req-exam-board" className="block text-xs font-medium text-[#334155] mb-1">
                Conducting Board
              </label>
              <input
                id="req-exam-board"
                type="text"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
                placeholder="e.g., RSSB Rajasthan / RPSC / SSC"
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="req-exam-notes" className="block text-xs font-medium text-[#334155] mb-1">
                Focus Notes (optional)
              </label>
              <textarea
                id="req-exam-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Target year, negative marking rule, or specific topics needed..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}
            {submittedNotice && (
              <p role="status" className="text-xs font-medium text-[#059669]">
                {submittedNotice}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B] transition-colors"
            >
              <span>Save Exam Request</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E4E7EC] rounded-2xl p-6">
          <h2 className="text-base font-bold text-[#0F172A]">Queued Exam Requests ({requests.length})</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Stored locally and synced to your account when signed in.
          </p>

          {requests.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
              No exam requests submitted yet. Use the form to queue your next target exam.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#F1F5F9]">
              {requests.map((req) => (
                <li key={req.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">{req.examName}</span>
                    <span className="text-xs text-[#64748B] shrink-0">{req.board}</span>
                  </div>
                  {req.notes && <p className="text-xs text-[#475569]">{req.notes}</p>}
                  <p className="text-[11px] text-[#94A3B8]">
                    Added{' '}
                    {new Date(req.createdAtMs).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
