// Realtime 32 RISC-V Registers (x0..x31) inspector showing Hex & Decimal
import { useMemo } from 'react';
import { buildLittleEndianSteps } from '../../simulation/memory/littleEndian';
import { REG_ALIAS_MAP, RISCV_REGISTERS, toHex32 } from '../../simulation/riscv/isa';
import { simulatePipelineProgram } from '../../simulation/riscv/pipelineEngine';
import { simulateSingleCycleProgram } from '../../simulation/riscv/singleCycleEngine';
import { getActiveRiscvPreset, useSimStore } from '../../store/useSimStore';

export function RegisterFileView() {
  const currentModule = useSimStore((s) => s.currentModule);
  const mod3SubMode = useSimStore((s) => s.mod3SubMode);
  const riscvPresetId = useSimStore((s) => s.riscvPresetId);
  const customCode = useSimStore((s) => s.customCode);
  const memPresetId = useSimStore((s) => s.memPresetId);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const { registers, changedRegs, sourceNote } = useMemo(() => {
    const empty = new Array(32).fill(0);
    if (currentModule === 'mod3') {
      const p = getActiveRiscvPreset(riscvPresetId);
      if (mod3SubMode === 'pipeline') {
        const states = simulatePipelineProgram(customCode, p.initialRegs, p.initialMem);
        const cur = states[Math.min(cycleIndex, Math.max(0, states.length - 1))];
        return {
          registers: cur?.registers ?? empty,
          changedRegs: new Set(cur?.changedRegs ?? []),
          sourceNote: `Pipeline CC${cur?.cycle ?? 1}`,
        };
      } else {
        const states = simulateSingleCycleProgram(customCode, p.initialRegs, p.initialMem);
        const cur = states[Math.min(cycleIndex, Math.max(0, states.length - 1))];
        return {
          registers: cur?.registers ?? empty,
          changedRegs: new Set(cur?.changedRegs ?? []),
          sourceNote: `Single-Cycle CC${cur?.cycle ?? 1}`,
        };
      }
    }

    if (currentModule === 'mod2') {
      const steps = buildLittleEndianSteps(memPresetId);
      const cur = steps[Math.min(cycleIndex, steps.length - 1)];
      const regs = [...empty];
      const changed = new Set<number>();
      for (const [alias, val] of Object.entries(cur.regChanges)) {
        const idx = REG_ALIAS_MAP[alias];
        if (idx !== undefined && idx > 0) {
          regs[idx] = val | 0;
          changed.add(idx);
        }
      }
      return { registers: regs, changedRegs: changed, sourceNote: cur.label };
    }

    // Default snapshot for other modules
    return { registers: empty, changedRegs: new Set<number>(), sourceNote: 'RV32I (x0–x31)' };
  }, [currentModule, mod3SubMode, riscvPresetId, customCode, memPresetId, cycleIndex]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1F2937] flex items-center justify-between bg-[#0B0F19]/60">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          32 Thanh ghi RV32I
        </span>
        <span className="text-[10px] font-mono text-[#06B6D4]">{sourceNote}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {RISCV_REGISTERS.map((reg) => {
          const val = registers[reg.index] ?? 0;
          const isChanged = changedRegs.has(reg.index);
          const isNonZero = val !== 0;
          return (
            <div
              key={`${reg.index}-${isChanged ? cycleIndex : 's'}`}
              title={reg.role}
              className={`flex items-center justify-between px-2 py-1 rounded border text-[11px] font-mono transition ${
                isChanged
                  ? 'reg-flash border-[#06B6D4] bg-[#06B6D4]/20 text-white'
                  : isNonZero
                    ? 'border-[#1F2937] bg-[#111827] text-slate-200'
                    : 'border-transparent bg-[#0B0F19]/40 text-slate-500'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className={`w-7 font-semibold ${isChanged ? 'text-[#67E8F9]' : 'text-slate-400'}`}>
                  {reg.name}
                </span>
                <span className="text-[10px] text-[#F59E0B] w-9">{reg.abi}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={isChanged ? 'text-[#10B981] font-semibold' : ''}>{toHex32(val)}</span>
                <span className="w-12 text-right text-[10px] text-slate-400">{val}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
