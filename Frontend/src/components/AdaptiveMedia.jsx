import React, { useState, useEffect } from 'react';
import { resolveMediaUrl } from '../config/api.js';

/**
 * Universal CMS Media Box:
 * - Default card/box mode (`variant="card"`, `fit="cover"`): seamlessly fills 100% of the rounded box edge-to-edge
 *   (`width: 100%`, `height: 100%`, `object-fit: cover`, `object-position: center`) with ZERO side bars or empty gaps,
 *   regardless of what dimensions/ratio the Admin uploaded!
 * - `variant="natural"` (used inside detail popups if needed): wraps tightly around the image's exact proportions with zero empty space.
 * - `variant="logo"`: crisp header brand logo (`object-fit: contain`).
 * - `variant="avatar"`: full circular portrait (`object-fit: cover`, `object-position: center 22%`).
 */
export default function AdaptiveMedia({
  src,
  alt = '',
  variant = 'card', // 'card' | 'natural' | 'logo' | 'avatar'
  fit, // optional override: 'cover' | 'contain'
  position,
  fallback = null,
  className = '',
  style,
  imgStyle,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  onError,
  onLoad,
}) {
  const resolved = resolveMediaUrl(src);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [resolved]);

  if (!resolved || failed) {
    return fallback;
  }

  const handleImgError = (e) => {
    setFailed(true);
    onError?.(e);
  };

  const handleImgLoad = (e) => {
    setLoaded(true);
    onLoad?.(e);
  };

  if (variant === 'logo') {
    return (
      <img
        src={resolved}
        alt={alt}
        decoding={decoding}
        fetchPriority={fetchPriority}
        onLoad={onLoad}
        onError={handleImgError}
        className={className}
        style={{
          height: '38px',
          width: 'auto',
          maxWidth: '185px',
          objectFit: 'contain',
          objectPosition: 'left center',
          display: 'block',
          ...imgStyle,
          ...style,
        }}
      />
    );
  }

  if (variant === 'avatar') {
    const effectiveFit = fit || 'cover';
    return (
      <img
        src={resolved}
        alt={alt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        onLoad={onLoad}
        onError={handleImgError}
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: effectiveFit,
          objectPosition: position || (effectiveFit === 'cover' ? 'center 22%' : 'center'),
          borderRadius: 'inherit',
          display: 'block',
          ...imgStyle,
          ...style,
        }}
      />
    );
  }

  if (variant === 'natural') {
    return (
      <img
        src={resolved}
        alt={alt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        onLoad={onLoad}
        onError={handleImgError}
        className={`cx-adaptive-media ${className}`.trim()}
        style={{
          width: '100%',
          height: 'auto',
          maxHeight: '62svh',
          objectFit: fit || 'cover',
          objectPosition: position || 'center',
          display: 'block',
          ...imgStyle,
          ...style,
        }}
      />
    );
  }

  const effectiveCardFit = fit || 'cover';

  return (
    <div
      className={`cx-adaptive-media ${className}`.trim()}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #21160c 0%, #130c07 55%, #1c1209 100%)',
        ...style,
      }}
    >
      <img
        src={resolved}
        alt={alt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        onLoad={handleImgLoad}
        onError={handleImgError}
        style={{
          width: '100%',
          height: '100%',
          objectFit: effectiveCardFit,
          objectPosition: position || 'center',
          display: 'block',
          opacity: loaded ? 1 : 0.92,
          transition: 'opacity 0.18s ease',
          ...imgStyle,
        }}
      />
    </div>
  );
}
