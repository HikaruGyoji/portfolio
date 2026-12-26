import { apps, storeLinks, type App } from '../data/apps';
import { useLanguage } from '../contexts/LanguageContext';

const file = (name: string) => `${import.meta.env.BASE_URL}static/${name}.webp`;

function Scene({ app }: { app: App }) {
  const { language, t } = useLanguage();
  const links = storeLinks(app);
  return (
    <article id={app.id} data-stop={app.id} className="app-scene" style={{ '--app': app.light } as React.CSSProperties}>
      <div data-pin className="scene-pin wrap">
        <div data-slot className="scene-slot">
          <img src={file(`stage/${app.still[language]}`)} alt={t.apps.screen(app.name[language])} loading="lazy" className={app.wide ? 'still-phone still-phone-wide' : 'still-phone'} />
        </div>
        <div className="scene-text veil">
          <div className="flex items-center gap-4">
            <img src={file(`apps/${app.icon}-icon`)} alt="" width={56} height={56} loading="lazy" className="size-12 rounded-[23%] sm:size-14" />
            <h3 className="text-3xl font-semibold tracking-tight sm:text-4xl xl:text-5xl">{app.name[language]}</h3>
          </div>
          <p className="mt-4 text-pretty text-xl font-medium leading-snug sm:mt-6 sm:text-2xl" style={{ color: app.light }}>{app.tagline[language]}</p>
          <p className="mt-3 text-pretty leading-relaxed text-mist sm:mt-4 sm:text-lg sm:leading-relaxed">{app.text[language]}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-3 sm:gap-x-3 sm:mt-7">
            <a href={links.apple} className="button-solid">App Store</a>
            <a href={links.google} className="button-solid">Google Play</a>
            {app.site && <a href={app.site[language]} className="button-line">{t.apps.website}</a>}
          </div>
          <div className="mt-6 border-t border-white/15 pt-4 sm:mt-8 sm:pt-5">
            <h4 className="font-semibold">{t.apps.built}</h4>
            {app.points.length > 0 && (
              <ul className="mt-2 space-y-1.5 text-mist">
                {app.points.map((point) => <li key={point.en} className="point">{point[language]}</li>)}
              </ul>
            )}
            <p className="mt-2 text-mist">{app.stack}</p>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Apps() {
  const { t } = useLanguage();
  return (
    <section id="apps" aria-labelledby="apps-heading">
      <h2 id="apps-heading" className="sr-only">{t.apps.heading}</h2>
      {apps.map((app) => <Scene key={app.id} app={app} />)}
    </section>
  );
}
