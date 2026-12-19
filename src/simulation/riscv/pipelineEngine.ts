// 5-Stage Pipelined RISC-V Engine (IF | ID | EX | MEM | WB)
// Implements exact textbook Forwarding Unit (EX/MEM, MEM/WB) & Load-Use Hazard Detection (Stall + Bubble)
import { createBubble, getAluControl, ParsedInstruction, parseProgram } from './isa';

export type PipelineStageName = 'IF' | 'ID' | 'EX' | 'MEM' | 'WB';

export interface PipelineSlot {
  inst: ParsedInstruction | null;
  instIndex: number | null; // original index in program (-1 for bubble)
  aluResult?: number;
  memData?: number;
  wbData?: number;
  regWrite: boolean;
  memRead: boolean;
  memWrite: boolean;
  memToReg: boolean;
  rd: number;
  rs1: number;
  rs2: number;
  rs1Val?: number;
  rs2Val?: number;
}

export interface ForwardingEvent {
  forwardA: '00' | '01' | '10';
  forwardB: '00' | '01' | '10';
  reasonA?: string;
  reasonB?: string;
  exHazard: boolean;
  memHazard: boolean;
}

export interface PipelineCycleState {
  cycle: number; // 1-based CC1, CC2...
  stages: Record<PipelineStageName, PipelineSlot>;
  forwarding: ForwardingEvent;
  loadUseStall: boolean;
  stallReason: string | null;
  registers: number[];
  changedRegs: number[];
  ganttRow: { stage: PipelineStageName; label: string; isBubble: boolean; isHazard: boolean }[];
  notes: string[];
  dataMemSnapshot: Record<number, number>;
}

const emptySlot = (): PipelineSlot => ({
  inst: null,
  instIndex: null,
  regWrite: false,
  memRead: false,
  memWrite: false,
  memToReg: false,
  rd: 0,
  rs1: 0,
  rs2: 0,
});

function instToSlot(inst: ParsedInstruction, instIndex: number): PipelineSlot {
  const isBubble = Boolean(inst.isBubble) || inst.format === 'NOP';
  return {
    inst,
    instIndex: isBubble ? -1 : instIndex,
    regWrite: !isBubble && ['0110011', '0010011', '0000011'].includes(inst.opcode),
    memRead: !isBubble && inst.opcode === '0000011',
    memWrite: !isBubble && inst.opcode === '0100011',
    memToReg: !isBubble && inst.opcode === '0000011',
    rd: isBubble ? 0 : inst.rd,
    rs1: isBubble ? 0 : inst.rs1,
    rs2: isBubble ? 0 : inst.rs2,
  };
}

export function simulatePipelineProgram(
  source: string,
  initialRegs: Record<number, number> = {},
  initialMem: Record<number, number> = {}
): PipelineCycleState[] {
  const program = parseProgram(source);
  const regs = new Array(32).fill(0);
  for (const [k, v] of Object.entries(initialRegs)) {
    const idx = Number(k);
    if (idx > 0 && idx < 32) regs[idx] = v | 0;
  }
  const dataMem: Record<number, number> = { ...initialMem };

  // Pipeline registers represent state AT the start/during the current clock cycle
  let ifSlot: PipelineSlot = emptySlot();
  let idSlot: PipelineSlot = emptySlot();
  let exSlot: PipelineSlot = emptySlot();
  let memSlot: PipelineSlot = emptySlot();
  let wbSlot: PipelineSlot = emptySlot();

  let fetchIdx = 0;
  const maxCycles = program.length + 8;
  const states: PipelineCycleState[] = [];

  for (let cc = 1; cc <= maxCycles; cc++) {
    // 1. Advance pipeline registers from previous cycle (on rising edge of CC)
    // Wait: on CC1 we just fetch inst 0 into IF.
    // On CC > 1 we shift WB <- MEM, MEM <- EX, EX <- ID (or bubble if stall), ID <- IF (frozen if stall), IF <- next (frozen if stall)
    const prevStall = states.length > 0 ? states[states.length - 1].loadUseStall : false;

    const nextWb = memSlot;
    const nextMem = exSlot;
    let nextEx: PipelineSlot;
    let nextId: PipelineSlot;
    let nextIf: PipelineSlot;

    if (prevStall) {
      // Load-Use stall executed: bubble enters EX, ID & IF stay frozen
      nextEx = instToSlot(createBubble(0), -1);
      nextId = idSlot;
      nextIf = ifSlot;
    } else {
      nextEx = idSlot;
      nextId = ifSlot;
      if (fetchIdx < program.length) {
        nextIf = instToSlot(program[fetchIdx], fetchIdx);
        fetchIdx++;
      } else {
        nextIf = emptySlot();
      }
    }

    ifSlot = nextIf;
    idSlot = nextId;
    exSlot = nextEx;
    memSlot = nextMem;
    wbSlot = nextWb;

    // Stop once all stages are empty
    if (!ifSlot.inst && !idSlot.inst && !exSlot.inst && !memSlot.inst && !wbSlot.inst) {
      break;
    }

    const notes: string[] = [];
    const changedRegs: number[] = [];

    // 2. WB stage writes back FIRST (half-cycle double-pumped register file like P&H)
    if (wbSlot.inst && !wbSlot.inst.isBubble && wbSlot.regWrite && wbSlot.rd !== 0) {
      const val = wbSlot.memToReg ? wbSlot.memData ?? 0 : wbSlot.aluResult ?? 0;
      wbSlot.wbData = val;
      regs[wbSlot.rd] = val | 0;
      changedRegs.push(wbSlot.rd);
      notes.push(`WB: Ghi x${wbSlot.rd} = ${val} (từ ${wbSlot.inst.raw})`);
    }

    // 3. MEM stage reads/writes data memory
    if (memSlot.inst && !memSlot.inst.isBubble) {
      if (memSlot.memRead) {
        const addr = memSlot.aluResult ?? 0;
        memSlot.memData = dataMem[addr] ?? 0;
        memSlot.wbData = memSlot.memData;
        notes.push(`MEM: Đọc Mem[${addr}] = ${memSlot.memData}`);
      } else if (memSlot.memWrite) {
        const addr = memSlot.aluResult ?? 0;
        const val = memSlot.rs2Val ?? regs[memSlot.rs2] ?? 0;
        dataMem[addr] = val;
        notes.push(`MEM: Ghi Mem[${addr}] ← ${val}`);
      } else if (memSlot.regWrite) {
        memSlot.wbData = memSlot.aluResult ?? 0;
      }
    }

    // 4. Forwarding Unit checks EX/MEM (memSlot) and MEM/WB (wbSlot) for instruction currently in EX
    const forwarding: ForwardingEvent = {
      forwardA: '00',
      forwardB: '00',
      exHazard: false,
      memHazard: false,
    };

    if (exSlot.inst && !exSlot.inst.isBubble) {
      const rs1 = exSlot.rs1;
      const rs2 = exSlot.rs2;
      const usesRs2 = ['0110011', '0100011', '1100011'].includes(exSlot.inst.opcode);

      // EX/MEM hazard (Forward = 10)
      if (memSlot.regWrite && memSlot.rd !== 0 && memSlot.rd === rs1 && rs1 !== 0) {
        forwarding.forwardA = '10';
        forwarding.exHazard = true;
        forwarding.reasonA = `EX/MEM.rd (x${memSlot.rd}) == ID/EX.rs1 → ForwardA = 10`;
        notes.push(`⚡ ${forwarding.reasonA}`);
      } else if (
        wbSlot.regWrite &&
        wbSlot.rd !== 0 &&
        wbSlot.rd === rs1 &&
        rs1 !== 0
      ) {
        // MEM/WB hazard (Forward = 01)
        forwarding.forwardA = '01';
        forwarding.memHazard = true;
        forwarding.reasonA = `MEM/WB.rd (x${wbSlot.rd}) == ID/EX.rs1 → ForwardA = 01`;
        notes.push(`⚡ ${forwarding.reasonA}`);
      }

      if (usesRs2) {
        if (memSlot.regWrite && memSlot.rd !== 0 && memSlot.rd === rs2 && rs2 !== 0) {
          forwarding.forwardB = '10';
          forwarding.exHazard = true;
          forwarding.reasonB = `EX/MEM.rd (x${memSlot.rd}) == ID/EX.rs2 → ForwardB = 10`;
          notes.push(`⚡ ${forwarding.reasonB}`);
        } else if (
          wbSlot.regWrite &&
          wbSlot.rd !== 0 &&
          wbSlot.rd === rs2 &&
          rs2 !== 0
        ) {
          forwarding.forwardB = '01';
          forwarding.memHazard = true;
          forwarding.reasonB = `MEM/WB.rd (x${wbSlot.rd}) == ID/EX.rs2 → ForwardB = 01`;
          notes.push(`⚡ ${forwarding.reasonB}`);
        }
      }

      // Compute EX ALU operands with forwarding muxes
      const rawA = regs[rs1] ?? 0;
      const rawB = regs[rs2] ?? 0;
      const valA =
        forwarding.forwardA === '10'
          ? memSlot.aluResult ?? rawA
          : forwarding.forwardA === '01'
            ? wbSlot.wbData ?? (wbSlot.memToReg ? wbSlot.memData ?? rawA : wbSlot.aluResult ?? rawA)
            : rawA;
      const valBReg =
        forwarding.forwardB === '10'
          ? memSlot.aluResult ?? rawB
          : forwarding.forwardB === '01'
            ? wbSlot.wbData ?? (wbSlot.memToReg ? wbSlot.memData ?? rawB : wbSlot.aluResult ?? rawB)
            : rawB;

      const isImm = ['0010011', '0000011', '0100011'].includes(exSlot.inst.opcode);
      const aluInB = isImm ? exSlot.inst.imm : valBReg;
      const aluOp =
        exSlot.inst.opcode === '0000011' || exSlot.inst.opcode === '0100011'
          ? '00'
          : exSlot.inst.opcode === '1100011'
            ? '01'
            : '10';
      const ctrl = getAluControl(aluOp, exSlot.inst.funct7, exSlot.inst.funct3);

      let res = 0;
      if (ctrl.code === '0010') res = (valA + aluInB) | 0;
      else if (ctrl.code === '0110') res = (valA - aluInB) | 0;
      else if (ctrl.code === '0000') res = valA & aluInB;
      else if (ctrl.code === '0001') res = valA | aluInB;

      exSlot.rs1Val = valA;
      exSlot.rs2Val = valBReg;
      exSlot.aluResult = res;
      notes.push(`EX: ${exSlot.inst.mnemonic} → ${ctrl.func}(${valA}, ${aluInB}) = ${res}`);
    }

    // 5. ID stage reads registers (after WB write) & runs Hazard Detection Unit
    if (idSlot.inst && !idSlot.inst.isBubble) {
      idSlot.rs1Val = regs[idSlot.rs1] ?? 0;
      idSlot.rs2Val = regs[idSlot.rs2] ?? 0;
    }

    // Load-Use Hazard Detection Unit:
    // if (ID/EX.MemRead && ID/EX.rd != 0 && (ID/EX.rd == IF/ID.rs1 || ID/EX.rd == IF/ID.rs2))
    let loadUseStall = false;
    let stallReason: string | null = null;
    if (
      exSlot.memRead &&
      exSlot.rd !== 0 &&
      idSlot.inst &&
      !idSlot.inst.isBubble &&
      (exSlot.rd === idSlot.rs1 ||
        (['0110011', '0100011', '1100011'].includes(idSlot.inst.opcode) && exSlot.rd === idSlot.rs2))
    ) {
      loadUseStall = true;
      stallReason = `Load-Use Hazard! ID/EX.MemRead=1 (rd=x${exSlot.rd}) trùng với nguồn của "${idSlot.inst.raw}" → Chèn Bubble (NOP), giữ nguyên PC & IF/ID.`;
      notes.push(`🛑 ${stallReason}`);
    }

    const stageList: PipelineStageName[] = ['IF', 'ID', 'EX', 'MEM', 'WB'];
    const stagesObj: Record<PipelineStageName, PipelineSlot> = {
      IF: { ...ifSlot },
      ID: { ...idSlot },
      EX: { ...exSlot },
      MEM: { ...memSlot },
      WB: { ...wbSlot },
    };

    const ganttRow = stageList.map((st) => {
      const slot = stagesObj[st];
      const isBubble = Boolean(slot.inst?.isBubble);
      const isHazard =
        (st === 'EX' && (forwarding.exHazard || forwarding.memHazard)) ||
        (st === 'ID' && loadUseStall) ||
        isBubble;
      return {
        stage: st,
        label: slot.inst ? (isBubble ? 'NOP' : slot.inst.raw.split(' ')[0] + (slot.inst.rd ? ` x${slot.inst.rd}` : '')) : '',
        isBubble,
        isHazard,
      };
    });

    states.push({
      cycle: cc,
      stages: stagesObj,
      forwarding,
      loadUseStall,
      stallReason,
      registers: [...regs],
      changedRegs,
      ganttRow,
      notes,
      dataMemSnapshot: { ...dataMem },
    });
  }

  return states;
}
