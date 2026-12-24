import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import AdaptiveMedia from '../components/AdaptiveMedia.jsx';

describe('AdaptiveMedia universal CMS box-fill renderer', () => {
  it('fills 100% of the rounded box edge-to-edge (object-fit: cover) with zero side bars for any image size', () => {
    render(
      <AdaptiveMedia src="/api/uploads/service-artwork.webp" alt="Custom Admin Upload" />
    );

    const img = screen.getByAltText('Custom Admin Upload');
    expect(img).toBeInTheDocument();
    expect(img.style.width).toBe('100%');
    expect(img.style.height).toBe('100%');
    expect(img.style.objectFit).toBe('cover');
    expect(img.getAttribute('src')).toContain('service-artwork.webp');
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
