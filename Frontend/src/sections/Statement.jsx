import ScrollVelocity from '../components/bits/ScrollVelocity.jsx';
import { marqueeLines as defaultmarqueeLines, primaryMarquee as defaultPrimaryMarquee } from '../data/content.js';
import { useCms } from '../context/CmsContext.jsx';

// Scroll-velocity marquee: text speeds up and skews as you scroll faster.
export default function Statement() {
  const { content } = useCms();
  const pm = content?.primaryMarquee;
  const legacyLines = Array.isArray(content?.marqueeLines) && content.marqueeLines.length > 0
    ? content.marqueeLines
    : defaultmarqueeLines;

  let texts = legacyLines;
  if (pm && (Array.isArray(pm.row1) || Array.isArray(pm.row2))) {
    const row1Items = Array.isArray(pm.row1) ? pm.row1.map(s => String(s).trim()).filter(Boolean) : [];
    const row2Items = Array.isArray(pm.row2) ? pm.row2.map(s => String(s).trim()).filter(Boolean) : [];
    const line1 = row1Items.length > 0 ? row1Items.join('   —   ') : legacyLines[0] || defaultPrimaryMarquee.row1.join('   —   ');
    const line2 = row2Items.length > 0 ? row2Items.join('   —   ') : legacyLines[1] || defaultPrimaryMarquee.row2.join('   —   ');
    texts = [line1, line2].filter(Boolean);
  }

  const speed = Number.isFinite(Number(pm?.speed)) && Number(pm?.speed) > 0
    ? Number(pm.speed)
    : defaultPrimaryMarquee.speed;

  return (
    <section className="statement" aria-label="Agency statement">
      <ScrollVelocity
        texts={texts}
        velocity={speed}
        separator="   —   "
        skewWithVelocity={6}
        outlineAlternate
        fontSize="clamp(3rem, 9vw, 8.5rem)"
        fontWeight={700}
        color="var(--ink)"
      />
    </section>
  );
}
