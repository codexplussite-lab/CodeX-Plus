import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import Journal from '../sections/Journal.jsx';
import { CmsProvider, parseStatMetric, normalizeHeroPills } from '../context/CmsContext.jsx';

describe('CMS Upgrades & Journal Modal', () => {
  it('parseStatMetric safely parses formatted strings without NaN', () => {
    expect(parseStatMetric({ value: '50+', label: 'Projects' })).toMatchObject({
      to: 50,
      prefix: '',
      suffix: '+',
      decimals: 0,
      label: 'Projects',
    });

    expect(parseStatMetric({ value: '99.98%', label: 'SLA' })).toMatchObject({
      to: 99.98,
      prefix: '',
      suffix: '%',
      decimals: 2,
    });

    expect(parseStatMetric({ value: '4.9/5', label: 'Rating' })).toMatchObject({
      to: 4.9,
      suffix: '/5',
      decimals: 1,
    });

    // Missing or invalid value falls back cleanly without NaN
    const fallbackParsed = parseStatMetric({ value: null, to: undefined, label: 'Empty' }, { to: 25, suffix: '+' });
    expect(Number.isNaN(fallbackParsed.to)).toBe(false);
    expect(fallbackParsed.to).toBe(25);
  });

  it('normalizeHeroPills supports both string arrays and object arrays', () => {
    const pills = normalizeHeroPills(['Autonomous AI', { label: 'Next.js 15', href: '#work' }], []);
    expect(pills).toEqual([
      { label: 'Autonomous AI', href: '#services' },
      { label: 'Next.js 15', href: '#work' },
    ]);
  });

  it('opens luxury Journal pop-up modal when clicking an article card', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          posts: [
            { id: 'p1', title: 'SEO & GEO Architecture', category: 'SEO', date: 'Dec 2026', body: 'Article 1 body.' },
            { id: 'p2', title: 'Multi-Agent AI Systems', category: 'AI', date: 'Dec 2026', body: 'Article 2 body.' },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Journal />
      </CmsProvider>
    );

    const articleLinks = await screen.findAllByRole('link', { name: /Read article:/i });
    expect(articleLinks.length).toBeGreaterThan(0);

    fireEvent.click(articleLinks[0]);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Close article reader/i })).toBeInTheDocument();
    expect(screen.getByText(/Next Article/i)).toBeInTheDocument();
  });
});
