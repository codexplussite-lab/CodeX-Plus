import { useState } from 'react';
import {
  Globe,
  MessageCircle,
  Send,
  ExternalLink
} from 'lucide-react';
import SplitText from '../components/bits/SplitText.jsx';
import Magnet from '../components/bits/Magnet.jsx';
import CircularText from '../components/bits/CircularText.jsx';
import { brand as defaultBrand, nav as defaultNav } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext';

function renderSocialIcon(iconKey = '', label = '') {
  const key = (iconKey || label || '').toLowerCase().trim();
  const props = { size: 15, strokeWidth: 1.9, 'aria-hidden': true };

  if (key === 'x' || key === 'twitter' || key === 'bird') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (key.includes('linkedin')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452z" />
      </svg>
    );
  }
  if (key.includes('github')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.648.5.5 5.648.5 12c0 5.084 3.292 9.392 7.862 10.914.575.105.785-.25.785-.555 0-.273-.01-.995-.016-1.953-3.198.695-3.873-1.541-3.873-1.541-.523-1.329-1.277-1.682-1.277-1.682-1.044-.714.079-.699.079-.699 1.155.081 1.763 1.186 1.763 1.186 1.026 1.758 2.692 1.25 3.348.956.104-.743.402-1.25.731-1.538-2.553-.29-5.238-1.276-5.238-5.68 0-1.255.448-2.28 1.184-3.084-.119-.29-.513-1.46.112-3.044 0 0 .966-.309 3.165 1.18a11.02 11.02 0 0 1 2.882-.388c.977.005 1.961.132 2.882.388 2.197-1.489 3.161-1.18 3.161-1.18.627 1.584.233 2.754.114 3.044.738.804 1.182 1.829 1.182 3.084 0 4.415-2.69 5.386-5.252 5.671.413.356.781 1.057.781 2.13 0 1.538-.014 2.778-.014 3.156 0 .308.207.666.791.553C20.212 21.388 23.5 17.082 23.5 12 23.5 5.648 18.352.5 12 .5z" />
      </svg>
    );
  }
  if (key.includes('dribbble')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72m2.54-15.38c-3.72 4.35-8.94 5.66-16.88 5.85m19.5 1.9c-3.5-.93-6.63-.82-8.94 0-2.58.92-5.01 2.86-7.44 6.32" />
      </svg>
    );
  }
  if (key.includes('instagram')) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  if (key.includes('youtube')) {
    return (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    );
  }
  if (key.includes('whatsapp') || key.includes('discord')) return <MessageCircle {...props} />;
  if (key.includes('telegram')) return <Send {...props} />;
  if (key === 'website' || key === 'globe') return <Globe {...props} />;
  if (key === 'link') return <ExternalLink {...props} />;
  return null;
}

export default function Footer() {
  const { content } = useCms();
  const L = useLabels();
  const brand = content?.brand || defaultBrand;
  const nav = content?.nav || defaultNav;

  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const top = () => (window.__lenis ? window.__lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: 'smooth' }));

  const handleNewsletter = async e => {
    e.preventDefault();
    const input = e.currentTarget.querySelector('#nl');
    const email = input?.value;
    if (!email) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success !== false) {
        setDone(true);
      } else {
        setError(data?.message || 'Failed to subscribe.');
      }
    } catch {
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  const openAdmin = e => {
    e.preventDefault();
    window.location.hash = '#admin';
    window.dispatchEvent(new Event('hashchange'));
  };

  const activeSocials = (Array.isArray(brand.socials) ? brand.socials : defaultBrand.socials).filter(
    s => s && s.visible !== false && (s.label || s.href)
  );

  const emailAddr = brand.email || brand.primaryEmail || defaultBrand.email;
  const phoneNum = brand.phone || defaultBrand.phone;
  const copyrightText =
    content?.settings?.copyright ||
    brand.copyright ||
    `© ${new Date().getFullYear()} ${brand.name || 'CODEXplus'}. All rights reserved.`;

  return (
    <footer className="footer" id="contact">
      <div className="wrap">
        <div className="footer__cta">
          <SplitText tag="h2" text={L.footerTitle} splitType="chars" effect="rise" delay={35} duration={1.2} textAlign="left" className="footer__title" rootMargin="-80px" />
          <Magnet padding={120} magnetStrength={4} wrapperClassName="footer__badge">
            <a href={`mailto:${emailAddr}`} aria-label={`Email ${emailAddr}`} data-cursor="Hello">
              <CircularText text={L.footerBadge} size={190} fontSize={15} fontWeight={600} letterSpacing={3} spinDuration={18}>
                <span className="hero__arrow">↗</span>
              </CircularText>
            </a>
          </Magnet>
        </div>

        <div className="footer__cols">
          <div>
            <h3>{L.footerContactTitle}</h3>
            <a className="footer__big" href={`tel:${String(phoneNum).replace(/[^\d+]/g, '')}`}>{phoneNum}</a>
            <a className="footer__big" href={`mailto:${emailAddr}`}>{emailAddr}</a>
          </div>
          <nav aria-label="Footer">
            <h3>{L.footerExploreTitle}</h3>
            <ul>
              {nav.map(n => (
                <li key={n.href}><a href={n.href}>{n.label}</a></li>
              ))}
              <li>
                <a href="#admin" onClick={openAdmin} style={{ opacity: 0.6, fontSize: '0.85rem' }}>
                  Admin Portal ↗
                </a>
              </li>
            </ul>
          </nav>
          <div>
            <h3>{L.footerNewsletterTitle}</h3>
            <p>{L.footerNewsletterText}</p>
            {done ? (
              <p role="status">{L.footerNewsletterThanks}</p>
            ) : (
              <form className="newsletter" onSubmit={handleNewsletter}>
                <label className="sr-only" htmlFor="nl">Email address</label>
                <input id="nl" type="email" required placeholder="you@company.com" autoComplete="email" disabled={submitting} />
                <button className="round" aria-label="Subscribe" disabled={submitting}>→</button>
              </form>
            )}
            {error && <p style={{ color: 'var(--coral)', fontSize: '0.8rem', marginTop: '0.4rem' }}>{error}</p>}
          </div>
        </div>

        <div className="footer__bottom">
          <p>{copyrightText}</p>
          <ul className="footer__social">
            {activeSocials.map((s, idx) => {
              const iconNode = renderSocialIcon(s.icon, s.label);
              return (
                <li key={`${s.label}-${idx}`}>
                  <a
                    href={s.href || '#'}
                    target={s.href?.startsWith('http') ? '_blank' : undefined}
                    rel={s.href?.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="footer__social-btn"
                  >
                    {iconNode}
                    <span>{s.label}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <button className="link-arrow" onClick={top}>Back to top <span aria-hidden="true">↑</span></button>
        </div>
      </div>
    </footer>
  );
}
