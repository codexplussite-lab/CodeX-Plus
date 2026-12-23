import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ArrowLeft, Activity } from 'lucide-react';
import { apiUrl, setAdminToken } from '../config/api';

export default function AdminLogin({ onLogin, onBackToSite }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const cleanUser = email.trim().toLowerCase();
    const cleanPass = password.trim();

    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: cleanUser, email: cleanUser, password: cleanPass }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success && data.token) {
        setAdminToken(data.token);
        onLogin(data.user || { name: 'CODEXplus Administrator', role: 'Administrator', email: cleanUser });
        return;
      }

      if (res.status === 401 || res.status === 400) {
        setError('Invalid username or password.');
      } else {
        setError(data?.message || `Sign-in failed (HTTP ${res.status}).`);
      }
    } catch {
      setError('Unable to reach the server. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={{
      '--paper': '#f3f4f6',
      '--paper-2': '#e5e7eb',
      '--white': '#ffffff',
      '--ink': '#111827',
      '--ink-soft': '#4b5563',
      '--line': 'rgba(17, 24, 39, 0.14)',
      minHeight: '100vh',
      background: 'var(--paper)',
      color: 'var(--ink)',
      fontFamily: 'var(--body)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1.5rem',
      position: 'relative'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        background: 'var(--white)',
        border: '1.5px solid var(--line)',
        borderRadius: '1.75rem',
        padding: '2.5rem',
        boxShadow: '0 20px 40px -15px rgba(17, 24, 39, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <button
            type="button"
            onClick={onBackToSite}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.9rem',
              fontWeight: 500,
              color: 'var(--ink-soft)',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={16} />
            <span>Return to Site</span>
          </button>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.25rem 0.75rem',
            borderRadius: '999px',
            background: 'rgba(65, 45, 21, 0.1)',
            color: '#412D15',
            fontSize: '0.75rem',
            fontWeight: 700
          }}>
            <Activity size={12} />
            <span>CODEXplus Admin Portal</span>
          </div>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.8rem' }}>
            <span style={{
              width: '1.2rem',
              height: '1.2rem',
              background: '#412D15',
              borderRadius: '50% 50% 50% 0',
              transform: 'rotate(-45deg)'
            }} />
            <h1 style={{
              fontFamily: 'var(--display)',
              fontSize: '1.8rem',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              margin: 0
            }}>
              Codex Admin
            </h1>
          </div>
          <p style={{ color: 'var(--ink-soft)', fontSize: '0.95rem', margin: 0 }}>
            Sign in to manage client inquiries, bookings, newsletter subscribers, and live website CMS.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '0.75rem 1rem',
              borderRadius: '0.75rem',
              fontSize: '0.88rem',
              fontWeight: 600,
              marginBottom: '1.5rem'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.4rem' }}>
              Admin Email / Username
            </label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              border: '1.5px solid var(--line)',
              borderRadius: '0.75rem',
              padding: '0.6rem 0.8rem',
              background: 'var(--paper)'
            }}>
              <Mail size={16} color="var(--ink-soft)" style={{ marginRight: '0.6rem' }} />
              <input
                type="text"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@codexplus.site or admin"
                required
                style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', color: 'var(--ink)' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.4rem' }}>
              Security Password
            </label>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              border: '1.5px solid var(--line)',
              borderRadius: '0.75rem',
              padding: '0.6rem 0.8rem',
              background: 'var(--paper)'
            }}>
              <Lock size={16} color="var(--ink-soft)" style={{ marginRight: '0.6rem' }} />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', color: 'var(--ink)' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              padding: '0.85rem 1.4rem',
              borderRadius: '999px',
              background: '#412D15',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '1rem',
              border: 'none',
              cursor: 'pointer',
              marginTop: '0.5rem'
            }}
          >
            <span>{loading ? 'Authenticating...' : 'Sign in to Dashboard'}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
