import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import Projects from '../sections/Projects.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Projects Section', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS projects and opens project details dialog on click', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          projects: [
            { title: 'Karachi FinTech Cloud', category: 'Development', year: '2026', desc: 'Enterprise cloud banking platform.' },
            { title: 'AI Agent Hub', category: 'AI Systems', year: '2026', url: 'https://codexplus.site' },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Projects />
      </CmsProvider>
    );

    const card = await screen.findByText('Karachi FinTech Cloud');
    expect(card).toBeInTheDocument();
    expect(screen.getByText('AI Agent Hub')).toBeInTheDocument();

    fireEvent.click(card);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Enterprise cloud banking platform.')).toBeInTheDocument();
  });
});
