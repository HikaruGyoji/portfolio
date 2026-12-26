import { useEffect } from 'react';
import Apps from './components/Apps';
import Contact from './components/Contact';
import DipperMap from './components/DipperMap';
import { Experience, Skills } from './components/Experience';
import Hero from './components/Hero';
import Navigation from './components/Navigation';
import Sky from './components/Sky';
import { Earlier, Products } from './components/Works';
import { LanguageProvider } from './contexts/LanguageContext';
import { MotionProvider } from './contexts/MotionContext';
import usePageView from './hooks/usePageView';

export default function App() {
  usePageView();
  // The sections do not exist yet when the browser looks for the place a link points to.
  useEffect(() => {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    const arrive = () => target.scrollIntoView({ behavior: 'instant' });
    arrive();
    // On phones the web font moves the line breaks above the target. A late font leaves the reader in peace.
    const start = performance.now();
    document.fonts.ready.then(() => {
      if (performance.now() - start < 1000) arrive();
    });
  }, []);
  return (
    <LanguageProvider>
      <MotionProvider>
        <Sky />
        <Navigation />
        <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
          <Hero />
          <Apps />
          <Experience />
          <Skills />
          <Products />
          <Earlier />
          <Contact />
        </main>
        <DipperMap />
      </MotionProvider>
    </LanguageProvider>
  );
}
