import { useEffect } from 'react';
import { useSimStore } from './store/useSimStore';
import { ThreePaneLayout } from './ui/layout/ThreePaneLayout';

export default function App() {
  const isPlaying = useSimStore((s) => s.isPlaying);
  const speed = useSimStore((s) => s.speed);
  const stepForward = useSimStore((s) => s.stepForward);
  const theme = useSimStore((s) => s.theme);

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
    root.setAttribute('data-theme', theme);
  }, [theme]);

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
