import { useState, type FormEvent } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { profiles } from '../data/copy';

const FORM_URL =
  'https://docs.google.com/forms/u/4/d/e/1FAIpQLSfMPdTuO0zn1VF9KVLl4J_mt98G4nyjOdOaDpbCsM5wNw4nsA/formResponse';
const FIELDS = { name: 'entry.5463756', email: 'entry.2145872422', message: 'entry.614190020' };

type State = 'idle' | 'sending' | 'sent' | 'failed';

export default function Contact() {
  const { t } = useLanguage();
  const [state, setState] = useState<State>('idle');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setState('sending');
    try {
      // Google Forms does not allow reading the response, so only a network failure can be detected.
      await fetch(FORM_URL, { method: 'POST', mode: 'no-cors', body: new URLSearchParams(new FormData(form) as never) });
      form.reset();
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  return (
    <section id="contact" data-stop="contact" className="relative">
      <div data-pin className="contact-pin">
        <div className="wrap grid gap-8 lg:grid-cols-[1fr_26rem] lg:gap-20 xl:grid-cols-[1fr_28rem]">
          <div>
            <div className="veil max-w-md">
              <h2 className="section-title">{t.contact.title}</h2>
              <p className="mt-3 text-pretty text-lg leading-relaxed text-mist">{t.contact.intro}</p>
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
                {profiles.map(([name, href]) => (
                  <li key={name}><a href={href} target="_blank" rel="noreferrer" className="text-link inline-block py-1.5">{name}</a></li>
                ))}
              </ul>
              <p className="mt-2 text-mist">hikarugyoji[at]gmail.com</p>
            </div>
            <div data-slot className="polaris-slot" />
          </div>
          <form onSubmit={submit} className="panel space-y-4 self-start p-5 sm:p-7">
            <label className="block">
              <span className="field-label">{t.contact.name}</span>
              <input name={FIELDS.name} autoComplete="name" required className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t.contact.email}</span>
              <input type="email" name={FIELDS.email} autoComplete="email" required className="field" />
            </label>
            <label className="block">
              <span className="field-label">{t.contact.message}</span>
              <textarea name={FIELDS.message} rows={5} required className="field resize-y" />
            </label>
            <button type="submit" disabled={state === 'sending'} className="button-solid disabled:opacity-60">
              {state === 'sending' ? t.contact.sending : t.contact.send}
            </button>
            <p role="status" className={state === 'failed' ? 'text-red-300' : 'text-aurora'}>
              {state === 'sent' && t.contact.sent}
              {state === 'failed' && t.contact.failed}
            </p>
          </form>
        </div>
        <footer className="wrap mt-auto pb-6 pt-16 text-sm leading-relaxed text-mist">
          <p>{t.footer.made}</p>
          <p className="mt-1 max-w-3xl">{t.footer.credits}</p>
        </footer>
      </div>
    </section>
  );
}
