// Dữ liệu 8 chương giáo trình Kiến trúc Máy tính RISC-V 32-bit kèm công thức KaTeX & bảng tín hiệu

export type ModuleId = 'mod1' | 'mod2' | 'mod3' | 'mod4' | 'mod5';

export interface ChapterFormula {
  label: string;
  latex: string;
  note?: string;
}

export interface ChapterData {
  number: number;
  title: string;
  shortTitle: string;
  moduleId: ModuleId;
  summary: string;
  bullets: string[];
  formulas: ChapterFormula[];
  table?: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  playgroundLabel?: string;
  playgroundTarget?: {
    moduleId: ModuleId;
    subMode?: string;
    presetId?: string;
  };
}

export const CHAPTERS: ChapterData[] = [
  {
    number: 1,
    title: 'Chương 1: Giới thiệu & Đánh giá Hiệu năng CPU',
    shortTitle: 'Ch.1 Hiệu năng CPU',
    moduleId: 'mod1',
    summary:
      'Phân tích cấu trúc tổng quan của máy tính và các chỉ số định lượng hiệu năng CPU: thời gian thực hiện, chu kỳ xung nhịp (T), tần số (f) và CPI trung bình.',
    bullets: [
      'Một chương trình gồm IC (Instruction Count) lệnh; trung bình mỗi lệnh tốn CPI chu kỳ xung nhịp.',
      'Tổng số chu kỳ thực hiện chương trình: n = IC × CPI.',
      'Chu kỳ xung nhịp T = 1/f; tăng tần số f giúp giảm thời gian nhưng bị giới hạn bởi công suất tiêu thụ.',
      'Để so sánh chính xác 2 máy tính trên cùng chương trình, phải xét đồng thời IC, CPI và tần số f.',
    ],
    formulas: [
      {
        label: 'Thời gian thực hiện của CPU',
        latex: 't_{CPU} = n \\times T = \\frac{n}{f} = IC \\times CPI \\times T = \\frac{IC \\times CPI}{f}',
        note: 'n = IC × CPI, T = chu kỳ xung nhịp (s), f = tần số xung nhịp (Hz)',
      },
      {
        label: 'CPI trung bình (K loại lệnh)',
        latex: 'CPI_{TB} = \\frac{n}{IC} = \\frac{1}{IC} \\sum_{i=1}^{K} (CPI_i \\times IC_i)',
      },
    ],
    playgroundLabel: 'Xem mô hình CPU & Bus 3D',
    playgroundTarget: { moduleId: 'mod1' },
  },
  {
    number: 2,
    title: 'Chương 2: Hệ thống Máy tính, Bus & Chu trình Lệnh',
    shortTitle: 'Ch.2 Bus & Ngắt',
    moduleId: 'mod1',
    summary:
      'Ba khối phần cứng chính (CPU, Main Memory, I/O Module) liên kết bởi 3 tuyến Bus tách biệt: Address Bus (1 chiều), Data Bus (2 chiều), Control Bus.',
    bullets: [
      'Address Bus (1 chiều từ CPU): xác định vị trí ô nhớ/thiết bị I/O. Với N bit địa chỉ, quản lý tối đa 2^N byte (32-bit = 4 GiB).',
      'Data Bus (2 chiều): truyền lệnh từ Memory về IR và trao đổi dữ liệu giữa CPU, Memory, I/O.',
      'Control Bus: truyền tín hiệu điều khiển (MemRead, MemWrite, I/O Read/Write) và tín hiệu ngắt (IRQ / INTA).',
      'Chu trình lệnh cơ bản gồm: Fetch (PC → Address Bus → IR, PC += 4) → Decode → Execute → Kiểm tra Ngắt (Interrupt).',
    ],
    formulas: [
      {
        label: 'Dung lượng bộ nhớ đánh địa chỉ theo byte',
        latex: '\\text{Capacity} = 2^{N} \\text{ bytes} \\quad (N=32 \\Rightarrow 2^{32}\\text{ B} = 4\\text{ GiB})',
      },
    ],
    playgroundLabel: 'Chạy Chu trình Fetch / Execute / IRQ',
    playgroundTarget: { moduleId: 'mod1' },
  },
  {
    number: 3,
    title: 'Chương 3: Tập lệnh RISC-V, Thanh ghi & Little-Endian',
    shortTitle: 'Ch.3 Tập lệnh RV32I',
    moduleId: 'mod2',
    summary:
      'RISC-V RV32I gồm 32 thanh ghi 32-bit (x0–x31), 6 định dạng lệnh 32-bit và tổ chức bộ nhớ theo Byte theo quy tắc Little-Endian.',
    bullets: [
      'x0 (zero) luôn bằng 0. x1 (ra), x2 (sp), x3 (gp), x4 (tp), x5–x7/x28–x31 (t0–t6), x8–x9/x18–x27 (s0–s11), x10–x17 (a0–a7).',
      'Quy tắc Little-Endian: Byte thấp nhất (LSB) của một Word 32-bit lưu ở địa chỉ nhớ nhỏ nhất (+0), MSB ở địa chỉ lớn nhất (+3).',
      'Truy cập mảng 32-bit: phần tử A[i] nằm tại địa chỉ base + 4 × i (ví dụ A[8] → offset 32).',
      'lb mở rộng dấu (sign-extend) từ bit 7; lbu mở rộng 0 (zero-extend) lên 32 bit.',
    ],
    formulas: [
      {
        label: 'Địa chỉ phần tử mảng số nguyên 32-bit',
        latex: '\\text{Addr}(A[i]) = \\text{Base} + 4 \\times i',
      },
    ],
    table: {
      caption: '6 Định dạng lệnh RISC-V 32-bit',
      headers: ['Format', '31:25', '24:20', '19:15', '14:12', '11:7', '6:0'],
      rows: [
        ['R-Type', 'funct7', 'rs2', 'rs1', 'funct3', 'rd', 'op'],
        ['I-Type', 'imm[11:0] (31:20)', '—', 'rs1', 'funct3', 'rd', 'op'],
        ['S-Type', 'imm[11:5]', 'rs2', 'rs1', 'funct3', 'imm[4:0]', 'op'],
        ['B-Type', 'imm[12,10:5]', 'rs2', 'rs1', 'funct3', 'imm[4:1,11]', '1100011'],
        ['U-Type', 'imm[31:12] (31:12)', '—', '—', '—', 'rd', 'op'],
        ['J-Type', 'imm[20,10:1,11,19:12]', '—', '—', '—', 'rd', 'op'],
      ],
    },
    playgroundLabel: 'Mở Little-Endian Memory 3D',
    playgroundTarget: { moduleId: 'mod2', subMode: 'memory' },
  },
  {
    number: 4,
    title: 'Chương 4: Số học Máy tính & Chuẩn IEEE 754',
    shortTitle: 'Ch.4 Số học & IEEE 754',
    moduleId: 'mod2',
    summary:
      'Biểu diễn số nguyên có dấu mã bù hai n-bit, phát hiện tràn số (Overflow) và giải mã số thực dấu phẩy động IEEE 754-2008.',
    bullets: [
      'Số nguyên bù hai 8-bit có dải [-128, +127].',
      'Tràn số (Overflow) CHỈ xảy ra khi cộng 2 số cùng dấu nhưng kết quả đổi dấu (+ và + → −, hoặc − và − → +). Cộng trái dấu không bao giờ tràn.',
      'IEEE 754 32-bit: 1 bit dấu (S), 8 bit mũ quá (e = E + 127), 23 bit định trị (m).',
      'Ngoại lệ: e toàn bit 1 và m ≠ 0 biểu diễn NaN; e toàn bit 1 và m = 0 biểu diễn ±∞.',
    ],
    formulas: [
      {
        label: 'Dải biểu diễn bù hai n-bit',
        latex: '\\left[-2^{n-1},\\; +2^{n-1} - 1\\right]',
      },
      {
        label: 'IEEE 754-2008 (32-bit & 64-bit)',
        latex: 'X_{32} = (-1)^S \\times 1.m \\times 2^{e - 127}, \\qquad X_{64} = (-1)^S \\times 1.m \\times 2^{e - 1023}',
      },
    ],
    playgroundLabel: 'Mở Bộ giải mã IEEE 754 3D',
    playgroundTarget: { moduleId: 'mod2', subMode: 'ieee754' },
  },
  {
    number: 5,
    title: 'Chương 5: Bộ xử lý Đơn chu kỳ, Đa chu kỳ & Pipeline 5 tầng',
    shortTitle: 'Ch.5 Datapath & Pipeline',
    moduleId: 'mod3',
    summary:
      'Thiết kế Datapath & Control Unit cho RISC-V Single-Cycle, Multicycle (dùng chung Memory + IR/MDR/A/B/ALUOut) và Đường ống 5 tầng IF-ID-EX-MEM-WB kèm Forwarding & Hazard Detection.',
    bullets: [
      'Single-Cycle: mỗi lệnh hoàn thành trong 1 chu kỳ dài (giới hạn bởi lệnh chậm nhất là lw).',
      'Multicycle: dùng chung 1 Memory, thêm thanh ghi trung gian IR, MDR, A, B, ALUOut và tín hiệu IorD, IRWrite, PCWrite, PCWriteCond, PCSource, ALUSrcA, ALUSrcB.',
      'Pipeline 5 tầng: 4 thanh ghi dựng đứng IF/ID, ID/EX, EX/MEM, MEM/WB cho phép chồng lấp 5 lệnh cùng lúc.',
      'EX Hazard (Forward = 10): EX/MEM.RegWrite && EX/MEM.rd ≠ 0 && EX/MEM.rd == ID/EX.rs.',
      'MEM Hazard (Forward = 01): MEM/WB.RegWrite && MEM/WB.rd ≠ 0 && !(EX hazard) && MEM/WB.rd == ID/EX.rs.',
      'Load-Use Hazard: chèn 1 bubble (NOP) khi ID/EX.MemRead && (ID/EX.rd == IF/ID.rs1 || ID/EX.rd == IF/ID.rs2).',
    ],
    formulas: [
      {
        label: 'Thời gian chạy N lệnh trên đường ống m tầng (1 tầng = T)',
        latex: 't_{\\text{pipeline}} = (m \\times T) + (N - 1) \\times T',
        note: 'Ví dụ 8 lệnh 5 tầng: 40T đơn chu kỳ vs 12T đường ống.',
      },
      {
        label: 'Độ tăng tốc lý tưởng (Speedup)',
        latex: 'S = \\frac{t_{\\text{single\\_cycle}}}{t_{\\text{pipelined}}} \\approx m \\quad (m = 5)',
      },
    ],
    table: {
      caption: 'Bảng ALU Control (4-bit)',
      headers: ['Opcode', 'ALUOp', 'Operation', 'funct7', 'funct3', 'ALU func', 'Control'],
      rows: [
        ['lw', '00', 'load word', 'XXXXXXX', 'XXX', 'add', '0010'],
        ['sw', '00', 'store word', 'XXXXXXX', 'XXX', 'add', '0010'],
        ['beq', '01', 'branch eq', 'XXXXXXX', 'XXX', 'subtract', '0110'],
        ['R-type', '10', 'add', '0000000', '000', 'add', '0010'],
        ['R-type', '10', 'sub', '0100000', '000', 'subtract', '0110'],
        ['R-type', '10', 'and', '0000000', '111', 'AND', '0000'],
        ['R-type', '10', 'or', '0000000', '110', 'OR', '0001'],
      ],
    },
    playgroundLabel: 'Mở Simulator Pipeline 3D',
    playgroundTarget: { moduleId: 'mod3', subMode: 'pipeline', presetId: 'data-hazard' },
  },
  {
    number: 6,
    title: 'Chương 6: Phân cấp Bộ nhớ, Cache & Bộ nhớ ảo',
    shortTitle: 'Ch.6 Cache & AMAT',
    moduleId: 'mod4',
    summary:
      'Hệ thống bộ nhớ phân cấp (CPU ↔ L1 ↔ L2 ↔ RAM ↔ Disk) khai thác tính cục bộ không gian & thời gian để đạt tốc độ nhanh với chi phí thấp.',
    bullets: [
      'Direct-mapped: địa chỉ 7-bit = Tag (2 bit) | Line Index (3 bit) | Byte Offset (2 bit).',
      'Fully-associative: địa chỉ N-bit = Tag (N − B bit) | Byte Offset (B bit), block có thể đặt ở bất kỳ dòng nào.',
      '3 loại Cache Miss: Compulsory (lần đầu truy cập), Capacity (Cache đầy), Conflict (xung đột vị trí ánh xạ).',
      'Thay thế: LRU, FIFO, LFU, Random. Chính sách ghi: Write-through (kèm Write Buffer) vs Write-back (cờ Dirty bit).',
    ],
    formulas: [
      {
        label: 'Thời gian truy cập bộ nhớ trung bình (AMAT)',
        latex: 'AMAT = \\text{Hit time} + \\text{Miss rate} \\times \\text{Miss penalty}',
      },
      {
        label: 'Chu kỳ dừng do Cache Miss (Memory Stall Cycles)',
        latex: '\\text{Stall} = \\frac{\\text{Mem accesses}}{\\text{Program}} \\times \\text{Miss rate} \\times \\text{Miss penalty}',
      },
      {
        label: 'Tỉ lệ Miss',
        latex: '\\text{Miss rate} = 1 - \\text{Hit rate}',
      },
    ],
    playgroundLabel: 'Mở Cache Visualizer 3D',
    playgroundTarget: { moduleId: 'mod4' },
  },
  {
    number: 7,
    title: 'Chương 7: Hệ thống Vào-Ra (Programmed, Interrupt & DMA)',
    shortTitle: 'Ch.7 Vào-Ra & DMA',
    moduleId: 'mod5',
    summary:
      'So sánh 3 cơ chế trao đổi dữ liệu với thiết bị ngoại vi: Programmed I/O (CPU polling bận), Interrupt-Driven I/O (ngắt theo word) và DMA (truyền trực tiếp khối lớn I/O ↔ RAM).',
    bullets: [
      'Programmed I/O: CPU phải lặp kiểm tra trạng thái liên tục → lãng phí lớn thời gian xử lý.',
      'Interrupt-Driven I/O: CPU làm việc khác trong lúc I/O chuẩn bị, chỉ ngắt khi từng word sẵn sàng.',
      'DMA (Direct Memory Access): CPU chỉ khởi tạo địa chỉ & số byte; DMA Controller chiếm bus truyền cả khối thẳng giữa I/O và RAM rồi gửi 1 IRQ duy nhất khi xong.',
    ],
    formulas: [],
    playgroundLabel: 'So sánh 3 làn I/O & DMA 3D',
    playgroundTarget: { moduleId: 'mod5', subMode: 'io' },
  },
  {
    number: 8,
    title: 'Chương 8: Kiến trúc Song song & Phân loại Flynn',
    shortTitle: 'Ch.8 Phân loại Flynn',
    moduleId: 'mod5',
    summary:
      'Hệ thống phân loại Flynn dựa trên số luồng lệnh (Instruction Stream) và số luồng dữ liệu (Data Stream): SISD, SIMD, MISD và MIMD.',
    bullets: [
      'SISD: 1 CU → 1 PU ↔ 1 MU (CPU tuần tự truyền thống).',
      'SIMD: 1 CU phát đồng loạt 1 lệnh tới PU1..PUn kèm bộ nhớ cục bộ LM1..LMn (GPU, vector unit).',
      'MISD: Nhiều lệnh cùng thao tác trên 1 luồng dữ liệu (hệ thống chịu lỗi dự phòng).',
      'MIMD: Nhiều CU/PU chạy độc lập nhiều luồng dữ liệu (Shared-Memory SMP vs Distributed-Memory Cluster).',
    ],
    formulas: [],
    playgroundLabel: 'Xem 4 mô hình Flynn 3D',
    playgroundTarget: { moduleId: 'mod5', subMode: 'flynn' },
  },
];
