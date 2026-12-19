// Module 2 (CH3 & CH4): Little-Endian Memory Grid 3D & IEEE 754 32-bit Register Anatomy + Two's Complement Overflow
import { Text } from '@react-three/drei';
import { addTwosComplement, encodeIEEE754 } from '../../simulation/arithmetic/ieee754';
import { buildLittleEndianSteps } from '../../simulation/memory/littleEndian';
import { useSimStore } from '../../store/useSimStore';
import { BusWire3D } from '../common/DataPacket3D';
import { HardwareBlock3D } from '../common/HardwareBlock3D';

function LittleEndianGrid3D() {
  const memPresetId = useSimStore((s) => s.memPresetId);
  const cycleIndex = useSimStore((s) => s.cycleIndex);
  const selectedByteAddr = useSimStore((s) => s.selectedByteAddr);
  const setSelectedByteAddr = useSimStore((s) => s.setSelectedByteAddr);

  const steps = buildLittleEndianSteps(memPresetId);
  const cur = steps[Math.min(cycleIndex, steps.length - 1)];

  // Group snapshot into 4-byte rows (show first 8 word rows = 32 bytes for crisp readability)
  const wordMap = new Map<number, number[]>();
  for (const cell of cur.memorySnapshot) {
    const wordAddr = cell.addr & ~3;
    const arr = wordMap.get(wordAddr) ?? [0, 0, 0, 0];
    arr[cell.addr - wordAddr] = cell.value;
    wordMap.set(wordAddr, arr);
  }
  const rows = Array.from(wordMap.entries()).filter(([addr]) => {
    if (memPresetId === 'store-123456ab') return true;
    // Focus around 0x10010040, 0x10010060, 0x10010070
    return addr <= 0x10010044 || addr >= 0x1001005c;
  });

  return (
    <group position={[0, 0.2, 0]}>
      <Text position={[0, 4.4, -0.5]} fontSize={0.38} color="#E2E8F0" anchorX="center">
        {`Little-Endian Memory: ${cur.label}`}
      </Text>
      <Text position={[0, 3.85, -0.5]} fontSize={0.22} color="#06B6D4" anchorX="center">
        {cur.instruction}
      </Text>

      {/* Register Word Block on the left (32-bit split into 4 bytes) */}
      <group position={[-4.6, 1.5, 0]}>
        <Text position={[0, 1.6, 0]} fontSize={0.28} color="#F59E0B" anchorX="center">
          Thanh ghi 32-bit
        </Text>
        <HardwareBlock3D
          position={[0, 0.6, 0]}
          size={[3.8, 1.1, 0.9]}
          label={'0x' + (cur.wordValue >>> 0).toString(16).toUpperCase().padStart(8, '0')}
          sublabel="MSB ──────── LSB"
          color="#1e293b"
          active={cur.op !== 'init'}
          activeColor="#F59E0B"
        />
        {/* Split byte badges */}
        {['+3 (MSB)', '+2', '+1', '+0 (LSB)'].map((lbl, i) => {
          const valHex = cur.bytesSplit[3 - i] ?? '00';
          return (
            <HardwareBlock3D
              key={lbl}
              position={[-1.35 + i * 0.9, -0.9, 0.2]}
              size={[0.82, 0.95, 0.65]}
              label={`0x${valHex}`}
              sublabel={lbl}
              color="#0f172a"
              active={cur.op === 'sw' || cur.op === 'lw'}
              activeColor={i === 3 ? '#10B981' : '#06B6D4'}
            />
          );
        })}
      </group>

      {/* Animated transfer wire */}
      <BusWire3D
        points={[
          [-2.6, 1.0, 0.2],
          [-0.4, 1.0, 0.4],
          [0.9, 1.0, 0.4],
        ]}
        color={cur.op === 'sw' ? '#F59E0B' : '#06B6D4'}
        active={cur.op === 'sw' || cur.op === 'lw' || cur.op === 'lb' || cur.op === 'lbu'}
        reverse={cur.op === 'lw' || cur.op === 'lb' || cur.op === 'lbu'}
        packetCount={2}
        packetLabel={cur.op === 'sw' ? 'Store' : cur.op === 'lw' ? 'Load' : cur.op.toUpperCase()}
      />

      {/* Column headers for Byte offsets */}
      <group position={[2.8, 3.0, 0]}>
        {['+0 (LSB)', '+1', '+2', '+3 (MSB)'].map((h, i) => (
          <Text key={h} position={[-1.95 + i * 1.3, 0, 0]} fontSize={0.2} color="#94A3B8" anchorX="center">
            {h}
          </Text>
        ))}
      </group>

      {/* Byte-addressable Memory Grid */}
      <group position={[2.8, 2.3, 0]}>
        {rows.slice(0, 7).map(([wordAddr, bytes], rIdx) => {
          const y = -rIdx * 0.9;
          const isActiveWord = (cur.activeAddr & ~3) === wordAddr;
          return (
            <group key={wordAddr} position={[0, y, 0]}>
              <Text position={[-3.6, 0, 0]} fontSize={0.21} color={isActiveWord ? '#06B6D4' : '#94A3B8'} anchorX="right">
                {'0x' + wordAddr.toString(16).toUpperCase()}
              </Text>
              {bytes.map((bVal, bIdx) => {
                const byteAddr = wordAddr + bIdx;
                const isSelected = selectedByteAddr === byteAddr;
                const isTarget = cur.activeAddr === byteAddr || (isActiveWord && (cur.op === 'sw' || cur.op === 'lw'));
                const ascii = bVal >= 32 && bVal <= 126 ? `'${String.fromCharCode(bVal)}'` : '';
                return (
                  <group
                    key={byteAddr}
                    position={[-1.95 + bIdx * 1.3, 0, 0]}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedByteAddr(byteAddr);
                    }}
                  >
                    <HardwareBlock3D
                      position={[0, 0, 0]}
                      size={[1.18, 0.72, 0.65]}
                      label={bVal.toString(16).toUpperCase().padStart(2, '0')}
                      sublabel={ascii || undefined}
                      color={isSelected ? '#064e3b' : '#111827'}
                      active={isTarget || isSelected}
                      activeColor={isSelected ? '#10B981' : cur.op === 'sw' ? '#F59E0B' : '#06B6D4'}
                      tooltip={{
                        title: `Byte @ 0x${byteAddr.toString(16).toUpperCase()}`,
                        subtitle: `0x${bVal.toString(16).toUpperCase().padStart(2, '0')} (${bVal} unsigned / ${bVal >= 128 ? bVal - 256 : bVal} signed)`,
                        description: `lb → 0x${((bVal >= 128 ? bVal - 256 : bVal) >>> 0).toString(16).toUpperCase().padStart(8, '0')} | lbu → 0x${bVal.toString(16).toUpperCase().padStart(8, '0')}`,
                      }}
                    />
                  </group>
                );
              })}
            </group>
          );
        })}
      </group>
    </group>
  );
}

function Ieee754Anatomy3D() {
  const ieeeInput = useSimStore((s) => s.ieeeInput);
  const twosA = useSimStore((s) => s.twosA);
  const twosB = useSimStore((s) => s.twosB);

  const f = encodeIEEE754(ieeeInput);
  const addRes = addTwosComplement(twosA, twosB, 8);

  return (
    <group position={[0, 0.4, 0]}>
      <Text position={[0, 3.6, 0]} fontSize={0.4} color="#E2E8F0" anchorX="center">
        {`IEEE 754 Single-Precision (32-bit): ${f.input}`}
      </Text>
      <Text position={[0, 3.05, 0]} fontSize={0.23} color="#06B6D4" anchorX="center">
        {`Hex: ${f.hex}  |  S = ${f.sign}  |  e = ${f.biasedExp} (E = ${f.unbiasedExp})  |  1.m = ${f.significandStr}`}
      </Text>

      {/* 32 Individual Bit Cubes split into S (1) | e (8) | m (23) */}
      <group position={[-6.7, 1.8, 0]}>
        {f.bits32.split('').map((bit, i) => {
          const isSign = i === 0;
          const isExp = i >= 1 && i <= 8;
          const gap = isSign ? 0 : isExp ? 0.35 : 0.7;
          const x = i * 0.4 + gap;
          const col = isSign ? '#EF4444' : isExp ? '#F59E0B' : '#06B6D4';
          return (
            <group key={i} position={[x, bit === '1' ? 0.2 : -0.1, 0]}>
              <mesh>
                <boxGeometry args={[0.35, bit === '1' ? 0.95 : 0.55, 0.65]} />
                <meshStandardMaterial
                  color={bit === '1' ? col : '#1e293b'}
                  emissive={bit === '1' ? col : '#0f172a'}
                  emissiveIntensity={bit === '1' ? 0.45 : 0.05}
                  metalness={0.4}
                  roughness={0.35}
                />
              </mesh>
              <Text position={[0, 0, 0.36]} fontSize={0.22} color="#F8FAFC" anchorX="center" anchorY="middle">
                {bit}
              </Text>
              {(i === 0 || i === 1 || i === 8 || i === 9 || i === 31) && (
                <Text position={[0, -0.7, 0]} fontSize={0.14} color="#94A3B8" anchorX="center">
                  {31 - i}
                </Text>
              )}
            </group>
          );
        })}

        {/* Field Brackets Labels */}
        <Text position={[0.0, 1.0, 0]} fontSize={0.22} color="#FCA5A5" anchorX="center">
          S (1)
        </Text>
        <Text position={[2.15, 1.0, 0]} fontSize={0.22} color="#FCD34D" anchorX="center">
          e (8 bit) = {f.biasedExp}
        </Text>
        <Text position={[8.7, 1.0, 0]} fontSize={0.22} color="#67E8F9" anchorX="center">
          m (23 bit mantissa)
        </Text>
      </group>

      {/* Two's Complement 8-bit Adder & Overflow Lamp */}
      <group position={[0, -1.1, 0]}>
        <HardwareBlock3D
          position={[-3.2, 0, 0]}
          size={[2.6, 1.15, 0.8]}
          label={`A = ${addRes.a}`}
          sublabel={addRes.aBin}
          active
          activeColor="#06B6D4"
        />
        <HardwareBlock3D
          position={[0, 0, 0]}
          size={[2.4, 1.4, 0.9]}
          label="ALU (+)"
          sublabel={`Sum = ${addRes.wrappedSum}\n(${addRes.sumBin})`}
          active
          hazard={addRes.overflow}
          activeColor="#10B981"
          tooltip={{
            title: 'Bộ cộng số nguyên bù hai 8-bit',
            description: addRes.reason,
          }}
        />
        <HardwareBlock3D
          position={[3.2, 0, 0]}
          size={[2.6, 1.15, 0.8]}
          label={`B = ${addRes.b}`}
          sublabel={addRes.bBin}
          active
          activeColor="#06B6D4"
        />
        <HardwareBlock3D
          position={[6.4, 0, 0]}
          size={[2.4, 1.15, 0.8]}
          label={addRes.overflow ? 'OVERFLOW!' : 'OK (NO OVF)'}
          sublabel={`Dải [${addRes.minRange}, +${addRes.maxRange}]`}
          active={!addRes.overflow}
          hazard={addRes.overflow}
          activeColor="#10B981"
        />
        <BusWire3D points={[[-1.9, 0, 0], [-1.2, 0, 0]]} color="#06B6D4" active />
        <BusWire3D points={[[1.9, 0, 0], [1.2, 0, 0]]} color="#06B6D4" active />
        <BusWire3D
          points={[[1.2, -0.5, 0], [5.2, -0.5, 0]]}
          color={addRes.overflow ? '#EF4444' : '#10B981'}
          active
        />
      </group>
    </group>
  );
}

export function MemoryFloatScene() {
  const sub = useSimStore((s) => s.mod2SubMode);
  return sub === 'ieee754' ? <Ieee754Anatomy3D /> : <LittleEndianGrid3D />;
}
