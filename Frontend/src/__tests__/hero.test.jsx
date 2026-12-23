import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import Hero from '../sections/Hero.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Hero Section', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS hero headline as H1 and capability pills', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          hero: {
            locationTagline: 'CODEXplus • Software House in Karachi, Pakistan',
            headline: 'Custom Software, Web, Mobile & AI Systems Built to Scale',
            searchLabel: 'People also search for',
            pills: [
              { label: 'Web & Mobile Apps', href: '#services' },
              { label: 'SEO, GEO & AEO Growth', href: '#services' },
            ],
          },
        },
      }),
    });

    render(
      <CmsProvider>
        <Hero ready={true} />
      </CmsProvider>
    );

    expect(await screen.findByText(/Karachi, Pakistan/i)).toBeInTheDocument();
    expect(screen.getByText(/People also search for/i)).toBeInTheDocument();
    expect(screen.getByText('Web & Mobile Apps')).toBeInTheDocument();
    expect(screen.getByText('SEO, GEO & AEO Growth')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
