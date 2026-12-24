import { MessageCircle } from 'lucide-react';
import { useCms } from '../context/CmsContext.jsx';

export default function FloatingWhatsApp() {
  const { content } = useCms();
  const brand = content?.brand || {};
  const rawPhone = brand.whatsapp || brand.phone || '+923253315524';
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length < 10) return null;

  const message = encodeURIComponent(
    `Hi CODEXplus team! I visited codexplus.site and would like to discuss a project.`
  );
  const href = `https://wa.me/${digits}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with CODEXplus on WhatsApp"
      style={{
        position: 'fixed',
        right: 'clamp(1rem, 2.5vw, 1.75rem)',
        bottom: 'clamp(1rem, 2.5vw, 1.75rem)',
        zIndex: 85,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.6rem',
        padding: '0.72rem 1.15rem',
        borderRadius: '999px',
        background: 'linear-gradient(135deg, #1b3a28 0%, #11261a 100%)',
        border: '1.5px solid rgba(74, 222, 128, 0.48)',
        color: '#ecfdf5',
        boxShadow: '0 14px 34px rgba(0, 0, 0, 0.6), 0 0 24px rgba(34, 197, 94, 0.22)',
        fontWeight: 700,
        fontSize: '0.88rem',
        letterSpacing: '0.01em',
        backdropFilter: 'blur(12px)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '0.55rem',
          height: '0.55rem',
          borderRadius: '50%',
          background: '#4ade80',
          boxShadow: '0 0 10px #4ade80',
          flexShrink: 0,
        }}
      />
      <MessageCircle size={17} strokeWidth={2.2} aria-hidden="true" />
      <span>WhatsApp Us</span>
    </a>
  );
}
