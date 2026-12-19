// 3-Pane Responsive Dark-Mode Layout: 28% Left (Lesson/Regs/Quiz) | 48% Center (3D Viewport) | 24% Right (Telemetry) + Bottom ControlBar
import { BookOpen, Camera, Cpu, Layers, ListChecks } from 'lucide-react';
import { SceneCanvas } from '../../3d/SceneCanvas';
import { ModuleId } from '../../data/chapters';
import { CAMERA_PRESETS, useSimStore } from '../../store/useSimStore';
import { ControlBar } from '../panels/ControlBar';
import { LessonPanel } from '../panels/LessonPanel';
import { QuizModal } from '../panels/QuizModal';
import { RegisterFileView } from '../panels/RegisterFileView';
import { TelemetryPanel } from '../panels/TelemetryPanel';

const MODULE_TABS: { id: ModuleId; label: string; ch: number }[] = [
  { id: 'mod1', label: 'M1: Bus', ch: 2 },
  { id: 'mod2', label: 'M2: Mem/Float', ch: 3 },
  { id: 'mod3', label: 'M3: Pipeline', ch: 5 },
  { id: 'mod4', label: 'M4: Cache', ch: 6 },
  { id: 'mod5', label: 'M5: I/O & Flynn', ch: 7 },
];

export function ThreePaneLayout() {
  const currentModule = useSimStore((s) => s.currentModule);
  const setModule = useSimStore((s) => s.setModule);
  const leftTab = useSimStore((s) => s.leftTab);
  const setLeftTab = useSimStore((s) => s.setLeftTab);
  const setQuizOpen = useSimStore((s) => s.setQuizOpen);

  const cameraPreset = useSimStore((s) => s.cameraPreset);
  const setCameraPreset = useSimStore((s) => s.setCameraPreset);
  const hoveredBlock = useSimStore((s) => s.hoveredBlock);
  const selectedBlock = useSimStore((s) => s.selectedBlock);
  const activeTooltip = hoveredBlock ?? selectedBlock;

  const camList = CAMERA_PRESETS[currentModule];

  return (
    <div className="w-screen h-screen flex flex-col bg-[#0B0F19] text-slate-100 overflow-hidden">
      {/* Top Brand & Module Switcher Bar */}
      <header className="h-12 px-4 bg-[#111827] border-b border-[#1F2937] flex items-center justify-between shrink-0 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#06B6D4]/20 border border-[#06B6D4]/50 flex items-center justify-center">
            <Cpu className="w-4 h-4 text-[#06B6D4]" />
          </div>
          <div className="leading-tight">
            <div className="text-xs font-bold tracking-wide text-slate-100">
              RISC-V 3D Interactive Lab
            </div>
            <div className="text-[10px] text-slate-400">
              Kiến trúc Máy tính RV32I • Chương 1 → Chương 8
            </div>
          </div>
        </div>

        {/* 5 Module Switcher */}
        <nav className="hidden lg:flex items-center gap-1 bg-[#0B0F19] p-1 rounded-lg border border-[#1F2937]">
          {MODULE_TABS.map((tab) => {
            const active = currentModule === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setModule(tab.id, tab.ch)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#06B6D4]/20 text-[#67E8F9] border border-[#06B6D4]/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Legend & Quiz */}
        <div className="flex items-center gap-3">
          <div className="hidden xl:flex items-center gap-2.5 text-[10px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#06B6D4]" /> Dữ liệu
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" /> Điều khiển
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#EF4444]" /> Hazard/Miss
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" /> Hit/OK
            </span>
          </div>
          <button
            onClick={() => setQuizOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-[#F59E0B]/15 border border-[#F59E0B]/40 text-[#FCD34D] text-[11px] font-medium hover:bg-[#F59E0B]/25 transition flex items-center gap-1.5"
          >
            <ListChecks className="w-3.5 h-3.5" />
            Quiz
          </button>
        </div>
      </header>

      {/* Main 3-Pane Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANE (28%) */}
        <aside className="w-[28%] min-w-[260px] max-w-[420px] bg-[#111827] border-r border-[#1F2937] flex flex-col overflow-hidden">
          {/* Left Tabs */}
          <div className="grid grid-cols-2 border-b border-[#1F2937] shrink-0">
            <button
              onClick={() => setLeftTab('lesson')}
              className={`py-2 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition ${
                leftTab === 'lesson'
                  ? 'border-[#06B6D4] text-[#67E8F9] bg-[#06B6D4]/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Bài học & Công thức
            </button>
            <button
              onClick={() => setLeftTab('regs')}
              className={`py-2 text-xs font-medium flex items-center justify-center gap-1.5 border-b-2 transition ${
                leftTab === 'regs'
                  ? 'border-[#06B6D4] text-[#67E8F9] bg-[#06B6D4]/5'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Thanh ghi (x0–x31)
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            {leftTab === 'regs' ? <RegisterFileView /> : <LessonPanel />}
          </div>
        </aside>

        {/* CENTER PANE (48%): 3D Viewport */}
        <main className="flex-1 min-w-0 relative bg-[#0B0F19]">
          <SceneCanvas />

          {/* Floating Camera Presets */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap pointer-events-auto">
            <span className="px-2 py-1 rounded-lg bg-[#111827]/85 backdrop-blur border border-[#1F2937] text-[10px] text-slate-400 flex items-center gap-1">
              <Camera className="w-3 h-3 text-[#06B6D4]" />
              Camera:
            </span>
            {camList.map((cam) => (
              <button
                key={cam.name}
                onClick={() => setCameraPreset(cam)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-medium backdrop-blur border transition ${
                  cameraPreset.name === cam.name
                    ? 'bg-[#06B6D4]/25 border-[#06B6D4] text-[#67E8F9]'
                    : 'bg-[#111827]/80 border-[#1F2937] text-slate-300 hover:border-slate-500'
                }`}
              >
                {cam.name}
              </button>
            ))}
          </div>

          {/* Interactive Tooltip for Hovered / Selected 3D Hardware Block */}
          {activeTooltip && (
            <div
              className="absolute bottom-3 left-3 max-w-xs p-3 rounded-xl bg-[#111827]/92 backdrop-blur-md border shadow-xl pointer-events-none"
              style={{ borderColor: activeTooltip.accent ?? '#06B6D4' }}
            >
              <div className="text-xs font-bold text-slate-100">{activeTooltip.title}</div>
              {activeTooltip.subtitle && (
                <div className="text-[11px] font-mono text-[#06B6D4] mt-0.5">
                  {activeTooltip.subtitle}
                </div>
              )}
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                {activeTooltip.description}
              </p>
            </div>
          )}

          {/* Subtle Interaction Hint */}
          <div className="absolute bottom-3 right-3 px-2 py-1 rounded bg-[#111827]/70 border border-[#1F2937] text-[10px] text-slate-400 pointer-events-none">
            Kéo để xoay • Cuộn để zoom • Hover/Click khối 3D
          </div>
        </main>

        {/* RIGHT PANE (24%) */}
        <aside className="w-[24%] min-w-[250px] max-w-[380px] bg-[#111827] border-l border-[#1F2937] flex flex-col overflow-hidden">
          <TelemetryPanel />
        </aside>
      </div>

      {/* Bottom Playback Control Bar */}
      <ControlBar />

      {/* Quiz Modal */}
      <QuizModal />
    </div>
  );
}
