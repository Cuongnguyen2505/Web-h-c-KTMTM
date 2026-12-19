// Module 5 (CH7 & CH8): 3-Lane I/O Comparison (Programmed, Interrupt, DMA) & Flynn's Taxonomy 3D Grid
import { Text } from '@react-three/drei';
import { FLYNN_CATALOG, IO_TIMELINES } from '../../simulation/parallel/ioAndFlynn';
import { useSimStore } from '../../store/useSimStore';
import { BusWire3D } from '../common/DataPacket3D';
import { HardwareBlock3D } from '../common/HardwareBlock3D';

function IoComparison3D() {
  const ioMode = useSimStore((s) => s.ioMode);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const timeline = IO_TIMELINES[ioMode];
  const cur = timeline[Math.min(cycleIndex, timeline.length - 1)];

  return (
    <group position={[0, 0.2, 0]}>
      <Text position={[0, 4.4, 0]} fontSize={0.38} color="#E2E8F0" anchorX="center">
        {`Cơ chế: ${ioMode === 'programmed' ? 'Programmed I/O (Polling)' : ioMode === 'interrupt' ? 'Interrupt-Driven I/O' : 'DMA Controller (Truyền trực tiếp)'}`}
      </Text>
      <Text position={[0, 3.82, 0]} fontSize={0.23} color="#06B6D4" anchorX="center">
        {`Bước ${cur.step}/${timeline.length}: ${cur.label}  |  CPU: ${cur.cpuState}`}
      </Text>

      {/* CPU Block */}
      <HardwareBlock3D
        position={[-5.2, 1.3, 0]}
        size={[3.0, 2.2, 1.1]}
        label="CPU Core"
        sublabel={cur.cpuState}
        active
        hazard={ioMode === 'programmed' && cur.cpuBusyWithIo}
        activeColor={cur.cpuState === 'Xử lý công việc khác' ? '#10B981' : '#06B6D4'}
      />

      {/* Main Memory */}
      <HardwareBlock3D
        position={[0, 1.3, 0]}
        size={[3.0, 2.2, 1.1]}
        label="Main Memory\n(RAM)"
        sublabel="Buffer"
        active={cur.packetRoute === 'io-mem-dma' || cur.packetRoute === 'cpu-mem'}
        activeColor="#06B6D4"
      />

      {/* I/O Device */}
      <HardwareBlock3D
        position={[5.2, 1.3, 0]}
        size={[3.0, 2.2, 1.1]}
        label="I/O Device"
        sublabel={cur.ioState}
        active={cur.packetRoute !== null}
        activeColor="#F59E0B"
      />

      {/* DMA Controller (highlighted in DMA mode) */}
      <HardwareBlock3D
        position={[2.6, -1.55, 0.2]}
        size={[3.4, 1.35, 1.0]}
        label="DMA Controller"
        sublabel={ioMode === 'dma' ? (cur.dmaActive ? 'ACTIVE — Bypass CPU!' : 'Standby') : 'Không dùng'}
        color={ioMode === 'dma' ? '#064e3b' : '#111827'}
        active={ioMode === 'dma' && cur.dmaActive}
        activeColor="#10B981"
        opacity={ioMode === 'dma' ? 0.96 : 0.45}
      />

      {/* Wires */}
      <BusWire3D
        points={[[-3.7, 1.6, 0], [-1.5, 1.6, 0]]}
        color="#06B6D4"
        active={cur.packetRoute === 'cpu-mem'}
        packetLabel="Write RAM"
      />
      <BusWire3D
        points={[[-3.7, 2.2, 0], [3.7, 2.2, 0]]}
        color={cur.packetRoute === 'io-cpu-irq' ? '#EF4444' : '#F59E0B'}
        active={cur.packetRoute === 'cpu-io' || cur.packetRoute === 'io-cpu' || cur.packetRoute === 'io-cpu-irq'}
        reverse={cur.packetRoute === 'io-cpu' || cur.packetRoute === 'io-cpu-irq'}
        dashed={cur.packetRoute === 'io-cpu-irq'}
        packetLabel={cur.packetRoute === 'io-cpu-irq' ? 'IRQ' : 'I/O'}
      />
      {/* DMA Bypass direct I/O <-> RAM */}
      <BusWire3D
        points={[
          [5.2, 0.2, 0.4],
          [4.3, -1.55, 0.4],
        ]}
        color="#10B981"
        active={cur.packetRoute === 'io-mem-dma'}
        packetLabel="Block"
      />
      <BusWire3D
        points={[
          [0.9, -1.55, 0.4],
          [0, 0.2, 0.4],
        ]}
        color="#10B981"
        active={cur.packetRoute === 'io-mem-dma'}
        packetLabel="DMA Direct"
      />
      <BusWire3D
        points={[
          [0.9, -1.8, 0.5],
          [-5.2, -1.8, 0.5],
          [-5.2, 0.2, 0.5],
        ]}
        color={cur.packetRoute === 'dma-cpu-irq' ? '#EF4444' : '#F59E0B'}
        active={cur.packetRoute === 'cpu-dma' || cur.packetRoute === 'dma-cpu-irq'}
        reverse={cur.packetRoute === 'dma-cpu-irq'}
        dashed
        packetLabel={cur.packetRoute === 'dma-cpu-irq' ? '1x IRQ Done' : 'Init DMA'}
      />
    </group>
  );
}

function FlynnGrid3D() {
  const flynnMode = useSimStore((s) => s.flynnMode);

  const posMap: Record<string, [number, number, number]> = {
    SISD: [-4.6, 1.9, -1.4],
    SIMD: [4.6, 1.9, -1.4],
    MISD: [-4.6, -1.7, 1.4],
    MIMD: [4.6, -1.7, 1.4],
  };

  return (
    <group position={[0, 0.5, 0]}>
      <Text position={[0, 4.7, -2]} fontSize={0.4} color="#E2E8F0" anchorX="center">
        Phân loại Kiến trúc Song song của Flynn (SISD / SIMD / MISD / MIMD)
      </Text>

      {FLYNN_CATALOG.map((item) => {
        const highlight = flynnMode === 'ALL' || flynnMode === item.id;
        return (
          <group key={item.id} position={posMap[item.id]}>
            <Text position={[0, 1.55, 0]} fontSize={0.32} color={highlight ? '#06B6D4' : '#475569'} anchorX="center">
              {`${item.id} (${item.instructionStreams}I · ${item.dataStreams}D)`}
            </Text>

            {item.id === 'SISD' && (
              <>
                <HardwareBlock3D position={[-1.4, 0, 0]} size={[1.1, 0.9, 0.7]} label="CU" active={highlight} activeColor="#F59E0B" />
                <HardwareBlock3D position={[0, 0, 0]} size={[1.1, 0.9, 0.7]} label="PU" active={highlight} activeColor="#06B6D4" />
                <HardwareBlock3D position={[1.4, 0, 0]} size={[1.1, 0.9, 0.7]} label="MU" active={highlight} activeColor="#10B981" />
                <BusWire3D points={[[-0.85, 0, 0], [-0.55, 0, 0]]} color="#F59E0B" active={highlight} />
                <BusWire3D points={[[0.55, 0, 0], [0.85, 0, 0]]} color="#06B6D4" active={highlight} />
              </>
            )}

            {item.id === 'SIMD' && (
              <>
                <HardwareBlock3D position={[0, 0.85, 0]} size={[1.4, 0.65, 0.65]} label="1 CU" active={highlight} activeColor="#F59E0B" />
                {[-1.5, -0.5, 0.5, 1.5].map((x, idx) => (
                  <group key={idx}>
                    <HardwareBlock3D position={[x, -0.05, 0]} size={[0.8, 0.65, 0.6]} label={`PU${idx + 1}`} active={highlight} activeColor="#06B6D4" />
                    <HardwareBlock3D position={[x, -0.85, 0]} size={[0.8, 0.5, 0.6]} label={`LM${idx + 1}`} active={highlight} activeColor="#10B981" />
                    <BusWire3D points={[[0, 0.52, 0], [x, 0.28, 0]]} color="#F59E0B" active={highlight} />
                  </group>
                ))}
              </>
            )}

            {item.id === 'MISD' && (
              <>
                {[-1.2, 0, 1.2].map((x, idx) => (
                  <group key={idx}>
                    <HardwareBlock3D position={[x, 0.65, 0]} size={[0.9, 0.55, 0.6]} label={`CU${idx + 1}`} active={highlight} activeColor="#F59E0B" />
                    <HardwareBlock3D position={[x, -0.05, 0]} size={[0.9, 0.55, 0.6]} label={`PU${idx + 1}`} active={highlight} activeColor="#06B6D4" />
                  </group>
                ))}
                <HardwareBlock3D position={[0, -0.9, 0]} size={[3.0, 0.55, 0.65]} label="1 Shared Data Stream" active={highlight} activeColor="#10B981" />
              </>
            )}

            {item.id === 'MIMD' && (
              <>
                {[-1.4, 0, 1.4].map((x, idx) => (
                  <group key={idx}>
                    <HardwareBlock3D position={[x, 0.7, 0]} size={[0.95, 0.55, 0.6]} label={`CU${idx + 1}`} active={highlight} activeColor="#F59E0B" />
                    <HardwareBlock3D position={[x, 0, 0]} size={[0.95, 0.55, 0.6]} label={`PU${idx + 1}`} active={highlight} activeColor="#06B6D4" />
                    <HardwareBlock3D position={[x, -0.75, 0]} size={[0.95, 0.5, 0.6]} label={`M${idx + 1}`} active={highlight} activeColor="#10B981" />
                    <BusWire3D points={[[x, 0.42, 0], [x, -0.5, 0]]} color="#06B6D4" active={highlight} />
                  </group>
                ))}
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}

export function ParallelIoScene() {
  const sub = useSimStore((s) => s.mod5SubMode);
  return sub === 'flynn' ? <FlynnGrid3D /> : <IoComparison3D />;
}
