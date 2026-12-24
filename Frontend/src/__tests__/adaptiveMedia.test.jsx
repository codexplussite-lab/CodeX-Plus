import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import AdaptiveMedia from '../components/AdaptiveMedia.jsx';

describe('AdaptiveMedia universal CMS image renderer', () => {
  it('renders full uncropped image (object-fit: contain) with blurred ambient backdrop for any card/banner size', () => {
    const { container } = render(
      <AdaptiveMedia src="/api/uploads/wide-banner-3000x800.webp" alt="Custom Admin Upload" />
    );

    const img = screen.getByAltText('Custom Admin Upload');
    expect(img).toBeInTheDocument();
    expect(img.style.objectFit).toBe('contain');
    expect(img.getAttribute('src')).toContain('wide-banner-3000x800.webp');

    const backdrop = container.querySelector("img[aria-hidden='true']");
    expect(backdrop).toBeInTheDocument();
    expect(backdrop.style.objectFit).toBe('cover');
  });

  it('falls back cleanly when image fails to load or src is empty', () => {
    const onError = vi.fn();
    render(
      <AdaptiveMedia
        src="/api/uploads/missing.png"
        alt="Broken Upload"
        fallback={<div data-testid="fallback-visual">Fallback</div>}
        onError={onError}
      />
    );

    const img = screen.getByAltText('Broken Upload');
    fireEvent.error(img);

    expect(onError).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('fallback-visual')).toBeInTheDocument();
  });
});
