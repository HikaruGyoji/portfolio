import { useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useMotion } from '../contexts/MotionContext';
import { live } from '../live';

/** The sky behind the page. A still picture shows first; the live sky replaces it once it is ready. */
export default function Sky() {
  const holder = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();
  const { moving, giveUp } = useMotion();
  const spoken = useRef(language);
  spoken.current = language;

  useEffect(() => {
    if (!moving) return;
    const root = document.documentElement;
    const canvas = document.createElement('canvas');
    canvas.className = 'h-full w-full';
    holder.current!.append(canvas);
    let gone = false;

    const start = async () => {
      const { World } = await import('../sky/World');
      if (gone) return;
      const first = scrollY < 40 && !sessionStorage.getItem('intro');
      const world = await World.create(canvas, spoken.current, first);
      if (gone) return world.dispose();
      sessionStorage.setItem('intro', 'seen');
      live.world = world;
      world.speak(spoken.current);
      root.dataset.sky = 'live';
    };
    canvas.addEventListener('webglcontextlost', giveUp);
    start().catch((error) => {
      console.error(error);
      if (!gone) giveUp();
    });

    return () => {
      gone = true;
      delete root.dataset.sky;
      canvas.removeEventListener('webglcontextlost', giveUp);
      live.world?.dispose();
      live.world = null;
      canvas.remove();
    };
    // giveUp only flips a flag, so it does not need to restart the sky.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving]);

  useEffect(() => live.world?.speak(language), [language]);

  return (
    <div aria-hidden="true" className="fixed inset-x-0 top-0 -z-10 h-lvh overflow-hidden bg-night">
      <div className="still-sky absolute inset-0" />
      <div ref={holder} className="live-sky absolute inset-0" />
      <div className="shade absolute inset-0" />
    </div>
  );
}
