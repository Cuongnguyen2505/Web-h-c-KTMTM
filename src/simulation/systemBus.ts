// Module 1 (CH1 & CH2): System Bus & Instruction Cycle state machine

export interface SystemBusStep {
  cycle: number;
  phase: 'FETCH' | 'DECODE' | 'EXECUTE' | 'INTERRUPT';
  label: string;
  pc: string;
  ir: string;
  mar: string;
  mdr: string;
  activeBlocks: string[];
  packets: {
    id: string;
    bus: 'address' | 'data' | 'control' | 'interrupt';
    direction: 'cpu-to-mem' | 'mem-to-cpu' | 'cpu-to-io' | 'io-to-cpu';
    label: string;
    color: string;
  }[];
  description: string;
}

export const SYSTEM_BUS_STEPS: SystemBusStep[] = [
  {
    cycle: 1,
    phase: 'FETCH',
    label: 'Fetch 1: PC phát địa chỉ lên Address Bus',
    pc: '0x00400000',
    ir: '—',
    mar: '0x00400000',
    mdr: '—',
    activeBlocks: ['CPU', 'PC', 'MEM'],
    packets: [
      { id: 'p1', bus: 'address', direction: 'cpu-to-mem', label: '0x00400000', color: '#06B6D4' },
    ],
    description: 'Chu kỳ Tìm nạp (Fetch): CPU đưa giá trị PC (0x00400000) lên Address Bus (1 chiều từ CPU tới Bộ nhớ chính).',
  },
  {
    cycle: 2,
    phase: 'FETCH',
    label: 'Fetch 2: Control Bus phát tín hiệu Read',
    pc: '0x00400000',
    ir: '—',
    mar: '0x00400000',
    mdr: '—',
    activeBlocks: ['CPU', 'CU', 'MEM'],
    packets: [
      { id: 'p2', bus: 'control', direction: 'cpu-to-mem', label: 'MemRead = 1', color: '#F59E0B' },
    ],
    description: 'Control Unit phát tín hiệu Đọc (MemRead) trên Control Bus yêu cầu Main Memory xuất word lệnh tại địa chỉ đã chọn.',
  },
  {
    cycle: 3,
    phase: 'FETCH',
    label: 'Fetch 3: Lệnh đi qua Data Bus vào IR, PC += 4',
    pc: '0x00400004',
    ir: 'add s2, s3, s4',
    mar: '0x00400000',
    mdr: '0x01498933',
    activeBlocks: ['CPU', 'IR', 'PC', 'MEM'],
    packets: [
      { id: 'p3', bus: 'data', direction: 'mem-to-cpu', label: '0x01498933', color: '#06B6D4' },
    ],
    description: 'Word lệnh đi theo Data Bus (2 chiều) về nạp vào thanh ghi lệnh IR. Đồng thời PC tự động tăng lên 0x00400004.',
  },
  {
    cycle: 4,
    phase: 'DECODE',
    label: 'Decode: Control Unit giải mã lệnh trong IR',
    pc: '0x00400004',
    ir: 'add s2, s3, s4',
    mar: '0x00400000',
    mdr: '0x01498933',
    activeBlocks: ['CPU', 'IR', 'CU', 'RF'],
    packets: [],
    description: 'Control Unit tách Opcode/funct3/funct7 từ IR, chọn thanh ghi nguồn s3 (x19), s4 (x20) và phát tín hiệu điều khiển nội bộ cho ALU.',
  },
  {
    cycle: 5,
    phase: 'EXECUTE',
    label: 'Execute: ALU thực hiện cộng & ghi về s2',
    pc: '0x00400004',
    ir: 'add s2, s3, s4',
    mar: '0x00400000',
    mdr: '0x01498933',
    activeBlocks: ['CPU', 'ALU', 'RF'],
    packets: [],
    description: 'ALU cộng s3 + s4 và ghi kết quả vào thanh ghi đích s2 (x18). Hoàn tất 1 chu trình lệnh cơ bản.',
  },
  {
    cycle: 6,
    phase: 'INTERRUPT',
    label: 'Interrupt: Thiết bị I/O gửi yêu cầu ngắt (IRQ)',
    pc: '0x00400004',
    ir: 'ISR Handler',
    mar: '—',
    mdr: '—',
    activeBlocks: ['CPU', 'CU', 'IO'],
    packets: [
      { id: 'p4', bus: 'interrupt', direction: 'io-to-cpu', label: 'IRQ / INT', color: '#EF4444' },
    ],
    description: 'Mô-đun Vào-Ra (I/O) gửi tín hiệu ngắt qua Control Bus về CPU. Cuối chu trình lệnh, CPU lưu PC hiện tại và chuyển sang xử lý trình phục vụ ngắt (ISR).',
  },
  {
    cycle: 7,
    phase: 'INTERRUPT',
    label: 'I/O Acknowledge: CPU phản hồi & trao đổi dữ liệu',
    pc: '0x00400004',
    ir: 'ISR Handler',
    mar: '0xFFFF0004',
    mdr: '0x00000041',
    activeBlocks: ['CPU', 'IO', 'MEM'],
    packets: [
      { id: 'p5', bus: 'control', direction: 'cpu-to-io', label: 'INTA = 1', color: '#F59E0B' },
      { id: 'p6', bus: 'data', direction: 'io-to-cpu', label: "Data 'A'", color: '#10B981' },
    ],
    description: 'CPU xác nhận ngắt (INTA) và nhận dữ liệu từ I/O qua Data Bus, hoàn tất phục vụ trước khi quay lại lệnh kế tiếp.',
  },
];
