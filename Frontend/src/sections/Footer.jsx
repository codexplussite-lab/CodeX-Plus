import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Globe,
  MessageCircle,
  Send,
  ExternalLink,
  X
} from 'lucide-react';
import SplitText from '../components/bits/SplitText.jsx';
import Magnet from '../components/bits/Magnet.jsx';
import CircularText from '../components/bits/CircularText.jsx';
import { smoothScrollToHash } from '../components/Header.jsx';
import { brand as defaultBrand, nav as defaultNav } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext';
import { apiUrl } from '../config/api';

function renderSocialIcon(iconKey = '', label = '') {
  const key = `${iconKey} ${label}`.toLowerCase().trim();
  const props = { size: 15, strokeWidth: 1.9, 'aria-hidden': true };

  if (key.includes('facebook') || iconKey === 'fb') {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
      </svg>
    );
  }
  if (iconKey === 'x' || key.includes('twitter') || key.startsWith('x ') || key.endsWith(' x') || label?.trim().toLowerCase() === 'x') {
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
  if (iconKey === 'website' || iconKey === 'globe') return <Globe {...props} />;
  if (iconKey === 'link') return <ExternalLink {...props} />;
  return null;
}

export default function Footer() {
  const { content } = useCms();
  const L = useLabels();
  const brand = content?.brand || defaultBrand;
  const nav = Array.isArray(content?.nav) && content.nav.length > 0 ? content.nav : defaultNav;

  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [policyModal, setPolicyModal] = useState(null);

  useEffect(() => {
    if (!policyModal) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    const onKey = e => {
      if (e.key === 'Escape') setPolicyModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKey);
    };
  }, [policyModal]);

  const top = () => {
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.2, immediate: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewsletter = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.querySelector('#nl');
    const email = input?.value?.trim();
    if (!email) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(apiUrl('/api/newsletter'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success !== false) {
        setDone(true);
        form.reset();
      } else {
        setError(data?.message || 'Could not subscribe. Please check your email address.');
      }
    } catch {
      setError('Unable to reach server. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAdmin = e => {
    e.preventDefault();
    window.location.hash = '#admin';
    window.dispatchEvent(new Event('hashchange'));
  };

  const activeSocials = (Array.isArray(brand.socials) ? brand.socials : []).filter(
    s => s && s.visible !== false && (s.label || s.href)
  );

  const emailAddr = brand.email || brand.primaryEmail || defaultBrand.email;
  const phoneNum = brand.phone || defaultBrand.phone;
  const cleanDigits = String(brand.whatsapp || phoneNum || '').replace(/\D/g, '');
  const whatsappHref = cleanDigits.length >= 10 ? `https://wa.me/${cleanDigits}` : '';
  const addressText = (brand.address || '').trim();

  const paymentSections = Array.isArray(content?.paymentPolicy?.sections) ? content.paymentPolicy.sections.filter(s => s && s.title) : [];
  const privacySections = Array.isArray(content?.privacyPolicy?.sections) ? content.privacyPolicy.sections.filter(s => s && s.title) : [];

  const copyrightText =
    content?.settings?.copyright ||
    brand.copyright ||
    `© ${new Date().getFullYear()} ${brand.name || 'CODEXplus'}. All rights reserved.`;

  return (
    <footer className="footer" id="contact">
      <div className="wrap">
        <div className="footer__cta">
          <SplitText tag="h2" text={L.footerTitle} splitType="words" effect="rise" delay={45} duration={0.95} textAlign="left" className="footer__title" rootMargin="-40px" />
          <Magnet padding={120} magnetStrength={4} wrapperClassName="footer__badge">
            <a
              href="#contact-form"
              onClick={e => smoothScrollToHash(e, '#contact-form')}
              aria-label="Start a project inquiry"
              data-cursor="Hello"
            >
              <CircularText text={L.footerBadge} size={190} fontSize={15} fontWeight={600} letterSpacing={3} spinDuration={18}>
                <span className="hero__arrow" aria-hidden="true">↗</span>
              </CircularText>
            </a>
          </Magnet>
        </div>

        <div className="footer__cols">
          <div>
            <h3>{L.footerContactTitle}</h3>
            {phoneNum && (
              <a className="footer__big" href={`tel:${String(phoneNum).replace(/[^\d+]/g, '')}`}>{phoneNum}</a>
            )}
            {emailAddr && (
              <a className="footer__big" href={`mailto:${emailAddr}`}>{emailAddr}</a>
            )}
            {addressText && (
              <p style={{ marginTop: '0.65rem', fontSize: '0.92rem', color: 'var(--ink-soft)' }}>{addressText}</p>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="footer__social-btn"
                style={{ marginTop: '0.85rem' }}
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            )}
            <div style={{ marginTop: '0.85rem' }}>
              <a
                href="https://techbehemoths.com/company/codexplus"
                target="_blank"
                rel="noopener"
                data-techbehemoths-verification
                className="footer__social-btn"
                title="CODEXplus Verified on TechBehemoths"
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 7px',
                    borderRadius: '999px',
                    background: '#f8fafc',
                  }}
                >
                  <img
                    src="https://cdn.techbehemoths.com/public/static/validation/tb-verified-logo.svg"
                    alt="TechBehemoths Verification"
                    loading="lazy"
                    decoding="async"
                    style={{ height: '14px', width: 'auto' }}
                  />
                </span>
                <span>Verified Agency</span>
              </a>
            </div>
          </div>
          <nav aria-label="Footer">
            <h3>{L.footerExploreTitle}</h3>
            <ul>
              {nav.map(n => (
                <li key={n.href + n.label}>
                  <a href={n.href} onClick={e => smoothScrollToHash(e, n.href)}>{n.label}</a>
                </li>
              ))}
              {privacySections.length > 0 && (
                <li>
                  <a
                    href="#privacy-policy"
                    onClick={e => {
                      e.preventDefault();
                      setPolicyModal(content.privacyPolicy);
                    }}
                  >
                    Privacy Policy
                  </a>
                </li>
              )}
              {paymentSections.length > 0 && (
                <li>
                  <a
                    href="#payment-policy"
                    onClick={e => {
                      e.preventDefault();
                      setPolicyModal(content.paymentPolicy);
                    }}
                  >
                    Payment Policy
                  </a>
                </li>
              )}
            </ul>
          </nav>
          <div>
            <h3>{L.footerNewsletterTitle}</h3>
            <p>{L.footerNewsletterText}</p>
            {done ? (
              <p role="status" style={{ marginTop: '0.75rem', color: 'var(--c-cream)', fontWeight: 600 }}>
                {L.footerNewsletterThanks}
              </p>
            ) : (
              <form className="newsletter" onSubmit={handleNewsletter}>
                <label className="sr-only" htmlFor="nl">Email address</label>
                <input id="nl" type="email" required placeholder="you@company.com" autoComplete="email" disabled={submitting} />
                <button type="submit" className="round" aria-label="Subscribe" disabled={submitting}>→</button>
              </form>
            )}
            {error && <p role="alert" style={{ color: '#ff8566', fontSize: '0.84rem', marginTop: '0.45rem' }}>{error}</p>}
          </div>
        </div>

        <div className="footer__bottom">
          <p>{copyrightText}</p>
          {activeSocials.length > 0 && (
            <ul className="footer__social">
              {activeSocials.map((s, idx) => {
                const iconNode = renderSocialIcon(s.icon, s.label);
                return (
                  <li key={`${s.label}-${idx}`}>
                    <a
                      href={s.href || '#top'}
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
          )}
          <button type="button" className="link-arrow" onClick={top}>Back to top <span aria-hidden="true">↑</span></button>
        </div>
      </div>

      {policyModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="policy-modal-title"
            onClick={() => setPolicyModal(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 340,
              background: 'rgba(0, 0, 0, 0.82)',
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
                maxHeight: '88svh',
                overflowY: 'auto',
                padding: 'clamp(1.5rem, 3vw, 2.4rem)',
                color: '#E1DCC9',
                position: 'relative',
              }}
            >
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                aria-label="Close policy dialog"
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  width: '2.4rem',
                  height: '2.4rem',
                  borderRadius: '50%',
                  background: 'rgba(225, 220, 201, 0.08)',
                  color: '#E1DCC9',
                  border: '1px solid rgba(225, 220, 201, 0.24)',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
              {policyModal.badge && (
                <p style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                  {policyModal.badge}
                </p>
              )}
              <h2 id="policy-modal-title" style={{ fontFamily: 'var(--display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: '0.5rem' }}>
                {policyModal.title}
              </h2>
              {policyModal.subtitle && (
                <p style={{ color: 'var(--ink-soft)', marginBottom: '1.5rem' }}>{policyModal.subtitle}</p>
              )}
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                {(policyModal.sections || []).map((sec, idx) => (
                  <section key={idx} style={{ padding: '1.2rem', borderRadius: '1rem', border: '1px solid var(--line)', background: 'rgba(225, 220, 201, 0.03)' }}>
                    <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.4rem', color: '#E1DCC9' }}>
                      {sec.num ? `${sec.num}. ` : ''}{sec.title}
                    </h3>
                    <p style={{ color: 'var(--ink-soft)', fontSize: '0.95rem', lineHeight: 1.65 }}>{sec.content}</p>
                  </section>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </footer>
  );
}
