// Reusable 3D Hardware Block with glow, hover outline, crisp label & click tooltip
import { useEffect, useMemo, useRef, useState } from 'react';
import { RoundedBox, Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimStore } from '../../store/useSimStore';

interface HardwareBlock3DProps {
  position: [number, number, number];
  size: [number, number, number];
  label: string;
  sublabel?: string;
  color?: string;
  activeColor?: string;
  active?: boolean;
  hazard?: boolean;
  opacity?: number;
  tooltip?: { title: string; subtitle?: string; description: string };
  labelYOffset?: number;
}

export function HardwareBlock3D({
  position,
  size,
  label,
  sublabel,
  color = '#1e293b',
  activeColor = '#06B6D4',
  active = false,
  hazard = false,
  opacity = 0.94,
  tooltip,
  labelYOffset = 0,
}: HardwareBlock3DProps) {
  const [hovered, setHovered] = useState(false);
  const meshRef = useRef<THREE.Mesh>(null);
  const setHoveredBlock = useSimStore((s) => s.setHoveredBlock);
  const setSelectedBlock = useSimStore((s) => s.setSelectedBlock);

  const highlight = hazard ? '#EF4444' : activeColor;
  const isLit = active || hazard || hovered;

  useFrame((state) => {
    if (!meshRef.current) return;
    const mat = meshRef.current.material as THREE.MeshStandardMaterial;
    const pulse = hazard
      ? 0.45 + Math.sin(state.clock.elapsedTime * 6) * 0.25
      : active
        ? 0.35 + Math.sin(state.clock.elapsedTime * 3.5) * 0.12
        : hovered
          ? 0.2
          : 0.04;
    mat.emissiveIntensity = pulse;
  });

  const info = tooltip ?? {
    title: label,
    subtitle: sublabel,
    description: `Khối phần cứng ${label} trong kiến trúc RISC-V 32-bit.`,
  };

  const edgesGeo = useMemo(() => {
    const box = new THREE.BoxGeometry(size[0] + 0.02, size[1] + 0.02, size[2] + 0.02);
    const edges = new THREE.EdgesGeometry(box);
    box.dispose();
    return edges;
  }, [size[0], size[1], size[2]]);

  useEffect(() => {
    return () => {
      edgesGeo.dispose();
    };
  }, [edgesGeo]);

  return (
    <group position={position}>
      <RoundedBox
        ref={meshRef}
        args={size}
        radius={0.12}
        smoothness={3}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
          setHoveredBlock({ ...info, accent: highlight });
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
          setHoveredBlock(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedBlock({ ...info, accent: highlight });
        }}
      >
        <meshStandardMaterial
          color={isLit ? color : '#111827'}
          emissive={isLit ? highlight : '#0f172a'}
          emissiveIntensity={0.1}
          metalness={0.45}
          roughness={0.32}
          transparent={opacity < 1}
          opacity={opacity}
        />
      </RoundedBox>

      {/* Subtle glowing wireframe border */}
      <lineSegments geometry={edgesGeo}>
        <lineBasicMaterial color={isLit ? highlight : '#334155'} transparent opacity={isLit ? 0.95 : 0.55} />
      </lineSegments>

      {/* Front label */}
      <Text
        position={[0, (sublabel ? 0.14 : 0) + labelYOffset, size[2] / 2 + 0.04]}
        fontSize={Math.min(0.32, size[0] * 0.16, size[1] * 0.36)}
        color={isLit ? '#F8FAFC' : '#CBD5E1'}
        anchorX="center"
        anchorY="middle"
        maxWidth={size[0] - 0.15}
        textAlign="center"
      >
        {label}
      </Text>
      {sublabel && (
        <Text
          position={[0, -0.22 + labelYOffset, size[2] / 2 + 0.04]}
          fontSize={Math.min(0.19, size[0] * 0.11)}
          color={hazard ? '#FCA5A5' : active ? '#67E8F9' : '#94A3B8'}
          anchorX="center"
          anchorY="middle"
          maxWidth={size[0] - 0.12}
          textAlign="center"
        >
          {sublabel}
        </Text>
      )}
    </group>
  );
}
