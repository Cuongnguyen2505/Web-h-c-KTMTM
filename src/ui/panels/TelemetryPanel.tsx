// Right Pane (24%) - Real-time Telemetry, Pipeline Gantt Chart, Control Signal Truth Table,
// IEEE 754 + Overflow Interactive Lab, Cache Hit/Miss Log & AMAT, I/O & Flynn controls
import { useMemo } from 'react';
import { Activity, AlertTriangle, CheckCircle2, Cpu } from 'lucide-react';
import { addTwosComplement, encodeIEEE754 } from '../../simulation/arithmetic/ieee754';
import {
  CacheMappingMode,
  ReplacementPolicy,
  simulateCacheAccesses,
  WritePolicy,
} from '../../simulation/memory/cacheEngine';
import { buildLittleEndianSteps } from '../../simulation/memory/littleEndian';
import { FLYNN_CATALOG, IO_TIMELINES, IoMode } from '../../simulation/parallel/ioAndFlynn';
import { simulatePipelineProgram } from '../../simulation/riscv/pipelineEngine';
import { simulateSingleCycleProgram } from '../../simulation/riscv/singleCycleEngine';
import { SYSTEM_BUS_STEPS } from '../../simulation/systemBus';
import { getActiveCachePreset, getActiveRiscvPreset, useSimStore } from '../../store/useSimStore';
import { MathFormula } from '../common/MathFormula';

function Mod1Telemetry() {
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const step = SYSTEM_BUS_STEPS[Math.min(cycleIndex, SYSTEM_BUS_STEPS.length - 1)];

  return (
    <div className="space-y-3">
      <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-1.5">
        <div className="text-[11px] font-semibold text-[#06B6D4]">{step.label}</div>
        <p className="text-xs text-slate-300 leading-relaxed">{step.description}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
        <div className="p-2 rounded bg-[#0B0F19] border border-[#1F2937]">
          <div className="text-[10px] text-slate-500">PC</div>
          <div className="text-[#06B6D4] font-semibold">{step.pc}</div>
        </div>
        <div className="p-2 rounded bg-[#0B0F19] border border-[#1F2937]">
          <div className="text-[10px] text-slate-500">Pha</div>
          <div className="text-[#F59E0B] font-semibold">{step.phase}</div>
        </div>
        <div className="p-2 rounded bg-[#0B0F19] border border-[#1F2937] col-span-2">
          <div className="text-[10px] text-slate-500">IR (Instruction Register)</div>
          <div className="text-slate-100">{step.ir}</div>
        </div>
      </div>
    </div>
  );
}

function Mod2Telemetry() {
  const sub = useSimStore((s) => s.mod2SubMode);
  const setSub = useSimStore((s) => s.setMod2SubMode);
  const memPresetId = useSimStore((s) => s.memPresetId);
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const selectedByteAddr = useSimStore((s) => s.selectedByteAddr);

  const ieeeInput = useSimStore((s) => s.ieeeInput);
  const setIeeeInput = useSimStore((s) => s.setIeeeInput);
  const twosA = useSimStore((s) => s.twosA);
  const twosB = useSimStore((s) => s.twosB);
  const setTwosA = useSimStore((s) => s.setTwosA);
  const setTwosB = useSimStore((s) => s.setTwosB);

  const steps = buildLittleEndianSteps(memPresetId);
  const curStep = steps[Math.min(cycleIndex, steps.length - 1)];
  const selCell = curStep.memorySnapshot.find((c) => c.addr === selectedByteAddr);

  const f = useMemo(() => encodeIEEE754(ieeeInput), [ieeeInput]);
  const addRes = useMemo(() => addTwosComplement(twosA, twosB, 8), [twosA, twosB]);

  return (
    <div className="space-y-3">
      {/* Sub-mode tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0F19] border border-[#1F2937]">
        <button
          onClick={() => setSub('memory')}
          className={`py-1.5 rounded text-[11px] font-medium transition ${
            sub === 'memory' ? 'bg-[#06B6D4]/20 text-[#67E8F9]' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Little-Endian
        </button>
        <button
          onClick={() => setSub('ieee754')}
          className={`py-1.5 rounded text-[11px] font-medium transition ${
            sub === 'ieee754' ? 'bg-[#06B6D4]/20 text-[#67E8F9]' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          IEEE 754 & Bù 2
        </button>
      </div>

      {sub === 'memory' ? (
        <div className="space-y-2.5">
          <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937]">
            <div className="text-[11px] font-mono text-[#F59E0B]">{curStep.instruction}</div>
            <p className="mt-1 text-xs text-slate-300 leading-relaxed">{curStep.description}</p>
          </div>
          {selCell && (
            <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#10B981]/40 space-y-1 font-mono text-[11px]">
              <div className="text-[#10B981] font-semibold">
                Byte đang chọn: 0x{selCell.addr.toString(16).toUpperCase()}
              </div>
              <div className="text-slate-300">
                Hex: 0x{selCell.value.toString(16).toUpperCase().padStart(2, '0')} | ASCII:{' '}
                {selCell.value >= 32 && selCell.value <= 126 ? `'${String.fromCharCode(selCell.value)}'` : '—'}
              </div>
              <div className="text-[#06B6D4]">
                lb (có dấu): 0x
                {((selCell.value >= 128 ? selCell.value - 256 : selCell.value) >>> 0)
                  .toString(16)
                  .toUpperCase()
                  .padStart(8, '0')}{' '}
                ({selCell.value >= 128 ? selCell.value - 256 : selCell.value})
              </div>
              <div className="text-[#F59E0B]">
                lbu (không dấu): 0x{selCell.value.toString(16).toUpperCase().padStart(8, '0')} ({selCell.value})
              </div>
            </div>
          )}
          <div className="text-[10px] text-slate-500">
            Mẹo: Click trực tiếp vào từng ô byte trên khối RAM 3D để so sánh lb vs lbu.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* IEEE 754 Converter */}
          <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-2">
            <label className="text-[11px] font-semibold text-slate-300 block">
              Nhập số thực thập phân (32-bit IEEE 754):
            </label>
            <input
              type="number"
              step="0.125"
              value={Number.isNaN(ieeeInput) ? '' : ieeeInput}
              onChange={(e) => setIeeeInput(e.target.value === '' ? 0 : parseFloat(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded bg-[#111827] border border-[#1F2937] text-xs font-mono text-white focus:outline-none focus:border-[#06B6D4]"
            />
            <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
              <div className="p-1.5 rounded bg-[#EF4444]/15 border border-[#EF4444]/40">
                <div className="text-[#FCA5A5]">S (1)</div>
                <div className="text-white font-bold">{f.signBit}</div>
              </div>
              <div className="p-1.5 rounded bg-[#F59E0B]/15 border border-[#F59E0B]/40">
                <div className="text-[#FCD34D]">e (8)</div>
                <div className="text-white font-bold">{f.expBits}</div>
                <div className="text-[9px] text-slate-400">
                  {f.biasedExp} (E={f.unbiasedExp})
                </div>
              </div>
              <div className="p-1.5 rounded bg-[#06B6D4]/15 border border-[#06B6D4]/40">
                <div className="text-[#67E8F9]">Hex</div>
                <div className="text-white font-bold">{f.hex}</div>
              </div>
            </div>
            <div className="text-[10px] font-mono text-[#67E8F9] break-all bg-[#111827] p-1.5 rounded border border-[#1F2937]">
              m: {f.mantissaBits}
            </div>
            <MathFormula latex={f.formulaExpanded} display={false} className="text-[11px] block overflow-x-auto" />
          </div>

          {/* 8-bit Two's Complement Adder */}
          <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">
              Cộng 2 số bù hai 8-bit (kiểm tra Overflow)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-slate-400">A [-128..127]</span>
                <input
                  type="number"
                  value={twosA}
                  onChange={(e) => setTwosA(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-[#111827] border border-[#1F2937] text-xs font-mono text-white"
                />
              </div>
              <div>
                <span className="text-[10px] text-slate-400">B [-128..127]</span>
                <input
                  type="number"
                  value={twosB}
                  onChange={(e) => setTwosB(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-[#111827] border border-[#1F2937] text-xs font-mono text-white"
                />
              </div>
            </div>
            <div
              className={`p-2 rounded border text-[11px] flex items-start gap-1.5 ${
                addRes.overflow
                  ? 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]'
                  : 'bg-[#10B981]/10 border-[#10B981]/40 text-[#6EE7B7]'
              }`}
            >
              {addRes.overflow ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <span>{addRes.reason}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Mod3Telemetry() {
  const mode = useSimStore((s) => s.mod3SubMode);
  const setMode = useSimStore((s) => s.setMod3SubMode);
  const riscvPresetId = useSimStore((s) => s.riscvPresetId);
  const customCode = useSimStore((s) => s.customCode);
  const setCustomCode = useSimStore((s) => s.setCustomCode);
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const setCycleIndex = useSimStore((s) => s.setCycleIndex);

  const preset = getActiveRiscvPreset(riscvPresetId);
  const pipeStates = useMemo(
    () => simulatePipelineProgram(customCode, preset.initialRegs, preset.initialMem),
    [customCode, preset]
  );
  const singleStates = useMemo(
    () => simulateSingleCycleProgram(customCode, preset.initialRegs, preset.initialMem),
    [customCode, preset]
  );

  const curPipe = pipeStates[Math.min(cycleIndex, Math.max(0, pipeStates.length - 1))];
  const curSingle = singleStates[Math.min(cycleIndex, Math.max(0, singleStates.length - 1))];

  return (
    <div className="space-y-3">
      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#0B0F19] border border-[#1F2937]">
        {(['single-cycle', 'multicycle', 'pipeline'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`py-1 rounded text-[10px] font-medium transition ${
              mode === m ? 'bg-[#06B6D4]/20 text-[#67E8F9]' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {m === 'single-cycle' ? 'Single' : m === 'multicycle' ? 'Multi' : 'Pipeline'}
          </button>
        ))}
      </div>

      {/* Assembly Editor */}
      <div>
        <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Mã lệnh RISC-V</div>
        <textarea
          value={customCode}
          onChange={(e) => setCustomCode(e.target.value)}
          rows={5}
          spellCheck={false}
          className="w-full p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] font-mono text-[11px] text-[#67E8F9] focus:outline-none focus:border-[#06B6D4] resize-none"
        />
      </div>

      {mode === 'pipeline' && curPipe ? (
        <div className="space-y-2.5">
          {/* Forwarding & Hazard Indicators */}
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            <div
              className={`p-2 rounded border ${
                curPipe.forwarding.forwardA !== '00'
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FCD34D]'
                  : 'bg-[#0B0F19] border-[#1F2937] text-slate-400'
              }`}
            >
              ForwardA = {curPipe.forwarding.forwardA}
            </div>
            <div
              className={`p-2 rounded border ${
                curPipe.forwarding.forwardB !== '00'
                  ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FCD34D]'
                  : 'bg-[#0B0F19] border-[#1F2937] text-slate-400'
              }`}
            >
              ForwardB = {curPipe.forwarding.forwardB}
            </div>
          </div>

          {curPipe.loadUseStall && (
            <div className="p-2 rounded-lg bg-[#EF4444]/15 border border-[#EF4444]/50 text-[11px] text-[#FCA5A5] flex gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{curPipe.stallReason}</span>
            </div>
          )}

          {/* Event Log */}
          <div className="p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-1">
            <div className="text-[10px] font-semibold text-slate-400">
              Sự kiện chu kỳ CC{curPipe.cycle}:
            </div>
            {curPipe.notes.length === 0 ? (
              <div className="text-[11px] text-slate-500">Nạp / dịch chuyển lệnh bình thường.</div>
            ) : (
              curPipe.notes.map((n, i) => (
                <div key={i} className="text-[11px] text-slate-200 leading-snug">
                  • {n}
                </div>
              ))
            )}
          </div>

          {/* Pipeline Gantt Matrix */}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
              Biểu đồ Pipeline Gantt (click chọn CC)
            </div>
            <div className="overflow-x-auto rounded border border-[#1F2937] bg-[#0B0F19]">
              <table className="w-full text-[9px] font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-[#1F2937]">
                    <th className="p-1 text-left">CC</th>
                    <th className="p-1">IF</th>
                    <th className="p-1">ID</th>
                    <th className="p-1">EX</th>
                    <th className="p-1">MEM</th>
                    <th className="p-1">WB</th>
                  </tr>
                </thead>
                <tbody>
                  {pipeStates.map((st, idx) => {
                    const isCur = idx === cycleIndex;
                    return (
                      <tr
                        key={st.cycle}
                        onClick={() => setCycleIndex(idx)}
                        className={`cursor-pointer border-b border-[#1F2937]/60 ${
                          isCur ? 'bg-[#06B6D4]/20' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className={`p-1 font-bold ${isCur ? 'text-[#67E8F9]' : 'text-slate-400'}`}>
                          {st.cycle}
                        </td>
                        {st.ganttRow.map((cell) => (
                          <td
                            key={cell.stage}
                            className={`p-1 text-center truncate max-w-[44px] ${
                              cell.isBubble
                                ? 'text-[#EF4444] font-bold'
                                : cell.isHazard
                                  ? 'text-[#F59E0B] font-semibold'
                                  : cell.label
                                    ? 'text-slate-200'
                                    : 'text-slate-700'
                            }`}
                          >
                            {cell.label ? cell.label.split(' ')[0] : '·'}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : curSingle ? (
        <div className="space-y-2.5">
          <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-xs text-slate-300 leading-relaxed">
            {curSingle.description}
          </div>
          {mode === 'multicycle' && (
            <div className="p-2 rounded bg-[#F59E0B]/10 border border-[#F59E0B]/30 text-[11px] text-[#FCD34D]">
              Multicycle: {curSingle.multicyclePhase}
            </div>
          )}
          {/* Signal Truth Table */}
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
            {(
              mode === 'multicycle'
                ? [
                    ['IorD', curSingle.signals.IorD],
                    ['IRWrite', curSingle.signals.IRWrite],
                    ['PCWrite', curSingle.signals.PCWrite],
                    ['PCWriteCond', curSingle.signals.PCWriteCond],
                    ['PCSource', curSingle.signals.PCSource],
                    ['ALUSrcA', curSingle.signals.ALUSrcA],
                    ['ALUSrcB', curSingle.signals.ALUSrcB],
                    ['ALUControl', curSingle.signals.ALUControl],
                  ]
                : [
                    ['ALUSrc', curSingle.signals.ALUSrc],
                    ['MemtoReg', curSingle.signals.MemtoReg],
                    ['RegWrite', curSingle.signals.RegWrite],
                    ['MemRead', curSingle.signals.MemRead],
                    ['MemWrite', curSingle.signals.MemWrite],
                    ['Branch', curSingle.signals.Branch],
                    ['ALUOp', curSingle.signals.ALUOp],
                    ['ALUControl', curSingle.signals.ALUControl],
                    ['Zero', curSingle.signals.Zero],
                    ['PCSrc', curSingle.signals.PCSrc],
                  ]
            ).map(([k, v]) => (
              <div key={String(k)} className="px-2 py-1 rounded bg-[#0B0F19] border border-[#1F2937] flex justify-between">
                <span className="text-slate-400">{k}</span>
                <span className={String(v) === '1' ? 'text-[#10B981] font-bold' : 'text-[#F59E0B] font-semibold'}>
                  {v}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Mod4Telemetry() {
  const cachePresetId = useSimStore((s) => s.cachePresetId);
  const mapping = useSimStore((s) => s.cacheMapping);
  const replacement = useSimStore((s) => s.cacheReplacement);
  const writePolicy = useSimStore((s) => s.cacheWritePolicy);
  const missPenalty = useSimStore((s) => s.cacheMissPenalty);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const setMapping = useSimStore((s) => s.setCacheMapping);
  const setReplacement = useSimStore((s) => s.setCacheReplacement);
  const setWritePolicy = useSimStore((s) => s.setCacheWritePolicy);
  const setMissPenalty = useSimStore((s) => s.setCacheMissPenalty);
  const setCycleIndex = useSimStore((s) => s.setCycleIndex);

  const preset = getActiveCachePreset(cachePresetId);
  const results = useMemo(
    () =>
      simulateCacheAccesses(
        preset.accesses,
        mapping,
        replacement,
        writePolicy,
        1,
        missPenalty
      ),
    [preset, mapping, replacement, writePolicy, missPenalty]
  );
  const cur = results[Math.min(cycleIndex, Math.max(0, results.length - 1))];

  return (
    <div className="space-y-3">
      {/* Cache Policy Config */}
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        <select
          value={mapping}
          onChange={(e) => setMapping(e.target.value as CacheMappingMode)}
          className="px-2 py-1.5 rounded bg-[#0B0F19] border border-[#1F2937] text-slate-200"
        >
          <option value="direct">Direct-mapped</option>
          <option value="fully-associative">Fully-associative</option>
        </select>
        <select
          value={replacement}
          onChange={(e) => setReplacement(e.target.value as ReplacementPolicy)}
          className="px-2 py-1.5 rounded bg-[#0B0F19] border border-[#1F2937] text-slate-200"
        >
          <option value="LRU">LRU</option>
          <option value="FIFO">FIFO</option>
          <option value="LFU">LFU</option>
          <option value="Random">Random</option>
        </select>
        <select
          value={writePolicy}
          onChange={(e) => setWritePolicy(e.target.value as WritePolicy)}
          className="px-2 py-1.5 rounded bg-[#0B0F19] border border-[#1F2937] text-slate-200"
        >
          <option value="write-back">Write-back (Dirty)</option>
          <option value="write-through">Write-through (Buffer)</option>
        </select>
        <div className="flex items-center gap-1 px-2 py-1 rounded bg-[#0B0F19] border border-[#1F2937]">
          <span className="text-slate-400">Pen:</span>
          <input
            type="number"
            min={1}
            max={200}
            value={missPenalty}
            onChange={(e) => setMissPenalty(Number(e.target.value))}
            className="w-full bg-transparent text-slate-100 font-mono focus:outline-none"
          />
        </div>
      </div>

      {/* Live Metrics */}
      {cur && (
        <>
          <div className="grid grid-cols-3 gap-1.5 font-mono text-center">
            <div className="p-2 rounded bg-[#0B0F19] border border-[#10B981]/30">
              <div className="text-[9px] text-slate-400">Hit Rate</div>
              <div className="text-xs font-bold text-[#10B981]">{(cur.hitRate * 100).toFixed(1)}%</div>
            </div>
            <div className="p-2 rounded bg-[#0B0F19] border border-[#EF4444]/30">
              <div className="text-[9px] text-slate-400">Miss Rate</div>
              <div className="text-xs font-bold text-[#EF4444]">{(cur.missRate * 100).toFixed(1)}%</div>
            </div>
            <div className="p-2 rounded bg-[#0B0F19] border border-[#06B6D4]/30">
              <div className="text-[9px] text-slate-400">AMAT</div>
              <div className="text-xs font-bold text-[#06B6D4]">{cur.amat.toFixed(2)}</div>
            </div>
          </div>

          <div
            className={`p-2 rounded-lg border text-[11px] leading-relaxed ${
              cur.hit
                ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#6EE7B7]'
                : 'bg-[#EF4444]/10 border-[#EF4444]/40 text-[#FCA5A5]'
            }`}
          >
            {cur.description}
          </div>

          {/* Access Log */}
          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
            {results.map((r, idx) => (
              <div
                key={r.step}
                onClick={() => setCycleIndex(idx)}
                className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center justify-between cursor-pointer ${
                  idx === cycleIndex
                    ? 'bg-[#06B6D4]/15 border-[#06B6D4]'
                    : 'bg-[#0B0F19] border-[#1F2937] hover:border-slate-600'
                }`}
              >
                <span className="text-slate-300">
                  #{r.step} {r.op[0]} B{r.blockId} → L{r.targetLine}
                </span>
                <span className={r.hit ? 'text-[#10B981] font-bold' : 'text-[#EF4444] font-bold'}>
                  {r.hit ? 'HIT' : r.missType}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Mod5Telemetry() {
  const sub = useSimStore((s) => s.mod5SubMode);
  const setSub = useSimStore((s) => s.setMod5SubMode);
  const ioMode = useSimStore((s) => s.ioMode);
  const setIoMode = useSimStore((s) => s.setIoMode);
  const flynnMode = useSimStore((s) => s.flynnMode);
  const setFlynnMode = useSimStore((s) => s.setFlynnMode);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const curIo = IO_TIMELINES[ioMode][Math.min(cycleIndex, IO_TIMELINES[ioMode].length - 1)];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B0F19] border border-[#1F2937]">
        <button
          onClick={() => setSub('io')}
          className={`py-1.5 rounded text-[11px] font-medium ${
            sub === 'io' ? 'bg-[#06B6D4]/20 text-[#67E8F9]' : 'text-slate-400'
          }`}
        >
          I/O & DMA
        </button>
        <button
          onClick={() => setSub('flynn')}
          className={`py-1.5 rounded text-[11px] font-medium ${
            sub === 'flynn' ? 'bg-[#06B6D4]/20 text-[#67E8F9]' : 'text-slate-400'
          }`}
        >
          Flynn (CH8)
        </button>
      </div>

      {sub === 'io' ? (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1">
            {(['programmed', 'interrupt', 'dma'] as IoMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setIoMode(m)}
                className={`py-1.5 rounded text-[10px] border font-medium ${
                  ioMode === m
                    ? 'bg-[#10B981]/20 border-[#10B981] text-[#6EE7B7]'
                    : 'bg-[#0B0F19] border-[#1F2937] text-slate-400'
                }`}
              >
                {m === 'programmed' ? 'Polling' : m === 'interrupt' ? 'IRQ' : 'DMA'}
              </button>
            ))}
          </div>
          <div className="p-2.5 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-1">
            <div className="text-[11px] font-semibold text-[#06B6D4]">{curIo.label}</div>
            <p className="text-xs text-slate-300 leading-relaxed">{curIo.description}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-5 gap-1">
            {(['ALL', 'SISD', 'SIMD', 'MISD', 'MIMD'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setFlynnMode(m)}
                className={`py-1 rounded text-[10px] border font-mono ${
                  flynnMode === m
                    ? 'bg-[#06B6D4]/20 border-[#06B6D4] text-[#67E8F9]'
                    : 'bg-[#0B0F19] border-[#1F2937] text-slate-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {FLYNN_CATALOG.filter((f) => flynnMode === 'ALL' || f.id === flynnMode).map((item) => (
            <div key={item.id} className="p-2 rounded-lg bg-[#0B0F19] border border-[#1F2937] space-y-0.5">
              <div className="text-[11px] font-bold text-[#06B6D4]">
                {item.id} — {item.viName}
              </div>
              <div className="text-[10px] text-slate-400">{item.description}</div>
              <div className="text-[10px] text-[#F59E0B]">VD: {item.example}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TelemetryPanel() {
  const currentModule = useSimStore((s) => s.currentModule);
  const titles: Record<string, string> = {
    mod1: 'Telemetry: Bus & Chu trình lệnh',
    mod2: 'Lab: Little-Endian & IEEE 754',
    mod3: 'Simulator: Datapath & Pipeline',
    mod4: 'Cache Visualizer & AMAT',
    mod5: 'Hệ thống I/O & Phân loại Flynn',
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2.5 border-b border-[#1F2937] flex items-center gap-2 bg-[#0B0F19]/60">
        {currentModule === 'mod3' ? (
          <Cpu className="w-4 h-4 text-[#06B6D4]" />
        ) : (
          <Activity className="w-4 h-4 text-[#F59E0B]" />
        )}
        <span className="text-xs font-semibold text-slate-200 truncate">{titles[currentModule]}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {currentModule === 'mod1' && <Mod1Telemetry />}
        {currentModule === 'mod2' && <Mod2Telemetry />}
        {currentModule === 'mod3' && <Mod3Telemetry />}
        {currentModule === 'mod4' && <Mod4Telemetry />}
        {currentModule === 'mod5' && <Mod5Telemetry />}
      </div>
    </div>
  );
}
