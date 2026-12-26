import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { certifications, timeline } from '../data/profile';
import { live } from '../live';

/** Career on a Go board: five stones on the five star points. */
export function Experience() {
  const { language, t } = useLanguage();
  const raise = (index: number) => () => live.world?.raiseStone(index);

  return (
    <section id="experience" data-stop="experience" className="app-scene">
      <div data-pin className="scene-pin wrap">
        <div data-slot className="scene-slot">
          <img src={`${import.meta.env.BASE_URL}static/stage/goban.webp`} alt={t.experience.board} loading="lazy" className="still-board" />
        </div>
        <div className="scene-text veil">
          <h2 className="section-title">{t.experience.title}</h2>
          <p className="mt-3 text-pretty text-lg leading-relaxed text-mist">{t.experience.intro}</p>
          <ol className="moves">
            {timeline.map(({ year, title, description, now }, i) => (
              <li key={title.en} onPointerEnter={raise(i)} onPointerLeave={raise(-1)} className="move">
                <span aria-hidden="true" className={`stone ${i % 2 ? 'stone-white' : 'stone-black'}`}>{i + 1}</span>
                <div>
                  <h3 className="font-semibold leading-snug sm:text-lg">{title[language]}</h3>
                  <p className="mt-0.5 text-pretty text-mist">
                    <span className={now ? 'font-medium text-aurora' : 'text-white'}>{now ? t.experience.now : year}</span>
                    <span className="mx-2 text-white/30" aria-hidden="true">|</span>
                    {description[language]}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function Skills() {
  const { language, t } = useLanguage();
  const [all, setAll] = useState(false);
  const shown = all ? certifications : certifications.filter(({ highlight }) => highlight);

  return (
    <section id="skills" data-stop="skills" className="relative py-20 sm:py-28">
      <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="section-title">{t.skills.title}</h2>
          <dl className="mt-6 divide-y divide-white/15 border-y border-white/15">
            {t.skills.rows.map(([area, tools]) => (
              <div key={area} className="grid gap-1 py-4 sm:grid-cols-[9.5rem_1fr] sm:gap-6">
                <dt className="font-semibold">{area}</dt>
                <dd className="text-mist">{tools}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-12 text-2xl font-medium">{t.skills.sky}</h3>
          <ul className="mt-4 space-y-2.5 text-mist" style={{ '--app': '#5eead4' } as React.CSSProperties}>
            {t.skills.skyPoints.map((point) => <li key={point} className="point text-pretty">{point}</li>)}
          </ul>
        </div>
        <div>
          <h2 className="section-title">{t.skills.certifications}</h2>
          <ul className="mt-6 divide-y divide-white/15 border-y border-white/15">
            {shown.map(({ year, name, issuer }) => (
              <li key={`${year}${name.en}`} className="grid grid-cols-[3.5rem_1fr] gap-4 py-3.5">
                <span className="text-mist">{year}</span>
                <span>
                  {name[language]}
                  <span className="block text-sm text-mist">{issuer[language]}</span>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="button-line mt-6">
            {all ? t.skills.fewer : t.skills.all(certifications.length)}
          </button>
        </div>
      </div>
    </section>
  );
}
