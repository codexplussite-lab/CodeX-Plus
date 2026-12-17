import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Visual from '../components/Visual.jsx';
import SplitText from '../components/bits/SplitText.jsx';
import { services as defaultservices } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

const seeds = [0, 2, 3, 5, 1]; // palette indexes that stay visible on the dark section

export default function Services() {
  const { content } = useCms();
  const L = useLabels();
  const rawServices = content?.services || defaultservices;
  const services = Array.isArray(rawServices)
    ? rawServices
    : Array.isArray(rawServices?.items)
      ? rawServices.items
      : defaultservices;

  const [active, setActive] = useState(0);
  const safeActive = services.length > 0 ? Math.min(active, services.length - 1) : 0;
  const currentService = services[safeActive];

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
              const bodyText = s.body || s.desc || '';
              const tagsList = Array.isArray(s.tags)
                ? s.tags.filter(Boolean)
                : typeof s.tags === 'string'
                  ? s.tags.split(',').map(t => t.trim()).filter(Boolean)
                  : [];

              return (
                <li key={s.id || `${s.title}-${i}`} className={`service ${open ? 'is-open' : ''}`}>
                  <h3>
                    <button
                      className="service__head"
                      aria-expanded={open}
                      aria-controls={`service-${i}`}
                      onMouseEnter={() => window.matchMedia('(hover: hover)').matches && setActive(i)}
                      onFocus={() => setActive(i)}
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
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <p>{bodyText}</p>
                        <ul className="tags">
                          {tagsList.map(t => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                        {s.image && (
                          <div className="service__mobile-media">
                            <img
                              src={resolveMediaUrl(s.image)}
                              alt={s.title}
                              style={{ width: '100%', borderRadius: '1rem', aspectRatio: '16 / 10', objectFit: 'cover', marginBottom: '1.2rem' }}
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
                key={`${safeActive}-${currentService?.image || 'seed'}`}
                className="services__frame"
                initial={{ opacity: 0, scale: 1.06, filter: 'blur(6px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 0.98, filter: 'blur(4px)' }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              >
                {currentService?.image ? (
                  <img
                    src={resolveMediaUrl(currentService.image)}
                    alt={currentService.title || 'Service preview'}
                    className="visual"
                    style={{ objectFit: 'cover', width: '100%', height: '100%' }}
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
