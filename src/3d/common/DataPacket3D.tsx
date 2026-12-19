// Animated glowing wire & traveling data/control packets along a 3D path
import { useMemo, useRef } from 'react';
import { Line, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BusWire3DProps {
  points: [number, number, number][];
  color?: string;
  active?: boolean;
  dashed?: boolean;
  lineWidth?: number;
  label?: string;
  packetSpeed?: number;
  packetCount?: number;
  reverse?: boolean;
  packetLabel?: string;
}

export function BusWire3D({
  points,
  color = '#334155',
  active = false,
  dashed = false,
  lineWidth = 2,
  label,
  packetSpeed = 0.65,
  packetCount = 1,
  reverse = false,
  packetLabel,
}: BusWire3DProps) {
  const curve = useMemo(() => {
    const vectors = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    return new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.1);
  }, [points]);

  const packetRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame((state) => {
    if (!active) return;
    const tBase = state.clock.elapsedTime * packetSpeed;
    for (let i = 0; i < packetCount; i++) {
      const grp = packetRefs.current[i];
      if (!grp) continue;
      let u = (tBase + i / packetCount) % 1;
      if (reverse) u = 1 - u;
      const pos = curve.getPointAt(u);
      grp.position.copy(pos);
    }
  });

  const midPoint = useMemo(() => {
    const p = curve.getPointAt(0.5);
    return [p.x, p.y + 0.3, p.z] as [number, number, number];
  }, [curve]);

  return (
    <group>
      <Line
        points={points}
        color={color}
        lineWidth={active ? lineWidth + 1.2 : lineWidth}
        dashed={dashed}
        dashSize={0.25}
        gapSize={0.14}
        transparent
        opacity={active ? 1 : 0.45}
      />

      {label && (
        <Text position={midPoint} fontSize={0.18} color={active ? color : '#64748B'} anchorX="center" anchorY="middle">
          {label}
        </Text>
      )}

      {active &&
        Array.from({ length: packetCount }).map((_, idx) => (
          <group
            key={idx}
            ref={(el) => {
              packetRefs.current[idx] = el;
            }}
          >
            <mesh>
              <sphereGeometry args={[0.14, 14, 14]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.24, 12, 12]} />
              <meshBasicMaterial color={color} transparent opacity={0.25} />
            </mesh>
            {idx === 0 && packetLabel && (
              <Text
                position={[0, 0.38, 0]}
                fontSize={0.17}
                color="#F8FAFC"
                anchorX="center"
                anchorY="bottom"
                outlineWidth={0.02}
                outlineColor="#0B0F19"
              >
                {packetLabel}
              </Text>
            )}
          </group>
        ))}
    </group>
  );
}
