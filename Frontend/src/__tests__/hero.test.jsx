import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import Hero from '../sections/Hero.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Hero Section', () => {
  it('should render digital agency tag and search options', () => {
    render(
      <CmsProvider>
        <Hero ready={true} />
      </CmsProvider>
    );

    expect(screen.getByText(/Agency in Karachi, Pakistan/i)).toBeInTheDocument();
    expect(screen.getByText(/People also search for/i)).toBeInTheDocument();
    expect(screen.getByText('Web & Mobile Apps')).toBeInTheDocument();
    expect(screen.getByText('SEO, GEO & AEO Growth')).toBeInTheDocument();
  });
});
