import React from 'react';

export default function MaintenancePage({ brand }) {
  const siteName = brand?.name || 'CODEXplus';
  const email = brand?.email || brand?.primaryEmail || 'info@codexplus.site';

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at 50% 25%, #1F150C 0%, #000000 70%)',
        color: '#E1DCC9',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
        fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          background: 'rgba(31, 21, 12, 0.85)',
          border: '1px solid rgba(225, 220, 201, 0.16)',
          borderRadius: '1.25rem',
          padding: '3rem 2rem',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            fontSize: '0.75rem',
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#E1DCC9',
            background: 'rgba(225, 220, 201, 0.08)',
            border: '1px solid rgba(225, 220, 201, 0.22)',
            borderRadius: '9999px',
            padding: '0.4rem 1rem',
            marginBottom: '1.5rem',
          }}
        >
          {siteName} &bull; Maintenance
        </div>

        <h1
          style={{
            fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
            fontWeight: 700,
            lineHeight: 1.15,
            margin: '0 0 1rem',
            color: '#E1DCC9',
          }}
        >
          We&apos;ll be back shortly
        </h1>

        <p
          style={{
            fontSize: '1rem',
            lineHeight: 1.6,
            color: 'rgba(225, 220, 201, 0.72)',
            margin: '0 0 2rem',
          }}
        >
          Our systems are currently undergoing scheduled maintenance and upgrades.
          Thank you for your patience while we improve your experience.
        </p>

        <div
          style={{
            fontSize: '0.875rem',
            color: 'rgba(225, 220, 201, 0.6)',
          }}
        >
          Need urgent assistance?{' '}
          <a
            href={`mailto:${email}`}
            style={{
              color: '#E1DCC9',
              textDecoration: 'underline',
              fontWeight: 600,
            }}
          >
            {email}
          </a>
        </div>
      </div>
    </div>
  );
}
