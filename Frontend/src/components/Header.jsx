import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Magnet from './bits/Magnet.jsx';
import { brand as defaultbrand, nav as defaultnav } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

export const smoothScrollToHash = (e, href) => {
  if (!href || !href.startsWith('#')) return;
  if (href === '#admin' || href === '#payment-policy' || href === '#privacy-policy') return;
  if (href === '#top') {
    e?.preventDefault();
    if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.2 });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const resolvedHref =
    href === '#contact' && document.querySelector('#contact-form')
      ? '#contact-form'
      : href;
  const target = document.querySelector(resolvedHref) || document.querySelector(href);
  if (!target) return;
  e?.preventDefault();
  if (window.__lenis) window.__lenis.scrollTo(target, { offset: -84, duration: 1.2 });
  else target.scrollIntoView({ behavior: 'smooth' });
};

export default function Header({ ready }) {
  const { content } = useCms();
  const L = useLabels();
  const brand = content?.brand || defaultbrand;
  const nav = Array.isArray(content?.nav) && content.nav.length > 0 ? content.nav : defaultnav;
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 32);
      setHidden(y > last && y > 260);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) window.__lenis?.stop();
    else if (ready) window.__lenis?.start();

    if (!open) return undefined;
    const onKey = e => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, ready]);

  const brandName = brand.name || brand.siteName || 'CODEXplus';
  const headerBadge = typeof brand.headerBadge === 'string' ? brand.headerBadge.trim() : '';

  return (
    <>
      <motion.header
        className={`header ${solid ? 'header--solid' : ''} ${open ? 'header--menu-open' : ''}`}
        initial={false}
        animate={ready ? { y: hidden && !open ? -96 : 0, opacity: 1 } : { y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', position: 'relative', zIndex: 70 }}>
          <a className="logo" href="#top" onClick={e => smoothScrollToHash(e, '#top')} aria-label={`${brandName} home`}>
            <img
              src={resolveMediaUrl(brand.logoUrl) || '/brand-logo.webp'}
              alt={brandName}
              decoding="sync"
              fetchPriority="high"
              style={{
                height: '38px',
                width: 'auto',
                maxWidth: '185px',
                objectFit: 'contain',
                objectPosition: 'left center',
                display: 'block',
              }}
            />
          </a>
          {headerBadge && (
            <span
              style={{
                padding: '0.22rem 0.7rem',
                borderRadius: '999px',
                border: '1px solid var(--line)',
                background: 'rgba(225, 220, 201, 0.06)',
                color: 'var(--ink-soft)',
                fontSize: '0.74rem',
                fontWeight: 600,
                letterSpacing: '0.02em',
                display: 'none',
              }}
              className="header__badge-pill"
            >
              {headerBadge}
            </span>
          )}
        </div>
        <nav className="header__nav" aria-label="Primary">
          {nav.map(item => (
            <a key={item.href + item.label} href={item.href} onClick={e => smoothScrollToHash(e, item.href)} className="header__link">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header__actions">
          <Magnet padding={60} magnetStrength={3}>
            <a className="btn btn--accent" href="#contact-form" onClick={e => smoothScrollToHash(e, '#contact-form')}>
              {L.headerCta}
            </a>
          </Magnet>
          <button
            className="burger"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(o => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <nav aria-label="Mobile">
              {[...nav, { label: L.headerCta || 'Start a project', href: '#contact-form' }].map((item, i) => (
                <motion.a
                  key={item.href + item.label}
                  href={item.href}
                  className="menu__link"
                  initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1, transition: { delay: 0.15 + i * 0.05 } }}
                  onClick={e => {
                    e.preventDefault();
                    setOpen(false);
                    setTimeout(() => smoothScrollToHash(null, item.href), 60);
                  }}
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>
            {brand.email && <p className="menu__meta">{brand.email}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
