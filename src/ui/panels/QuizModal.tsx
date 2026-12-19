// Interactive 10-question Textbook Quiz Modal with auto-grading, KaTeX explanations & "Xem minh họa 3D" jump button
import { CheckCircle2, Eye, RotateCcw, X, XCircle } from 'lucide-react';
import { QUIZ_QUESTIONS } from '../../data/quizzes';
import { useSimStore } from '../../store/useSimStore';
import { MathFormula } from '../common/MathFormula';

export function QuizModal() {
  const quizOpen = useSimStore((s) => s.quizOpen);
  const setQuizOpen = useSimStore((s) => s.setQuizOpen);
  const quizAnswers = useSimStore((s) => s.quizAnswers);
  const answerQuiz = useSimStore((s) => s.answerQuiz);
  const resetQuiz = useSimStore((s) => s.resetQuiz);
  const jumpToDemo = useSimStore((s) => s.jumpToDemo);

  if (!quizOpen) return null;

  const answeredCount = Object.keys(quizAnswers).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => quizAnswers[q.id] === q.correctIndex
  ).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#111827] border border-[#1F2937] rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#1F2937] flex items-center justify-between bg-[#0B0F19]">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Bài tập Trắc nghiệm & Thực hành RISC-V (10 câu chuẩn giáo trình)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Đã trả lời: <span className="text-[#06B6D4] font-semibold">{answeredCount}/{QUIZ_QUESTIONS.length}</span> •
              Điểm hiện tại: <span className="text-[#10B981] font-semibold">{correctCount}/{QUIZ_QUESTIONS.length}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetQuiz}
              className="px-2.5 py-1.5 rounded-lg bg-[#111827] border border-[#1F2937] text-xs text-slate-300 hover:border-slate-500 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
            <button
              onClick={() => setQuizOpen(false)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Questions Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {QUIZ_QUESTIONS.map((q) => {
            const chosen = quizAnswers[q.id];
            const isAnswered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;

            return (
              <div
                key={q.id}
                className="p-4 rounded-xl bg-[#0B0F19] border border-[#1F2937] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-[#06B6D4]/15 text-[#67E8F9] border border-[#06B6D4]/30 mr-2">
                      CH{q.chapter} • {q.topic}
                    </span>
                    <span className="text-sm font-medium text-slate-100">
                      Câu {q.id}: {q.question}
                    </span>
                  </div>
                </div>

                {/* Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, idx) => {
                    let cls =
                      'bg-[#111827] border-[#1F2937] text-slate-300 hover:border-slate-500';
                    if (isAnswered) {
                      if (idx === q.correctIndex) {
                        cls = 'bg-[#10B981]/15 border-[#10B981] text-[#6EE7B7] font-semibold';
                      } else if (idx === chosen && !isCorrect) {
                        cls = 'bg-[#EF4444]/15 border-[#EF4444] text-[#FCA5A5]';
                      } else {
                        cls = 'bg-[#111827]/50 border-[#1F2937] text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        onClick={() => answerQuiz(q.id, idx)}
                        className={`text-left px-3 py-2 rounded-lg border text-xs transition flex items-center gap-2 ${cls}`}
                      >
                        <span className="font-mono text-[11px] opacity-75">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isAnswered && idx === q.correctIndex && (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                        )}
                        {isAnswered && idx === chosen && !isCorrect && (
                          <XCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Step-by-step explanation & 3D demo jump button */}
                {isAnswered && (
                  <div className="p-3 rounded-lg bg-[#111827] border border-[#1F2937] space-y-2">
                    <div
                      className={`text-xs font-semibold ${
                        isCorrect ? 'text-[#10B981]' : 'text-[#EF4444]'
                      }`}
                    >
                      {isCorrect ? 'Chính xác! 🎉' : 'Chưa đúng — xem giải thích:'}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{q.explanation}</p>
                    {q.explanationLatex && (
                      <div className="p-2 rounded bg-[#0B0F19] border border-[#1F2937]">
                        <MathFormula latex={q.explanationLatex} display />
                      </div>
                    )}
                    <button
                      onClick={() => jumpToDemo(q.demoTarget)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#06B6D4]/15 hover:bg-[#06B6D4]/25 border border-[#06B6D4]/40 text-[#67E8F9] text-[11px] font-medium transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Xem minh họa 3D: {q.demoTarget.label}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
