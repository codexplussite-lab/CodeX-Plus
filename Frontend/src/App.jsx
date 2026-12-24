import { lazy, Suspense, useEffect, useState } from 'react';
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
import MaintenancePage from './components/MaintenancePage.jsx';
import NotFoundPage from './components/NotFoundPage.jsx';
import { CmsProvider, useCms } from './context/CmsContext.jsx';
import { resolveEntitySlug } from './config/api.js';

const AdminPanel = lazy(() => import('./admin/AdminPanel.jsx'));

gsap.registerPlugin(ScrollTrigger);

function MainSite({ seoRoute, onResetRoute }) {
  const [ready, setReady] = useState(() => Boolean(seoRoute?.type));
  const { content, cmsReady } = useCms();
  const isMaintenance = Boolean(content?.settings?.maintenanceMode);
  const isDevMode = typeof window !== 'undefined' && window.localStorage.getItem('codexplus_dev_mode') === 'true';

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setReady(true);
      window.__lenis?.start();
    }, 1500);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    if (!ready) {
      lenis.stop();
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
      ScrollTrigger.refresh();
    }
  }, [ready]);

  useEffect(() => {
    if (typeof document === 'undefined' || !cmsReady) return;
    const brandName = content?.brand?.siteName || content?.brand?.name || 'CODEXplus';
    const setTag = (sel, attr, val, text) => {
      let el = document.querySelector(sel);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, val);
        document.head.appendChild(el);
      }
      el.setAttribute('content', text);
    };
    const setCanonical = (url) => {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
      }
      link.href = url;
    };

    if (!seoRoute?.type) {
      setCanonical('https://codexplus.site/');
      return;
    }

    if (seoRoute.type === 'service') {
      const list = Array.isArray(content?.services) ? content.services : (content?.services?.items || []);
      const srv = list.find((s, i) => resolveEntitySlug(s, `service-${i + 1}`) === seoRoute.slug.toLowerCase());
      if (srv) {
        const title = `${srv.title} | ${brandName}`;
        const desc = srv.body || srv.desc || content?.settings?.metaDescription || '';
        const url = `https://codexplus.site/services/${seoRoute.slug.toLowerCase()}`;
        document.title = title;
        setCanonical(url);
        setTag('meta[property="og:url"]', 'property', 'og:url', url);
        setTag('meta[property="og:title"]', 'property', 'og:title', title);
        setTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
        if (desc) {
          setTag('meta[name="description"]', 'name', 'description', desc);
          setTag('meta[property="og:description"]', 'property', 'og:description', desc);
          setTag('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
        }
      }
    } else if (seoRoute.type === 'work') {
      const list = Array.isArray(content?.projects) ? content.projects : (content?.projects?.items || []);
      const proj = list.find((p, i) => resolveEntitySlug(p, `project-${i + 1}`) === seoRoute.slug.toLowerCase());
      if (proj) {
        const title = `${proj.title} – Case Study | ${brandName}`;
        const desc = proj.desc || `${proj.title} (${proj.category || 'Engineering'}) by ${brandName}.`;
        const url = `https://codexplus.site/work/${seoRoute.slug.toLowerCase()}`;
        document.title = title;
        setCanonical(url);
        setTag('meta[property="og:url"]', 'property', 'og:url', url);
        setTag('meta[property="og:title"]', 'property', 'og:title', title);
        setTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
        setTag('meta[name="description"]', 'name', 'description', desc);
        setTag('meta[property="og:description"]', 'property', 'og:description', desc);
      }
    } else if (seoRoute.type === 'journal') {
      const list = Array.isArray(content?.posts) ? content.posts : [];
      const post = list.find((p, i) => resolveEntitySlug(p, `article-${i + 1}`) === seoRoute.slug.toLowerCase());
      if (post) {
        const title = `${post.title} | ${brandName}`;
        const desc = post.excerpt || (post.body || '').slice(0, 160);
        const url = `https://codexplus.site/journal/${seoRoute.slug.toLowerCase()}`;
        document.title = title;
        setCanonical(url);
        setTag('meta[property="og:url"]', 'property', 'og:url', url);
        setTag('meta[property="og:title"]', 'property', 'og:title', title);
        setTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
        if (desc) {
          setTag('meta[name="description"]', 'name', 'description', desc);
          setTag('meta[property="og:description"]', 'property', 'og:description', desc);
        }
      }
    }
  }, [seoRoute?.type, seoRoute?.slug, cmsReady, content]);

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
      {!seoRoute?.type && (
        <Preloader
          onDone={() => {
            setReady(true);
            window.__lenis?.start();
          }}
        />
      )}
      <a className="skip-link" href="#main">Skip to content</a>
      <Header ready={ready} />
      <main id="main" tabIndex={-1}>
        <Hero ready={ready} />
        <About />
        <Statement />
        <Services activeSlug={seoRoute?.type === 'service' ? seoRoute.slug : ''} />
        <Projects
          activeSlug={seoRoute?.type === 'work' ? seoRoute.slug : ''}
          onClearRoute={onResetRoute}
        />
        <Faq />
        <Team />
        <Testimonials />
        <Journal
          activeSlug={seoRoute?.type === 'journal' ? seoRoute.slug : ''}
          onClearRoute={onResetRoute}
        />
      </main>
      <Footer />
      <Noise fixed fps={0} opacity={0.045} className="grain" />
      <CursorLabel />
    </>
  );
}

export default function App() {
  const [loc, setLoc] = useState(() => {
    if (typeof window === 'undefined') return { pathname: '/', hash: '' };
    return { pathname: window.location.pathname, hash: window.location.hash };
  });

  useEffect(() => {
    const onLocationChange = () => {
      setLoc({ pathname: window.location.pathname, hash: window.location.hash });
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
    setLoc({ pathname: window.location.pathname, hash: window.location.hash });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cleanPath = (loc.pathname || '/').replace(/\/+$/, '') || '/';
  const cleanHash = (loc.hash || '').toLowerCase();
  const isAdminRoute = cleanPath === '/admin' || (cleanPath === '/' && (cleanHash === '#admin' || cleanHash.startsWith('#admin/')));

  const serviceMatch = cleanPath.match(/^\/services\/([a-z0-9-]+)$/i);
  const workMatch = cleanPath.match(/^\/work\/([a-z0-9-]+)$/i);
  const journalMatch = cleanPath.match(/^\/journal\/([a-z0-9-]+)$/i);

  const seoRoute = serviceMatch
    ? { type: 'service', slug: serviceMatch[1] }
    : workMatch
      ? { type: 'work', slug: workMatch[1] }
      : journalMatch
        ? { type: 'journal', slug: journalMatch[1] }
        : null;

  const isMainRoute = cleanPath === '/' || Boolean(seoRoute);

  return (
    <CmsProvider>
      {isAdminRoute ? (
        <Suspense
          fallback={
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f3f4f6', color: '#111827' }}>
              Loading Admin Portal...
            </div>
          }
        >
          <AdminPanel onBackToSite={() => navigateTo('/')} />
        </Suspense>
      ) : isMainRoute ? (
        <MainSite
          seoRoute={seoRoute}
          onResetRoute={() => setLoc({ pathname: '/', hash: '' })}
        />
      ) : (
        <NotFoundPage onGoHome={() => navigateTo('/')} />
      )}
    </CmsProvider>
  );
}
