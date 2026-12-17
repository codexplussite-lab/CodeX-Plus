import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Noise from './components/bits/Noise.jsx';
import Preloader from './components/preloader/Preloader.jsx';
import Header from './components/Header.jsx';
import CursorLabel from './components/CursorLabel.jsx';
import Hero from './sections/Hero.jsx';
import About from './sections/About.jsx';
import Statement from './sections/Statement.jsx';
import Services from './sections/Services.jsx';
import Projects from './sections/Projects.jsx';
import Faq from './sections/Faq.jsx';
import Team from './sections/Team.jsx';
import Testimonials from './sections/Testimonials.jsx';
import Journal from './sections/Journal.jsx';
import Footer from './sections/Footer.jsx';
import AdminPanel from './admin/AdminPanel.jsx';
import MaintenancePage from './components/MaintenancePage.jsx';
import { CmsProvider, useCms } from './context/CmsContext.jsx';

gsap.registerPlugin(ScrollTrigger);

function MainSite() {
  const [ready, setReady] = useState(false);
  const { content } = useCms();
  const isMaintenance = Boolean(content?.settings?.maintenanceMode);
  const isDevMode = typeof window !== 'undefined' && window.localStorage.getItem('codexplus_dev_mode') === 'true';

  // Safety timeout: ensure page ready & scrolling unlocked within 2.5s regardless of animations
  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setReady(true);
      window.__lenis?.start();
    }, 2500);
    return () => clearTimeout(safetyTimer);
  }, []);

  // Smooth scrolling (Lenis) wired into GSAP ScrollTrigger. Disabled for reduced-motion users.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    if (!ready) {
      lenis.stop(); // locked until the loader finishes
    }
    lenis.on('scroll', ScrollTrigger.update);
    const tick = time => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      window.__lenis = undefined;
    };
  }, []);

  useEffect(() => {
    if (ready) {
      window.__lenis?.start();
    }
  }, [ready]);

  if (isMaintenance && !isDevMode) {
    return <MaintenancePage brand={content?.brand} />;
  }

  return (
    <>
      {isMaintenance && isDevMode && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: '1rem',
            right: '1rem',
            zIndex: 9999,
            background: 'rgba(20, 18, 16, 0.92)',
            color: '#e8e2d5',
            padding: '0.45rem 0.9rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.04em',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.55)',
            border: '1px solid rgba(232, 226, 213, 0.28)',
          }}
        >
          Developer Mode Active (Maintenance Bypassed)
        </div>
      )}
      <Preloader
        onDone={() => {
          setReady(true);
          window.__lenis?.start();
        }}
      />
      <a className="skip-link" href="#main">Skip to content</a>
      <Header ready={ready} />
      <main id="main" tabIndex={-1}>
        <Hero ready={ready} />
        <About />
        <Statement />
        <Services />
        <Projects />
        <Faq />
        <Team />
        <Testimonials />
        <Journal />
      </main>
      <Footer />
      <Noise fixed opacity={0.05} className="grain" />
      <CursorLabel />
    </>
  );
}

export default function App() {
  const [route, setRoute] = useState(() => {
    if (typeof window === 'undefined') return '/';
    return window.location.pathname + window.location.hash;
  });

  useEffect(() => {
    const onLocationChange = () => {
      setRoute(window.location.pathname + window.location.hash);
    };
    window.addEventListener('popstate', onLocationChange);
    window.addEventListener('hashchange', onLocationChange);
    return () => {
      window.removeEventListener('popstate', onLocationChange);
      window.removeEventListener('hashchange', onLocationChange);
    };
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAdminRoute = route.includes('/admin') || route.includes('#admin');

  return (
    <CmsProvider>
      {isAdminRoute ? (
        <AdminPanel onBackToSite={() => navigateTo('/')} />
      ) : (
        <MainSite />
      )}
    </CmsProvider>
  );
}
