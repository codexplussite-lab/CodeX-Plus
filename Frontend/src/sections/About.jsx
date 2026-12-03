import ScrollReveal from '../components/bits/ScrollReveal.jsx';
import CountUp from '../components/bits/CountUp.jsx';
import AnimatedContent from '../components/bits/AnimatedContent.jsx';
import Visual from '../components/Visual.jsx';
import { about as defaultabout } from '../data/content.js';
import { parseStatMetric, useCms } from '../context/CmsContext.jsx';

export default function About() {
  const { content } = useCms();
  const about = content?.about || defaultabout;
  const founder = about?.founder || defaultabout.founder;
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
          {founder?.avatar ? (
            <img src={founder.avatar} alt={founder.name} className="about__avatar" style={{ objectFit: 'cover' }} />
          ) : (
            <Visual seed={4} className="about__avatar" title="Portrait placeholder" />
          )}
          <div>
            <p className="about__name">{founder?.name || defaultabout.founder.name}</p>
            <p className="about__role">{founder?.role || defaultabout.founder.role}</p>
          </div>
        </div>

        <div className="about__cards">
          <AnimatedContent distance={60} duration={0.9} blur={8}>
            <article className="card card--paper">
              <h3>Our story</h3>
              <p>{about.story || defaultabout.story}</p>
            </article>
          </AnimatedContent>
          <AnimatedContent distance={60} duration={0.9} delay={0.12} blur={8}>
            <article className="card card--ink">
              <h3>Our goal</h3>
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
