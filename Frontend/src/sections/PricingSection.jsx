import { Check } from 'lucide-react';
import SplitText from '../components/bits/SplitText.jsx';
import { smoothScrollToHash } from '../components/Header.jsx';
import { pricing as defaultPricing } from '../data/content.js';
import { useCms } from '../context/CmsContext.jsx';

export default function PricingSection() {
  const { content } = useCms();
  const pricing = content?.pricing || defaultPricing;
  const tiers = Array.isArray(pricing?.tiers)
    ? pricing.tiers.filter(t => t && (t.name || t.price))
    : [];

  if (tiers.length === 0) return null;

  return (
    <section className="section" id="pricing" style={{ background: 'var(--paper-2)', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
      <div className="wrap">
        {pricing.sectionBadge && (
          <p className="about__lead-label" style={{ marginBottom: '0.6rem' }}>
            {pricing.sectionBadge}
          </p>
        )}
        <SplitText
          tag="h2"
          text={pricing.title || 'Engagement Models & Retainers'}
          splitType="words"
          effect="rise"
          delay={50}
          textAlign="left"
          className="section-title"
          rootMargin="-60px"
        />
        {pricing.subtitle && (
          <p style={{ color: 'var(--ink-soft)', maxWidth: '42rem', marginTop: '-1.5rem', marginBottom: '2.5rem' }}>
            {pricing.subtitle}
          </p>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.5rem',
            alignItems: 'stretch',
          }}
        >
          {tiers.map((tier, idx) => {
            const features = Array.isArray(tier.features)
              ? tier.features.filter(Boolean)
              : typeof tier.features === 'string'
                ? tier.features.split('\n').map(s => s.trim()).filter(Boolean)
                : [];

            return (
              <article
                key={tier.id || `${tier.name}-${idx}`}
                className="card"
                style={{
                  background: tier.popular
                    ? 'linear-gradient(155deg, rgba(65, 45, 21, 0.7) 0%, rgba(20, 14, 9, 0.94) 100%)'
                    : 'var(--glass)',
                  border: tier.popular ? '1.5px solid var(--c-cream)' : '1px solid var(--line)',
                  boxShadow: tier.popular ? 'var(--glow)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '1.4rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.8rem' }}>
                    {tier.badge && (
                      <span
                        style={{
                          padding: '0.2rem 0.7rem',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          background: tier.popular ? 'var(--c-cream)' : 'rgba(225, 220, 201, 0.1)',
                          color: tier.popular ? 'var(--c-black)' : 'var(--c-cream)',
                        }}
                      >
                        {tier.badge}
                      </span>
                    )}
                    {tier.timeline && (
                      <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>{tier.timeline}</span>
                    )}
                  </div>

                  <h3 style={{ marginBottom: '0.5rem' }}>{tier.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginBottom: '0.85rem' }}>
                    <strong style={{ fontFamily: 'var(--display)', fontSize: 'clamp(2rem, 3.6vw, 2.75rem)', lineHeight: 1 }}>
                      {tier.price}
                    </strong>
                    {tier.period && <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{tier.period}</span>}
                  </div>

                  {tier.description && (
                    <p style={{ color: 'var(--ink-soft)', fontSize: '0.95rem', marginBottom: '1.2rem' }}>
                      {tier.description}
                    </p>
                  )}

                  {features.length > 0 && (
                    <ul style={{ display: 'grid', gap: '0.6rem', borderTop: '1px solid var(--line)', paddingTop: '1.1rem' }}>
                      {features.map((feat, fIdx) => (
                        <li key={fIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', fontSize: '0.92rem', color: 'var(--ink)' }}>
                          <Check size={16} style={{ marginTop: '0.2rem', flexShrink: 0, color: 'var(--c-cream)' }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <a
                  href="#contact-form"
                  onClick={e => smoothScrollToHash(e, '#contact-form')}
                  className={`btn ${tier.popular ? 'btn--accent' : 'btn--light'}`}
                  style={{ justifyContent: 'center', width: '100%' }}
                >
                  {tier.ctaText || 'Start a project'}
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
