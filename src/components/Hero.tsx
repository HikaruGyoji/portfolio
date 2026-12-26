import { apps } from '../data/apps';
import { useLanguage } from '../contexts/LanguageContext';
import { useMotion } from '../contexts/MotionContext';
import { live } from '../live';

export default function Hero() {
  const { language, t } = useLanguage();
  const { moving } = useMotion();
  const [before, after] = t.hero.lead;

  return (
    <section id="top" data-stop="hero" className="relative">
      <div data-pin className="relative flex min-h-svh flex-col">
        <div className="wrap hero-text">
          <div className="veil max-w-[29rem] xl:max-w-[33rem]">
            <h1 className="hero-name">{t.hero.name}</h1>
            <p className="mt-2 text-xl font-medium text-aurora sm:mt-4 sm:text-2xl">{t.hero.role}</p>
            <p className="mt-3 leading-relaxed text-mist sm:mt-6 sm:text-xl sm:leading-relaxed">
              {before}
              {moving ? (
                <button type="button" lang="ja" onClick={() => live.world?.gather()} title={t.hero.gather} aria-label={t.hero.gather} className="glyph">
                  光
                </button>
              ) : (
                <span lang="ja">光</span>
              )}
              {after}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 sm:mt-8">
              <a href="#apps" className="button-solid">{t.hero.apps}</a>
              <a href="#contact" className="button-line">{t.hero.contact}</a>
            </div>
          </div>
        </div>
        <div data-slot className="hero-sky" />
        <nav aria-label={t.dipper.label} className="labels">
          {apps.map((app) => (
            <a key={app.id} href={`#${app.id}`} data-star={app.star} className={`star-label star-${app.id}`}>
              <span>{app.name[language]}</span>
            </a>
          ))}
        </nav>
        <p className="hero-caption">{t.hero.caption}</p>
      </div>
    </section>
  );
}
