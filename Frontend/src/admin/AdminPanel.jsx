import React, { useState, useEffect } from 'react';
import CmsMasterEditor from './CmsMasterEditor';
import {
  LayoutDashboard,
  Mail,
  Users,
  Sliders,
  Settings,
  LogOut,
  ArrowLeft,
  Trash2,
  RefreshCw,
  Search,
  Calendar,
  Activity
} from 'lucide-react';
import AdminLogin from './AdminLogin';
import { useCms } from '../context/CmsContext';
import { apiUrl, adminHeaders, clearAdminToken, getAdminToken } from '../config/api';

export default function AdminPanel({ onBackToSite }) {
  const [user, setUser] = useState(null);
  const [verifyingSession, setVerifyingSession] = useState(true);
  const { content: cmsContent, updateContent: updateCmsContent, refreshContent } = useCms();
  const [cmsData, setCmsData] = useState(() => cmsContent);
  const [activeTab, setActiveTab] = useState('overview');
  const [cmsSection, setCmsSection] = useState('hero');
  const [cmsPublishing, setCmsPublishing] = useState(false);
  const [alert, setAlert] = useState(null);

  const [stats, setStats] = useState({
    inquiriesCount: 0,
    pendingInquiries: 0,
    bookingsCount: 0,
    pendingBookings: 0,
    subscribersCount: 0,
    servicesCount: 0,
    projectsCount: 0,
    teamCount: 0,
  });

  const [inquiries, setInquiries] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (cmsContent) {
      setCmsData(cmsContent);
    }
  }, [cmsContent]);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      setVerifyingSession(false);
      return;
    }
    fetch(apiUrl('/api/auth/verify'), { headers: adminHeaders() })
      .then(res => (res.ok ? res.json() : null))
      .then(json => {
        if (json?.success && json.user) {
          setUser(json.user);
        } else {
          clearAdminToken();
        }
      })
      .catch(() => {})
      .finally(() => setVerifyingSession(false));
  }, []);

  const signOut = () => {
    clearAdminToken();
    setUser(null);
  };

  const loadBackendData = async () => {
    setLoadingData(true);
    try {
      const [statsRes, inqRes, bookRes, subRes] = await Promise.all([
        fetch(apiUrl('/api/stats'), { headers: adminHeaders() }).catch(() => null),
        fetch(apiUrl('/api/contact'), { headers: adminHeaders() }).catch(() => null),
        fetch(apiUrl('/api/bookings'), { headers: adminHeaders() }).catch(() => null),
        fetch(apiUrl('/api/newsletter'), { headers: adminHeaders() }).catch(() => null),
      ]);

      if (inqRes?.status === 401 || subRes?.status === 401 || statsRes?.status === 401) {
        signOut();
        return;
      }

      if (statsRes?.ok) {
        const sJson = await statsRes.json();
        if (sJson.success && sJson.data) setStats(sJson.data);
      }
      if (inqRes?.ok) {
        const iJson = await inqRes.json();
        if (iJson.success && Array.isArray(iJson.data)) setInquiries(iJson.data);
      }
      if (bookRes?.ok) {
        const bJson = await bookRes.json();
        if (bJson.success && Array.isArray(bJson.data)) setBookings(bJson.data);
      }
      if (subRes?.ok) {
        const subJson = await subRes.json();
        if (subJson.success && Array.isArray(subJson.data)) setSubscribers(subJson.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBackendData();
    }
  }, [user]);

  const showTempAlert = (type, text, ms = 4000) => {
    setAlert({ type, text });
    setTimeout(() => setAlert(null), ms);
  };

  const handlePublishCms = async () => {
    setCmsPublishing(true);
    setAlert(null);
    try {
      const res = await updateCmsContent(cmsData);
      if (res && res.success !== false) {
        await refreshContent();
        showTempAlert('success', 'CODEXplus live website content published & synced!', 5000);
      } else if (res?.status === 401) {
        signOut();
      } else {
        showTempAlert('error', res?.error || 'Failed to publish CMS content.', 5000);
      }
    } catch {
      showTempAlert('error', 'Network error publishing CMS content.', 5000);
    } finally {
      setCmsPublishing(false);
    }
  };

  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      const res = await fetch(apiUrl(`/api/contact/${id}`), {
        method: 'PATCH',
        headers: adminHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ status }),
      }).catch(() => null);
      if (res?.status === 401) return signOut();
      if (res?.ok) {
        setInquiries(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
        showTempAlert('success', `Inquiry marked as ${status}.`);
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteInquiry = async (id) => {
    if (!window.confirm('Delete this inquiry permanently?')) return;
    const res = await fetch(apiUrl(`/api/contact/${id}`), {
      method: 'DELETE',
      headers: adminHeaders(),
    }).catch(() => null);
    if (res?.status === 401) return signOut();
    if (res?.ok) {
      setInquiries(prev => prev.filter(item => item.id !== id));
      showTempAlert('success', 'Inquiry deleted.');
    }
  };

  const handleUpdateBookingStatus = async (id, status) => {
    const res = await fetch(apiUrl(`/api/bookings/${id}`), {
      method: 'PATCH',
      headers: adminHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status }),
    }).catch(() => null);
    if (res?.status === 401) return signOut();
    if (res?.ok) {
      setBookings(prev => prev.map(b => (b.id === id ? { ...b, status } : b)));
      showTempAlert('success', `Booking marked as ${status}.`);
    }
  };

  const handleDeleteBooking = async (id) => {
    if (!window.confirm('Delete this booking permanently?')) return;
    const res = await fetch(apiUrl(`/api/bookings/${id}`), {
      method: 'DELETE',
      headers: adminHeaders(),
    }).catch(() => null);
    if (res?.status === 401) return signOut();
    if (res?.ok) {
      setBookings(prev => prev.filter(b => b.id !== id));
      showTempAlert('success', 'Booking deleted.');
    }
  };

  const handleDeleteSubscriber = async (id) => {
    if (!window.confirm('Remove this subscriber from the newsletter list?')) return;
    const res = await fetch(apiUrl(`/api/newsletter/${id}`), {
      method: 'DELETE',
      headers: adminHeaders(),
    }).catch(() => null);
    if (res?.status === 401) return signOut();
    if (res?.ok) {
      setSubscribers(prev => prev.filter(s => s.id !== id));
      showTempAlert('success', 'Subscriber removed.');
    }
  };

  if (verifyingSession) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f3f4f6', color: '#111827', fontFamily: 'var(--body)' }}>
        <p style={{ fontWeight: 600 }}>Verifying administrator session...</p>
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onLogin={setUser} onBackToSite={onBackToSite} />;
  }

  const filteredInquiries = inquiries.filter(inq => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return inq.name?.toLowerCase().includes(q) || inq.email?.toLowerCase().includes(q) || inq.message?.toLowerCase().includes(q);
  });

  const liveProjectsCount = Array.isArray(cmsData?.projects)
    ? cmsData.projects.length
    : Array.isArray(cmsData?.projects?.items)
      ? cmsData.projects.items.length
      : stats.projectsCount || 0;

  return (
    <div style={{
      '--paper': '#f3f4f6',
      '--paper-2': '#e5e7eb',
      '--white': '#ffffff',
      '--ink': '#111827',
      '--ink-soft': '#4b5563',
      '--line': 'rgba(17, 24, 39, 0.14)',
      '--admin-accent': '#412D15',
      '--admin-danger': '#b91c1c',
      minHeight: '100vh',
      background: 'var(--paper)',
      color: 'var(--ink)',
      fontFamily: 'var(--body)',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Top Header */}
      <header style={{
        background: 'var(--white)',
        borderBottom: '1.5px solid var(--line)',
        padding: '0.9rem clamp(1rem, 3vw, 2.5rem)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '0.75rem',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span style={{
              width: '1.1rem',
              height: '1.1rem',
              background: 'var(--admin-accent)',
              borderRadius: '50% 50% 50% 0',
              transform: 'rotate(-45deg)'
            }} />
            <span style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: '1.3rem', letterSpacing: '-0.03em' }}>
              CODEXplus Admin
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', color: '#065f46', fontWeight: 700 }}>
            <Activity size={12} />
            <span>Backend Connected</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            onClick={onBackToSite}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              padding: '0.45rem 0.95rem',
              borderRadius: '999px',
              border: '1.5px solid var(--line)',
              background: 'transparent',
              color: 'var(--ink)',
              cursor: 'pointer'
            }}
          >
            <ArrowLeft size={14} />
            <span>View Live Site</span>
          </button>

          <button
            type="button"
            onClick={signOut}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
              fontWeight: 600,
              padding: '0.45rem 0.95rem',
              borderRadius: '999px',
              background: 'var(--ink)',
              color: '#ffffff',
              cursor: 'pointer',
              border: 'none'
            }}
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'clamp(14.5rem, 19vw, 18rem) 1fr',
        flex: 1
      }}>
        {/* Sidebar Nav */}
        <aside style={{
          background: 'var(--white)',
          borderRight: '1.5px solid var(--line)',
          padding: '1.5rem 1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem'
        }}>
          {[
            { id: 'overview', label: 'Overview & Health', icon: LayoutDashboard },
            { id: 'inquiries', label: 'Client Inquiries', icon: Mail, badge: inquiries.length },
            { id: 'bookings', label: 'Call Bookings', icon: Calendar, badge: bookings.length },
            { id: 'subscribers', label: 'Newsletter List', icon: Users, badge: subscribers.length },
            { id: 'cms', label: 'Live CMS Studio', icon: Sliders },
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.7rem 0.95rem',
                  borderRadius: '0.75rem',
                  fontSize: '0.92rem',
                  fontWeight: 600,
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: 'none',
                  background: isActive ? 'var(--admin-accent)' : 'transparent',
                  color: isActive ? '#ffffff' : 'var(--ink)'
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span style={{
                    background: isActive ? 'rgba(255,255,255,0.22)' : 'var(--paper-2)',
                    color: isActive ? '#ffffff' : 'var(--ink)',
                    padding: '0.1rem 0.5rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 700
                  }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', paddingLeft: '0.75rem', borderLeft: '2px solid rgba(65, 45, 21, 0.25)', marginLeft: '0.75rem', marginBlock: '0.35rem' }}>
            {[
              { id: 'hero', label: 'Hero Section' },
              { id: 'about', label: 'Key Metrics & About' },
              { id: 'marquee', label: 'Primary Marquee Slider' },
              { id: 'services', label: 'Services' },
              { id: 'projects', label: 'Projects & Portfolio' },
              { id: 'pricing', label: 'Pricing Tiers' },
              { id: 'team', label: 'Team Members' },
              { id: 'testimonials', label: 'Client Reviews' },
              { id: 'journal', label: 'Journal & Posts' },
              { id: 'faqs', label: 'FAQs' },
              { id: 'brand', label: 'Global Brand & Contact' },
              { id: 'footer', label: 'Partners & Social Links' },
              { id: 'labels', label: 'Site Text & Labels' },
              { id: 'theme', label: 'Theme Colors' },
              { id: 'settings', label: 'Site Settings & SEO' },
              { id: 'navigation', label: 'Navigation Links' },
              { id: 'policies', label: 'Payment & Privacy Policy' },
              { id: 'raw', label: 'Raw JSON Editor' },
            ].map(sec => {
              const isSubActive = activeTab === 'cms' && cmsSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveTab('cms');
                    setCmsSection(sec.id);
                  }}
                  style={{
                    padding: '0.42rem 0.75rem',
                    borderRadius: '0.5rem',
                    fontSize: '0.82rem',
                    fontWeight: isSubActive ? 700 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    border: 'none',
                    background: isSubActive ? 'var(--admin-accent)' : 'transparent',
                    color: isSubActive ? '#ffffff' : 'var(--ink-soft)'
                  }}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.7rem',
              padding: '0.7rem 0.95rem',
              borderRadius: '0.75rem',
              fontSize: '0.92rem',
              fontWeight: 600,
              textAlign: 'left',
              cursor: 'pointer',
              border: 'none',
              background: activeTab === 'settings' ? 'var(--admin-accent)' : 'transparent',
              color: activeTab === 'settings' ? '#ffffff' : 'var(--ink)'
            }}
          >
            <Settings size={17} />
            <span>Database & System</span>
          </button>
        </aside>

        {/* Tab Content Area */}
        <main style={{ padding: '2rem clamp(1.25rem, 3.5vw, 3rem)', overflowY: 'auto' }}>
          {alert && (
            <div
              role="status"
              style={{
                background: alert.type === 'error' ? '#fef2f2' : '#ecfdf5',
                border: `1.5px solid ${alert.type === 'error' ? '#fecaca' : '#a7f3d0'}`,
                color: alert.type === 'error' ? '#b91c1c' : '#065f46',
                padding: '0.85rem 1.25rem',
                borderRadius: '1rem',
                marginBottom: '1.5rem',
                fontSize: '0.92rem',
                fontWeight: 600
              }}
            >
              {alert.text}
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div>
              <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontFamily: 'var(--display)', fontSize: '2.2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                  Overview & Studio Health
                </h2>
                <p style={{ color: 'var(--ink-soft)', margin: '0.35rem 0 0' }}>
                  Real-time inquiries, bookings, subscribers, and published CMS items.
                </p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '1.15rem', marginBottom: '2.25rem' }}>
                <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', padding: '1.4rem', borderRadius: '1.2rem' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 600 }}>Total Inquiries</span>
                  <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 800, marginTop: '0.2rem' }}>
                    {inquiries.length || stats.inquiriesCount}
                  </div>
                </div>

                <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', padding: '1.4rem', borderRadius: '1.2rem' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 600 }}>Pending Inquiries</span>
                  <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 800, color: '#b45309', marginTop: '0.2rem' }}>
                    {inquiries.filter(i => i.status === 'new' || i.status === 'in_review').length}
                  </div>
                </div>

                <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', padding: '1.4rem', borderRadius: '1.2rem' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 600 }}>Call Bookings</span>
                  <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 800, color: 'var(--admin-accent)', marginTop: '0.2rem' }}>
                    {bookings.length || stats.bookingsCount}
                  </div>
                </div>

                <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', padding: '1.4rem', borderRadius: '1.2rem' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 600 }}>Subscribers</span>
                  <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 800, color: '#065f46', marginTop: '0.2rem' }}>
                    {subscribers.length || stats.subscribersCount}
                  </div>
                </div>

                <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', padding: '1.4rem', borderRadius: '1.2rem' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)', fontWeight: 600 }}>CMS Portfolio Items</span>
                  <div style={{ fontFamily: 'var(--display)', fontSize: '2.6rem', fontWeight: 800, marginTop: '0.2rem' }}>
                    {liveProjectsCount}
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', borderRadius: '1.5rem', padding: '1.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.2rem' }}>
                  <h3 style={{ fontFamily: 'var(--display)', fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
                    Recent Client Inquiries
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--admin-accent)', cursor: 'pointer' }}
                  >
                    View All →
                  </button>
                </div>

                {inquiries.length === 0 ? (
                  <p style={{ color: 'var(--ink-soft)', margin: 0 }}>No inquiries submitted yet.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.75rem' }}>
                    {inquiries.slice(0, 5).map(inq => (
                      <div key={inq.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.8rem 1rem', background: 'var(--paper)', borderRadius: '0.75rem' }}>
                        <div>
                          <strong>{inq.name}</strong> <span style={{ color: 'var(--ink-soft)', fontSize: '0.85rem' }}>({inq.email})</span>
                          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
                            {inq.message?.length > 100 ? `${inq.message.slice(0, 100)}...` : inq.message}
                          </p>
                        </div>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '999px', background: inq.status === 'new' ? '#fef3c7' : '#e5e7eb', color: inq.status === 'new' ? '#92400e' : '#111827' }}>
                          {inq.status || 'new'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: INQUIRIES */}
          {activeTab === 'inquiries' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--display)', fontSize: '2.2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                    Client Inquiries
                  </h2>
                  <p style={{ color: 'var(--ink-soft)', margin: '0.35rem 0 0' }}>
                    Project inquiries submitted via the website contact form.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={loadBackendData}
                  disabled={loadingData}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '999px',
                    border: '1.5px solid var(--line)',
                    background: 'var(--white)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 600
                  }}
                >
                  <RefreshCw size={14} />
                  <span>{loadingData ? 'Refreshing...' : 'Refresh'}</span>
                </button>
              </div>

              <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', background: 'var(--white)', border: '1.5px solid var(--line)', borderRadius: '0.75rem', padding: '0.6rem 1rem' }}>
                <Search size={16} color="var(--ink-soft)" style={{ marginRight: '0.6rem' }} />
                <input
                  type="text"
                  placeholder="Filter by client name, email, or message..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.95rem', color: 'var(--ink)' }}
                />
              </div>

              <div style={{ display: 'grid', gap: '1rem' }}>
                {filteredInquiries.length === 0 ? (
                  <div style={{ background: 'var(--white)', padding: '3rem', textAlign: 'center', borderRadius: '1.25rem', border: '1.5px solid var(--line)' }}>
                    <p style={{ color: 'var(--ink-soft)', margin: 0 }}>No matching inquiries found.</p>
                  </div>
                ) : (
                  filteredInquiries.map(inq => (
                    <div
                      key={inq.id}
                      style={{
                        background: 'var(--white)',
                        border: '1.5px solid var(--line)',
                        borderRadius: '1.25rem',
                        padding: '1.5rem',
                        display: 'grid',
                        gap: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.08rem' }}>{inq.name}</strong>
                          <a href={`mailto:${inq.email}`} style={{ color: 'var(--admin-accent)', marginLeft: '0.6rem', fontSize: '0.9rem', fontWeight: 600 }}>
                            {inq.email}
                          </a>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {['new', 'in_review', 'contacted', 'archived'].map(st => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateInquiryStatus(inq.id, st)}
                              style={{
                                padding: '0.25rem 0.65rem',
                                borderRadius: '999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: 'none',
                                background: inq.status === st ? 'var(--admin-accent)' : 'var(--paper)',
                                color: inq.status === st ? '#fff' : 'var(--ink)'
                              }}
                            >
                              {st}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            aria-label="Delete inquiry"
                            style={{
                              padding: '0.3rem 0.55rem',
                              borderRadius: '999px',
                              background: '#fef2f2',
                              color: '#b91c1c',
                              cursor: 'pointer',
                              border: '1px solid #fecaca',
                              display: 'inline-flex',
                              alignItems: 'center'
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <p style={{ background: 'var(--paper)', padding: '1rem', borderRadius: '0.75rem', margin: 0, fontSize: '0.95rem', lineHeight: 1.55 }}>
                        {inq.message}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                        <span>Service: {inq.service || 'Project Consultation'}</span>
                        <span>{inq.createdAt ? new Date(inq.createdAt).toLocaleString() : 'Recent'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 3: BOOKINGS */}
          {activeTab === 'bookings' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--display)', fontSize: '2.2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                    Discovery Call Bookings
                  </h2>
                  <p style={{ color: 'var(--ink-soft)', margin: '0.35rem 0 0' }}>
                    Scheduled strategy and discovery call requests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadBackendData}
                  disabled={loadingData}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '999px',
                    border: '1.5px solid var(--line)',
                    background: 'var(--white)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 600
                  }}
                >
                  <RefreshCw size={14} />
                  <span>Refresh</span>
                </button>
              </div>

              <div style={{ display: 'grid', gap: '1rem' }}>
                {bookings.length === 0 ? (
                  <div style={{ background: 'var(--white)', padding: '3rem', textAlign: 'center', borderRadius: '1.25rem', border: '1.5px solid var(--line)' }}>
                    <p style={{ color: 'var(--ink-soft)', margin: 0 }}>No booking requests recorded yet.</p>
                  </div>
                ) : (
                  bookings.map(b => (
                    <div key={b.id} style={{ background: 'var(--white)', border: '1.5px solid var(--line)', borderRadius: '1.25rem', padding: '1.5rem', display: 'grid', gap: '0.65rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.08rem' }}>{b.name}</strong>
                          <a href={`mailto:${b.email}`} style={{ color: 'var(--admin-accent)', marginLeft: '0.6rem', fontSize: '0.9rem', fontWeight: 600 }}>
                            {b.email}
                          </a>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {['pending', 'confirmed', 'rescheduled', 'completed'].map(st => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleUpdateBookingStatus(b.id, st)}
                              style={{
                                padding: '0.25rem 0.65rem',
                                borderRadius: '999px',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: 'none',
                                background: b.status === st ? 'var(--admin-accent)' : 'var(--paper)',
                                color: b.status === st ? '#fff' : 'var(--ink)'
                              }}
                            >
                              {st}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleDeleteBooking(b.id)}
                            aria-label="Delete booking"
                            style={{
                              padding: '0.3rem 0.55rem',
                              borderRadius: '999px',
                              background: '#fef2f2',
                              color: '#b91c1c',
                              cursor: 'pointer',
                              border: '1px solid #fecaca',
                              display: 'inline-flex',
                              alignItems: 'center'
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      {b.notes && (
                        <p style={{ background: 'var(--paper)', padding: '0.9rem', borderRadius: '0.75rem', margin: 0, fontSize: '0.92rem' }}>
                          {b.notes}
                        </p>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                        <span>Service: {b.service} {b.preferredDate ? `• Preferred: ${b.preferredDate}` : ''}</span>
                        <span>{b.createdAt ? new Date(b.createdAt).toLocaleString() : 'Recent'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SUBSCRIBERS */}
          {activeTab === 'subscribers' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--display)', fontSize: '2.2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                    Newsletter Subscribers
                  </h2>
                  <p style={{ color: 'var(--ink-soft)', margin: '0.35rem 0 0' }}>
                    Audience members subscribed through the Footer newsletter form (persisted in PostgreSQL).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadBackendData}
                  disabled={loadingData}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '999px',
                    border: '1.5px solid var(--line)',
                    background: 'var(--white)',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 600
                  }}
                >
                  <RefreshCw size={14} />
                  <span>Refresh</span>
                </button>
              </div>

              <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', borderRadius: '1.25rem', overflow: 'hidden' }}>
                {subscribers.length === 0 ? (
                  <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--ink-soft)' }}>
                    No newsletter subscriptions recorded yet.
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.95rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--paper)', borderBottom: '1.5px solid var(--line)' }}>
                        <th style={{ padding: '0.9rem 1.25rem' }}>Email</th>
                        <th style={{ padding: '0.9rem 1.25rem' }}>Date Subscribed</th>
                        <th style={{ padding: '0.9rem 1.25rem' }}>Status</th>
                        <th style={{ padding: '0.9rem 1.25rem', textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.map((sub, idx) => {
                        const rawDate = sub.subscribedAt || sub.createdAt;
                        return (
                          <tr key={sub.id || idx} style={{ borderBottom: '1px solid var(--line)' }}>
                            <td style={{ padding: '0.9rem 1.25rem', fontWeight: 600 }}>{sub.email || sub}</td>
                            <td style={{ padding: '0.9rem 1.25rem', color: 'var(--ink-soft)' }}>
                              {rawDate ? new Date(rawDate).toLocaleString() : 'Active'}
                            </td>
                            <td style={{ padding: '0.9rem 1.25rem' }}>
                              <span style={{ background: '#ecfdf5', color: '#065f46', padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
                                Subscribed
                              </span>
                            </td>
                            <td style={{ padding: '0.9rem 1.25rem', textAlign: 'right' }}>
                              {sub.id && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubscriber(sub.id)}
                                  aria-label={`Remove ${sub.email}`}
                                  style={{
                                    padding: '0.3rem 0.55rem',
                                    borderRadius: '999px',
                                    background: '#fef2f2',
                                    color: '#b91c1c',
                                    border: '1px solid #fecaca',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: CMS STUDIO */}
          {activeTab === 'cms' && (
            <CmsMasterEditor
              cmsData={cmsData}
              setCmsData={setCmsData}
              onPublish={handlePublishCms}
              publishing={cmsPublishing}
              saveAlert={alert}
              activeSection={cmsSection}
              onSectionChange={setCmsSection}
            />
          )}

          {/* TAB 6: SYSTEM */}
          {activeTab === 'settings' && (
            <div>
              <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontFamily: 'var(--display)', fontSize: '2.2rem', fontWeight: 700, margin: 0, letterSpacing: '-0.03em' }}>
                  System Architecture & Database
                </h2>
                <p style={{ color: 'var(--ink-soft)', margin: '0.35rem 0 0' }}>
                  Infrastructure, storage engine, and production environment metrics.
                </p>
              </div>

              <div style={{ background: 'var(--white)', border: '1.5px solid var(--line)', borderRadius: '1.25rem', padding: '1.8rem' }}>
                <h3 style={{ fontFamily: 'var(--display)', fontSize: '1.2rem', fontWeight: 700, marginBottom: '1rem' }}>
                  Production Deployment Health
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                  <div style={{ background: 'var(--paper)', padding: '1rem', borderRadius: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>Production Domain</span>
                    <p style={{ margin: '0.2rem 0 0', fontWeight: 700 }}>codexplus.site</p>
                  </div>
                  <div style={{ background: 'var(--paper)', padding: '1rem', borderRadius: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>Storage Engine</span>
                    <p style={{ margin: '0.2rem 0 0', fontWeight: 700 }}>PostgreSQL + Media Uploads Engine</p>
                  </div>
                  <div style={{ background: 'var(--paper)', padding: '1rem', borderRadius: '0.75rem' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>API Prefix</span>
                    <p style={{ margin: '0.2rem 0 0', fontWeight: 700 }}>/api (Authenticated Admin & Live CMS)</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
