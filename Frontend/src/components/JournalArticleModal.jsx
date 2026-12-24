import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X, ArrowLeft, ArrowRight, Clock, Calendar, Tag } from 'lucide-react';
import Visual from './Visual.jsx';
import AdaptiveMedia from './AdaptiveMedia.jsx';
import { resolveMediaUrl } from '../config/api.js';

function renderInlineFormatting(text) {
  if (!text) return null;
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx} style={{ color: '#FFFFFF', fontWeight: 700 }}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function sanitizeRichHtml(rawHtml = '') {
  if (typeof DOMParser === 'undefined') return '';
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  const allowedTags = new Set([
    'p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote',
    'strong', 'b', 'em', 'i', 'code', 'pre', 'br', 'hr', 'a', 'img', 'figure', 'figcaption', 'span', 'div'
  ]);
  const isSafeUrl = url => /^(\/|https?:\/\/|mailto:|tel:|data:image\/)/i.test(String(url || '').trim());

  const cleanNode = node => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 1) {
        const tag = child.tagName.toLowerCase();
        if (!allowedTags.has(tag)) {
          child.remove();
          continue;
        }
        for (const attr of Array.from(child.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
            child.removeAttribute(attr.name);
          } else if ((name === 'href' || name === 'src') && !isSafeUrl(attr.value)) {
            child.removeAttribute(attr.name);
          } else if (!['href', 'src', 'alt', 'title', 'class'].includes(name)) {
            child.removeAttribute(attr.name);
          }
        }
        if (tag === 'a') {
          child.setAttribute('rel', 'noopener noreferrer');
          if (/^https?:\/\//i.test(child.getAttribute('href') || '')) {
            child.setAttribute('target', '_blank');
          }
        }
        cleanNode(child);
      } else if (child.nodeType === 8) {
        child.remove();
      }
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

function renderArticleBody(bodyText, excerptText) {
  const source = (bodyText && String(bodyText).trim()) || '';
  if (!source) {
    return (
      <div className="journal-modal__prose">
        {excerptText && <p className="journal-modal__lead">{excerptText}</p>}
      </div>
    );
  }

  // Support sanitized HTML if user entered HTML tags from rich text
  if (/<(p|h1|h2|h3|ul|ol|li|blockquote|img|div)\b/i.test(source)) {
    return (
      <div
        className="journal-modal__prose"
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(source) }}
      />
    );
  }

  const blocks = source.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);

  return (
    <div className="journal-modal__prose">
      {blocks.map((block, bIdx) => {
        if (block.startsWith('### ')) {
          return <h3 key={bIdx}>{renderInlineFormatting(block.slice(4))}</h3>;
        }
        if (block.startsWith('## ')) {
          return <h2 key={bIdx}>{renderInlineFormatting(block.slice(3))}</h2>;
        }
        if (block.startsWith('# ')) {
          return <h2 key={bIdx}>{renderInlineFormatting(block.slice(2))}</h2>;
        }
        if (block.startsWith('> ')) {
          return <blockquote key={bIdx}>{renderInlineFormatting(block.slice(2))}</blockquote>;
        }
        const imgMatch = block.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
        if (imgMatch && /^(\/|https?:\/\/|data:image\/)/i.test(imgMatch[2].trim())) {
          return (
            <figure key={bIdx} className="journal-modal__inline-figure">
              <img src={resolveMediaUrl(imgMatch[2])} alt={imgMatch[1] || 'Article illustration'} loading="lazy" decoding="async" />
              {imgMatch[1] && <figcaption>{imgMatch[1]}</figcaption>}
            </figure>
          );
        }

        const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
        const isBulletList = lines.length > 0 && lines.every(l => l.startsWith('- ') || l.startsWith('* '));
        if (isBulletList) {
          return (
            <ul key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInlineFormatting(line.slice(2))}</li>
              ))}
            </ul>
          );
        }

        return <p key={bIdx}>{renderInlineFormatting(block)}</p>;
      })}
    </div>
  );
}

export default function JournalArticleModal({ posts = [], activeIndex, onClose, onSelectIndex }) {
  const scrollRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const isOpen = activeIndex !== null && activeIndex !== undefined && posts[activeIndex];
  const post = isOpen ? posts[activeIndex] : null;

  // Lock background scroll & Lenis while modal is open
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();

    const onKeyDown = e => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && posts.length > 1) {
        onSelectIndex((activeIndex + 1) % posts.length);
      } else if (e.key === 'ArrowLeft' && posts.length > 1) {
        onSelectIndex((activeIndex - 1 + posts.length) % posts.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, activeIndex, posts.length, onClose, onSelectIndex]);

  // Reset scroll & progress when switching articles
  useEffect(() => {
    if (scrollRef.current) {
      if (typeof scrollRef.current.scrollTo === 'function') {
        scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        scrollRef.current.scrollTop = 0;
      }
    }
    setProgress(0);
  }, [activeIndex]);

  const handleScroll = e => {
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setProgress(1);
      return;
    }
    setProgress(Math.min(1, Math.max(0, el.scrollTop / maxScroll)));
  };

  if (typeof document === 'undefined') return null;

  const galleryImages = Array.isArray(post?.gallery)
    ? post.gallery.map(u => String(u).trim()).filter(Boolean)
    : [];

  const prevIndex = posts.length > 1 && activeIndex !== null
    ? (activeIndex - 1 + posts.length) % posts.length
    : null;
  const nextIndex = posts.length > 1 && activeIndex !== null
    ? (activeIndex + 1) % posts.length
    : null;

  return createPortal(
    <AnimatePresence>
      {isOpen && post && (
        <motion.div
          className="journal-modal__backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="journal-modal-title"
          initial={{ opacity: 0, backdropFilter: 'blur(0px)' }}
          animate={{ opacity: 1, backdropFilter: 'blur(18px)' }}
          exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          onClick={e => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="journal-modal__dialog"
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 18 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.85 }}
            onClick={e => e.stopPropagation()}
          >
            {/* Top Reading Progress Bar */}
            <div className="journal-modal__progress-track" aria-hidden="true">
              <motion.div
                className="journal-modal__progress-bar"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>

            {/* Sticky Top Bar */}
            <div className="journal-modal__topbar">
              <div className="journal-modal__meta-pills">
                {post.category && (
                  <span className="journal-modal__badge">
                    <Tag size={12} />
                    <span>{post.category}</span>
                  </span>
                )}
                {post.date && (
                  <span className="journal-modal__meta-item">
                    <Calendar size={13} />
                    <time>{post.date}</time>
                  </span>
                )}
                {post.readTime && (
                  <span className="journal-modal__meta-item">
                    <Clock size={13} />
                    <span>{post.readTime}</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                className="journal-modal__close"
                onClick={onClose}
                aria-label="Close article reader"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Article Container */}
            <div
              ref={scrollRef}
              className="journal-modal__scroll"
              onScroll={handleScroll}
              data-lenis-prevent
            >
              <AnimatePresence mode="wait">
                <motion.article
                  key={`${post.title}-${activeIndex}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="journal-modal__article"
                >
                  {/* Hero Cover Image */}
                  <motion.div
                    className="journal-modal__cover"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {post.image ? (
                      <AdaptiveMedia src={post.image} alt={post.title} />
                    ) : (
                      <Visual seed={(activeIndex || 0) + 12} />
                    )}
                  </motion.div>

                  {/* Staggered Header */}
                  <motion.header
                    className="journal-modal__header"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.12, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <h2 id="journal-modal-title" className="journal-modal__title">
                      {post.title}
                    </h2>
                    {post.excerpt && post.body && (
                      <p className="journal-modal__subtitle">{post.excerpt}</p>
                    )}
                  </motion.header>

                  {/* Staggered Body */}
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {renderArticleBody(post.body || post.content, post.excerpt)}
                  </motion.div>

                  {/* Optional Inline Gallery */}
                  {galleryImages.length > 0 && (
                    <motion.div
                      className="journal-modal__gallery"
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.24, duration: 0.45 }}
                    >
                      {galleryImages.map((imgUrl, gIdx) => (
                        <div key={gIdx} className="journal-modal__gallery-item">
                          <AdaptiveMedia src={imgUrl} alt={`${post.title} visual ${gIdx + 1}`} />
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {/* Next / Previous Article Navigation */}
                  {posts.length > 1 && (
                    <nav className="journal-modal__footer-nav" aria-label="Article navigation">
                      <button
                        type="button"
                        className="journal-modal__nav-card"
                        onClick={() => onSelectIndex(prevIndex)}
                      >
                        <span className="journal-modal__nav-dir">
                          <ArrowLeft size={14} /> Previous Article
                        </span>
                        <strong>{posts[prevIndex]?.title}</strong>
                      </button>

                      <button
                        type="button"
                        className="journal-modal__nav-card journal-modal__nav-card--next"
                        onClick={() => onSelectIndex(nextIndex)}
                      >
                        <span className="journal-modal__nav-dir">
                          Next Article <ArrowRight size={14} />
                        </span>
                        <strong>{posts[nextIndex]?.title}</strong>
                      </button>
                    </nav>
                  )}
                </motion.article>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
