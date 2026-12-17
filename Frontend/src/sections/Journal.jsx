import { useState } from 'react';
import Visual from '../components/Visual.jsx';
import ScrollVelocity from '../components/bits/ScrollVelocity.jsx';
import AnimatedContent from '../components/bits/AnimatedContent.jsx';
import SplitText from '../components/bits/SplitText.jsx';
import JournalArticleModal from '../components/JournalArticleModal.jsx';
import { partners as defaultpartners, posts as defaultposts } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

export default function Journal() {
  const { content } = useCms();
  const L = useLabels();
  const rawPartners = content?.partners || defaultpartners;
  const partners = Array.isArray(rawPartners) && rawPartners.length > 0
    ? rawPartners.map(p => (typeof p === 'string' ? p : p?.name || p?.label || '')).filter(Boolean)
    : defaultpartners;

  const rawPosts = content?.posts || defaultposts;
  const posts = Array.isArray(rawPosts) && rawPosts.length > 0 ? rawPosts : defaultposts;

  const [selectedIdx, setSelectedIdx] = useState(null);

  const openArticle = (e, index) => {
    if (e) e.preventDefault();
    setSelectedIdx(index);
  };

  return (
    <section className="journal section" id="journal">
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
            href="#journal"
            onClick={e => openArticle(e, 0)}
          >
            {L.journalCta} <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="journal__grid">
          {posts.map((p, i) => (
            <AnimatedContent
              key={p.id || `${p.title}-${i}`}
              distance={70}
              duration={0.9}
              delay={i * 0.1}
              blur={8}
              className={i === 0 ? 'journal__cell journal__cell--lead' : 'journal__cell'}
            >
              <article className="post" data-cursor="Read">
                <a
                  href={`#journal-${i + 1}`}
                  onClick={e => openArticle(e, i)}
                  aria-label={`Read article: ${p.title}`}
                >
                  <div className="post__media">
                    {p.image ? (
                      <img
                        src={resolveMediaUrl(p.image)}
                        alt={p.title}
                        className="visual"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <Visual seed={i + 12} />
                    )}
                  </div>
                  <div className="post__meta-row">
                    {p.category && <span className="post__category">{p.category}</span>}
                    <time>{p.date}</time>
                    {p.readTime && <span className="post__readtime">• {p.readTime}</span>}
                  </div>
                  <h3>{p.title}</h3>
                  <p>{p.excerpt}</p>
                  <span className="post__read-cta">
                    Read Article <span aria-hidden="true">→</span>
                  </span>
                </a>
              </article>
            </AnimatedContent>
          ))}
        </div>
      </div>

      {partners.length > 0 && (
        <div className="partners" aria-label="Clients">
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
        onClose={() => setSelectedIdx(null)}
        onSelectIndex={idx => setSelectedIdx(idx)}
      />
    </section>
  );
}
