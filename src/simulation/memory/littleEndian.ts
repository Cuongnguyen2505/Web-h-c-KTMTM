// Little-Endian byte-addressable memory simulator for Module 2 (CH3)

export interface MemoryCellByte {
  address: number;
  hexAddr: string;
  value: number; // 0..255
  hexByte: string;
  ascii: string;
  highlight?: 'read' | 'write' | 'selected' | null;
}

export class LittleEndianMemory {
  private bytes = new Map<number, number>();
  public readonly baseAddr: number;
  public readonly sizeBytes: number;

  constructor(baseAddr = 0x10010030, sizeBytes = 4 * 16) {
    this.baseAddr = baseAddr;
    this.sizeBytes = sizeBytes;
    for (let i = 0; i < sizeBytes; i++) {
      this.bytes.set(baseAddr + i, 0);
    }
  }

  clone(): LittleEndianMemory {
    const copy = new LittleEndianMemory(this.baseAddr, this.sizeBytes);
    this.bytes.forEach((v, k) => copy.bytes.set(k, v));
    return copy;
  }

  readByteUnsigned(addr: number): number {
    return (this.bytes.get(addr) ?? 0) & 0xff;
  }

  readByteSigned(addr: number): number {
    const u = this.readByteUnsigned(addr);
    return u >= 128 ? u - 256 : u;
  }

  writeByte(addr: number, val: number): void {
    this.bytes.set(addr, val & 0xff);
  }

  readWord(addr: number): number {
    const b0 = this.readByteUnsigned(addr);
    const b1 = this.readByteUnsigned(addr + 1);
    const b2 = this.readByteUnsigned(addr + 2);
    const b3 = this.readByteUnsigned(addr + 3);
    return (b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) | 0;
  }

  writeWord(addr: number, val: number): void {
    this.writeByte(addr, val & 0xff);
    this.writeByte(addr + 1, (val >>> 8) & 0xff);
    this.writeByte(addr + 2, (val >>> 16) & 0xff);
    this.writeByte(addr + 3, (val >>> 24) & 0xff);
  }

  toWordRows(): { wordAddr: number; hexWordAddr: string; wordVal: number; hexWord: string; bytes: MemoryCellByte[] }[] {
    const rows = [];
    for (let off = 0; off < this.sizeBytes; off += 4) {
      const wordAddr = this.baseAddr + off;
      const bytes: MemoryCellByte[] = [];
      for (let b = 0; b < 4; b++) {
        const addr = wordAddr + b;
        const val = this.readByteUnsigned(addr);
        bytes.push({
          address: addr,
          hexAddr: '0x' + (addr >>> 0).toString(16).toUpperCase(),
          value: val,
          hexByte: val.toString(16).toUpperCase().padStart(2, '0'),
          ascii: val >= 32 && val <= 126 ? String.fromCharCode(val) : '·',
        });
      }
      const w = this.readWord(wordAddr);
      rows.push({
        wordAddr,
        hexWordAddr: '0x' + (wordAddr >>> 0).toString(16).toUpperCase(),
        wordVal: w,
        hexWord: '0x' + (w >>> 0).toString(16).toUpperCase().padStart(8, '0'),
        bytes,
      });
    }
    return rows;
  }
}

export interface MemoryDemoStep {
  label: string;
  instruction: string;
  description: string;
  activeAddr: number;
  op: 'init' | 'lw' | 'add' | 'sw' | 'lb' | 'lbu';
  wordValue: number;
  bytesSplit: string[]; // [LSB..MSB]
  regChanges: Record<string, number>;
  memorySnapshot: { addr: number; value: number }[];
}

export function buildLittleEndianSteps(presetId: 'array-hemL' | 'store-123456ab'): MemoryDemoStep[] {
  if (presetId === 'store-123456ab') {
    const mem = new LittleEndianMemory(0x10010030, 0x20);
    const snap = () =>
      Array.from({ length: 0x20 }, (_, i) => ({
        addr: 0x10010030 + i,
        value: mem.readByteUnsigned(0x10010030 + i),
      }));

    const s0: MemoryDemoStep = {
      label: 'Khởi tạo',
      instruction: '# s3 = 0x10010030, t1 = 0x123456AB',
      description: 'Chuẩn bị lưu word 0x123456AB vào địa chỉ s3 + 20 = 0x10010044 theo quy tắc Little-endian.',
      activeAddr: 0x10010044,
      op: 'init',
      wordValue: 0x123456ab,
      bytesSplit: ['AB', '56', '34', '12'],
      regChanges: { s3: 0x10010030, t1: 0x123456ab },
      memorySnapshot: snap(),
    };

    mem.writeWord(0x10010044, 0x123456ab);
    const s1: MemoryDemoStep = {
      label: 'sw t1, 20(s3)',
      instruction: 'sw t1, 20(s3)',
      description: 'LSB (0xAB) đặt ở địa chỉ nhỏ nhất 0x10010044; 0x56 → +1; 0x34 → +2; MSB (0x12) → +3 (0x10010047).',
      activeAddr: 0x10010044,
      op: 'sw',
      wordValue: 0x123456ab,
      bytesSplit: ['AB', '56', '34', '12'],
      regChanges: { s3: 0x10010030, t1: 0x123456ab },
      memorySnapshot: snap(),
    };

    const s2: MemoryDemoStep = {
      label: 'lb s1, 20(s3)',
      instruction: 'lb s1, 20(s3)',
      description: 'Đọc 1 byte có dấu tại 0x10010044 (0xAB = 10101011₂, bit dấu = 1) → mở rộng dấu thành 0xFFFFFFAB (-85).',
      activeAddr: 0x10010044,
      op: 'lb',
      wordValue: 0xffffffab | 0,
      bytesSplit: ['AB', 'FF', 'FF', 'FF'],
      regChanges: { s3: 0x10010030, t1: 0x123456ab, s1: 0xffffffab | 0 },
      memorySnapshot: snap(),
    };

    const s3: MemoryDemoStep = {
      label: 'lbu s2, 20(s3)',
      instruction: 'lbu s2, 20(s3)',
      description: 'Đọc 1 byte không dấu tại 0x10010044 (0xAB) → mở rộng 0 thành 0x000000AB (+171).',
      activeAddr: 0x10010044,
      op: 'lbu',
      wordValue: 0x000000ab,
      bytesSplit: ['AB', '00', '00', '00'],
      regChanges: { s3: 0x10010030, t1: 0x123456ab, s1: 0xffffffab | 0, s2: 0xab },
      memorySnapshot: snap(),
    };

    return [s0, s1, s2, s3];
  }

  // Preset: array A at s6 = 0x10010040, word 0x4C6D6548 ('HemL') at A[8] (+32 = 0x10010060) and also at 0x10010040 for Quiz Q5
  const mem = new LittleEndianMemory(0x10010040, 0x40);
  mem.writeWord(0x10010040, 0x4c6d6548); // 'H' 'e' 'm' 'L' in little endian
  mem.writeWord(0x10010060, 0x4c6d6548); // A[8] at s6 + 32
  const snap = () =>
    Array.from({ length: 0x40 }, (_, i) => ({
      addr: 0x10010040 + i,
      value: mem.readByteUnsigned(0x10010040 + i),
    }));

  const s0: MemoryDemoStep = {
    label: 'Khởi tạo mảng A',
    instruction: '# s6 = 0x10010040, s5 = 0x00000001, A[8] = 0x4C6D6548 ("HemL")',
    description: 'Tại 0x10010040 và A[8] (0x10010060) chứa word 0x4C6D6548: +0=0x48 (\'H\'), +1=0x65 (\'e\'), +2=0x6D (\'m\'), +3=0x4C (\'L\').',
    activeAddr: 0x10010040,
    op: 'init',
    wordValue: 0x4c6d6548,
    bytesSplit: ['48', '65', '6D', '4C'],
    regChanges: { s6: 0x10010040, s5: 1 },
    memorySnapshot: snap(),
  };

  const loaded = mem.readWord(0x10010060);
  const s1: MemoryDemoStep = {
    label: 'lw t0, 32(s6)',
    instruction: 'lw t0, 32(s6)   # t0 = A[8]',
    description: 'Địa chỉ 0x10010040 + 32 = 0x10010060. Ghép 4 byte Little-endian [48, 65, 6D, 4C] thành word 0x4C6D6548.',
    activeAddr: 0x10010060,
    op: 'lw',
    wordValue: loaded,
    bytesSplit: ['48', '65', '6D', '4C'],
    regChanges: { s6: 0x10010040, s5: 1, t0: loaded },
    memorySnapshot: snap(),
  };

  const added = (loaded + 1) | 0;
  const s2: MemoryDemoStep = {
    label: 'add t0, s5, t0',
    instruction: 'add t0, s5, t0   # t0 = h + A[8]',
    description: 'Cộng s5 (1) với t0 (0x4C6D6548) → 0x4C6D6549 (byte thấp \'H\' đổi thành \'I\').',
    activeAddr: 0x10010060,
    op: 'add',
    wordValue: added,
    bytesSplit: ['49', '65', '6D', '4C'],
    regChanges: { s6: 0x10010040, s5: 1, t0: added },
    memorySnapshot: snap(),
  };

  mem.writeWord(0x10010070, added);
  const s3: MemoryDemoStep = {
    label: 'sw t0, 48(s6)',
    instruction: 'sw t0, 48(s6)   # A[12] = t0',
    description: 'Ghi word 0x4C6D6549 xuống địa chỉ 0x10010040 + 48 = 0x10010070 (A[12]) theo thứ tự byte 49, 65, 6D, 4C.',
    activeAddr: 0x10010070,
    op: 'sw',
    wordValue: added,
    bytesSplit: ['49', '65', '6D', '4C'],
    regChanges: { s6: 0x10010040, s5: 1, t0: added },
    memorySnapshot: snap(),
  };

  const s4: MemoryDemoStep = {
    label: 'lb s1, 1(s6)',
    instruction: 'lb s1, 1(s6)    # kiểm tra byte +1',
    description: 'Đọc byte tại 0x10010041 → 0x65 (ký tự \'e\', dương → mở rộng dấu 0x00000065).',
    activeAddr: 0x10010041,
    op: 'lb',
    wordValue: 0x00000065,
    bytesSplit: ['65', '00', '00', '00'],
    regChanges: { s6: 0x10010040, s5: 1, t0: added, s1: 0x65 },
    memorySnapshot: snap(),
  };

  return [s0, s1, s2, s3, s4];
}
