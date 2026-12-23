import { useRef, useState, useEffect } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import Visual from '../components/Visual.jsx';
import SplitText from '../components/bits/SplitText.jsx';
import { team as defaultteam } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

export default function Team() {
  const { content } = useCms();
  const L = useLabels();
  const brandName = content?.brand?.name || 'CODEXplus';
  const rawTeam = content?.team || defaultteam;
  const team = (Array.isArray(rawTeam)
    ? rawTeam
    : Array.isArray(rawTeam?.members)
      ? rawTeam.members
      : []
  ).filter(m => m && m.name);

  const wrap = useRef(null);
  const portrait = useRef(null);
  const [hover, setHover] = useState(0);
  const [selected, setSelected] = useState(null);
  const [brokenImgs, setBrokenImgs] = useState({});

  useEffect(() => {
    if (!selected) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    const onKey = e => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [selected]);

  useGSAP(
    () => {
      if (team.length === 0 || !wrap.current || !portrait.current) return undefined;
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
      const x = gsap.quickTo(portrait.current, 'x', { duration: 0.5, ease: 'power3' });
      const y = gsap.quickTo(portrait.current, 'y', { duration: 0.5, ease: 'power3' });
      const move = e => {
        const r = wrap.current.getBoundingClientRect();
        x(e.clientX - r.left);
        y(e.clientY - r.top);
      };
      const el = wrap.current;
      el.addEventListener('mousemove', move);
      return () => el.removeEventListener('mousemove', move);
    },
    { scope: wrap, dependencies: [team.length] }
  );

  if (team.length === 0) return null;

  const show = i => {
    setHover(i);
    if (portrait.current) {
      gsap.to(portrait.current, { opacity: 1, scale: 1, rotate: i % 2 ? 4 : -4, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
    }
  };
  const hide = () => {
    if (portrait.current) {
      gsap.to(portrait.current, { opacity: 0, scale: 0.8, duration: 0.3, overwrite: 'auto' });
    }
  };

  const hoverUrl = resolveMediaUrl(team[hover]?.image);
  const showHoverImg = Boolean(hoverUrl && !brokenImgs[hoverUrl]);

  return (
    <section className="team section" id="team">
      <div className="wrap" ref={wrap}>
        <SplitText tag="h2" text={L.teamTitle} splitType="words" effect="rise" delay={60} textAlign="left" className="section-title" rootMargin="-60px" />
        <ul className="roster" onMouseLeave={hide}>
          {team.map((m, i) => {
            const thumbUrl = resolveMediaUrl(m.image);
            const showThumb = Boolean(thumbUrl && !brokenImgs[thumbUrl]);
            return (
              <li key={m.id || `${m.name}-${i}`} onMouseEnter={() => show(i)} onFocus={() => show(i)} onBlur={hide}>
                {showThumb ? (
                  <img
                    src={thumbUrl}
                    alt={m.name}
                    loading="lazy"
                    decoding="async"
                    onError={() => setBrokenImgs(prev => ({ ...prev, [thumbUrl]: true }))}
                    className="roster__thumb"
                    style={{ objectFit: 'cover' }}
                  />
                ) : (
                  <Visual seed={i + 7} className="roster__thumb" />
                )}
                <button
                  type="button"
                  className="roster__name"
                  onClick={() => setSelected(m)}
                  style={{ textAlign: 'left', background: 'none', border: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }}
                >
                  {m.name}
                </button>
                <span className="roster__role">{m.role}</span>
              </li>
            );
          })}
        </ul>
        <div className="roster__portrait" ref={portrait} aria-hidden="true">
          {showHoverImg ? (
            <img
              src={hoverUrl}
              alt={team[hover]?.name || ''}
              loading="lazy"
              decoding="async"
              onError={() => setBrokenImgs(prev => ({ ...prev, [hoverUrl]: true }))}
              className="visual"
              style={{ objectFit: 'cover', width: '100%', height: '100%' }}
            />
          ) : (
            <Visual seed={hover + 7} />
          )}
        </div>
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-modal-title"
          onClick={() => setSelected(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0, 0, 0, 0.82)',
            backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#1F150C', border: '1px solid rgba(225, 220, 201, 0.18)', borderRadius: '1.5rem',
              maxWidth: '30rem', width: '100%', padding: '2rem', color: '#E1DCC9', position: 'relative',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75)'
            }}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close member details"
              style={{
                position: 'absolute', top: '1rem', right: '1rem', width: '2.2rem', height: '2.2rem',
                borderRadius: '50%', background: 'rgba(225, 220, 201, 0.08)', color: '#E1DCC9',
                border: '1px solid rgba(225, 220, 201, 0.18)', fontSize: '1.2rem', cursor: 'pointer'
              }}
            >
              ×
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem', marginBottom: '1.2rem' }}>
              {resolveMediaUrl(selected.image) && !brokenImgs[resolveMediaUrl(selected.image)] ? (
                <img
                  src={resolveMediaUrl(selected.image)}
                  alt={selected.name}
                  onError={() => setBrokenImgs(prev => ({ ...prev, [resolveMediaUrl(selected.image)]: true }))}
                  style={{ width: '4.5rem', height: '4.5rem', borderRadius: '1rem', objectFit: 'cover' }}
                />
              ) : (
                <div style={{ width: '4.5rem', height: '4.5rem', borderRadius: '1rem', overflow: 'hidden' }}>
                  <Visual seed={7} />
                </div>
              )}
              <div>
                <h3 id="team-modal-title" style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: '#E1DCC9' }}>{selected.name}</h3>
                <p style={{ margin: '0.25rem 0 0', color: '#E1DCC9', fontSize: '0.95rem', fontWeight: 600 }}>{selected.role}</p>
                {selected.location && (
                  <p style={{ margin: '0.15rem 0 0', color: 'rgba(225, 220, 201, 0.68)', fontSize: '0.82rem' }}>{selected.location}</p>
                )}
              </div>
            </div>
            <p style={{ margin: 0, color: 'rgba(225, 220, 201, 0.8)', lineHeight: 1.65, fontSize: '0.95rem' }}>
              {selected.bio || selected.description || selected.specialty || `${selected.name} leads ${selected.role} at ${brandName}.`}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
