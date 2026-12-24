import { useState, useEffect } from 'react';
import Visual from '../components/Visual.jsx';
import ScrollVelocity from '../components/bits/ScrollVelocity.jsx';
import AnimatedContent from '../components/bits/AnimatedContent.jsx';
import SplitText from '../components/bits/SplitText.jsx';
import JournalArticleModal from '../components/JournalArticleModal.jsx';
import { partners as defaultpartners, posts as defaultposts } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl, slugifySeo } from '../config/api.js';

export default function Journal({ activeSlug = '', onClearRoute }) {
  const { content } = useCms();
  const L = useLabels();
  const rawPartners = content?.partners || defaultpartners;
  const partners = Array.isArray(rawPartners)
    ? rawPartners.map(p => (typeof p === 'string' ? p : p?.name || p?.label || '')).filter(Boolean)
    : [];

  const rawPosts = content?.posts || defaultposts;
  const posts = (Array.isArray(rawPosts) ? rawPosts : []).filter(p => p && p.title);

  const [selectedIdx, setSelectedIdx] = useState(null);
  const [brokenImgs, setBrokenImgs] = useState({});

  useEffect(() => {
    if (!activeSlug || posts.length === 0) return;
    const idx = posts.findIndex(
      (p, i) => slugifySeo(p.slug || p.id || p.title, `article-${i + 1}`) === activeSlug.toLowerCase()
    );
    if (idx >= 0) {
      setSelectedIdx(idx);
    }
  }, [activeSlug, posts.length]);

  if (posts.length === 0 && partners.length === 0) return null;

  const openArticle = (e, index) => {
    if (e) e.preventDefault();
    const targetPost = posts[index];
    if (targetPost && typeof window !== 'undefined') {
      const slug = slugifySeo(targetPost.slug || targetPost.id || targetPost.title, `article-${index + 1}`);
      window.history.pushState({}, '', `/journal/${slug}`);
    }
    setSelectedIdx(index);
  };

  const closeArticle = () => {
    setSelectedIdx(null);
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/journal/')) {
      window.history.pushState({}, '', '/');
      onClearRoute?.();
    }
  };

  return (
    <section className="journal section" id="journal">
      {posts.length > 0 && (
        <div className="wrap">
          <div className="journal__head">
            <SplitText
              tag="h2"
              text={L.journalTitle}
              splitType="words"
              effect="rise"
              delay={60}
              textAlign="left"
              className="section-title"
              rootMargin="-60px"
            />
            <a
              className="link-arrow"
              href={`/journal/${slugifySeo(posts[0]?.slug || posts[0]?.id || posts[0]?.title, 'article-1')}`}
              onClick={e => openArticle(e, 0)}
            >
              {L.journalCta} <span aria-hidden="true">→</span>
            </a>
          </div>
          <div className="journal__grid">
            {posts.map((p, i) => {
              const imgUrl = resolveMediaUrl(p.image);
              const showImg = Boolean(imgUrl && !brokenImgs[imgUrl]);
              const articleSlug = slugifySeo(p.slug || p.id || p.title, `article-${i + 1}`);
              return (
                <AnimatedContent
                  key={p.id || `${p.title}-${i}`}
                  distance={60}
                  duration={0.85}
                  delay={i * 0.08}
                  blur={6}
                  className={i === 0 ? 'journal__cell journal__cell--lead' : 'journal__cell'}
                >
                  <article className="post" data-cursor="Read">
                    <a
                      href={`/journal/${articleSlug}`}
                      onClick={e => openArticle(e, i)}
                      aria-label={`Read article: ${p.title}`}
                    >
                      <div className="post__media">
                        {showImg ? (
                          <img
                            src={imgUrl}
                            alt={p.title}
                            loading="lazy"
                            decoding="async"
                            onError={() => setBrokenImgs(prev => ({ ...prev, [imgUrl]: true }))}
                            className="visual"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <Visual seed={i + 12} />
                        )}
                      </div>
                      <div className="post__meta-row">
                        {p.category && <span className="post__category">{p.category}</span>}
                        {p.date && <time>{p.date}</time>}
                        {p.readTime && <span className="post__readtime">• {p.readTime}</span>}
                      </div>
                      <h3>{p.title}</h3>
                      {p.excerpt && <p>{p.excerpt}</p>}
                      <span className="post__read-cta">
                        Read Article <span aria-hidden="true">→</span>
                      </span>
                    </a>
                  </article>
                </AnimatedContent>
              );
            })}
          </div>
        </div>
      )}

      {partners.length > 0 && (
        <div className="partners" role="region" aria-label="Clients and partners">
          <ScrollVelocity
            texts={[partners.join('   /   ')]}
            velocity={40}
            separator="   /   "
            fontSize="clamp(1.6rem, 3.2vw, 2.8rem)"
            fontWeight={600}
            color="var(--ink-soft)"
          />
        </div>
      )}

      <JournalArticleModal
        posts={posts}
        activeIndex={selectedIdx}
        onClose={closeArticle}
        onSelectIndex={idx => {
          const nextPost = posts[idx];
          if (nextPost && typeof window !== 'undefined') {
            const slug = slugifySeo(nextPost.slug || nextPost.id || nextPost.title, `article-${idx + 1}`);
            window.history.pushState({}, '', `/journal/${slug}`);
          }
          setSelectedIdx(idx);
        }}
      />
    </section>
  );
}
