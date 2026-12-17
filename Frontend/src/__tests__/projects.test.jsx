import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import Projects from '../sections/Projects.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Projects Section', () => {
  it('should render projects intro and showcase cards', () => {
    render(
      <CmsProvider>
        <Projects />
      </CmsProvider>
    );

    expect(screen.getAllByText('Recent projects').length).toBeGreaterThan(0);
    expect(screen.getByText('OWL AI Systems')).toBeInTheDocument();
    expect(screen.getByText('Morheme Tech')).toBeInTheDocument();
  });
});
