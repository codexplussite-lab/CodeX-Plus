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
  const founderName = founder?.name || about?.founderName || defaultabout.founder.name;
  const founderRole = founder?.role || about?.founderRole || defaultabout.founder.role;
  const rawAvatar = founder?.avatar ?? about?.founderImage ?? defaultabout.founder.avatar;
  const resolvedAvatar = resolveMediaUrl(rawAvatar);

  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [resolvedAvatar]);

  const rawStats = Array.isArray(about?.stats) && about.stats.length > 0 ? about.stats : defaultabout.stats;
  const stats = rawStats.map((s, idx) =>
    parseStatMetric(s, defaultabout.stats[idx] || { to: 0, value: '0', suffix: '', label: '' })
  );

  return (
    <section className="about section" id="about">
      <div className="wrap">
        <h2 className="about__lead-label">{about.sectionBadge || 'Who we are'}</h2>
        <ScrollReveal containerClassName="about__reveal" textClassName="about__reveal-text" baseOpacity={0.12} blurStrength={6} stagger={0.04}>
          {about.statement || about.quote || defaultabout.statement}
        </ScrollReveal>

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
                alt={founderName || 'Founder Portrait'}
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover rounded-full"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '9999px' }}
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
            <p className="about__role">{founderRole}</p>
          </div>
        </div>

        <div className="about__cards">
          <AnimatedContent distance={60} duration={0.9} blur={8}>
            <article className="card card--paper">
              <h3>{L.aboutStoryTitle}</h3>
              <p>{about.story || defaultabout.story}</p>
            </article>
          </AnimatedContent>
          <AnimatedContent distance={60} duration={0.9} delay={0.12} blur={8}>
            <article className="card card--ink">
              <h3>{L.aboutGoalTitle}</h3>
              <p>{about.goal || defaultabout.goal}</p>
            </article>
          </AnimatedContent>
        </div>

        <dl
          className="stats"
          style={
            stats.length > 4
              ? { gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))` }
              : undefined
          }
        >
          {stats.map((s, idx) => (
            <div className="stats__item" key={`${s.label}-${idx}`}>
              <dt>{s.label}</dt>
              <dd>
                <CountUp
                  to={s.to}
                  duration={2.2}
                  prefix={s.prefix || ''}
                  suffix={s.suffix || ''}
                  decimals={s.decimals}
                />
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
