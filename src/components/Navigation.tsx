import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const sections = ['apps', 'experience', 'earlier', 'contact'] as const;
const languages = [
  ['en', 'English'],
  ['ja', '日本語'],
] as const;

export default function Navigation() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    addEventListener('keydown', close);
    return () => removeEventListener('keydown', close);
  }, [open]);

  const links = sections.map((id) => (
    <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="nav-link">
      {t.nav[id]}
    </a>
  ));

  return (
    <header className={`fixed inset-x-0 top-0 z-50 ${open ? 'bg-night' : 'nav-veil'}`}>
      <a href="#main" className="skip-link">{t.skip}</a>
      <div className="wrap flex h-16 items-center justify-between gap-3">
        <a href="#top" onClick={() => setOpen(false)} className="whitespace-nowrap text-lg font-semibold">
          {t.hero.name}
        </a>
        <div className="flex items-center gap-1 min-[360px]:gap-3 md:gap-5 lg:gap-6">
          <nav className="hidden items-center gap-7 md:flex">{links}</nav>
          <div role="group" aria-label={t.language} className="flex rounded-full bg-white/10 p-1 text-sm">
            {languages.map(([code, label]) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={code === language}
                onClick={() => setLanguage(code)}
                className={`whitespace-nowrap rounded-full px-2.5 py-1.5 transition-colors min-[360px]:px-3 ${code === language ? 'bg-white font-semibold text-night' : 'text-mist hover:text-white'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-label={open ? t.close : t.menu}
            onClick={() => setOpen(!open)}
            className="-mr-2 grid size-11 place-items-center md:hidden"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="wrap flex h-[calc(100svh-4rem)] flex-col gap-1 pt-4 text-2xl md:hidden">{links}</nav>
      )}
    </header>
  );
}
