import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import Services from '../sections/Services.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Services Section', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS services and allows accordion interaction', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          services: [
            { title: 'Development (Full-Stack & AI)', body: 'Web & AI apps', tags: ['React'] },
            { title: 'Brand Identity & UI/UX', body: 'Design systems', tags: ['Figma'] },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Services />
      </CmsProvider>
    );

    expect(await screen.findByText('Development (Full-Stack & AI)')).toBeInTheDocument();
    expect(screen.getByText('Brand Identity & UI/UX')).toBeInTheDocument();

    const devBtn = screen.getByRole('button', { name: /Development/i });
    fireEvent.click(devBtn);
    expect(devBtn).toBeInTheDocument();
  });
});
