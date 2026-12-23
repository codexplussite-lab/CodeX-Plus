import ScrollVelocity from '../components/bits/ScrollVelocity.jsx';
import { marqueeLines as defaultmarqueeLines, primaryMarquee as defaultPrimaryMarquee } from '../data/content.js';
import { useCms } from '../context/CmsContext.jsx';

export default function Statement() {
  const { content } = useCms();
  const pm = content?.primaryMarquee;
  const legacyLines = Array.isArray(content?.marqueeLines) && content.marqueeLines.length > 0
    ? content.marqueeLines.map(s => String(s).trim()).filter(Boolean)
    : defaultmarqueeLines;

  let texts = legacyLines;
  if (pm && (Array.isArray(pm.row1) || Array.isArray(pm.row2))) {
    const row1Items = Array.isArray(pm.row1) ? pm.row1.map(s => String(s).trim()).filter(Boolean) : [];
    const row2Items = Array.isArray(pm.row2) ? pm.row2.map(s => String(s).trim()).filter(Boolean) : [];
    const line1 = row1Items.length > 0 ? row1Items.join('   —   ') : (legacyLines[0] || '');
    const line2 = row2Items.length > 0 ? row2Items.join('   —   ') : (legacyLines[1] || '');
    texts = [line1, line2].filter(Boolean);
  }

  if (!texts || texts.length === 0) return null;

  const speed = Number.isFinite(Number(pm?.speed)) && Number(pm?.speed) > 0
    ? Number(pm.speed)
    : defaultPrimaryMarquee.speed;

  return (
    <section className="statement" aria-label="Agency statement">
      <ScrollVelocity
        texts={texts}
        velocity={speed}
        separator="   —   "
        skewWithVelocity={5}
        outlineAlternate
        fontSize="clamp(3rem, 9vw, 8.5rem)"
        fontWeight={700}
        color="var(--ink)"
      />
    </section>
  );
}
