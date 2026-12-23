import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import Testimonials from '../sections/Testimonials.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Testimonials Section', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS client testimonial and author', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          testimonials: [
            {
              name: 'Sarah Al-Mansoor',
              role: 'VP of Product at Apex Cloud',
              quote: 'CODEXplus rebuilt our launch platform with zero friction.',
            },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Testimonials />
      </CmsProvider>
    );

    expect(await screen.findByText('Sarah Al-Mansoor')).toBeInTheDocument();
    expect(screen.getByText('VP of Product at Apex Cloud')).toBeInTheDocument();
  });
});
