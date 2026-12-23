import React from 'react';
import { useCms } from '../context/CmsContext.jsx';

export default function NotFoundPage({ onGoHome }) {
  const { content } = useCms();
  const brandName = content?.brand?.name || 'CODEXplus';

  return (
    <main
      style={{
        minHeight: '100svh',
        background: 'radial-gradient(circle at 50% 25%, #1F150C 0%, #000000 72%)',
        color: '#E1DCC9',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          maxWidth: '34rem',
          width: '100%',
          background: 'rgba(31, 21, 12, 0.85)',
          border: '1px solid rgba(225, 220, 201, 0.22)',
          borderRadius: '1.5rem',
          padding: 'clamp(2rem, 5vw, 3.2rem)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
        }}
      >
        <p style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.9rem' }}>
          {brandName} • Error 404
        </p>
        <h1 style={{ fontFamily: 'var(--display)', fontSize: 'clamp(2.4rem, 6vw, 3.6rem)', lineHeight: 1.05, marginBottom: '0.85rem' }}>
          Page not found
        </h1>
        <p style={{ color: 'var(--ink-soft)', marginBottom: '1.8rem', lineHeight: 1.6 }}>
          The link you followed may be outdated or the page does not exist. Return to the main studio page to explore our work and services.
        </p>
        <a
          href="/"
          className="btn btn--accent"
          onClick={e => {
            if (onGoHome) {
              e.preventDefault();
              onGoHome();
            }
          }}
        >
          Back to {brandName} Home
        </a>
      </div>
    </main>
  );
}
