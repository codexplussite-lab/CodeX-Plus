import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React, { useState } from 'react';
import CmsMasterEditor from '../admin/CmsMasterEditor.jsx';
import About from '../sections/About.jsx';
import { CmsProvider, DEFAULT_CMS_DATA, normalizeCmsPayload } from '../context/CmsContext.jsx';
import { resolveMediaUrl } from '../config/api.js';

function EditorHarness({ initialAbout }) {
  const [cmsData, setCmsData] = useState(() => ({
    ...DEFAULT_CMS_DATA,
    about: {
      ...DEFAULT_CMS_DATA.about,
      ...initialAbout,
    },
  }));
  return (
    <CmsMasterEditor
      cmsData={cmsData}
      setCmsData={setCmsData}
      onPublish={vi.fn()}
      publishing={false}
      activeSection="about"
    />
  );
}

describe('Founder Portrait Avatar Upload & Circular Preview', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolveMediaUrl normalizes /api/uploads, bare uploads/, assets, and external URLs', () => {
    expect(resolveMediaUrl('/api/uploads/founder-1.png')).toContain('/api/uploads/founder-1.png');
    expect(resolveMediaUrl('api/uploads/founder-1.png')).toContain('/api/uploads/founder-1.png');
    expect(resolveMediaUrl('uploads/founder-1.png')).toContain('/api/uploads/founder-1.png');
    expect(resolveMediaUrl('/assets/t3-img-1.webp')).toBe('/assets/t3-img-1.webp');
    expect(resolveMediaUrl('https://cdn.example.com/p.webp')).toBe('https://cdn.example.com/p.webp');
    expect(resolveMediaUrl('')).toBe('');
  });

  it('renders clean circular Founder Portrait image without clipped "Preview" alt text and falls back to legible initials on error', () => {
    render(
      <EditorHarness
        initialAbout={{
          founder: { name: 'Alexander Reid', role: 'Founder', avatar: '/api/uploads/founder-ok.png' },
          founderImage: '/api/uploads/founder-ok.png',
        }}
      />
    );

    const img = screen.getByAltText('Founder Portrait');
    expect(img).toBeInTheDocument();
    expect(img).toHaveClass('w-full', 'h-full', 'object-cover', 'rounded-full');
    expect(screen.queryByAltText('Preview')).not.toBeInTheDocument();

    // Simulate image load success
    fireEvent.load(img);
    expect(img).toBeInTheDocument();

    // Simulate broken image -> must hide broken <img> and show high-contrast initials "AR" + warning
    fireEvent.error(img);
    expect(screen.queryByAltText('Founder Portrait')).not.toBeInTheDocument();
    expect(screen.getByText('AR')).toBeInTheDocument();
    expect(screen.getByText(/Image at this path could not be loaded/i)).toBeInTheDocument();
  });

  it('shows clear error alert and preserves existing avatar path when upload request fails', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ success: false, message: 'Disk quota exceeded on server' }),
    });

    const { container } = render(
      <EditorHarness
        initialAbout={{
          founder: { name: 'Alexander Reid', role: 'Founder', avatar: '/assets/t3-img-1.webp' },
          founderImage: '/assets/t3-img-1.webp',
        }}
      />
    );

    const fileInput = container.querySelector('input[type="file"]');
    const fakeFile = new File(['fake-image-bytes'], 'portrait.png', { type: 'image/png' });

    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Disk quota exceeded on server/i);
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    // Original valid path remains intact rather than being overwritten with a broken path
    expect(screen.getByDisplayValue('/assets/t3-img-1.webp')).toBeInTheDocument();
  });

  it('updates both founder.avatar and founderImage atomically when upload succeeds and normalizes cleanly for live About section', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        url: '/api/uploads/new-founder-777.webp',
      }),
    });

    const { container } = render(
      <EditorHarness
        initialAbout={{
          founder: { name: 'Alexander Reid', role: 'Founder', avatar: '/assets/t3-img-1.webp' },
          founderImage: '/assets/t3-img-1.webp',
        }}
      />
    );

    const fileInput = container.querySelector('input[type="file"]');
    const fakeFile = new File(['webp-bytes'], 'founder.webp', { type: 'image/webp' });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(screen.getByDisplayValue('/api/uploads/new-founder-777.webp')).toBeInTheDocument();
    });

    // Verify normalizeCmsPayload preserves cleared or updated avatar cleanly
    const normalizedUpdated = normalizeCmsPayload({
      about: {
        founderImage: '/api/uploads/new-founder-777.webp',
        founder: { name: 'Alexander Reid', role: 'Founder', avatar: '/api/uploads/new-founder-777.webp' },
      },
    });
    expect(normalizedUpdated.about.founder.avatar).toBe('/api/uploads/new-founder-777.webp');

    const normalizedCleared = normalizeCmsPayload({
      about: {
        founderImage: '',
        founder: { name: 'Alexander Reid', role: 'Founder', avatar: '' },
      },
    });
    expect(normalizedCleared.about.founder.avatar).toBe('');

    // Live About section falls back to initials cleanly on broken avatar URL
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        data: {
          about: {
            founder: { name: 'Syed Jawwad', role: 'Founder', avatar: '/api/uploads/broken-founder.webp' },
          },
        },
      }),
    });

    render(
      <CmsProvider>
        <About />
      </CmsProvider>
    );
    const liveAvatar = await screen.findByAltText('Syed Jawwad');
    fireEvent.error(liveAvatar);
    expect(screen.getByLabelText('Syed Jawwad initials')).toHaveTextContent('SJ');
  });
});
