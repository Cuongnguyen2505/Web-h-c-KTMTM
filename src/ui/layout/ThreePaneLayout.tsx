// 3-Pane Responsive Layout with draggable resize handles & Dark/Light Mode toggle
import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Camera, Cpu, Layers, ListChecks, Moon, Sun } from 'lucide-react';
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

const DEFAULT_LEFT_PCT = 28;
const DEFAULT_RIGHT_PCT = 24;
const MIN_LEFT_PCT = 16;
const MAX_LEFT_PCT = 45;
const MIN_RIGHT_PCT = 16;
const MAX_RIGHT_PCT = 42;
const MIN_CENTER_PCT = 25;
const PANE_STORAGE_KEY = 'riscv-3d-pane-sizes';

function loadPaneSizes(): { left: number; right: number } {
  try {
    const raw = window.localStorage.getItem(PANE_STORAGE_KEY);
    if (!raw) return { left: DEFAULT_LEFT_PCT, right: DEFAULT_RIGHT_PCT };
    const parsed = JSON.parse(raw) as { left?: number; right?: number };
    const left =
      typeof parsed.left === 'number'
        ? Math.min(MAX_LEFT_PCT, Math.max(MIN_LEFT_PCT, parsed.left))
        : DEFAULT_LEFT_PCT;
    const right =
      typeof parsed.right === 'number'
        ? Math.min(MAX_RIGHT_PCT, Math.max(MIN_RIGHT_PCT, parsed.right))
        : DEFAULT_RIGHT_PCT;
    if (100 - left - right < MIN_CENTER_PCT) {
      return { left: DEFAULT_LEFT_PCT, right: DEFAULT_RIGHT_PCT };
    }
    return { left, right };
  } catch {
    return { left: DEFAULT_LEFT_PCT, right: DEFAULT_RIGHT_PCT };
  }
}

export function ThreePaneLayout() {
  const currentModule = useSimStore((s) => s.currentModule);
  const setModule = useSimStore((s) => s.setModule);
  const leftTab = useSimStore((s) => s.leftTab);
  const setLeftTab = useSimStore((s) => s.setLeftTab);
  const setQuizOpen = useSimStore((s) => s.setQuizOpen);
  const theme = useSimStore((s) => s.theme);
  const toggleTheme = useSimStore((s) => s.toggleTheme);

  const cameraPreset = useSimStore((s) => s.cameraPreset);
  const setCameraPreset = useSimStore((s) => s.setCameraPreset);
  const hoveredBlock = useSimStore((s) => s.hoveredBlock);
  const selectedBlock = useSimStore((s) => s.selectedBlock);
  const activeTooltip = hoveredBlock ?? selectedBlock;

  const camList = CAMERA_PRESETS[currentModule];

  // Draggable 3-pane widths (%)
  const bodyRef = useRef<HTMLDivElement>(null);
  const [paneSizes, setPaneSizes] = useState<{ left: number; right: number }>(loadPaneSizes);
  const [draggingSide, setDraggingSide] = useState<'left' | 'right' | null>(null);

  const savePaneSizes = useCallback((next: { left: number; right: number }) => {
    try {
      window.localStorage.setItem(PANE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!draggingSide) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = bodyRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;

      setPaneSizes((prev) => {
        if (draggingSide === 'left') {
          const rawLeft = ((e.clientX - rect.left) / rect.width) * 100;
          const maxAllowed = Math.min(MAX_LEFT_PCT, 100 - prev.right - MIN_CENTER_PCT);
          const nextLeft = Math.max(MIN_LEFT_PCT, Math.min(maxAllowed, rawLeft));
          return { ...prev, left: nextLeft };
        } else {
          const rawRight = ((rect.right - e.clientX) / rect.width) * 100;
          const maxAllowed = Math.min(MAX_RIGHT_PCT, 100 - prev.left - MIN_CENTER_PCT);
          const nextRight = Math.max(MIN_RIGHT_PCT, Math.min(maxAllowed, rawRight));
          return { ...prev, right: nextRight };
        }
      });
    };

    const handlePointerUp = () => {
      setDraggingSide(null);
      setPaneSizes((current) => {
        savePaneSizes(current);
        return current;
      });
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingSide, savePaneSizes]);

  const resetPane = (side: 'left' | 'right') => {
    setPaneSizes((prev) => {
      const next =
        side === 'left'
          ? { ...prev, left: DEFAULT_LEFT_PCT }
          : { ...prev, right: DEFAULT_RIGHT_PCT };
      savePaneSizes(next);
      return next;
    });
  };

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

        {/* Legend, Theme Toggle & Quiz */}
        <div className="flex items-center gap-2.5">
          <div className="hidden xl:flex items-center gap-2.5 text-[10px] text-slate-400 mr-1">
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
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Chuyển sang Light Mode' : 'Chuyển sang Dark Mode'}
            aria-label="Toggle theme"
            className="px-2 py-1 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-slate-300 hover:border-[#06B6D4] hover:text-[#67E8F9] transition flex items-center gap-1.5 text-[11px] font-medium"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#0284C7]" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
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
      <div ref={bodyRef} className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Prevent WebGL canvas from swallowing pointer events during drag */}
        {draggingSide && <div className="absolute inset-0 z-40 cursor-col-resize" />}

        {/* LEFT PANE */}
        <aside
          style={{ width: `${paneSizes.left}%` }}
          className="min-w-[200px] bg-[#111827] flex flex-col overflow-hidden shrink-0"
        >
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

        {/* LEFT RESIZE HANDLE */}
        <div
          role="separator"
          aria-orientation="vertical"
          title="Kéo để chỉnh độ rộng • Double-click để đặt lại"
          onPointerDown={() => setDraggingSide('left')}
          onDoubleClick={() => resetPane('left')}
          className={`pane-resizer w-1.5 shrink-0 cursor-col-resize relative group flex items-center justify-center bg-[#1F2937]/70 hover:bg-[#06B6D4] transition-colors ${
            draggingSide === 'left' ? 'bg-[#06B6D4]' : ''
          }`}
        >
          <div className="w-0.5 h-8 rounded-full bg-slate-500/70 group-hover:bg-white transition-colors" />
        </div>

        {/* CENTER PANE: 3D Viewport */}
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
            Kéo để xoay • Cuộn để zoom • Kéo vạch giữa để đổi cỡ vùng
          </div>
        </main>

        {/* RIGHT RESIZE HANDLE */}
        <div
          role="separator"
          aria-orientation="vertical"
          title="Kéo để chỉnh độ rộng • Double-click để đặt lại"
          onPointerDown={() => setDraggingSide('right')}
          onDoubleClick={() => resetPane('right')}
          className={`pane-resizer w-1.5 shrink-0 cursor-col-resize relative group flex items-center justify-center bg-[#1F2937]/70 hover:bg-[#06B6D4] transition-colors ${
            draggingSide === 'right' ? 'bg-[#06B6D4]' : ''
          }`}
        >
          <div className="w-0.5 h-8 rounded-full bg-slate-500/70 group-hover:bg-white transition-colors" />
        </div>

        {/* RIGHT PANE */}
        <aside
          style={{ width: `${paneSizes.right}%` }}
          className="min-w-[200px] bg-[#111827] flex flex-col overflow-hidden shrink-0"
        >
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
