// Các kịch bản / đoạn mã mẫu chuẩn giáo trình cho 3 Interactive Playground
import { CacheAccessItem } from '../simulation/memory/cacheEngine';

export interface RiscvPreset {
  id: string;
  name: string;
  mode: 'single-cycle' | 'pipeline';
  description: string;
  code: string;
  initialRegs: Record<number, number>;
  initialMem: Record<number, number>;
}

export const RISCV_PRESETS: RiscvPreset[] = [
  {
    id: 'single-basic',
    name: 'CH5: Đơn chu kỳ cơ bản (R/lw/sw/beq)',
    mode: 'single-cycle',
    description: 'Minh họa 4 loại lệnh cơ bản từ Chương 5 cùng các tín hiệu ALUSrc, MemtoReg, RegWrite, MemRead, MemWrite, Branch, ALUOp.',
    code: [
      'add s2, s3, s4',
      'lw t2, 8(s3)',
      'sw s0, -8(s6)',
      'beq s0, t5, 16',
    ].join('\n'),
    initialRegs: {
      19: 100, // s3 = 100
      20: 25,  // s4 = 25
      8: 42,   // s0 = 42
      22: 200, // s6 = 200
      30: 42,  // t5 = 42 (matches s0 -> Zero=1, PCSrc=1!)
    },
    initialMem: {
      108: 777, // Mem[s3 + 8] = 777
    },
  },
  {
    id: 'data-hazard',
    name: 'CH5: Data Hazard + Forwarding (EX/MEM & MEM/WB)',
    mode: 'pipeline',
    description: 'x2 đổi từ 10 sang -20 ở CC5. Quan sát tia Forwarding xanh/vàng ForwardA=10 tại CC4 và ForwardB=01 tại CC5!',
    code: [
      'sub x2, x1, x3',
      'and x12, x2, x5',
      'or  x13, x6, x2',
      'add x14, x2, x2',
      'sw  x15, 100(x2)',
    ].join('\n'),
    initialRegs: {
      1: 0,    // x1 = 0
      2: 10,   // x2 ban đầu = 10 -> sau sub thành -20
      3: 20,   // x3 = 20
      5: 0x0f, // x5 = 15
      6: 0x01, // x6 = 1
      15: 42,  // x15 = 42
    },
    initialMem: {},
  },
  {
    id: 'load-use',
    name: 'CH5: Load-Use Hazard + Stall & Bubble (NOP)',
    mode: 'pipeline',
    description: 'ID/EX.MemRead=1 trùng nguồn x2 của lệnh and → tự động chèn 1 Bubble (NOP) màu đỏ, giữ nguyên PC & IF/ID!',
    code: [
      'lw  x2, 20(x1)',
      'and x4, x2, x5',
      'or  x8, x2, x6',
      'add x9, x4, x2',
    ].join('\n'),
    initialRegs: {
      1: 100, // x1 = 100
      5: 0x3f, // x5 = 63
      6: 0x03, // x6 = 3
    },
    initialMem: {
      120: 15, // Mem[100 + 20] = 15
    },
  },
];

export interface CachePreset {
  id: string;
  name: string;
  description: string;
  accesses: CacheAccessItem[];
}

export const CACHE_PRESETS: CachePreset[] = [
  {
    id: 'textbook-ch6',
    name: 'CH6: Chuỗi mẫu B22, B26, B18, B16, B3...',
    description: 'Cấu hình chuẩn 128B Main Memory (B0–B31) / 32B Cache (L0–L7) / Block 4B.',
    accesses: [
      { blockId: 22, op: 'READ' },
      { blockId: 26, op: 'READ' },
      { blockId: 18, op: 'READ' },
      { blockId: 16, op: 'READ' },
      { blockId: 3, op: 'READ' },
      { blockId: 22, op: 'WRITE' },
      { blockId: 30, op: 'READ' }, // conflict with B22 on L6 in direct-mapped!
      { blockId: 22, op: 'READ' },
      { blockId: 18, op: 'READ' },
      { blockId: 16, op: 'READ' },
    ],
  },
  {
    id: 'conflict-thrash',
    name: 'Minh họa Conflict Miss (B0 ↔ B8 ↔ B16)',
    description: 'Trong Direct-mapped, B0, B8, B16 đều ánh xạ vào Line L0 gây xung đột liên tục!',
    accesses: [
      { blockId: 0, op: 'READ' },
      { blockId: 8, op: 'READ' },
      { blockId: 16, op: 'READ' },
      { blockId: 0, op: 'READ' },
      { blockId: 8, op: 'READ' },
      { blockId: 16, op: 'READ' },
    ],
  },
  {
    id: 'locality-loop',
    name: 'Tối ưu Locality (Hit Rate cao)',
    description: 'Truy cập lặp lại tập làm việc nhỏ (4 block) phù hợp dung lượng Cache.',
    accesses: [
      { blockId: 4, op: 'READ' },
      { blockId: 5, op: 'READ' },
      { blockId: 6, op: 'READ' },
      { blockId: 7, op: 'READ' },
      { blockId: 4, op: 'WRITE' },
      { blockId: 5, op: 'READ' },
      { blockId: 6, op: 'READ' },
      { blockId: 7, op: 'READ' },
      { blockId: 4, op: 'READ' },
      { blockId: 5, op: 'READ' },
    ],
  },
];
