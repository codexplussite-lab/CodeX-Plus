import React, { useState, useEffect } from 'react';
import { resolveMediaUrl } from '../config/api.js';

/**
 * Universal CMS Media Frame:
 * - Shows 100% of ANY uploaded image (`object-fit: contain`) regardless of aspect ratio (portrait, landscape, square, tall screenshot, wide banner)
 *   so zero edges, text, UI, or faces are ever cropped off!
 * - Renders a soft dark-luxury blurred ambient backdrop behind the image inside fixed aspect-ratio frames
 *   so there are never ugly empty black bars around non-matching image ratios.
 * - For circular avatars (`variant="avatar"`), preserves a clean full-circle fill (`object-fit: cover`, `object-position: center 22%`)
 *   unless `fit="contain"` is explicitly requested.
 */
export default function AdaptiveMedia({
  src,
  alt = '',
  variant = 'card', // 'card' | 'logo' | 'avatar'
  fit, // optional override: 'contain' | 'cover'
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

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return fallback;
  }

  const handleImgError = (e) => {
    setFailed(true);
    onError?.(e);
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
          objectPosition: effectiveFit === 'cover' ? 'center 22%' : 'center',
          borderRadius: 'inherit',
          display: 'block',
          ...imgStyle,
          ...style,
        }}
      />
    );
  }

  const effectiveCardFit = fit || 'contain';

  return (
    <div
      className={`cx-adaptive-media ${className}`.trim()}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 35%, #261a0e 0%, #120c07 70%, #090604 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      {effectiveCardFit === 'contain' && (
        <img
          src={resolved}
          alt=""
          aria-hidden="true"
          loading={loading}
          decoding="async"
          style={{
            position: 'absolute',
            inset: '-12%',
            width: '124%',
            height: '124%',
            maxWidth: 'none',
            objectFit: 'cover',
            filter: 'blur(22px) saturate(1.15) brightness(0.46)',
            transform: 'scale(1.06)',
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        />
      )}
      <img
        src={resolved}
        alt={alt}
        loading={loading}
        decoding={decoding}
        fetchPriority={fetchPriority}
        onLoad={onLoad}
        onError={handleImgError}
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          objectFit: effectiveCardFit,
          objectPosition: 'center',
          display: 'block',
          ...imgStyle,
        }}
      />
    </div>
  );
}
