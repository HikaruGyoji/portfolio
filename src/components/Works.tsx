import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { earlier, products, type Work } from '../data/works';
import { live } from '../live';

const outside = (href?: string) => (href?.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : { target: '_blank' });

function Card({ work, tag }: { work: Work; tag: string }) {
  const { language } = useLanguage();
  const body = (
    <>
      <span className="card-image">
        <img src={work.image} alt="" loading="lazy" />
      </span>
      <span className="block p-3.5">
        <span className="block text-sm text-mist">{tag}</span>
        <span className="mt-0.5 block font-semibold leading-snug">{work.name[language]}</span>
        <span className="mt-1 block text-sm leading-relaxed text-mist">{work.text[language]}</span>
      </span>
    </>
  );
  return work.href ? (
    <a href={work.href} {...outside(work.href)} className="work-card work-card-link">{body}</a>
  ) : (
    <div className="work-card">{body}</div>
  );
}

const shine = (work: Work | null) => () => {
  if (live.world) live.world.highlight = work?.star ?? null;
};

/** Five products, each on a thread from one of the five stars of Cassiopeia. */
export function Products() {
  const { t } = useLanguage();
  return (
    <section id="earlier" data-stop="cassiopeia" className="relative sm:h-[130svh]">
      <div data-pin className="figure-pin">
        <div className="wrap">
          <div className="veil max-w-xl">
            <h2 className="section-title">{t.products.title}</h2>
            <p className="mt-3 text-pretty text-lg leading-relaxed text-mist">{t.products.intro}</p>
          </div>
        </div>
        <div data-slot className="cassiopeia-slot" />
        <svg aria-hidden="true" className="threads">
          {products.map(({ star }) => <path key={star} data-string={star} />)}
        </svg>
        <ul className="wrap cassiopeia-cards">
          {products.map((work) => (
            <li key={work.star} data-hang={work.star} onPointerEnter={shine(work)} onPointerLeave={shine(null)}>
              <Card work={work} tag={t.status[work.status!]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Sixteen early works along Draco. The strip and the stars point at each other. */
export function Earlier() {
  const { language, t } = useLanguage();
  const strip = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (live.world) live.world.highlight = null;
  }, []);

  const pick = (index: number, scroll = false) => {
    setCurrent(index);
    if (live.world) live.world.highlight = earlier[index].star;
    if (!scroll) return;
    const list = strip.current!;
    const card = list.children[index] as HTMLElement;
    list.scrollTo({ left: card.offsetLeft - (list.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
  };

  /** On a phone, the card in the middle of the strip lights its star. */
  const follow = () => {
    if (matchMedia('(hover: hover)').matches) return;
    const list = strip.current!;
    const middle = list.scrollLeft + list.clientWidth / 2;
    const distance = (card: Element) => Math.abs((card as HTMLElement).offsetLeft + (card as HTMLElement).offsetWidth / 2 - middle);
    const cards = [...list.children];
    pick(cards.indexOf(cards.reduce((best, card) => (distance(card) < distance(best) ? card : best))));
  };

  return (
    <section data-stop="draco" className="relative sm:h-[130svh]">
      <div data-pin className="figure-pin">
        <div className="wrap">
          <div className="veil max-w-xl">
            <h2 className="section-title">{t.earlier.title}</h2>
            <p className="mt-3 text-pretty text-lg leading-relaxed text-mist">{t.earlier.intro}</p>
          </div>
        </div>
        <div data-slot className="draco-slot" />
        <div className="labels" aria-hidden="true">
          {earlier.map((work, i) => (
            <button key={work.star} type="button" tabIndex={-1} data-star={work.star} onPointerEnter={() => pick(i, true)} onClick={() => pick(i, true)} className="star-dot">
              <span className={i === current ? 'opacity-100' : 'opacity-0'}>{work.name[language]}</span>
            </button>
          ))}
        </div>
        <ul ref={strip} onScroll={follow} tabIndex={0} aria-label={t.earlier.list} className="strip">
          {earlier.map((work, i) => (
            <li key={work.star} onPointerEnter={() => pick(i)} className={i === current ? 'is-current' : ''}>
              <Card work={work} tag={t.kinds[work.kind!]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
