import { useState, useEffect } from 'react';
import ScrollReveal from '../components/bits/ScrollReveal.jsx';
import CountUp from '../components/bits/CountUp.jsx';
import AnimatedContent from '../components/bits/AnimatedContent.jsx';
import { about as defaultabout } from '../data/content.js';
import { parseStatMetric, useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function About() {
  const { content } = useCms();
  const L = useLabels();
  const about = content?.about || defaultabout;
  const founder = about?.founder || defaultabout.founder;
  const founderName = (founder?.name ?? about?.founderName ?? '').trim();
  const founderRole = (founder?.role ?? about?.founderRole ?? '').trim();
  const rawAvatar = founder?.avatar ?? about?.founderImage ?? '';
  const resolvedAvatar = resolveMediaUrl(rawAvatar);

  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [resolvedAvatar]);

  const rawStats = Array.isArray(about?.stats) ? about.stats : [];
  const stats = rawStats
    .map((s, idx) => parseStatMetric(s, defaultabout.stats[idx] || { to: 0, value: '0', suffix: '', label: '' }))
    .filter(s => s && (s.label || s.to || s.value));

  const statementText = (about.statement || about.quote || '').trim();
  const storyText = (about.story || '').trim();
  const goalText = (about.goal || '').trim();
  const hasAnyContent = Boolean(statementText || founderName || storyText || goalText || stats.length > 0);

  if (!hasAnyContent) return null;

  return (
    <section className="about section" id="about">
      <div className="wrap">
        <h2 className="about__lead-label">{about.sectionBadge || about.leadLabel || 'Who we are'}</h2>
        {statementText && (
          <ScrollReveal containerClassName="about__reveal" textClassName="about__reveal-text" baseOpacity={0.18} blurStrength={5} stagger={0.035}>
            {statementText}
          </ScrollReveal>
        )}

        {founderName && (
          <div className="about__founder">
            <div
              className="about__avatar"
              style={{
                width: '4rem',
                height: '4rem',
                borderRadius: '9999px',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                background: 'linear-gradient(135deg, #412D15 0%, #1F150C 60%, #000000 100%)',
                border: '1.5px solid rgba(225, 220, 201, 0.3)',
              }}
            >
              {resolvedAvatar && !avatarError ? (
                <img
                  src={resolvedAvatar}
                  alt={founderName}
                  loading="lazy"
                  decoding="async"
                  onError={() => setAvatarError(true)}
                  className="w-full h-full object-cover rounded-full"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 22%', borderRadius: '9999px' }}
                />
              ) : (
                <span
                  aria-label={`${founderName} initials`}
                  style={{
                    fontFamily: 'var(--display)',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    letterSpacing: '0.04em',
                    color: '#E1DCC9',
                    userSelect: 'none',
                  }}
                >
                  {getInitials(founderName)}
                </span>
              )}
            </div>
            <div>
              <p className="about__name">{founderName}</p>
              {founderRole && <p className="about__role">{founderRole}</p>}
            </div>
          </div>
        )}

        {(storyText || goalText) && (
          <div className="about__cards">
            {storyText && (
              <AnimatedContent distance={50} duration={0.8} blur={6}>
                <article className="card card--paper">
                  <h3>{L.aboutStoryTitle}</h3>
                  <p>{storyText}</p>
                </article>
              </AnimatedContent>
            )}
            {goalText && (
              <AnimatedContent distance={50} duration={0.8} delay={0.1} blur={6}>
                <article className="card card--ink">
                  <h3>{L.aboutGoalTitle}</h3>
                  <p>{goalText}</p>
                </article>
              </AnimatedContent>
            )}
          </div>
        )}

        {stats.length > 0 && (
          <dl
            className="stats"
            style={
              stats.length !== 4
                ? { gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))` }
                : undefined
            }
          >
            {stats.map((s, idx) => (
              <div className="stats__item" key={`${s.label}-${idx}`}>
                <dt>{s.label}</dt>
                <dd>
                  <CountUp
                    from={Math.max(0, Number((s.to * 0.72).toFixed(s.decimals || 0)))}
                    to={s.to}
                    duration={1.35}
                    prefix={s.prefix || ''}
                    suffix={s.suffix || ''}
                    decimals={s.decimals}
                  />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
