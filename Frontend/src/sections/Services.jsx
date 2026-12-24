import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Visual from '../components/Visual.jsx';
import AdaptiveMedia from '../components/AdaptiveMedia.jsx';
import SplitText from '../components/bits/SplitText.jsx';
import { services as defaultservices } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl, resolveEntitySlug } from '../config/api.js';

const seeds = [0, 2, 3, 5, 1];

export default function Services({ activeSlug = '' }) {
  const { content } = useCms();
  const L = useLabels();
  const rawServices = content?.services || defaultservices;
  const services = (Array.isArray(rawServices)
    ? rawServices
    : Array.isArray(rawServices?.items)
      ? rawServices.items
      : []
  ).filter(s => s && s.title);

  const [active, setActive] = useState(0);
  const [brokenImages, setBrokenImages] = useState({});

  useEffect(() => {
    if (!activeSlug || services.length === 0) return;
    const matchIdx = services.findIndex(
      (s, idx) => resolveEntitySlug(s, `service-${idx + 1}`) === activeSlug.toLowerCase()
    );
    if (matchIdx >= 0) {
      setActive(matchIdx);
      setTimeout(() => {
        document.getElementById('services')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  }, [activeSlug, services.length]);

  const safeActive = services.length > 0 ? Math.min(active, services.length - 1) : 0;
  const currentService = services[safeActive];
  const currentImgUrl = resolveMediaUrl(currentService?.image);
  const hasCurrentImg = Boolean(currentImgUrl && !brokenImages[currentImgUrl]);

  useEffect(() => {
    if (active >= services.length && services.length > 0) {
      setActive(0);
    }
  }, [services.length, active]);

  // Warm browser image cache in idle background so switching services or scrolling into section is 0ms instant!
  useEffect(() => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') return undefined;
    const timer = setTimeout(() => {
      services.forEach((s) => {
        const u = resolveMediaUrl(s?.image);
        if (u) {
          const pre = new Image();
          pre.decoding = 'async';
          pre.src = u;
        }
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [services]);

  if (services.length === 0) return null;

  return (
    <section className="services section" id="services">
      <div className="wrap">
        <SplitText
          tag="h2"
          text={L.servicesTitle}
          splitType="chars"
          effect="rise"
          delay={30}
          textAlign="left"
          className="section-title"
          rootMargin="-60px"
        />
        <div className="services__layout">
          <ul className="services__list">
            {services.map((s, i) => {
              const open = safeActive === i;
              const bodyText = s.body || s.desc || s.description || '';
              const tagsList = Array.isArray(s.tags)
                ? s.tags.filter(Boolean)
                : typeof s.tags === 'string'
                  ? s.tags.split(',').map(t => t.trim()).filter(Boolean)
                  : [];
              const mobileImgUrl = resolveMediaUrl(s.image);
              const showMobileImg = Boolean(mobileImgUrl && !brokenImages[mobileImgUrl]);

              return (
                <li key={s.id || `${s.title}-${i}`} className={`service ${open ? 'is-open' : ''}`}>
                  <h3>
                    <button
                      type="button"
                      className="service__head"
                      aria-expanded={open}
                      aria-controls={`service-${i}`}
                      onClick={() => setActive(i)}
                    >
                      <span className="service__idx">{s.num || String(i + 1).padStart(2, '0')}</span>
                      <span className="service__title">{s.title}</span>
                      <span className="service__plus" aria-hidden="true" />
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        id={`service-${i}`}
                        className="service__panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p>{bodyText}</p>
                        {tagsList.length > 0 && (
                          <ul className="tags">
                            {tagsList.map(t => (
                              <li key={t}>{t}</li>
                            ))}
                          </ul>
                        )}
                        {showMobileImg && (
                          <div
                            className="service__mobile-media"
                            style={{ width: '100%', borderRadius: '1rem', aspectRatio: '16 / 10', overflow: 'hidden', marginBottom: '1.2rem' }}
                          >
                            <AdaptiveMedia
                              src={mobileImgUrl}
                              alt={s.title}
                              onError={() => setBrokenImages(prev => ({ ...prev, [mobileImgUrl]: true }))}
                            />
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>

          <div className="services__visual" aria-hidden="true">
            <AnimatePresence mode="sync">
              <motion.div
                key={`${safeActive}-${hasCurrentImg ? currentImgUrl : 'seed'}`}
                className="services__frame"
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                {hasCurrentImg ? (
                  <AdaptiveMedia
                    src={currentImgUrl}
                    alt={currentService?.title || 'Service preview'}
                    loading="eager"
                    fetchPriority="high"
                    onError={() => setBrokenImages(prev => ({ ...prev, [currentImgUrl]: true }))}
                    className="visual"
                  />
                ) : (
                  <Visual seed={seeds[safeActive % seeds.length]} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
