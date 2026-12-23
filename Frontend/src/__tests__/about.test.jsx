import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import About from '../sections/About.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('About Section (CMS-driven, zero fake defaults)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('does not render fake default personas when CMS is empty', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true, data: {} }),
    });

    const { container } = render(
      <CmsProvider>
        <About />
      </CmsProvider>
    );
    expect(container.querySelector('#about')).toBeNull();
  });

  it('renders live CMS founder information, story, goal, and stats when published from Admin', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          about: {
            sectionBadge: 'Who we are',
            statement: 'Engineering custom software in Karachi for global clients.',
            founder: {
              name: 'Syed Muhammad Jawwad Abbas Rizvi',
              role: 'CEO and Founder',
              avatar: '/logo.webp',
            },
            story: 'Built from Karachi for global production workloads.',
            goal: 'Zero-defect software and measurable growth.',
            stats: [{ value: '150+', label: 'Projects Shipped' }],
          },
        },
      }),
    });

    render(
      <CmsProvider>
        <About />
      </CmsProvider>
    );

    expect(await screen.findByText('Syed Muhammad Jawwad Abbas Rizvi')).toBeInTheDocument();
    expect(screen.getByText('CEO and Founder')).toBeInTheDocument();
    expect(screen.getByText('Our story')).toBeInTheDocument();
    expect(screen.getByText('Our goal')).toBeInTheDocument();
  });
});
