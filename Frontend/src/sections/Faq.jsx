import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import SplitText from '../components/bits/SplitText.jsx';
import { faqs as defaultFaqs } from '../data/content.js';
import { useCms, useLabels } from '../context/CmsContext';
import { apiUrl } from '../config/api';

export default function Faq() {
  const { content } = useCms();
  const L = useLabels();
  const brand = content?.brand || {};
  const rawFaqs = content?.faqs || defaultFaqs;
  const faqs = (Array.isArray(rawFaqs)
    ? rawFaqs
    : Array.isArray(rawFaqs?.items)
      ? rawFaqs.items
      : []
  ).filter(f => f && f.q);

  const [open, setOpen] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const submit = async e => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const details = String(formData.get('details') || '').trim();
    const honeypot = String(formData.get('website') || '').trim();

    if (name.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      setSubmitting(false);
      return;
    }
    if (details.length < 5) {
      setError('Please tell us a bit more about what you are building (at least 5 characters).');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          message: details,
          service: L.faqFormService || 'Project Consultation',
          company: 'Website Inquiry',
          honeypot,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success !== false) {
        setSent(true);
        form.reset();
      } else {
        const fieldErrors = data?.errors && typeof data.errors === 'object'
          ? Object.values(data.errors).flat().filter(Boolean).join(' ')
          : '';
        setError(fieldErrors || data?.message || 'Failed to submit details. Please try again.');
      }
    } catch {
      setError(`Unable to reach the server right now. Please email us directly at ${brand.email || 'info@codexplus.site'}.`);
    } finally {
      setSubmitting(false);
    }
  };

  const replyText = (brand.slaResponse && String(brand.slaResponse).trim()) || 'We reply within 1 hour on business days';

  return (
    <section className="faq section" id="faq">
      <div className="wrap faq__layout" style={faqs.length === 0 ? { gridTemplateColumns: 'minmax(0, 38rem)', justifyContent: 'center' } : undefined}>
        {faqs.length > 0 && (
          <div>
            <SplitText tag="h2" text={L.faqTitle} splitType="words" effect="rise" delay={60} textAlign="left" className="section-title" rootMargin="-60px" />
            <ul className="faq__list">
              {faqs.map((f, i) => {
                const isOpen = open === i;
                return (
                  <li key={f.id || `${f.q}-${i}`} className={isOpen ? 'is-open' : ''}>
                    <h3>
                      <button type="button" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? -1 : i)}>
                        <span>{f.q}</span>
                        <span className="service__plus" aria-hidden="true" />
                      </button>
                    </h3>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`faq-${i}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                          className="faq__answer"
                        >
                          <p>{f.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <aside id="contact-form" className="faq__form card card--ink" aria-labelledby="form-title">
          <p className="faq__reply">{replyText}</p>
          <h3 id="form-title">{L.faqFormTitle}</h3>
          {sent ? (
            <div>
              <p className="faq__thanks" role="status">
                Thanks. We’ve got your details and will be in touch shortly.
              </p>
              <button
                type="button"
                className="btn btn--light"
                style={{ marginTop: '1rem' }}
                onClick={() => setSent(false)}
              >
                Send another inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }}
              />
              <label>
                Name
                <input name="name" required minLength={2} placeholder="Your full name" autoComplete="name" disabled={submitting} />
              </label>
              <label>
                Email
                <input name="email" type="email" required placeholder="you@company.com" autoComplete="email" disabled={submitting} />
              </label>
              <label>
                What are you building?
                <textarea name="details" rows={3} required minLength={5} placeholder="Tell us about your app, website, AI workflow, or timeline..." disabled={submitting} />
              </label>
              {error && (
                <p role="alert" style={{ color: '#ff8566', fontSize: '0.88rem', marginTop: '0.35rem', fontWeight: 500 }}>
                  {error}
                </p>
              )}
              <button className="btn btn--light" type="submit" disabled={submitting}>
                {submitting ? L.faqFormSending : L.faqFormButton}
              </button>
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}
