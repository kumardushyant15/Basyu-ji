import React from 'react';
import {
  BarChart3,
  CheckCircle2,
  FileText,
  Flame,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  NEW_2026_ADDITIONS,
  PATTERN_COMPARISON,
  SUBJECTS,
  TOP_REPEATED_HOTSPOTS,
  UPLOADED_PAPERS_ANALYSIS,
} from '../data/examsAndAnalysis';

interface AnalysisViewProps {
  onStartNew2026: () => void;
  onStartRepeatedPyq: () => void;
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  onStartNew2026,
  onStartRepeatedPyq,
}) => {
  const chartData = SUBJECTS.map((s) => ({
    name: s.shortName,
    fullName: s.nameEn,
    '2022 Avg': s.avg2022,
    '2024 Avg': s.avg2024,
    '2026 Target': s.targetQuestions2026,
  }));

  return (
    <div className="space-y-8">
      {/* Header + Summary Metrics */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A5F]">
              Evidence-Based Analysis · RSSB CET Graduate Level
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
              8 Unique Past Papers &amp; 2026 Syllabus Shift
            </h1>
            <p className="mt-2 text-sm text-[#475569] leading-relaxed">
              Every uploaded PDF was audited end to end (1 official 2026 syllabus + 4 master booklets
              from 2024 + 4 unique booklets from 2022). One duplicate upload of Shift 131A was
              removed before computing averages.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartNew2026}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162C49] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice 2026 New</span>
            </button>
            <button
              type="button"
              onClick={onStartRepeatedPyq}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
            >
              <Flame className="h-3.5 w-3.5 text-[#9A3412]" aria-hidden="true" />
              <span>Drill Repeated PYQs</span>
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 pt-5 border-t border-[#E4E7EC]">
          <div>
            <p className="text-xs text-[#64748B]">Unique Booklets</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">8</p>
            <p className="text-[11px] text-[#64748B]">1 duplicate (131A) removed</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">PYQs Analyzed</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] tabular-nums">1,200</p>
            <p className="text-[11px] text-[#64748B]">150 MCQs per shift booklet</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Statement Qs Shift</p>
            <p className="mt-1 text-2xl font-bold text-[#1D4ED8] tabular-nums">8% → 14%</p>
            <p className="text-[11px] text-[#64748B]">2022 average vs 2024 average</p>
          </div>
          <div>
            <p className="text-xs text-[#64748B]">Rajasthan GK Share</p>
            <p className="mt-1 text-2xl font-bold text-[#9A3412] tabular-nums">36% → 28%</p>
            <p className="text-[11px] text-[#64748B]">More balanced national + tech Qs</p>
          </div>
        </div>
      </section>

      {/* Weightage Comparison Grouped Bar Chart */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Subject Weightage: 2022 Avg vs 2024 Avg vs 2026 Model Target
          </h2>
        </div>
        <p className="text-xs text-[#64748B] mb-5">
          Question counts per 150-MCQ booklet across all 12 official syllabus sections.
        </p>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: -16, bottom: 42 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#475569' }}
                angle={-28}
                textAnchor="end"
                interval={0}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.fullName ?? ''
                }
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #E4E7EC',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '18px' }} />
              <Bar dataKey="2022 Avg" fill="#94A3B8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="2024 Avg" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="2026 Target" fill="#1E3A5F" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* New 2026 Syllabus Additions */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#0F172A]">New &amp; Updated 2026 Syllabus Topics</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {NEW_2026_ADDITIONS.map((block) => (
            <div
              key={block.section}
              className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6"
            >
              <h3 className="text-sm font-bold text-[#1E3A5F]">{block.section}</h3>
              <ul className="mt-3 space-y-2.5 text-xs sm:text-sm text-[#334155]">
                {block.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5 text-[#059669]"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pattern Comparison Matrix */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6 overflow-x-auto">
        <h2 className="text-base font-bold text-[#0F172A] mb-4">
          Exam Rules Comparison: 2022 vs 2024 vs 2026
        </h2>
        <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[620px]">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-[#64748B]">
              <th className="py-2.5 pr-4 font-semibold">Parameter</th>
              <th className="py-2.5 px-4 font-semibold">2022 Pattern</th>
              <th className="py-2.5 px-4 font-semibold">2024 Pattern</th>
              <th className="py-2.5 pl-4 font-semibold text-[#1E3A5F]">2026 Official Syllabus</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {PATTERN_COMPARISON.map((row) => (
              <tr key={row.metric}>
                <td className="py-3 pr-4 font-semibold text-[#0F172A]">{row.metric}</td>
                <td className="py-3 px-4 text-[#64748B]">{row.y2022}</td>
                <td className="py-3 px-4 text-[#475569]">{row.y2024}</td>
                <td className="py-3 pl-4 font-medium text-[#1E3A5F]">{row.y2026}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* 8-Paper Audit Table */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">Uploaded Master Booklets Breakdown</h2>
        </div>
        <table className="w-full text-left border-collapse text-xs min-w-[780px]">
          <thead>
            <tr className="border-b border-[#E4E7EC] text-[#64748B]">
              <th className="py-2.5 pr-3 font-semibold">Paper</th>
              <th className="py-2.5 px-3 font-semibold">Options</th>
              <th className="py-2.5 px-3 font-semibold">Negative Rule</th>
              <th className="py-2.5 px-3 font-semibold">Stmt %</th>
              <th className="py-2.5 px-3 font-semibold">Match Qs</th>
              <th className="py-2.5 px-3 font-semibold">Raj. GK %</th>
              <th className="py-2.5 pl-3 font-semibold">Key Observation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {UPLOADED_PAPERS_ANALYSIS.map((p) => (
              <tr key={p.paperCode}>
                <td className="py-3 pr-3 whitespace-nowrap">
                  <span className="font-bold text-[#0F172A]">{p.paperCode}</span>
                  <span className="ml-1.5 text-[#64748B]">({p.year})</span>
                </td>
                <td className="py-3 px-3 tabular-nums text-[#334155]">{p.optionsCount} (A–{p.optionsCount === 5 ? 'E' : 'D'})</td>
                <td className="py-3 px-3 text-[#475569]">{p.negativeMarking}</td>
                <td className="py-3 px-3 tabular-nums font-semibold text-[#1D4ED8]">{p.statementBasedPct}%</td>
                <td className="py-3 px-3 tabular-nums text-[#334155]">{p.matchListCount}</td>
                <td className="py-3 px-3 tabular-nums font-semibold text-[#9A3412]">{p.rajasthanSharePct}%</td>
                <td className="py-3 pl-3 text-[#475569] leading-snug max-w-sm">{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Top 12 Repeated Hotspots */}
      <section className="bg-white border border-[#E4E7EC] rounded-2xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#0F172A] mb-4">
          Top 12 Most Repeated Topics Across 2022 &amp; 2024
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOP_REPEATED_HOTSPOTS.map((spot) => (
            <div
              key={spot.topic}
              className="rounded-xl border border-[#E4E7EC] bg-[#F8FAFC] p-4 flex flex-col justify-between gap-2"
            >
              <p className="text-sm font-semibold text-[#0F172A] leading-snug">{spot.topic}</p>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E4E7EC]">
                <span className="text-[#64748B]">{spot.subject}</span>
                <span className="font-bold text-[#1E3A5F] tabular-nums">{spot.count}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
