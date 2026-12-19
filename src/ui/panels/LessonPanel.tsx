// Left Pane - Lesson Content, 8-Chapter Selector, KaTeX Formulas & Signal Tables
import { BookOpen, PlayCircle, Sparkles } from 'lucide-react';
import { CHAPTERS } from '../../data/chapters';
import { useSimStore } from '../../store/useSimStore';
import { MathFormula } from '../common/MathFormula';

export function LessonPanel() {
  const activeChapter = useSimStore((s) => s.activeChapter);
  const setChapter = useSimStore((s) => s.setChapter);
  const jumpToDemo = useSimStore((s) => s.jumpToDemo);
  const setQuizOpen = useSimStore((s) => s.setQuizOpen);

  const chapter = CHAPTERS.find((c) => c.number === activeChapter) ?? CHAPTERS[4];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Chapter Grid */}
      <div className="p-3 border-b border-[#1F2937] bg-[#0B0F19]/60">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-[#06B6D4]" />
            Mục lục 8 Chương
          </span>
          <button
            onClick={() => setQuizOpen(true)}
            className="text-[11px] px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] border border-[#F59E0B]/30 hover:bg-[#F59E0B]/25 transition flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" />
            Quiz 10 câu
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {CHAPTERS.map((ch) => {
            const active = ch.number === activeChapter;
            return (
              <button
                key={ch.number}
                onClick={() => setChapter(ch.number)}
                title={ch.title}
                className={`px-2 py-1.5 rounded text-[11px] font-medium border transition ${
                  active
                    ? 'bg-[#06B6D4]/20 border-[#06B6D4] text-[#67E8F9] shadow-[0_0_12px_rgba(6,182,212,0.2)]'
                    : 'bg-[#111827] border-[#1F2937] text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                CH{ch.number}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Lesson Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 leading-snug">{chapter.title}</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{chapter.summary}</p>
        </div>

        {/* Key Concepts */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Kiến thức trọng tâm
          </div>
          <ul className="space-y-1.5">
            {chapter.bullets.map((b, i) => (
              <li key={i} className="text-xs text-slate-300 flex gap-2 leading-relaxed">
                <span className="text-[#06B6D4] mt-0.5 shrink-0">▸</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* KaTeX Formulas */}
        {chapter.formulas.length > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Công thức chuẩn giáo trình
            </div>
            {chapter.formulas.map((fm, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937]">
                <div className="text-[11px] text-[#F59E0B] font-medium mb-1">{fm.label}</div>
                <MathFormula latex={fm.latex} display />
                {fm.note && <div className="text-[10px] text-slate-400 mt-1">{fm.note}</div>}
              </div>
            ))}
          </div>
        )}

        {/* Reference Table */}
        {chapter.table && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {chapter.table.caption}
            </div>
            <div className="overflow-x-auto rounded-lg border border-[#1F2937]">
              <table className="w-full text-[10px] font-mono">
                <thead className="bg-[#0B0F19] text-slate-300">
                  <tr>
                    {chapter.table.headers.map((h) => (
                      <th key={h} className="px-1.5 py-1 text-left border-b border-[#1F2937] font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2937]">
                  {chapter.table.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-800/40">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-1.5 py-1 whitespace-nowrap ${
                            cIdx === 0 ? 'text-[#06B6D4] font-semibold' : 'text-slate-300'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Jump to 3D Playground Button */}
        {chapter.playgroundTarget && (
          <button
            onClick={() => jumpToDemo(chapter.playgroundTarget!)}
            className="w-full py-2 px-3 rounded-lg bg-[#06B6D4]/15 hover:bg-[#06B6D4]/25 border border-[#06B6D4]/40 text-[#67E8F9] text-xs font-medium flex items-center justify-center gap-2 transition"
          >
            <PlayCircle className="w-4 h-4" />
            {chapter.playgroundLabel ?? 'Xem mô phỏng 3D'}
          </button>
        )}
      </div>
    </div>
  );
}
