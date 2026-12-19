// Main React Three Fiber Canvas with Dark Mode lighting, Grid, OrbitControls & smooth CameraRig
import { ComponentRef, Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';
import { SystemBusScene } from './scenes/SystemBusScene';
import { MemoryFloatScene } from './scenes/MemoryFloatScene';
import { RiscvDatapathScene } from './scenes/RiscvDatapathScene';
import { CacheHierarchyScene } from './scenes/CacheHierarchyScene';
import { ParallelIoScene } from './scenes/ParallelIoScene';

function CameraRig() {
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const cameraPreset = useSimStore((s) => s.cameraPreset);
  const cameraVersion = useSimStore((s) => s.cameraVersion);
  const targetPos = useRef(new THREE.Vector3(...cameraPreset.position));
  const targetLook = useRef(new THREE.Vector3(...cameraPreset.lookAt));
  const transitioning = useRef(true);

  useEffect(() => {
    targetPos.current.set(...cameraPreset.position);
    targetLook.current.set(...cameraPreset.lookAt);
    transitioning.current = true;
  }, [cameraPreset, cameraVersion]);

  useFrame((_, delta) => {
    if (!transitioning.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 4.5);
    camera.position.lerp(targetPos.current, alpha);
    controlsRef.current.target.lerp(targetLook.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(targetPos.current) < 0.05 &&
      controlsRef.current.target.distanceTo(targetLook.current) < 0.05
    ) {
      transitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      panSpeed={0.6}
      zoomSpeed={0.35}
      minDistance={6}
      maxDistance={22}
      maxPolarAngle={Math.PI / 2 - 0.03}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
}

function ActiveScene() {
  const mod = useSimStore((s) => s.currentModule);
  switch (mod) {
    case 'mod1':
      return <SystemBusScene />;
    case 'mod2':
      return <MemoryFloatScene />;
    case 'mod3':
      return <RiscvDatapathScene />;
    case 'mod4':
      return <CacheHierarchyScene />;
    case 'mod5':
      return <ParallelIoScene />;
  }
}

export function SceneCanvas() {
  const setSelectedBlock = useSimStore((s) => s.setSelectedBlock);
  const theme = useSimStore((s) => s.theme);
  const isLight = theme === 'light';

  const bgColor = isLight ? '#EEF2F6' : '#0B0F19';

  return (
    <Canvas
      camera={{ position: [0, 5.2, 14.5], fov: 46, near: 0.1, far: 100 }}
      dpr={[1, 2]}
      onPointerMissed={() => setSelectedBlock(null)}
      className="w-full h-full"
    >
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 20, 48]} />

      <ambientLight intensity={isLight ? 0.9 : 0.65} color={isLight ? '#f8fafc' : '#cbd5e1'} />
      <directionalLight
        position={[10, 16, 10]}
        intensity={isLight ? 1.4 : 1.25}
        color={isLight ? '#ffffff' : '#f8fafc'}
      />
      <pointLight position={[-10, 8, -8]} intensity={isLight ? 0.55 : 0.8} color="#06B6D4" />
      <pointLight position={[10, 6, 8]} intensity={isLight ? 0.45 : 0.6} color="#F59E0B" />

      <Grid
        position={[0, -0.55, 0]}
        args={[40, 40]}
        cellSize={1}
        cellThickness={0.5}
        cellColor={isLight ? '#cbd5e1' : '#1e293b'}
        sectionSize={4}
        sectionThickness={1}
        sectionColor={isLight ? '#94a3b8' : '#334155'}
        fadeDistance={30}
        fadeStrength={1.2}
      />

      <CameraRig />

      <Suspense fallback={null}>
        <ActiveScene />
      </Suspense>
    </Canvas>
  );
}


