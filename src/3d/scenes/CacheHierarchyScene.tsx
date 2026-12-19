// Module 4 (CH6): Memory Hierarchy Tower (CPU <-> L1 <-> L2 <-> RAM <-> Disk) & Interactive Cache Table (L0..L7)
import { useMemo } from 'react';
import { Text } from '@react-three/drei';
import { simulateCacheAccesses } from '../../simulation/memory/cacheEngine';
import { getActiveCachePreset, useSimStore } from '../../store/useSimStore';
import { BusWire3D } from '../common/DataPacket3D';
import { HardwareBlock3D } from '../common/HardwareBlock3D';

export function CacheHierarchyScene() {
  const cachePresetId = useSimStore((s) => s.cachePresetId);
  const cacheMapping = useSimStore((s) => s.cacheMapping);
  const cacheReplacement = useSimStore((s) => s.cacheReplacement);
  const cacheWritePolicy = useSimStore((s) => s.cacheWritePolicy);
  const cacheMissPenalty = useSimStore((s) => s.cacheMissPenalty);
  const cycleIndex = useSimStore((s) => s.cycleIndex);

  const results = useMemo(() => {
    const preset = getActiveCachePreset(cachePresetId);
    return simulateCacheAccesses(
      preset.accesses,
      cacheMapping,
      cacheReplacement,
      cacheWritePolicy,
      1,
      cacheMissPenalty
    );
  }, [cachePresetId, cacheMapping, cacheReplacement, cacheWritePolicy, cacheMissPenalty]);

  const cur = results[Math.min(cycleIndex, Math.max(0, results.length - 1))];
  if (!cur) return null;

  return (
    <group position={[0, 0.1, 0]}>
      {/* Title & Address Split */}
      <Text position={[0, 4.9, -0.5]} fontSize={0.36} color="#E2E8F0" anchorX="center">
        {`Step ${cur.step}: ${cur.op} B${cur.blockId} (Addr = ${cur.byteAddr}) — ${cur.hit ? 'CACHE HIT!' : `CACHE MISS (${cur.missType})`}`}
      </Text>
      <Text
        position={[0, 4.35, -0.5]}
        fontSize={0.23}
        color={cur.hit ? '#10B981' : '#EF4444'}
        anchorX="center"
      >
        {`7-bit: Tag [${cur.tagBits}] | Index [${cur.indexBits}] | Offset [${cur.offsetBits}]   •   Hit Rate: ${(cur.hitRate * 100).toFixed(1)}%   •   AMAT = ${cur.amat.toFixed(2)} CC`}
      </Text>

      {/* Left Column: 5-tier Memory Hierarchy Tower */}
      <group position={[-4.9, 0.2, 0]}>
        <HardwareBlock3D
          position={[0, 3.2, 0]}
          size={[2.6, 0.85, 0.9]}
          label="CPU Core"
          sublabel={`Yêu cầu B${cur.blockId}`}
          active
          activeColor="#06B6D4"
        />
        <HardwareBlock3D
          position={[0, 2.0, 0]}
          size={[3.0, 0.85, 0.95]}
          label="Cache L1 (32B)"
          sublabel="I-Cache / D-Cache"
          active={cur.hit}
          hazard={!cur.hit}
          activeColor="#10B981"
        />
        <HardwareBlock3D
          position={[0, 0.8, 0]}
          size={[3.4, 0.85, 1.0]}
          label="Cache L2"
          sublabel="256 KB – 1 MB"
          active={!cur.hit}
          activeColor="#F59E0B"
        />
        <HardwareBlock3D
          position={[0, -0.4, 0]}
          size={[3.9, 0.9, 1.1]}
          label="Main Memory (RAM)"
          sublabel="128B (B0–B31)"
          active={!cur.hit || cur.wroteBackDirty || cur.writeBufferUsed}
          activeColor={cur.wroteBackDirty ? '#F59E0B' : '#06B6D4'}
        />
        <HardwareBlock3D
          position={[0, -1.65, 0]}
          size={[4.4, 0.85, 1.2]}
          label="Secondary Disk"
          sublabel="Virtual Memory / Swap"
          active={false}
        />

        {/* Vertical laser beam showing Hit (green) vs Miss (red down to RAM) */}
        <BusWire3D points={[[0, 2.75, 0.55], [0, 2.45, 0.55]]} color={cur.hit ? '#10B981' : '#EF4444'} active />
        <BusWire3D
          points={[[0, 1.55, 0.55], [0, 0.05, 0.6]]}
          color={cur.wroteBackDirty ? '#F59E0B' : '#EF4444'}
          active={!cur.hit}
          packetCount={2}
          packetLabel={cur.wroteBackDirty ? 'Write-back' : `Fetch B${cur.blockId}`}
        />
      </group>

      {/* Center Beam from L1 to Cache Table */}
      <BusWire3D
        points={[
          [-3.4, 2.0, 0.2],
          [-0.6, 2.0, 0.2],
        ]}
        color={cur.hit ? '#10B981' : '#EF4444'}
        active
        packetLabel={cur.hit ? 'HIT' : 'MISS'}
      />

      {/* Right Panel: 3D Cache Table L0..L7 (Valid | Dirty | Tag | Data Block) */}
      <group position={[2.2, 3.0, 0]}>
        <Text position={[0, 0.72, 0]} fontSize={0.23} color="#94A3B8" anchorX="center">
          {`Line      V     D     Tag          Data Block (4B)`}
        </Text>
        {cur.linesSnapshot.map((line, i) => {
          const y = -i * 0.64;
          const isTarget = cur.targetLine === i;
          const tagStr = line.tag !== null ? line.tag.toString(2).padStart(cacheMapping === 'direct' ? 2 : 5, '0') : '—';
          return (
            <HardwareBlock3D
              key={i}
              position={[0, y, 0]}
              size={[6.4, 0.54, 0.65]}
              label={`L${i}      ${line.valid}     ${line.dirty}     ${tagStr.padEnd(5, ' ')}      ${line.dataPreview}`}
              color={isTarget ? (cur.hit ? '#064e3b' : '#450a0a') : '#111827'}
              active={isTarget}
              hazard={isTarget && !cur.hit}
              activeColor={cur.hit ? '#10B981' : '#EF4444'}
              tooltip={{
                title: `Cache Line L${i}`,
                subtitle: `V=${line.valid} | D=${line.dirty} | Tag=${tagStr}`,
                description: `Block: ${line.dataPreview} | Tần suất: ${line.freq} | Truy cập cuối: bước ${line.lastUsedStep >= 0 ? line.lastUsedStep : '—'}`,
              }}
            />
          );
        })}
      </group>
    </group>
  );
}
