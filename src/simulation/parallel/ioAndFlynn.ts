// Module 5 (CH7 & CH8): I/O Methods (Programmed, Interrupt, DMA) & Flynn's Taxonomy

export type IoMode = 'programmed' | 'interrupt' | 'dma';
export type FlynnMode = 'SISD' | 'SIMD' | 'MISD' | 'MIMD';

export interface IoStepInfo {
  step: number;
  label: string;
  cpuState: 'Polling (bận)' | 'Khởi tạo I/O' | 'Xử lý công việc khác' | 'Phục vụ ISR' | 'Chờ bus (cycle steal)' | 'Hoàn tất';
  ioState: 'Chờ lệnh' | 'Đang chuẩn bị dữ liệu' | 'Sẵn sàng' | 'Gửi IRQ' | 'Truyền DMA trực tiếp' | 'Hoàn tất';
  dmaActive: boolean;
  cpuBusyWithIo: boolean;
  packetRoute: string | null; // e.g. 'cpu-io', 'io-mem-dma', 'io-cpu-irq'
  description: string;
}

export const IO_TIMELINES: Record<IoMode, IoStepInfo[]> = {
  programmed: [
    { step: 1, label: 'CPU gửi lệnh đọc', cpuState: 'Khởi tạo I/O', ioState: 'Đang chuẩn bị dữ liệu', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'cpu-io', description: 'CPU ra lệnh Đọc cho I/O Module.' },
    { step: 2, label: 'Polling #1 (chưa sẵn sàng)', cpuState: 'Polling (bận)', ioState: 'Đang chuẩn bị dữ liệu', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'cpu-io', description: 'CPU liên tục đọc thanh ghi trạng thái I/O → vẫn bận! Lãng phí chu kỳ CPU.' },
    { step: 3, label: 'Polling #2 (chưa sẵn sàng)', cpuState: 'Polling (bận)', ioState: 'Đang chuẩn bị dữ liệu', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'cpu-io', description: 'CPU lại lặp kiểm tra trạng thái → thiết bị vẫn chưa xong.' },
    { step: 4, label: 'Polling #3 (Sẵn sàng)', cpuState: 'Polling (bận)', ioState: 'Sẵn sàng', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'io-cpu', description: 'I/O sẵn sàng! CPU đọc từng word vào thanh ghi rồi tự ghi sang RAM.' },
    { step: 5, label: 'CPU ghi RAM', cpuState: 'Hoàn tất', ioState: 'Hoàn tất', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'cpu-mem', description: 'CPU tự chép từng word vào Memory. Toàn bộ thời gian CPU bị khóa cho I/O.' },
  ],
  interrupt: [
    { step: 1, label: 'CPU gửi lệnh đọc', cpuState: 'Khởi tạo I/O', ioState: 'Đang chuẩn bị dữ liệu', dmaActive: false, cpuBusyWithIo: false, packetRoute: 'cpu-io', description: 'CPU gửi lệnh cho I/O rồi tiếp tục chạy chương trình khác!' },
    { step: 2, label: 'CPU làm việc khác', cpuState: 'Xử lý công việc khác', ioState: 'Đang chuẩn bị dữ liệu', dmaActive: false, cpuBusyWithIo: false, packetRoute: null, description: 'Trong lúc I/O chuẩn bị dữ liệu, CPU tận dụng thời gian tính toán lệnh khác.' },
    { step: 3, label: 'I/O gửi tín hiệu Ngắt (IRQ)', cpuState: 'Xử lý công việc khác', ioState: 'Gửi IRQ', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'io-cpu-irq', description: 'I/O sẵn sàng → phát đường tín hiệu IRQ tới CPU.' },
    { step: 4, label: 'CPU phục vụ ISR', cpuState: 'Phục vụ ISR', ioState: 'Sẵn sàng', dmaActive: false, cpuBusyWithIo: true, packetRoute: 'io-cpu', description: 'CPU tạm dừng chương trình, lưu ngữ cảnh và đọc từng word từ I/O.' },
    { step: 5, label: 'CPU ghi RAM & trả về', cpuState: 'Hoàn tất', ioState: 'Hoàn tất', dmaActive: false, cpuBusyWithIo: false, packetRoute: 'cpu-mem', description: 'Ghi dữ liệu vào RAM rồi khôi phục chương trình cũ. Vẫn tốn CPU cho từng word.' },
  ],
  dma: [
    { step: 1, label: 'CPU cấu hình DMA', cpuState: 'Khởi tạo I/O', ioState: 'Chờ lệnh', dmaActive: true, cpuBusyWithIo: false, packetRoute: 'cpu-dma', description: 'CPU chỉ truyền địa chỉ đầu, số byte và chiều truyền cho DMA Controller.' },
    { step: 2, label: 'DMA chiếm bus & truyền block 1', cpuState: 'Xử lý công việc khác', ioState: 'Truyền DMA trực tiếp', dmaActive: true, cpuBusyWithIo: false, packetRoute: 'io-mem-dma', description: 'DMA truyền trực tiếp khối dữ liệu I/O ↔ RAM mà KHÔNG cần CPU trung gian!' },
    { step: 3, label: 'DMA truyền block 2 (song song)', cpuState: 'Xử lý công việc khác', ioState: 'Truyền DMA trực tiếp', dmaActive: true, cpuBusyWithIo: false, packetRoute: 'io-mem-dma', description: 'CPU vẫn chạy chương trình độc lập trong khi DMA hoàn thành toàn bộ khối nhớ.' },
    { step: 4, label: 'DMA gửi 1 ngắt hoàn tất', cpuState: 'Phục vụ ISR', ioState: 'Hoàn tất', dmaActive: true, cpuBusyWithIo: false, packetRoute: 'dma-cpu-irq', description: 'Chỉ sau khi truyền XONG cả khối lớn, DMA mới gửi 1 ngắt duy nhất báo CPU!' },
    { step: 5, label: 'Hoàn tất tối ưu', cpuState: 'Hoàn tất', ioState: 'Hoàn tất', dmaActive: false, cpuBusyWithIo: false, packetRoute: null, description: 'Thông lượng I/O cực đại, chi phí CPU giảm tối thiểu.' },
  ],
};

export interface FlynnMeta {
  id: FlynnMode;
  fullName: string;
  viName: string;
  instructionStreams: string;
  dataStreams: string;
  example: string;
  description: string;
}

export const FLYNN_CATALOG: FlynnMeta[] = [
  {
    id: 'SISD',
    fullName: 'Single Instruction, Single Data',
    viName: 'Đơn lệnh, Đơn dữ liệu',
    instructionStreams: '1',
    dataStreams: '1',
    example: 'Vi xử lý tuần tự cổ điển (1 lõi đơn giản)',
    description: '1 Control Unit (CU) phát 1 lệnh mỗi chu kỳ tới 1 Processing Unit (PU) thao tác trên 1 luồng dữ liệu từ Memory (MU).',
  },
  {
    id: 'SIMD',
    fullName: 'Single Instruction, Multiple Data',
    viName: 'Đơn lệnh, Đa dữ liệu',
    instructionStreams: '1',
    dataStreams: 'N',
    example: 'GPU, tập lệnh vector (RISC-V RVV, AVX-512)',
    description: '1 CU phát đồng loạt cùng 1 lệnh tới mảng PU1..PUn, mỗi PU xử lý trên bộ nhớ cục bộ LM1..LMn khác nhau.',
  },
  {
    id: 'MISD',
    fullName: 'Multiple Instruction, Single Data',
    viName: 'Đa lệnh, Đơn dữ liệu',
    instructionStreams: 'N',
    dataStreams: '1',
    example: 'Hệ thống dự phòng an toàn (tàu vũ trụ, hàng không)',
    description: 'Nhiều CU/PU chạy các lệnh khác nhau trên cùng 1 luồng dữ liệu chung (hiếm gặp trong máy tính đa dụng).',
  },
  {
    id: 'MIMD',
    fullName: 'Multiple Instruction, Multiple Data',
    viName: 'Đa lệnh, Đa dữ liệu',
    instructionStreams: 'N',
    dataStreams: 'N',
    example: 'CPU đa nhân (Shared-Memory), Cụm siêu máy tính / Cloud (Distributed-Memory)',
    description: 'Mỗi lõi có CU và PU riêng xử lý độc lập nhiều luồng dữ liệu, giao tiếp qua bộ nhớ chia sẻ hoặc mạng phân tán.',
  },
];
