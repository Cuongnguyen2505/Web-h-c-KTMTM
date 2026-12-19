import { useEffect } from 'react';
import { useSimStore } from './store/useSimStore';
import { ThreePaneLayout } from './ui/layout/ThreePaneLayout';

export default function App() {
  const isPlaying = useSimStore((s) => s.isPlaying);
  const speed = useSimStore((s) => s.speed);
  const stepForward = useSimStore((s) => s.stepForward);

  // Automatic clock cycle stepping timer
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(250, Math.round(1400 / speed));
    const timer = window.setInterval(() => {
      stepForward();
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, speed, stepForward]);

  return <ThreePaneLayout />;
}
