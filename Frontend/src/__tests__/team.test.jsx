import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import Team from '../sections/Team.jsx';
import { CmsProvider } from '../context/CmsContext.jsx';

describe('Team Section', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders CMS team members and accessible member dialog', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          team: [
            { name: 'Syed Muhammad Jawwad Abbas Rizvi', role: 'CEO and Founder', location: 'Karachi, Pakistan' },
            { name: 'Syed Muhammad Moosa Raza Rizvi', role: 'COO', location: 'Karachi, Pakistan' },
          ],
        },
      }),
    });

    render(
      <CmsProvider>
        <Team />
      </CmsProvider>
    );

    const ceoBtn = await screen.findByText('Syed Muhammad Jawwad Abbas Rizvi');
    expect(ceoBtn).toBeInTheDocument();
    expect(screen.getByText('Syed Muhammad Moosa Raza Rizvi')).toBeInTheDocument();

    fireEvent.click(ceoBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
