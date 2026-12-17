import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import SplitText from '../components/bits/SplitText.jsx';
import VariableProximity from '../components/bits/VariableProximity.jsx';
import CircularText from '../components/bits/CircularText.jsx';
import Magnet from '../components/bits/Magnet.jsx';
import { brand as defaultbrand, hero as defaulthero, searches as defaultsearches } from '../data/content.js';
import { normalizeHeroPills, useCms } from '../context/CmsContext.jsx';

export default function Hero({ ready }) {
  const { content } = useCms();
  const brand = content?.brand || defaultbrand;
  const hero = content?.hero || defaulthero;
  const searches = content?.searches || defaultsearches;
  const section = useRef(null);
  const orb = useRef(null);

  // Soft cursor parallax on the orbs.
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
    `${brand.name || defaultbrand.name} • ${brand.city || defaultbrand.city}`;

  const splitHeadline = [hero.titleLine1, hero.titleHighlight, hero.titleLine2]
    .filter(Boolean)
    .join(' ')
    .trim();
  const heroHeadline =
    (hero.headline && hero.headline.trim()) ||
    splitHeadline ||
    hero.title ||
    defaulthero.headline;

  const heroSubtitle = (hero.subtitle || hero.description || '').trim();
  const searchLabel = (hero.searchLabel && hero.searchLabel.trim()) || 'People also search for';
  const pills = normalizeHeroPills(hero.pills, searches);

  const rawAvailabilityText = (hero.availabilityText && hero.availabilityText.trim()) || 'Available for new projects • ';
  const availabilityCircularText = rawAvailabilityText.endsWith('•') || rawAvailabilityText.endsWith('• ')
    ? `${rawAvailabilityText.trim()} `
    : `${rawAvailabilityText} • `;
  const availabilityHref = (hero.availabilityHref && hero.availabilityHref.trim()) || '#contact';

  return (
    <section className="hero" id="top" ref={section}>
      <div className="hero__grid">
        <div className="hero__copy">
          <p className="hero__tag">{locationTagline}</p>
          <div className="hero__headline">
            {ready && (
              <SplitText
                key={heroHeadline}
                tag="h2"
                text={heroHeadline}
                splitType="words"
                effect="blur"
                delay={70}
                duration={1}
                textAlign="left"
                trigger="view"
                rootMargin="0px"
                className="hero__h2"
              />
            )}
          </div>
          {heroSubtitle && (
            <p className="hero__subtitle" style={{ marginTop: '1rem', color: 'var(--ink-soft)', maxWidth: '38rem', fontSize: '1.05rem', lineHeight: 1.55 }}>
              {heroSubtitle}
            </p>
          )}
          <div className="hero__search">
            <span>{searchLabel}</span>
            <ul>
              {pills.map((pill, idx) => (
                <li key={`${pill.label}-${idx}`}>
                  <a href={pill.href || '#services'}>{pill.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="hero__orb" ref={orb} aria-hidden="true">
          <span className="orb orb--a" />
          <span className="orb orb--b" />
          <Magnet padding={80} magnetStrength={4} wrapperClassName="hero__badge">
            <a href={availabilityHref} tabIndex={-1} data-cursor="Talk">
              <CircularText
                text={availabilityCircularText}
                size={168}
                fontSize={13}
                fontWeight={600}
                letterSpacing={2}
                spinDuration={22}
                onHover="slowDown"
              >
                <span className="hero__arrow">↘</span>
              </CircularText>
            </a>
          </Magnet>
        </div>
      </div>

      <h1 className="hero__wordmark" style={{ '--wm-chars': Math.max(4, String(wordmarkLabel).length) }}>
        {ready && (
          <VariableProximity
            label={wordmarkLabel}
            containerRef={section}
            radius={260}
            falloff="gaussian"
            fromFontVariationSettings="'wght' 280, 'wdth' 75"
            toFontVariationSettings="'wght' 800, 'wdth' 100"
            className="hero__wordmark-text"
          />
        )}
      </h1>
    </section>
  );
}
