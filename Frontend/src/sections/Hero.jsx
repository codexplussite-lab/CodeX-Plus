import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, MessageCircle, ShieldCheck, Clock, CheckCircle2 } from 'lucide-react';
import SplitText from '../components/bits/SplitText.jsx';
import VariableProximity from '../components/bits/VariableProximity.jsx';
import CircularText from '../components/bits/CircularText.jsx';
import Magnet from '../components/bits/Magnet.jsx';
import { smoothScrollToHash } from '../components/Header.jsx';
import { brand as defaultbrand, hero as defaulthero, searches as defaultsearches } from '../data/content.js';
import { normalizeHeroPills, useCms } from '../context/CmsContext.jsx';

export default function Hero({ ready }) {
  const { content } = useCms();
  const brand = content?.brand || defaultbrand;
  const hero = content?.hero || defaulthero;
  const searches = content?.searches || defaultsearches;
  const section = useRef(null);
  const orb = useRef(null);

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const moveX = gsap.quickTo(orb.current, 'x', { duration: 1.2, ease: 'power3' });
    const moveY = gsap.quickTo(orb.current, 'y', { duration: 1.2, ease: 'power3' });
    const onMove = e => {
      moveX((e.clientX / window.innerWidth - 0.5) * 40);
      moveY((e.clientY / window.innerHeight - 0.5) * 40);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const wordmarkLabel = (hero.wordmark && String(hero.wordmark).trim()) || brand.name || brand.wordmark || 'CODEXplus';
  const locationTagline =
    (hero.locationTagline && hero.locationTagline.trim()) ||
    [brand.name || defaultbrand.name, brand.city].filter(Boolean).join(' • ');

  const splitHeadline = [hero.titleLine1, hero.titleHighlight, hero.titleLine2]
    .filter(Boolean)
    .join(' ')
    .trim();
  const heroHeadline =
    (hero.headline && hero.headline.trim()) ||
    splitHeadline ||
    hero.title ||
    brand.tagline ||
    `${brand.name || 'CODEXplus'} — Software House & Digital Engineering`;

  const heroSubtitle = (hero.subtitle || hero.description || '').trim();
  const searchLabel = (hero.searchLabel && hero.searchLabel.trim()) || 'People also search for';
  const pills = normalizeHeroPills(hero.pills, searches);

  const rawAvailabilityText = (hero.availabilityText && hero.availabilityText.trim()) || 'Available for new projects • ';
  const availabilityCircularText = rawAvailabilityText.endsWith('•') || rawAvailabilityText.endsWith('• ')
    ? `${rawAvailabilityText.trim()} `
    : `${rawAvailabilityText} • `;
  const rawAvailHref = (hero.availabilityHref && hero.availabilityHref.trim()) || '#contact-form';
  const availabilityHref = rawAvailHref === '#contact' ? '#contact-form' : rawAvailHref;

  const cleanDigits = String(brand.whatsapp || brand.phone || '+923253315524').replace(/\D/g, '');
  const whatsappUrl = cleanDigits.length >= 10
    ? `https://wa.me/${cleanDigits}?text=${encodeURIComponent('Hi CODEXplus! I would like to get a free technical scoping call / quote for my project.')}`
    : '';
  const primaryCtaText = (hero.ctaPrimary && String(hero.ctaPrimary).trim()) || 'Get a Free Project Plan';

  return (
    <section className="hero" id="top" ref={section}>
      <div className="hero__grid">
        <div className="hero__copy">
          {locationTagline && <p className="hero__tag">{locationTagline}</p>}
          <div className="hero__headline">
            {ready ? (
              <SplitText
                key={heroHeadline}
                tag="h1"
                text={heroHeadline}
                splitType="words"
                effect="blur"
                delay={45}
                duration={0.75}
                textAlign="left"
                trigger="view"
                rootMargin="0px"
                className="hero__h2"
              />
            ) : (
              <h1 className="hero__h2">{heroHeadline}</h1>
            )}
          </div>
          {heroSubtitle && (
            <p className="hero__subtitle" style={{ marginTop: '1rem', color: 'var(--ink-soft)', maxWidth: '40rem', fontSize: '1.05rem', lineHeight: 1.58 }}>
              {heroSubtitle}
            </p>
          )}

          {/* Immediate High-Converting Primary & WhatsApp CTAs */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.85rem', marginTop: '1.65rem' }}>
            <a
              href="#contact-form"
              onClick={e => smoothScrollToHash(e, '#contact-form')}
              className="btn"
              style={{
                background: 'var(--c-cream)',
                color: '#110b06',
                fontWeight: 800,
                padding: '0.9rem 1.55rem',
                boxShadow: '0 10px 30px rgba(225, 220, 201, 0.24)',
              }}
            >
              <span>{primaryCtaText}</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--light"
                style={{
                  padding: '0.88rem 1.35rem',
                  borderColor: 'rgba(225, 220, 201, 0.35)',
                }}
              >
                <MessageCircle size={17} aria-hidden="true" />
                <span>WhatsApp Instant Reply</span>
              </a>
            )}
          </div>

          {/* Buyer Risk-Reversal & Trust Proof Strip */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem 1.35rem',
              marginTop: '1.15rem',
              fontSize: '0.84rem',
              color: 'var(--ink-soft)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.38rem' }}>
              <Clock size={14} style={{ color: 'var(--c-cream)' }} aria-hidden="true" />
              <span>&lt; 1 Hour Engineer Response</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.38rem' }}>
              <ShieldCheck size={14} style={{ color: 'var(--c-cream)' }} aria-hidden="true" />
              <span>100% NDA &amp; Full IP Ownership</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.38rem' }}>
              <CheckCircle2 size={14} style={{ color: 'var(--c-cream)' }} aria-hidden="true" />
              <span>Weekly Staging Milestones</span>
            </span>
          </div>

          {pills.length > 0 && (
            <div className="hero__search" style={{ marginTop: '1.5rem' }}>
              <span>{searchLabel}</span>
              <ul>
                {pills.map((pill, idx) => (
                  <li key={`${pill.label}-${idx}`}>
                    <a
                      href={pill.href || '#services'}
                      onClick={e => smoothScrollToHash(e, pill.href || '#services')}
                    >
                      {pill.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="hero__orb" ref={orb}>
          <span className="orb orb--a" aria-hidden="true" />
          <span className="orb orb--b" aria-hidden="true" />
          <Magnet padding={80} magnetStrength={4} wrapperClassName="hero__badge">
            <a
              href={availabilityHref}
              onClick={e => smoothScrollToHash(e, availabilityHref)}
              aria-label={rawAvailabilityText.replace(/•/g, '').trim() || 'Start a project'}
              data-cursor="Talk"
            >
              <CircularText
                text={availabilityCircularText}
                size={168}
                fontSize={13}
                fontWeight={600}
                letterSpacing={2}
                spinDuration={22}
                onHover="slowDown"
              >
                <span className="hero__arrow" aria-hidden="true">↘</span>
              </CircularText>
            </a>
          </Magnet>
        </div>
      </div>

      <div
        className="hero__wordmark"
        aria-hidden="true"
        style={{ '--wm-chars': Math.max(4, String(wordmarkLabel).length) }}
      >
        {ready ? (
          <VariableProximity
            label={wordmarkLabel}
            containerRef={section}
            radius={260}
            falloff="gaussian"
            fromFontVariationSettings="'wght' 280, 'wdth' 75"
            toFontVariationSettings="'wght' 800, 'wdth' 100"
            className="hero__wordmark-text"
          />
        ) : (
          <span className="hero__wordmark-text">{wordmarkLabel}</span>
        )}
      </div>
    </section>
  );
}
