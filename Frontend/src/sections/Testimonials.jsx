import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import CircularText from '../components/bits/CircularText.jsx';
import { testimonials as defaulttestimonials } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Testimonials() {
  const { content } = useCms();
  const L = useLabels();
  const rawTestimonials = content?.testimonials || defaulttestimonials;
  const testimonials = (Array.isArray(rawTestimonials)
    ? rawTestimonials
    : Array.isArray(rawTestimonials?.items)
      ? rawTestimonials.items
      : []
  ).filter(item => item && item.quote);

  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [imgErrors, setImgErrors] = useState({});

  useEffect(() => {
    if (i >= testimonials.length && testimonials.length > 0) {
      setI(0);
    }
  }, [testimonials.length, i]);

  if (testimonials.length === 0) return null;

  const safeIdx = i % testimonials.length;
  const t = testimonials[safeIdx];

  const step = d => {
    setDir(d);
    setI(v => (v + d + testimonials.length) % testimonials.length);
  };

  const resolvedAvatar = resolveMediaUrl(t?.avatar);
  const hasValidAvatar = Boolean(resolvedAvatar && !imgErrors[`${safeIdx}-${resolvedAvatar}`]);
  const roleSubtitle = [t?.role, t?.company].filter(Boolean).join(t?.role && t?.company ? ' at ' : '');

  return (
    <section className="testimonials section" id="testimonials">
      <div className="wrap testimonials__layout">
        <div className="testimonials__badge">
          <CircularText
            text={L.testimonialsRing}
            size={150}
            fontSize={12}
            fontWeight={600}
            letterSpacing={2}
            spinDuration={26}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${safeIdx}-${t?.avatar || 'initials'}`}
                initial={{ opacity: 0, scale: 0.86 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.86 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="testimonials__avatar-wrap"
                style={{
                  width: '5rem',
                  height: '5rem',
                  borderRadius: '9999px',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #412D15 0%, #1F150C 60%, #000000 100%)',
                  border: '1.5px solid rgba(225, 220, 201, 0.35)',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
                }}
              >
                {hasValidAvatar ? (
                  <img
                    src={resolvedAvatar}
                    alt={t.name || 'Reviewer'}
                    loading="lazy"
                    decoding="async"
                    className="testimonials__avatar"
                    onError={() => setImgErrors(prev => ({ ...prev, [`${safeIdx}-${resolvedAvatar}`]: true }))}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      objectPosition: 'center 22%',
                      borderRadius: '9999px',
                    }}
                  />
                ) : (
                  <span
                    aria-label={t?.name || 'Reviewer initials'}
                    style={{
                      fontFamily: 'var(--display)',
                      fontWeight: 700,
                      fontSize: '1.35rem',
                      letterSpacing: '0.04em',
                      color: 'var(--ink)',
                      userSelect: 'none',
                    }}
                  >
                    {getInitials(t?.name)}
                  </span>
                )}
              </motion.div>
            </AnimatePresence>
          </CircularText>
        </div>
        <div className="testimonials__body" aria-live="polite">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.figure
              key={safeIdx}
              custom={dir}
              initial={{ opacity: 0, x: dir * 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -32 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => Math.abs(info.offset.x) > 80 && step(info.offset.x < 0 ? 1 : -1)}
            >
              <blockquote>{t?.quote}</blockquote>
              <figcaption>
                <strong>{t?.name}</strong>
                {roleSubtitle && <span>{roleSubtitle}</span>}
              </figcaption>
            </motion.figure>
          </AnimatePresence>
          {testimonials.length > 1 && (
            <div className="testimonials__nav">
              <button type="button" className="round" onClick={() => step(-1)} aria-label="Previous testimonial">←</button>
              <span>{safeIdx + 1} / {testimonials.length}</span>
              <button type="button" className="round" onClick={() => step(1)} aria-label="Next testimonial">→</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
