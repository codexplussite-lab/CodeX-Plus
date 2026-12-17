import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import AdminLogin from '../admin/AdminLogin.jsx';

const fillAndSubmit = (user, pass) => {
  fireEvent.change(screen.getByPlaceholderText(/admin@codexplus.site or admin/i), { target: { value: user } });
  fireEvent.change(screen.getByPlaceholderText('••••••••••••'), { target: { value: pass } });
  fireEvent.click(screen.getByRole('button', { name: /Sign in to Dashboard/i }));
};

describe('AdminLogin Component', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('should render login form inputs and title', () => {
    render(<AdminLogin onLogin={() => {}} onBackToSite={() => {}} />);

    expect(screen.getByText('Codex Admin')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/admin@codexplus.site or admin/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in to Dashboard/i })).toBeInTheDocument();
  });

  it('should show error when the backend rejects the credentials', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ success: false, message: 'Invalid administrator credentials' }),
    });
    const onLogin = vi.fn();
    render(<AdminLogin onLogin={onLogin} onBackToSite={() => {}} />);

    fillAndSubmit('wronguser', 'wrongpass');

    expect(await screen.findByText(/Invalid username or password/i)).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
  });

  it('should NOT log in with old demo passwords when the backend is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network down'));
    const onLogin = vi.fn();
    render(<AdminLogin onLogin={onLogin} onBackToSite={() => {}} />);

    fillAndSubmit('admin', 'admin123');

    expect(await screen.findByText(/Unable to reach the server/i)).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
    expect(window.localStorage.getItem('codexplus_admin_token')).toBeNull();
  });

  it('should store the backend session token on successful login', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, token: 'cx_sec_abc.def', user: { email: 'admin@codexplus.site' } }),
    });
    const onLogin = vi.fn();
    render(<AdminLogin onLogin={onLogin} onBackToSite={() => {}} />);

    fillAndSubmit('admin', 'a-real-password');

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith({ email: 'admin@codexplus.site' }));
    expect(window.localStorage.getItem('codexplus_admin_token')).toBe('cx_sec_abc.def');
  });
});
