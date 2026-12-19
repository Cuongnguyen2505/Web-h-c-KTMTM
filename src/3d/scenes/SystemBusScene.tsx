// Module 1 (CH1 & CH2): CPU + Main Memory + I/O Module + 3 Separate Buses (Address, Data, Control/IRQ)
import { Text } from '@react-three/drei';
import { SYSTEM_BUS_STEPS } from '../../simulation/systemBus';
import { useSimStore } from '../../store/useSimStore';
import { BusWire3D } from '../common/DataPacket3D';
import { HardwareBlock3D } from '../common/HardwareBlock3D';

export function SystemBusScene() {
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const step = SYSTEM_BUS_STEPS[Math.min(cycleIndex, SYSTEM_BUS_STEPS.length - 1)];

  const hasPacket = (bus: string) => step.packets.find((p) => p.bus === bus);
  const addrPkt = hasPacket('address');
  const dataPkt = hasPacket('data');
  const ctrlPkt = hasPacket('control');
  const irqPkt = hasPacket('interrupt');

  const isActive = (name: string) => step.activeBlocks.includes(name);

  return (
    <group position={[0, 0.3, 0]}>
      {/* Title Banner */}
      <Text position={[0, 4.4, -1.5]} fontSize={0.42} color="#E2E8F0" anchorX="center">
        {step.label}
      </Text>
      <Text position={[0, 3.85, -1.5]} fontSize={0.23} color="#06B6D4" anchorX="center">
        {`Pha: ${step.phase}  |  PC = ${step.pc}  |  IR = ${step.ir}`}
      </Text>

      {/* CPU Outer Frame */}
      <group position={[-5.2, 1.0, 0]}>
        <HardwareBlock3D
          position={[0, 0, -0.45]}
          size={[4.8, 4.0, 0.6]}
          label=""
          color="#0f172a"
          active={isActive('CPU')}
          activeColor="#06B6D4"
          opacity={0.75}
          tooltip={{
            title: 'CPU (Bộ xử lý trung tâm)',
            subtitle: 'Chứa PC, IR, CU, ALU & Tập thanh ghi',
            description: 'Điều phối chu trình lệnh: Fetch → Decode → Execute → Kiểm tra Ngắt.',
          }}
        />
        <Text position={[0, 2.35, 0]} fontSize={0.34} color="#67E8F9" anchorX="center">
          CPU (RISC-V Core)
        </Text>

        {/* Internal sub-blocks */}
        <HardwareBlock3D
          position={[-1.2, 1.0, 0.2]}
          size={[2.0, 1.1, 0.7]}
          label="PC"
          sublabel={step.pc}
          active={isActive('PC')}
          activeColor="#06B6D4"
          tooltip={{ title: 'Program Counter (PC)', description: 'Giữ địa chỉ lệnh kế tiếp cần tìm nạp (tự tăng +4 byte mỗi lệnh).' }}
        />
        <HardwareBlock3D
          position={[1.2, 1.0, 0.2]}
          size={[2.0, 1.1, 0.7]}
          label="IR"
          sublabel={step.ir}
          active={isActive('IR')}
          activeColor="#06B6D4"
          tooltip={{ title: 'Instruction Register (IR)', description: 'Lưu trữ lệnh 32-bit vừa nạp từ Main Memory qua Data Bus.' }}
        />
        <HardwareBlock3D
          position={[-1.2, -0.8, 0.2]}
          size={[2.0, 1.2, 0.7]}
          label="CU"
          sublabel="Control Unit"
          active={isActive('CU')}
          activeColor="#F59E0B"
          hazard={Boolean(irqPkt)}
          tooltip={{ title: 'Control Unit (CU)', description: 'Giải mã lệnh trong IR, phát tín hiệu MemRead/MemWrite và nhận tín hiệu ngắt IRQ.' }}
        />
        <HardwareBlock3D
          position={[1.2, -0.8, 0.2]}
          size={[2.0, 1.2, 0.7]}
          label="ALU & RF"
          sublabel="x0–x31"
          active={isActive('ALU') || isActive('RF')}
          activeColor="#10B981"
          tooltip={{ title: 'ALU & Register File', description: 'Thực hiện phép toán số học/logic trên các thanh ghi 32-bit.' }}
        />
      </group>

      {/* Main Memory */}
      <HardwareBlock3D
        position={[0.6, 1.0, 0]}
        size={[3.0, 3.6, 1.4]}
        label="Main Memory"
        sublabel={`MAR: ${step.mar}\nMDR: ${step.mdr}`}
        color="#172554"
        active={isActive('MEM')}
        activeColor="#06B6D4"
        tooltip={{
          title: 'Bộ nhớ chính (RAM)',
          subtitle: 'Đánh địa chỉ theo Byte (2³² B = 4 GiB)',
          description: 'Lưu trữ chương trình và dữ liệu. Giao tiếp với CPU qua 3 tuyến Bus.',
        }}
      />

      {/* I/O Module */}
      <HardwareBlock3D
        position={[5.8, 1.0, 0]}
        size={[2.8, 3.2, 1.4]}
        label="I/O Module"
        sublabel={irqPkt ? 'Gửi IRQ!' : 'Sẵn sàng'}
        color="#1e293b"
        active={isActive('IO')}
        activeColor="#10B981"
        hazard={Boolean(irqPkt)}
        tooltip={{
          title: 'Mô-đun Vào-Ra (I/O)',
          description: 'Kết nối thiết bị ngoại vi (bàn phím, ổ cứng, mạng) và gửi ngắt IRQ khi sẵn sàng.',
        }}
      />

      {/* 3 Separate 3D Buses */}
      {/* Address Bus (unidirectional CPU -> Mem -> I/O) */}
      <BusWire3D
        points={[
          [-2.8, -1.6, 0.4],
          [0.6, -1.6, 0.4],
          [5.8, -1.6, 0.4],
        ]}
        color="#06B6D4"
        active={Boolean(addrPkt)}
        label="Address Bus (1 chiều: CPU → Mem / I/O)"
        packetLabel={addrPkt?.label}
        packetCount={2}
      />
      <BusWire3D points={[[-2.8, 0.0, 0.4], [-2.8, -1.6, 0.4]]} color="#06B6D4" active={Boolean(addrPkt)} />
      <BusWire3D points={[[0.6, -0.8, 0.4], [0.6, -1.6, 0.4]]} color="#06B6D4" active={Boolean(addrPkt)} />
      <BusWire3D points={[[5.8, -0.6, 0.4], [5.8, -1.6, 0.4]]} color="#06B6D4" active={false} />

      {/* Data Bus (bidirectional) */}
      <BusWire3D
        points={[
          [-2.8, -2.5, 0.8],
          [0.6, -2.5, 0.8],
          [5.8, -2.5, 0.8],
        ]}
        color={dataPkt?.color ?? '#38bdf8'}
        active={Boolean(dataPkt)}
        reverse={dataPkt?.direction === 'mem-to-cpu' || dataPkt?.direction === 'io-to-cpu'}
        label="Data Bus (2 chiều: Lệnh & Dữ liệu)"
        packetLabel={dataPkt?.label}
        packetCount={2}
      />

      {/* Control Bus (Read/Write & Interrupt IRQ) */}
      <BusWire3D
        points={[
          [-2.8, -3.4, 1.2],
          [0.6, -3.4, 1.2],
          [5.8, -3.4, 1.2],
        ]}
        color={irqPkt ? '#EF4444' : '#F59E0B'}
        active={Boolean(ctrlPkt || irqPkt)}
        reverse={Boolean(irqPkt)}
        dashed
        label="Control Bus (Read / Write / IRQ / INTA)"
        packetLabel={irqPkt?.label ?? ctrlPkt?.label}
        packetCount={2}
      />
    </group>
  );
}
