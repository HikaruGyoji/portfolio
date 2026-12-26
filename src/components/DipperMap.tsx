import { useEffect, useState } from 'react';
import { apps } from '../data/apps';
import { useLanguage } from '../contexts/LanguageContext';

/** The Dipper as it stands in the first screen, reduced to a map. */
const SPOTS: [x: number, y: number][] = [[122, 10], [130, 33], [99, 53], [85, 40], [63, 45], [46, 47], [27, 66]];
const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 0]];

/** Shows which of the seven stars you are at, and takes you to the others. */
export default function DipperMap() {
  const { language, t } = useLanguage();
  const [current, setCurrent] = useState(-1);

  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const index = apps.findIndex(({ id }) => id === entry.target.id);
          if (entry.isIntersecting) setCurrent(index);
          else setCurrent((now) => (now === index ? -1 : now));
        }),
      { rootMargin: '-50% 0px -50% 0px' },
    );
    apps.forEach(({ id }) => seen.observe(document.getElementById(id)!));
    return () => seen.disconnect();
  }, []);

  const shown = current >= 0;
  return (
    <nav aria-label={t.dipper.label} className={`dipper-map ${shown ? 'opacity-100' : 'invisible opacity-0'}`}>
      <svg viewBox="0 0 150 78" aria-hidden="true" className="absolute inset-0 h-full w-full">
        {LINES.map(([a, b]) => (
          <line key={`${a}${b}`} x1={SPOTS[a][0]} y1={SPOTS[a][1]} x2={SPOTS[b][0]} y2={SPOTS[b][1]} stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        ))}
      </svg>
      {apps.map((app, i) => (
        <a
          key={app.id}
          href={`#${app.id}`}
          aria-current={i === current ? 'true' : undefined}
          title={app.name[language]}
          className="map-star"
          style={{ left: `${(SPOTS[i][0] / 150) * 100}%`, top: `${(SPOTS[i][1] / 78) * 100}%`, '--app': app.light } as React.CSSProperties}
        >
          <span className="sr-only">{app.name[language]}</span>
        </a>
      ))}
    </nav>
  );
}
