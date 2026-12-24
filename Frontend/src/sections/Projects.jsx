import { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ExternalLink, X } from 'lucide-react';
import Visual from '../components/Visual.jsx';
import AdaptiveMedia from '../components/AdaptiveMedia.jsx';
import { smoothScrollToHash } from '../components/Header.jsx';
import { projects as defaultprojects } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl, resolveEntitySlug } from '../config/api.js';

export default function Projects({ activeSlug = '', onClearRoute }) {
  const { content } = useCms();
  const L = useLabels();
  const rawProjects = content?.projects || defaultprojects;
  const projects = (Array.isArray(rawProjects)
    ? rawProjects
    : Array.isArray(rawProjects?.items)
      ? rawProjects.items
      : []
  ).filter(p => p && p.title);

  const section = useRef(null);
  const track = useRef(null);
  const bar = useRef(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [brokenImgs, setBrokenImgs] = useState({});
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 900);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!activeSlug || projects.length === 0) return;
    const idx = projects.findIndex(
      (p, i) => resolveEntitySlug(p, `project-${i + 1}`) === activeSlug.toLowerCase()
    );
    if (idx >= 0) {
      const p = projects[idx];
      setSelectedProject({ ...p, liveUrl: (p.url || p.link || '').trim(), seed: idx + 2 });
    }
  }, [activeSlug, projects.length]);

  const closeProjectModal = () => {
    setSelectedProject(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/work/')) {
      window.history.pushState({}, '', '/');
      onClearRoute?.();
    }
  };

  useEffect(() => {
    if (!selectedProject) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    const onKey = e => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [selectedProject]);

  useGSAP(
    () => {
      if (projects.length === 0 || !track.current || !section.current) return undefined;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const distance = () => Math.max(0, track.current.scrollWidth - window.innerWidth);
        gsap.to(track.current, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section.current,
            pin: true,
            scrub: 0.8,
            start: 'top top',
            end: () => `+=${distance()}`,
            invalidateOnRefresh: true,
            onUpdate: self => bar.current && (bar.current.style.transform = `scaleX(${self.progress})`),
          },
        });
        gsap.utils.toArray('.project__media').forEach(m => {
          if (!m.firstElementChild) return;
          gsap.fromTo(
            m.firstElementChild,
            { xPercent: -8 },
            {
              xPercent: 8,
              ease: 'none',
              scrollTrigger: {
                trigger: m,
                containerAnimation: gsap.getTweensOf(track.current)[0],
                start: 'left right',
                end: 'right left',
                scrub: true,
              },
            }
          );
        });
      });
      return () => mm.revert();
    },
    { scope: section, dependencies: [projects.length] }
  );

  if (projects.length === 0) return null;

  return (
    <section className="projects" id="work" ref={section}>
      {!isDesktop && (
        <header className="projects__intro-mobile wrap">
          <h2 className="section-title">{L.projectsTitle}</h2>
          <p>{L.projectsIntro}</p>
          <span className="projects__hint" aria-hidden="true">{L.projectsSwipeHint}</span>
        </header>
      )}
      <div className="projects__track" ref={track}>
        {isDesktop && (
          <header className="projects__intro">
            <h2 className="section-title">{L.projectsTitle}</h2>
            <p>{L.projectsIntro}</p>
          </header>
        )}
        {projects.map((p, i) => {
          const imgUrl = resolveMediaUrl(p.image);
          const showImg = Boolean(imgUrl && !brokenImgs[imgUrl]);
          const subtitle = p.type || p.role || p.category || '';
          const liveUrl = (p.url || p.link || '').trim();
          const projSlug = resolveEntitySlug(p, `project-${i + 1}`);

          return (
            <a
              className="project"
              href={`/work/${projSlug}`}
              key={p.id || `${p.title}-${i}`}
              data-cursor="View"
              aria-label={`${p.title}${subtitle ? `, ${subtitle}` : ''}${p.year ? `, ${p.year}` : ''}`}
              onClick={e => {
                e.preventDefault();
                if (typeof window !== 'undefined') {
                  window.history.pushState({}, '', `/work/${projSlug}`);
                }
                setSelectedProject({ ...p, liveUrl, seed: i + 2 });
              }}
            >
              <div className="project__media">
                <div className="project__img">
                  {showImg ? (
                    <AdaptiveMedia
                      src={imgUrl}
                      alt={p.title}
                      loading={i < 3 ? 'eager' : 'lazy'}
                      fetchPriority={i === 0 ? 'high' : undefined}
                      onError={() => setBrokenImgs(prev => ({ ...prev, [imgUrl]: true }))}
                      className="visual"
                    />
                  ) : (
                    <Visual seed={i + 2} />
                  )}
                </div>
                {p.year && <span className="project__year">{p.year}</span>}
              </div>
              <div className="project__meta">
                <h3>{p.title}</h3>
                {subtitle && <p>{subtitle}</p>}
              </div>
            </a>
          );
        })}
        <a
          className="project project--end"
          href="#contact-form"
          onClick={e => smoothScrollToHash(e, '#contact-form')}
        >
          <span>{L.projectsCtaSmall}</span>
          <strong>{L.projectsCtaBig}</strong>
        </a>
      </div>
      <div className="projects__progress" aria-hidden="true">
        <span ref={bar} />
      </div>

      {selectedProject &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            onClick={closeProjectModal}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 340,
              background: 'rgba(0, 0, 0, 0.84)',
              backdropFilter: 'blur(14px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 'clamp(1rem, 3vw, 2rem)',
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                background: '#140e09',
                border: '1px solid rgba(225, 220, 201, 0.24)',
                borderRadius: '1.5rem',
                maxWidth: '46rem',
                width: '100%',
                maxHeight: '90svh',
                overflowY: 'auto',
                color: '#E1DCC9',
                position: 'relative',
                boxShadow: '0 24px 70px rgba(0, 0, 0, 0.8)',
              }}
            >
              <button
                type="button"
                onClick={closeProjectModal}
                aria-label="Close project details"
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  zIndex: 5,
                  width: '2.5rem',
                  height: '2.5rem',
                  borderRadius: '50%',
                  background: 'rgba(20, 14, 9, 0.82)',
                  color: '#E1DCC9',
                  border: '1px solid rgba(225, 220, 201, 0.3)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>

              <div style={{ aspectRatio: '16 / 9', width: '100%', overflow: 'hidden', background: '#1F150C' }}>
                {resolveMediaUrl(selectedProject.image) && !brokenImgs[resolveMediaUrl(selectedProject.image)] ? (
                  <AdaptiveMedia
                    src={selectedProject.image}
                    alt={selectedProject.title}
                    onError={() => setBrokenImgs(prev => ({ ...prev, [resolveMediaUrl(selectedProject.image)]: true }))}
                  />
                ) : (
                  <Visual seed={selectedProject.seed || 2} />
                )}
              </div>

              <div style={{ padding: 'clamp(1.4rem, 3vw, 2.2rem)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem', fontSize: '0.8rem' }}>
                  {selectedProject.category && (
                    <span style={{ padding: '0.2rem 0.7rem', borderRadius: '999px', border: '1px solid var(--line)', background: 'rgba(225, 220, 201, 0.08)' }}>
                      {selectedProject.category}
                    </span>
                  )}
                  {selectedProject.year && (
                    <span style={{ padding: '0.2rem 0.7rem', borderRadius: '999px', border: '1px solid var(--line)' }}>
                      {selectedProject.year}
                    </span>
                  )}
                  {selectedProject.client && (
                    <span style={{ padding: '0.2rem 0.7rem', borderRadius: '999px', border: '1px solid var(--line)' }}>
                      Client: {selectedProject.client}
                    </span>
                  )}
                </div>

                <h3 id="project-modal-title" style={{ fontFamily: 'var(--display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 700, marginBottom: '0.4rem' }}>
                  {selectedProject.title}
                </h3>

                {(selectedProject.role || selectedProject.type) && (
                  <p style={{ color: 'var(--blue-soft)', fontWeight: 600, fontSize: '0.98rem', marginBottom: '0.9rem' }}>
                    {selectedProject.role || selectedProject.type}
                  </p>
                )}

                {selectedProject.desc && (
                  <p style={{ color: 'var(--ink-soft)', lineHeight: 1.68, marginBottom: '1.25rem' }}>
                    {selectedProject.desc}
                  </p>
                )}

                {Array.isArray(selectedProject.stack) && selectedProject.stack.length > 0 && (
                  <div style={{ marginBottom: '1.4rem' }}>
                    <p style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)', marginBottom: '0.5rem', fontWeight: 700 }}>
                      Architecture &amp; Tech Stack
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {selectedProject.stack.map((tech, tIdx) => (
                        <span
                          key={`${tech}-${tIdx}`}
                          style={{
                            padding: '0.24rem 0.72rem',
                            borderRadius: '999px',
                            border: '1px solid rgba(225, 220, 201, 0.25)',
                            background: 'rgba(225, 220, 201, 0.06)',
                            fontSize: '0.8rem',
                            color: 'var(--c-cream)',
                            fontWeight: 600,
                          }}
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.2rem' }}>
                  {selectedProject.liveUrl && /^https?:\/\//i.test(selectedProject.liveUrl) && (
                    <a
                      href={selectedProject.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--accent"
                    >
                      <span>Visit Live Project</span>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  <a
                    href="#contact-form"
                    className="btn btn--light"
                    onClick={e => {
                      closeProjectModal();
                      setTimeout(() => smoothScrollToHash(e, '#contact-form'), 60);
                    }}
                  >
                    <span>Build Something Similar</span>
                  </a>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
