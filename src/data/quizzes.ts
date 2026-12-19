// Bộ 10 câu hỏi trắc nghiệm chuẩn giáo trình kèm công thức KaTeX & liên kết nhảy tới 3D Playground
import { ModuleId } from './chapters';

export interface QuizQuestion {
  id: number;
  chapter: number;
  topic: string;
  question: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  explanationLatex?: string;
  demoTarget: {
    moduleId: ModuleId;
    subMode?: string;
    presetId?: string;
    label: string;
  };
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    chapter: 1,
    topic: 'Tính tần số CPU',
    question:
      'Máy tính A thực hiện chương trình X trong 10 s với f_A = 2 GHz. Máy tính B thực hiện cùng chương trình trong 6 s với số chu kỳ n_B = 1.2 × n_A. Tần số f_B cần thiết là bao nhiêu?',
    options: ['2.4 GHz', '3.3 GHz', '4 GHz', '5 GHz'],
    correctIndex: 2,
    explanation:
      'Số chu kỳ trên máy A là n_A = 10 × 2×10⁹ = 20×10⁹ chu kỳ. Do đó n_B = 1.2 × 20×10⁹ = 24×10⁹ chu kỳ. Để chạy xong trong 6 s thì f_B = 24×10⁹ / 6 = 4 GHz.',
    explanationLatex:
      'n_A = 20 \\times 10^9 \\Rightarrow n_B = 1.2 \\times n_A = 24 \\times 10^9 \\Rightarrow f_B = \\frac{24 \\times 10^9}{6} = 4\\text{ GHz}',
    demoTarget: { moduleId: 'mod1', label: 'Xem CPU & Chu kỳ xung nhịp 3D' },
  },
  {
    id: 2,
    chapter: 1,
    topic: 'CPI trung bình',
    question:
      'Một dãy lệnh gồm 40 lệnh loại A (CPI = 1), 10 lệnh loại B (CPI = 2), và 10 lệnh loại C (CPI = 3). Tính CPI trung bình?',
    options: ['1.25', '1.5', '1.75', '2.0'],
    correctIndex: 1,
    explanation: 'Tổng số lệnh IC = 40 + 10 + 10 = 60. Tổng chu kỳ n = 1×40 + 2×10 + 3×10 = 90.',
    explanationLatex: 'CPI_{TB} = \\frac{1 \\times 40 + 2 \\times 10 + 3 \\times 10}{60} = \\frac{90}{60} = 1.5',
    demoTarget: { moduleId: 'mod1', label: 'Xem mô hình thực thi lệnh 3D' },
  },
  {
    id: 3,
    chapter: 2,
    topic: 'Bus địa chỉ',
    question:
      'Một máy tính có bus địa chỉ rộng 32-bit, đánh địa chỉ theo byte. Dung lượng bộ nhớ chính tối đa quản lý được là bao nhiêu?',
    options: ['512 MiB', '2 GiB', '4 GiB', '8 GiB'],
    correctIndex: 2,
    explanation: 'Với 32 đường địa chỉ và mỗi địa chỉ ứng với 1 byte, không gian địa chỉ tối đa là 2³² byte = 4 GiB.',
    explanationLatex: '\\text{Capacity} = 2^{32}\\text{ bytes} = 4\\text{ GiB}',
    demoTarget: { moduleId: 'mod1', label: 'Xem Address Bus 3D' },
  },
  {
    id: 4,
    chapter: 3,
    topic: 'Truy cập mảng RISC-V',
    question:
      'Thanh ghi s6 chứa địa chỉ cơ sở mảng số nguyên 32-bit A. Lệnh nào nạp phần tử A[8] vào t0?',
    options: ['lw t0, 8(s6)', 'lw t0, 16(s6)', 'lw t0, 32(s6)', 'sw t0, 32(s6)'],
    correctIndex: 2,
    explanation: 'Mỗi phần tử số nguyên 32-bit chiếm 4 byte trong bộ nhớ byte-addressable, nên A[8] có độ lệch 8 × 4 = 32 byte.',
    explanationLatex: '\\text{Offset}(A[8]) = 8 \\times 4 = 32 \\Rightarrow \\texttt{lw t0, 32(s6)}',
    demoTarget: { moduleId: 'mod2', subMode: 'memory', label: 'Xem mảng Little-Endian 3D' },
  },
  {
    id: 5,
    chapter: 3,
    topic: 'Little-endian & lb',
    question:
      'Tại địa chỉ 0x10010040 chứa word 0x4C6D6548. Lệnh lb s1, 1(s6) (với s6 = 0x10010040) nạp giá trị nào vào s1?',
    options: ['0x00000048', '0x00000065', '0x0000006D', '0x0000004C'],
    correctIndex: 1,
    explanation:
      'Theo Little-endian, byte thấp nhất (LSB) 0x48 nằm ở +0 (0x10010040), 0x65 nằm ở +1 (0x10010041), 0x6D ở +2, 0x4C ở +3. Do bit dấu của 0x65 là 0 nên mở rộng dấu cho ra 0x00000065.',
    demoTarget: { moduleId: 'mod2', subMode: 'memory', label: 'Kiểm tra từng byte trên RAM 3D' },
  },
  {
    id: 6,
    chapter: 4,
    topic: 'Tràn số bù hai',
    question:
      'Khi cộng hai số nguyên có dấu n-bit bằng mã bù hai, hiện tượng tràn số (Overflow) xảy ra khi nào?',
    options: [
      'Khi có bit nhớ Carry-out bằng 1',
      'Khi cộng hai số trái dấu',
      'Khi cộng hai số cùng dấu nhưng kết quả đổi dấu',
      'Khi cả hai số đều bằng 0',
    ],
    correctIndex: 2,
    explanation:
      'Tràn số xảy ra khi dương + dương ra âm hoặc âm + âm ra dương (tổng thực tế vượt ngoài dải biểu diễn). Cộng 2 số trái dấu không bao giờ tràn.',
    explanationLatex: '\\text{Overflow} \\iff \\text{Sum} \\notin \\left[-2^{n-1},\\; +2^{n-1} - 1\\right]',
    demoTarget: { moduleId: 'mod2', subMode: 'ieee754', label: 'Thử bộ cộng 8-bit Overflow 3D' },
  },
  {
    id: 7,
    chapter: 4,
    topic: 'Chuẩn IEEE 754',
    question:
      'Chuỗi 32-bit IEEE 754: 1 10000010 10101100000000000000000 biểu diễn số thực nào?',
    options: ['-13.375', '+13.375', '-6.6875', '-13.625'],
    correctIndex: 0,
    explanation:
      'S = 1 (số âm), e = 10000010₂ = 130 → E = 130 − 127 = 3. Định trị 1.101011₂ × 2³ = 1101.011₂ = 8 + 4 + 1 + 0.25 + 0.125 = 13.375 → thêm dấu âm là −13.375.',
    explanationLatex:
      '(-1)^1 \\times 1.101011_2 \\times 2^{130-127} = -1101.011_2 = -13.375',
    demoTarget: { moduleId: 'mod2', subMode: 'ieee754', label: 'Giải mã -13.375 trên mô hình 3D' },
  },
  {
    id: 8,
    chapter: 5,
    topic: 'Forwarding Unit',
    question:
      'Trong Pipeline 5 tầng, khi lệnh `sub x2, x1, x3` đi trước lệnh `and x12, x2, x5` ngay kế tiếp, Forwarding Unit đặt ForwardA bằng bao nhiêu?',
    options: ['00 (từ Register File)', '01 (từ MEM/WB)', '10 (từ EX/MEM)', '11 (chèn stall)'],
    correctIndex: 2,
    explanation:
      'Đây là EX Hazard: kết quả x2 của `sub` đang nằm trong thanh ghi đường ống EX/MEM khi `and` bước vào tầng EX (CC4), nên ForwardA = 10.',
    explanationLatex:
      '\\text{EX/MEM.RegWrite} \\land (\\text{EX/MEM.rd} \\ne 0) \\land (\\text{EX/MEM.rd} = \\text{ID/EX.rs1}) \\Rightarrow \\text{ForwardA} = 10',
    demoTarget: {
      moduleId: 'mod3',
      subMode: 'pipeline',
      presetId: 'data-hazard',
      label: 'Xem tia Forwarding 10 ở CC4',
    },
  },
  {
    id: 9,
    chapter: 5,
    topic: 'Load-Use Hazard',
    question: 'Điều kiện nào kích hoạt Stall & Bubble tại tầng ID cho Load-Use Hazard?',
    options: [
      'EX/MEM.MemWrite && EX/MEM.rd == IF/ID.rs1',
      'ID/EX.MemRead && (ID/EX.rd == IF/ID.rs1 || ID/EX.rd == IF/ID.rs2)',
      'MEM/WB.RegWrite && MEM/WB.rd == IF/ID.rd',
      'IF/ID.Branch && Zero == 1',
    ],
    correctIndex: 1,
    explanation:
      'Dữ liệu từ lệnh lw chỉ sẵn sàng sau tầng MEM, nên lệnh kế tiếp đọc thanh ghi đích của lw bắt buộc phải dừng 1 chu kỳ (chèn bubble/NOP vào ID/EX và giữ nguyên PC, IF/ID).',
    demoTarget: {
      moduleId: 'mod3',
      subMode: 'pipeline',
      presetId: 'load-use',
      label: 'Xem Stall & Bubble trong Pipeline 3D',
    },
  },
  {
    id: 10,
    chapter: 6,
    topic: 'Cache & CPI thực tế',
    question:
      'Cho I-cache miss rate = 2%, D-cache miss rate = 4%, Miss penalty = 100 chu kỳ, CPI lý tưởng = 2, lệnh load/store chiếm 36%. Tính CPI thực tế?',
    options: ['3.44', '4.00', '5.44', '6.00'],
    correctIndex: 2,
    explanation:
      'Mỗi lệnh đều truy cập I-cache (tốn 0.02×100 = 2 stall cycles). 36% lệnh là load/store truy cập D-cache (tốn 0.36×0.04×100 = 1.44 stall cycles).',
    explanationLatex:
      'CPI_{\\text{thực tế}} = 2 + (0.02 \\times 100) + (0.36 \\times 0.04 \\times 100) = 2 + 2 + 1.44 = 5.44',
    demoTarget: { moduleId: 'mod4', label: 'Mở Cache Hierarchy & AMAT 3D' },
  },
];
