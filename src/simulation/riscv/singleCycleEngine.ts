// Single-Cycle RISC-V Processor Simulation Engine (CH5)
import { getAluControl, ParsedInstruction, parseProgram } from './isa';

export interface SingleCycleSignals {
  ALUSrc: 0 | 1;
  MemtoReg: 0 | 1 | 'X';
  RegWrite: 0 | 1;
  MemRead: 0 | 1;
  MemWrite: 0 | 1;
  Branch: 0 | 1;
  ALUOp: '00' | '01' | '10';
  ALUControl: string; // 4-bit
  ALUFunction: string;
  Zero: 0 | 1;
  PCSrc: 0 | 1;
  // Multicycle extra signals shown when viewing multicycle mode
  IorD: 0 | 1;
  IRWrite: 0 | 1;
  PCWrite: 0 | 1;
  PCWriteCond: 0 | 1;
  PCSource: 0 | 1;
  ALUSrcA: 0 | 1;
  ALUSrcB: '00' | '01' | '10';
}

export interface SingleCycleStepState {
  cycle: number; // 1-based
  instruction: ParsedInstruction;
  pc: number;
  nextPc: number;
  bta: number;
  rs1Val: number;
  rs2Val: number;
  aluInA: number;
  aluInB: number;
  aluResult: number;
  memReadData: number;
  writeBackData: number;
  signals: SingleCycleSignals;
  registers: number[]; // length 32
  changedRegs: number[];
  dataMemSnapshot: Record<number, number>;
  activeBlocks: string[];
  activeWires: string[];
  description: string;
  multicyclePhase?: string;
}

export function simulateSingleCycleProgram(
  source: string,
  initialRegs: Record<number, number> = {},
  initialMem: Record<number, number> = {}
): SingleCycleStepState[] {
  const program = parseProgram(source);
  const regs = new Array(32).fill(0);
  for (const [k, v] of Object.entries(initialRegs)) {
    const idx = Number(k);
    if (idx > 0 && idx < 32) regs[idx] = v | 0;
  }
  const dataMem: Record<number, number> = { ...initialMem };

  const states: SingleCycleStepState[] = [];

  for (let i = 0; i < program.length; i++) {
    const inst = program[i];
    const pc = inst.pc;
    const rs1Val = regs[inst.rs1] ?? 0;
    const rs2Val = regs[inst.rs2] ?? 0;
    const changedRegs: number[] = [];

    let ALUSrc: 0 | 1 = 0;
    let MemtoReg: 0 | 1 | 'X' = 0;
    let RegWrite: 0 | 1 = 0;
    let MemRead: 0 | 1 = 0;
    let MemWrite: 0 | 1 = 0;
    let Branch: 0 | 1 = 0;
    let ALUOp: '00' | '01' | '10' = '00';
    let IorD: 0 | 1 = 0;
    let IRWrite: 0 | 1 = 1;
    let PCWrite: 0 | 1 = 1;
    let PCWriteCond: 0 | 1 = 0;
    let PCSource: 0 | 1 = 0;
    let ALUSrcA: 0 | 1 = 1;
    let ALUSrcB: '00' | '01' | '10' = '00';

    if (inst.opcode === '0110011') {
      // R-type
      ALUSrc = 0;
      MemtoReg = 0;
      RegWrite = 1;
      MemRead = 0;
      MemWrite = 0;
      Branch = 0;
      ALUOp = '10';
      ALUSrcB = '00';
    } else if (inst.opcode === '0010011') {
      // I-type ALU (addi, andi, ori)
      ALUSrc = 1;
      MemtoReg = 0;
      RegWrite = inst.isBubble ? 0 : 1;
      MemRead = 0;
      MemWrite = 0;
      Branch = 0;
      ALUOp = '10';
      ALUSrcB = '10';
    } else if (inst.opcode === '0000011') {
      // lw
      ALUSrc = 1;
      MemtoReg = 1;
      RegWrite = 1;
      MemRead = 1;
      MemWrite = 0;
      Branch = 0;
      ALUOp = '00';
      IorD = 1;
      ALUSrcB = '10';
    } else if (inst.opcode === '0100011') {
      // sw
      ALUSrc = 1;
      MemtoReg = 'X';
      RegWrite = 0;
      MemRead = 0;
      MemWrite = 1;
      Branch = 0;
      ALUOp = '00';
      IorD = 1;
      ALUSrcB = '10';
    } else if (inst.opcode === '1100011') {
      // beq
      ALUSrc = 0;
      MemtoReg = 'X';
      RegWrite = 0;
      MemRead = 0;
      MemWrite = 0;
      Branch = 1;
      ALUOp = '01';
      PCWrite = 0;
      PCWriteCond = 1;
      PCSource = 1;
      ALUSrcB = '00';
    }

    const aluCtrl = getAluControl(ALUOp, inst.funct7, inst.funct3);
    const aluInA = rs1Val;
    const aluInB = ALUSrc === 1 ? inst.imm : rs2Val;

    let aluResult = 0;
    if (aluCtrl.code === '0010') aluResult = (aluInA + aluInB) | 0;
    else if (aluCtrl.code === '0110') aluResult = (aluInA - aluInB) | 0;
    else if (aluCtrl.code === '0000') aluResult = aluInA & aluInB;
    else if (aluCtrl.code === '0001') aluResult = aluInA | aluInB;

    const Zero: 0 | 1 = aluResult === 0 ? 1 : 0;
    const PCSrc: 0 | 1 = Branch === 1 && Zero === 1 ? 1 : 0;
    const bta = pc + inst.imm;
    const nextPc = PCSrc === 1 ? bta : pc + 4;

    let memReadData = 0;
    if (MemRead === 1) {
      memReadData = dataMem[aluResult] ?? 0;
    }
    if (MemWrite === 1) {
      dataMem[aluResult] = rs2Val;
    }

    const writeBackData = MemtoReg === 1 ? memReadData : aluResult;
    if (RegWrite === 1 && inst.rd !== 0) {
      regs[inst.rd] = writeBackData | 0;
      changedRegs.push(inst.rd);
    }

    const activeBlocks = ['PC', 'ADD4', 'IMEM', 'CTRL', 'RF', 'ALUCTRL', 'ALU', 'MUX_ALUSRC'];
    const activeWires = ['pc-imem', 'pc-add4', 'imem-ctrl', 'imem-rf', 'rf-alu', 'alu-ctrl'];
    if (ALUSrc === 1 || Branch === 1) {
      activeBlocks.push('IMMGEN');
      activeWires.push('imem-imm', 'imm-alusrc');
    }
    if (MemRead === 1 || MemWrite === 1) {
      activeBlocks.push('DMEM');
      activeWires.push('alu-dmem');
    }
    if (RegWrite === 1) {
      activeBlocks.push('MUX_MEMTOREG');
      activeWires.push(MemRead === 1 ? 'dmem-wb' : 'alu-wb', 'wb-rf');
    }
    if (Branch === 1) {
      activeBlocks.push('ADDSUM', 'AND_BR', 'MUX_PCSRC');
      activeWires.push('imm-addsum', 'zero-and', 'br-and', 'addsum-pc');
    } else {
      activeBlocks.push('MUX_PCSRC');
      activeWires.push('add4-pc');
    }

    let description = `${inst.raw} — `;
    if (inst.opcode === '0110011') {
      description += `R-Type: ALU thực hiện ${aluCtrl.func}(${aluInA}, ${aluInB}) = ${aluResult} → ghi vào x${inst.rd}.`;
    } else if (inst.opcode === '0000011') {
      description += `Load Word: Địa chỉ = ${aluInA} + (${aluInB}) = ${aluResult}, đọc Mem[${aluResult}] = ${memReadData} → ghi vào x${inst.rd}.`;
    } else if (inst.opcode === '0100011') {
      description += `Store Word: Địa chỉ = ${aluInA} + (${aluInB}) = ${aluResult}, ghi x${inst.rs2} (${rs2Val}) vào Data Memory.`;
    } else if (inst.opcode === '1100011') {
      description += `Branch: So sánh ${aluInA} - ${aluInB} = ${aluResult} (Zero=${Zero}). ${
        PCSrc === 1 ? `Nhảy tới BTA = 0x${bta.toString(16).toUpperCase()}` : `Không nhảy, PC ← PC + 4`
      }.`;
    } else {
      description += `ALU result = ${aluResult}.`;
    }

    states.push({
      cycle: i + 1,
      instruction: inst,
      pc,
      nextPc,
      bta,
      rs1Val,
      rs2Val,
      aluInA,
      aluInB,
      aluResult,
      memReadData,
      writeBackData,
      signals: {
        ALUSrc,
        MemtoReg,
        RegWrite,
        MemRead,
        MemWrite,
        Branch,
        ALUOp,
        ALUControl: aluCtrl.code,
        ALUFunction: aluCtrl.func,
        Zero,
        PCSrc,
        IorD,
        IRWrite,
        PCWrite,
        PCWriteCond,
        PCSource,
        ALUSrcA,
        ALUSrcB,
      },
      registers: [...regs],
      changedRegs,
      dataMemSnapshot: { ...dataMem },
      activeBlocks,
      activeWires,
      description,
      multicyclePhase:
        inst.opcode === '0000011'
          ? '5 chu kỳ: IF → ID → EX → MEM → WB'
          : inst.opcode === '0100011'
            ? '4 chu kỳ: IF → ID → EX → MEM'
            : inst.opcode === '1100011'
              ? '3 chu kỳ: IF → ID → EX'
              : '4 chu kỳ: IF → ID → EX → WB',
    });
  }

  return states;
}
