// Bottom Simulation Control Bar: Play / Pause / Step / Back / Reset / Speed + Cycle Counter & Preset Selector
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { CACHE_PRESETS, RISCV_PRESETS } from '../../data/presets';
import { useSimStore } from '../../store/useSimStore';

const SPEEDS = [0.25, 0.5, 1, 2];

export function ControlBar() {
  const currentModule = useSimStore((s) => s.currentModule);
  const isPlaying = useSimStore((s) => s.isPlaying);
  const speed = useSimStore((s) => s.speed);
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const getMaxCycleIndex = useSimStore((s) => s.getMaxCycleIndex);

  const togglePlay = useSimStore((s) => s.togglePlay);
  const stepForward = useSimStore((s) => s.stepForward);
  const stepBackward = useSimStore((s) => s.stepBackward);
  const resetCycle = useSimStore((s) => s.resetCycle);
  const setSpeed = useSimStore((s) => s.setSpeed);

  const riscvPresetId = useSimStore((s) => s.riscvPresetId);
  const setRiscvPreset = useSimStore((s) => s.setRiscvPreset);
  const cachePresetId = useSimStore((s) => s.cachePresetId);
  const setCachePreset = useSimStore((s) => s.setCachePreset);
  const memPresetId = useSimStore((s) => s.memPresetId);
  const setMemPreset = useSimStore((s) => s.setMemPreset);

  const maxIdx = getMaxCycleIndex();
  const totalCycles = maxIdx + 1;

  return (
    <div className="h-14 px-4 bg-[#111827] border-t border-[#1F2937] flex items-center justify-between gap-4 shrink-0">
      {/* Left: Transport Controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={resetCycle}
          title="Reset về chu kỳ đầu"
          className="p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-slate-300 hover:border-slate-500 hover:text-white transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          onClick={stepBackward}
          disabled={cycleIndex <= 0}
          title="Lùi 1 chu kỳ (Step Backward)"
          className="p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-slate-300 hover:border-[#06B6D4] hover:text-[#67E8F9] disabled:opacity-35 transition"
        >
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          onClick={togglePlay}
          title={isPlaying ? 'Tạm dừng' : 'Chạy tự động'}
          className={`px-3.5 py-2 rounded-lg border font-medium text-xs flex items-center gap-1.5 transition ${
            isPlaying
              ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#FCD34D]'
              : 'bg-[#06B6D4]/20 border-[#06B6D4] text-[#67E8F9] hover:bg-[#06B6D4]/30'
          }`}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          onClick={stepForward}
          disabled={cycleIndex >= maxIdx}
          title="Tiến 1 chu kỳ (Step Forward)"
          className="p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-slate-300 hover:border-[#06B6D4] hover:text-[#67E8F9] disabled:opacity-35 transition"
        >
          <SkipForward className="w-4 h-4" />
        </button>

        {/* Cycle Counter Badge */}
        <div className="ml-2 px-3 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] font-mono text-xs flex items-center gap-2">
          <span className="text-slate-400">Chu kỳ:</span>
          <span className="text-[#06B6D4] font-bold">
            CC{cycleIndex + 1} / {totalCycles}
          </span>
        </div>
      </div>

      {/* Center: Context-Aware Preset Selector */}
      <div className="hidden md:flex items-center gap-2 flex-1 justify-center max-w-md">
        {currentModule === 'mod3' && (
          <select
            value={riscvPresetId}
            onChange={(e) => setRiscvPreset(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-xs text-slate-200 focus:outline-none focus:border-[#06B6D4]"
          >
            {RISCV_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {currentModule === 'mod4' && (
          <select
            value={cachePresetId}
            onChange={(e) => setCachePreset(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-xs text-slate-200 focus:outline-none focus:border-[#06B6D4]"
          >
            {CACHE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {currentModule === 'mod2' && (
          <select
            value={memPresetId}
            onChange={(e) => setMemPreset(e.target.value as 'array-hemL' | 'store-123456ab')}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-xs text-slate-200 focus:outline-none focus:border-[#06B6D4]"
          >
            <option value="array-hemL">CH3: Mảng A (0x4C6D6548 'HemL') — lw / add / sw / lb</option>
            <option value="store-123456ab">CH3: sw t1, 20(s3) (0x123456AB) — lb vs lbu</option>
          </select>
        )}
      </div>

      {/* Right: Speed Selector */}
      <div className="flex items-center gap-1">
        <span className="text-[11px] text-slate-400 mr-1">Speed:</span>
        {SPEEDS.map((sp) => (
          <button
            key={sp}
            onClick={() => setSpeed(sp)}
            className={`px-2 py-1 rounded text-[11px] font-mono border transition ${
              speed === sp
                ? 'bg-[#06B6D4]/20 border-[#06B6D4] text-[#67E8F9]'
                : 'bg-[#0B0F19] border-[#1F2937] text-slate-400 hover:text-slate-200'
            }`}
          >
            {sp}x
          </button>
        ))}
      </div>
    </div>
  );
}
