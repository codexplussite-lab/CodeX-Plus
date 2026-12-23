import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import Faq from '../sections/Faq.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Faq Section & Contact Form', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS questions and the visible project consultation form', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          faqs: [
            {
              q: 'What services does CODEXplus provide?',
              a: 'Custom web, mobile, AI, and SEO/GEO engineering.',
            },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Faq />
      </CmsProvider>
    );

    expect(screen.getByText(/Tell us about your project/i)).toBeInTheDocument();
    expect(screen.getByText(/We reply within 1 hour on business days/i)).toBeInTheDocument();

    const firstQuestion = await screen.findByText('What services does CODEXplus provide?');
    expect(firstQuestion).toBeInTheDocument();
    fireEvent.click(firstQuestion);
    expect(firstQuestion).toBeInTheDocument();
  });
});
