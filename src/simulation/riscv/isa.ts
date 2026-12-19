// RISC-V RV32I ISA definitions, 32 registers, instruction parser & encoder metadata

export interface RegisterMeta {
  index: number;
  name: string; // x0..x31
  abi: string; // zero, ra, sp, ...
  role: string;
  group: 'special' | 'temp' | 'saved' | 'arg';
}

export const RISCV_REGISTERS: RegisterMeta[] = [
  { index: 0, name: 'x0', abi: 'zero', role: 'Hằng số 0 (hard-wired)', group: 'special' },
  { index: 1, name: 'x1', abi: 'ra', role: 'Địa chỉ trả về (return address)', group: 'special' },
  { index: 2, name: 'x2', abi: 'sp', role: 'Con trỏ ngăn xếp (stack pointer)', group: 'special' },
  { index: 3, name: 'x3', abi: 'gp', role: 'Con trỏ toàn cục (global pointer)', group: 'special' },
  { index: 4, name: 'x4', abi: 'tp', role: 'Con trỏ luồng (thread pointer)', group: 'special' },
  { index: 5, name: 'x5', abi: 't0', role: 'Thanh ghi tạm 0', group: 'temp' },
  { index: 6, name: 'x6', abi: 't1', role: 'Thanh ghi tạm 1', group: 'temp' },
  { index: 7, name: 'x7', abi: 't2', role: 'Thanh ghi tạm 2', group: 'temp' },
  { index: 8, name: 'x8', abi: 's0', role: 'Thanh ghi lưu / fp', group: 'saved' },
  { index: 9, name: 'x9', abi: 's1', role: 'Thanh ghi lưu 1', group: 'saved' },
  { index: 10, name: 'x10', abi: 'a0', role: 'Đối số / giá trị trả về 0', group: 'arg' },
  { index: 11, name: 'x11', abi: 'a1', role: 'Đối số / giá trị trả về 1', group: 'arg' },
  { index: 12, name: 'x12', abi: 'a2', role: 'Đối số hàm 2', group: 'arg' },
  { index: 13, name: 'x13', abi: 'a3', role: 'Đối số hàm 3', group: 'arg' },
  { index: 14, name: 'x14', abi: 'a4', role: 'Đối số hàm 4', group: 'arg' },
  { index: 15, name: 'x15', abi: 'a5', role: 'Đối số hàm 5', group: 'arg' },
  { index: 16, name: 'x16', abi: 'a6', role: 'Đối số hàm 6', group: 'arg' },
  { index: 17, name: 'x17', abi: 'a7', role: 'Đối số hàm 7', group: 'arg' },
  { index: 18, name: 'x18', abi: 's2', role: 'Thanh ghi lưu 2', group: 'saved' },
  { index: 19, name: 'x19', abi: 's3', role: 'Thanh ghi lưu 3', group: 'saved' },
  { index: 20, name: 'x20', abi: 's4', role: 'Thanh ghi lưu 4', group: 'saved' },
  { index: 21, name: 'x21', abi: 's5', role: 'Thanh ghi lưu 5', group: 'saved' },
  { index: 22, name: 'x22', abi: 's6', role: 'Thanh ghi lưu 6', group: 'saved' },
  { index: 23, name: 'x23', abi: 's7', role: 'Thanh ghi lưu 7', group: 'saved' },
  { index: 24, name: 'x24', abi: 's8', role: 'Thanh ghi lưu 8', group: 'saved' },
  { index: 25, name: 'x25', abi: 's9', role: 'Thanh ghi lưu 9', group: 'saved' },
  { index: 26, name: 'x26', abi: 's10', role: 'Thanh ghi lưu 10', group: 'saved' },
  { index: 27, name: 'x27', abi: 's11', role: 'Thanh ghi lưu 11', group: 'saved' },
  { index: 28, name: 'x28', abi: 't3', role: 'Thanh ghi tạm 3', group: 'temp' },
  { index: 29, name: 'x29', abi: 't4', role: 'Thanh ghi tạm 4', group: 'temp' },
  { index: 30, name: 'x30', abi: 't5', role: 'Thanh ghi tạm 5', group: 'temp' },
  { index: 31, name: 'x31', abi: 't6', role: 'Thanh ghi tạm 6', group: 'temp' },
];

export type InstFormat = 'R' | 'I' | 'S' | 'B' | 'U' | 'J' | 'NOP';

export interface ParsedInstruction {
  raw: string;
  pc: number;
  mnemonic: string;
  format: InstFormat;
  opcode: string; // 7-bit binary string
  funct3: string; // 3-bit binary string
  funct7: string; // 7-bit binary string
  rd: number;
  rs1: number;
  rs2: number;
  imm: number;
  hexEncoding: string;
  isBubble?: boolean;
}

export const REG_ALIAS_MAP: Record<string, number> = (() => {
  const m: Record<string, number> = { fp: 8 };
  for (const r of RISCV_REGISTERS) {
    m[r.name] = r.index;
    m[r.abi] = r.index;
  }
  return m;
})();

export function parseReg(token: string | undefined): number {
  if (!token) return 0;
  const clean = token.trim().toLowerCase().replace(/[,()]/g, '');
  if (clean in REG_ALIAS_MAP) return REG_ALIAS_MAP[clean];
  return 0;
}

export function regLabel(idx: number): string {
  const r = RISCV_REGISTERS[idx];
  return r ? `${r.name} (${r.abi})` : `x${idx}`;
}

export function toHex32(val: number): string {
  return '0x' + (val >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function toBin(val: number, bits: number): string {
  const mask = bits === 32 ? 0xffffffff : (1 << bits) - 1;
  return ((val >>> 0) & mask).toString(2).padStart(bits, '0');
}

function encodeRV32(inst: Omit<ParsedInstruction, 'hexEncoding'>): string {
  if (inst.format === 'NOP' || inst.isBubble) return '0x00000013'; // addi x0, x0, 0
  const op = parseInt(inst.opcode, 2) & 0x7f;
  const rd = inst.rd & 0x1f;
  const f3 = parseInt(inst.funct3 || '000', 2) & 0x7;
  const rs1 = inst.rs1 & 0x1f;
  const rs2 = inst.rs2 & 0x1f;
  const f7 = parseInt(inst.funct7 || '0000000', 2) & 0x7f;
  const imm = inst.imm | 0;

  let word = 0;
  switch (inst.format) {
    case 'R':
      word = (f7 << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | op;
      break;
    case 'I':
      word = ((imm & 0xfff) << 20) | (rs1 << 15) | (f3 << 12) | (rd << 7) | op;
      break;
    case 'S': {
      const hi = (imm >> 5) & 0x7f;
      const lo = imm & 0x1f;
      word = (hi << 25) | (rs2 << 20) | (rs1 << 15) | (f3 << 12) | (lo << 7) | op;
      break;
    }
    case 'B': {
      const b12 = (imm >> 12) & 1;
      const b10_5 = (imm >> 5) & 0x3f;
      const b4_1 = (imm >> 1) & 0xf;
      const b11 = (imm >> 11) & 1;
      word =
        (b12 << 31) |
        (b10_5 << 25) |
        (rs2 << 20) |
        (rs1 << 15) |
        (f3 << 12) |
        (b4_1 << 8) |
        (b11 << 7) |
        op;
      break;
    }
    case 'U':
      word = (imm & 0xfffff000) | (rd << 7) | op;
      break;
    case 'J': {
      const j20 = (imm >> 20) & 1;
      const j10_1 = (imm >> 1) & 0x3ff;
      const j11 = (imm >> 11) & 1;
      const j19_12 = (imm >> 12) & 0xff;
      word = (j20 << 31) | (j10_1 << 21) | (j11 << 20) | (j19_12 << 12) | (rd << 7) | op;
      break;
    }
  }
  return toHex32(word);
}

export function createBubble(pc = 0): ParsedInstruction {
  const base: Omit<ParsedInstruction, 'hexEncoding'> = {
    raw: 'nop (bubble)',
    pc,
    mnemonic: 'nop',
    format: 'NOP',
    opcode: '0010011',
    funct3: '000',
    funct7: '0000000',
    rd: 0,
    rs1: 0,
    rs2: 0,
    imm: 0,
    isBubble: true,
  };
  return { ...base, hexEncoding: encodeRV32(base) };
}

export function parseInstructionLine(line: string, pc: number): ParsedInstruction | null {
  const trimmed = line.split('#')[0].split('//')[0].trim();
  if (!trimmed) return null;

  const normalized = trimmed.replace(/,/g, ' ').replace(/\s+/g, ' ');
  const parts = normalized.split(' ');
  const mnemonic = parts[0].toLowerCase();

  let base: Omit<ParsedInstruction, 'hexEncoding'>;

  const parseOffsetReg = (token: string): { imm: number; reg: number } => {
    const match = token.match(/^(-?\d+|0x[0-9a-fA-F]+)?\(([^)]+)\)$/);
    if (!match) return { imm: 0, reg: 0 };
    const imm = match[1] ? Number(match[1]) : 0;
    return { imm, reg: parseReg(match[2]) };
  };

  if (mnemonic === 'nop') {
    return createBubble(pc);
  }

  if (['add', 'sub', 'and', 'or', 'xor', 'slt'].includes(mnemonic)) {
    const funct3Map: Record<string, string> = {
      add: '000',
      sub: '000',
      and: '111',
      or: '110',
      xor: '100',
      slt: '010',
    };
    base = {
      raw: trimmed,
      pc,
      mnemonic,
      format: 'R',
      opcode: '0110011',
      funct3: funct3Map[mnemonic],
      funct7: mnemonic === 'sub' ? '0100000' : '0000000',
      rd: parseReg(parts[1]),
      rs1: parseReg(parts[2]),
      rs2: parseReg(parts[3]),
      imm: 0,
    };
  } else if (['addi', 'andi', 'ori'].includes(mnemonic)) {
    const f3Map: Record<string, string> = { addi: '000', andi: '111', ori: '110' };
    base = {
      raw: trimmed,
      pc,
      mnemonic,
      format: 'I',
      opcode: '0010011',
      funct3: f3Map[mnemonic],
      funct7: '0000000',
      rd: parseReg(parts[1]),
      rs1: parseReg(parts[2]),
      rs2: 0,
      imm: Number(parts[3] ?? 0),
    };
  } else if (['lw', 'lb', 'lbu'].includes(mnemonic)) {
    const { imm, reg } = parseOffsetReg(parts[2] ?? '0(x0)');
    const f3 = mnemonic === 'lw' ? '010' : mnemonic === 'lb' ? '000' : '100';
    base = {
      raw: trimmed,
      pc,
      mnemonic,
      format: 'I',
      opcode: '0000011',
      funct3: f3,
      funct7: '0000000',
      rd: parseReg(parts[1]),
      rs1: reg,
      rs2: 0,
      imm,
    };
  } else if (['sw', 'sb'].includes(mnemonic)) {
    const { imm, reg } = parseOffsetReg(parts[2] ?? '0(x0)');
    base = {
      raw: trimmed,
      pc,
      mnemonic,
      format: 'S',
      opcode: '0100011',
      funct3: mnemonic === 'sw' ? '010' : '000',
      funct7: '0000000',
      rd: 0,
      rs1: reg,
      rs2: parseReg(parts[1]),
      imm,
    };
  } else if (['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu'].includes(mnemonic)) {
    const f3Map: Record<string, string> = {
      beq: '000',
      bne: '001',
      blt: '100',
      bge: '101',
      bltu: '110',
      bgeu: '111',
    };
    base = {
      raw: trimmed,
      pc,
      mnemonic,
      format: 'B',
      opcode: '1100011',
      funct3: f3Map[mnemonic],
      funct7: '0000000',
      rd: 0,
      rs1: parseReg(parts[1]),
      rs2: parseReg(parts[2]),
      imm: Number(parts[3] ?? 16),
    };
  } else {
    return createBubble(pc);
  }

  return { ...base, hexEncoding: encodeRV32(base) };
}

export function parseProgram(source: string, startPc = 0x00400000): ParsedInstruction[] {
  const lines = source.split('\n');
  const out: ParsedInstruction[] = [];
  let pc = startPc;
  for (const line of lines) {
    const parsed = parseInstructionLine(line, pc);
    if (parsed) {
      out.push(parsed);
      pc += 4;
    }
  }
  return out;
}

export function getAluControl(
  aluOp: string,
  funct7: string,
  funct3: string
): { code: string; func: string } {
  if (aluOp === '00') return { code: '0010', func: 'add' };
  if (aluOp === '01') return { code: '0110', func: 'subtract' };
  // aluOp === '10' (R-type)
  if (funct3 === '000' && funct7 === '0100000') return { code: '0110', func: 'subtract' };
  if (funct3 === '111') return { code: '0000', func: 'AND' };
  if (funct3 === '110') return { code: '0001', func: 'OR' };
  return { code: '0010', func: 'add' };
}
