import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { CmsProvider, useCms, applyDocumentFavicon } from '../context/CmsContext.jsx';

describe('CmsContext', () => {
  afterEach(() => vi.restoreAllMocks());

  it('replaces all existing <link rel="icon"> tags with the Admin CMS favicon and correct MIME type', () => {
    document.head.innerHTML = `
      <link rel="icon" type="image/png" href="/favicon.png" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="apple-touch-icon" href="/logo.png" />
    `;

    applyDocumentFavicon('/api/uploads/Untitled-design-7-1798107936099-ead830dc.webp');

    const icons = Array.from(document.head.querySelectorAll("link[rel='icon']"));
    expect(icons).toHaveLength(1);
    expect(icons[0].getAttribute('type')).toBe('image/webp');
    expect(icons[0].getAttribute('href')).toContain('Untitled-design-7-1798107936099-ead830dc.webp');
    expect(document.head.innerHTML).not.toContain('/favicon.svg');
  });

  it('starts with clean CODEXplus structural defaults (zero fake template personas) and hydrates from /api/cms', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          brand: { name: 'CODEXplus' },
          about: { founder: { name: 'Syed Muhammad Jawwad Abbas Rizvi', role: 'CEO and Founder' } },
          services: [{ title: 'Full-Stack Web & AI', body: 'Production apps' }],
          projects: [{ title: 'Enterprise ERP', year: '2026' }],
        },
      }),
    });

    const wrapper = ({ children }) => <CmsProvider>{children}</CmsProvider>;
    const { result } = renderHook(() => useCms(), { wrapper });

    expect(result.current.content.brand.name).toBe('CODEXplus');
    await waitFor(() => {
      expect(result.current.content.about.founder.name).toBe('Syed Muhammad Jawwad Abbas Rizvi');
    });
    expect(result.current.content.services).toHaveLength(1);
    expect(result.current.content.projects).toHaveLength(1);
  });
});
