import React, { useState } from 'react';
import { Routes, Route, NavLink, useLocation, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  GraduationCap,
  FileText,
  Calendar,
  BookOpen,
  MessageSquare,
  UserCircle,
  LogOut,
  Key,
  User as UserIcon,
  ChevronDown,
  ShieldCheck,
  Menu,
  X,
  Package,
  Mail,
  Bell,
  BellRing,
  Clock,
  Phone,
  ExternalLink,
  UserCheck
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import RawLeads from './pages/RawLeads';
import Enquiries from './pages/Enquiries';
import Courses from './pages/Courses';
import FollowUp from './pages/FollowUp';
import LeadDetail from './pages/LeadDetail';
import Services from './pages/Services';
import Login from './pages/Login';
import Profile from './pages/Profile';
import PasswordReset from './pages/PasswordReset';
import AdminManagement from './pages/AdminManagement';
import GmailIntegrationModal, { GmailLogo, GMAIL_STORAGE_KEY } from './components/GmailIntegrationModal';
import { downloadPageAsPDF } from './utils/pdfExport';
import axios from 'axios';
import { API_BASE_URL, STORAGE_BASE_URL } from './config/api';

// Axios Request Interceptor: Attach current bearer token dynamically
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Axios Response Interceptor: Automatically handle 401 Unauthorized
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('shridatta_admin_auth');
      localStorage.removeItem('edmoov_admin_auth');
      localStorage.removeItem('user');
      delete axios.defaults.headers.common['Authorization'];
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Synthesized audio alert chime for follow-up notifications
const playAudioChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.35, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.18); // A5
    gain2.gain.setValueAtTime(0.35, now + 0.18);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.7);
  } catch (err) {
    console.warn('Audio chime warning:', err);
  }
};

// Dispatch Windows native popup notification via Service Worker
const triggerWindowsNotification = async (title, options = {}) => {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const defaultOptions = {
    icon: '/logo-transparent.png',
    badge: '/logo-transparent.png',
    requireInteraction: true,
    vibrate: [200, 100, 200],
    ...options
  };

  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, defaultOptions);
        return true;
      }
    } catch (err) {
      console.warn('SW showNotification error:', err);
    }
  }

  try {
    const notif = new Notification(title, defaultOptions);
    notif.onclick = () => {
      window.focus();
      if (defaultOptions.data?.url) {
        window.location.href = defaultOptions.data.url;
      }
      notif.close();
    };
    return true;
  } catch (err) {
    console.warn('window.Notification error:', err);
    return false;
  }
};

function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const hasToken = Boolean(localStorage.getItem('auth_token'));
    const hasAuthFlag = localStorage.getItem('shridatta_admin_auth') === 'true' || localStorage.getItem('edmoov_admin_auth') === 'true';
    return hasToken && hasAuthFlag;
  });

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isGmailModalOpen, setIsGmailModalOpen] = useState(false);
  const [gmailRecipient, setGmailRecipient] = useState('');
  const [integratedGmail, setIntegratedGmail] = useState(() => {
    try {
      const saved = localStorage.getItem(GMAIL_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse integrated Gmail:', e);
    }
    return null;
  });
  const [logoUrl, setLogoUrl] = useState(() => localStorage.getItem('shridatta_logo') || '/logo-transparent.png');
  const [companyName, setCompanyName] = useState(() => {
    const saved = localStorage.getItem('shridatta_company_name');
    return saved !== null ? saved : 'SHRI DATTA';
  });
  const [companySubtitle, setCompanySubtitle] = useState(() => {
    const saved = localStorage.getItem('shridatta_company_subtitle');
    return saved !== null ? saved : 'INDUSTRIES';
  });
  const [globalReminderToast, setGlobalReminderToast] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
  });
  const location = useLocation();
  const navigate = useNavigate();

  // Close mobile menu on route change
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Register Service Worker for native Windows popup push notifications
  React.useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('[Shri Datta CRM] Windows Notification Service Worker registered:', reg.scope);
        })
        .catch((err) => {
          console.warn('[Shri Datta CRM] Service Worker registration failed:', err);
        });
    }
  }, []);

  // Global background interval to monitor follow-up reminders across all CRM pages
  React.useEffect(() => {
    const checkGlobalReminders = () => {
      const STORAGE_KEY = 'shridatta_pipeline_reminders';
      let savedReminders = {};
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) savedReminders = JSON.parse(stored);
      } catch (e) {
        return;
      }

      if (!savedReminders || typeof savedReminders !== 'object') return;

      const now = new Date();
      const nowTimestamp = now.getTime();
      let hasChanges = false;

      for (const [leadId, rem] of Object.entries(savedReminders)) {
        if (!rem || rem.isCompleted || rem.notified) continue;

        const remDateTime = `${rem.reminderDate}T${rem.reminderTime}:00`;
        const remTimestamp = new Date(remDateTime).getTime();

        if (!isNaN(remTimestamp) && nowTimestamp >= remTimestamp) {
          // 1. Play audible chime alert
          playAudioChime();

          // 2. Dispatch native Windows desktop popup notification (Action Center toast)
          triggerWindowsNotification(`⏰ Follow-up Due: ${rem.leadName || 'Client Deal'}`, {
            body: `Scheduled: ${rem.reminderDate} @ ${rem.reminderTime}\nAgenda: ${rem.note || 'Follow-up is due for this client.'}\nPhone: ${rem.phone || '-'}`,
            tag: `shridatta-reminder-${leadId}-${rem.reminderDate}-${rem.reminderTime}`,
            data: { url: `/leads/${leadId}`, leadId }
          });

          // 3. Show floating in-app banner on whatever page user is viewing
          setGlobalReminderToast({
            id: leadId,
            leadId,
            leadName: rem.leadName || 'Client Deal',
            reminderDate: rem.reminderDate,
            reminderTime: rem.reminderTime,
            note: rem.note || 'Scheduled follow-up is due now.',
            phone: rem.phone || '',
            email: rem.email || ''
          });

          // Mark as notified so it only fires once
          savedReminders[leadId] = { ...rem, notified: true };
          hasChanges = true;
        }
      }

      if (hasChanges) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedReminders));
        window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: savedReminders }));
      }
    };

    // Run immediately and every 4 seconds continuously across all CRM pages
    checkGlobalReminders();
    const intervalId = setInterval(checkGlobalReminders, 4000);
    return () => clearInterval(intervalId);
  }, []);

  // Listen for global open email event
  React.useEffect(() => {
    const handleOpenEmail = (e) => {
      if (e.detail?.email) {
        setGmailRecipient(e.detail.email);
      }
      setIsGmailModalOpen(true);
    };
    window.addEventListener('shridatta_open_email', handleOpenEmail);
    return () => window.removeEventListener('shridatta_open_email', handleOpenEmail);
  }, []);

  // Listen for logo & branding changes dispatched by Profile page, and sync from backend
  React.useEffect(() => {
    const handleLogoChange = (e) => {
      setLogoUrl(e.detail || '/logo-transparent.png');
    };
    const handleBrandingChange = (e) => {
      if (e.detail) {
        if (e.detail.company_name !== undefined) setCompanyName(e.detail.company_name ?? '');
        if (e.detail.company_subtitle !== undefined) setCompanySubtitle(e.detail.company_subtitle ?? '');
        if (e.detail.company_logo !== undefined) setLogoUrl(e.detail.company_logo || '/logo-transparent.png');
      }
    };
    window.addEventListener('shridatta_logo_changed', handleLogoChange);
    window.addEventListener('shridatta_branding_changed', handleBrandingChange);
    return () => {
      window.removeEventListener('shridatta_logo_changed', handleLogoChange);
      window.removeEventListener('shridatta_branding_changed', handleBrandingChange);
    };
  }, []);

  // Load company branding from backend so all admins/sales persons see updates
  React.useEffect(() => {
    axios.get(`${API_BASE_URL}/company-settings`)
      .then((res) => {
        const data = res.data;
        if (data?.company_name !== undefined) {
          setCompanyName(data.company_name ?? '');
          localStorage.setItem('shridatta_company_name', data.company_name ?? '');
        }
        if (data?.company_subtitle !== undefined) {
          setCompanySubtitle(data.company_subtitle ?? '');
          localStorage.setItem('shridatta_company_subtitle', data.company_subtitle ?? '');
        }
        if (data?.company_logo) {
          setLogoUrl(data.company_logo);
          localStorage.setItem('shridatta_logo', data.company_logo);
        }
        if (data) {
          localStorage.setItem(
            'shridatta_company_details',
            JSON.stringify({
              company_address: data.company_address ?? '',
              company_phone: data.company_phone ?? '',
              company_email: data.company_email ?? '',
              company_gstin: data.company_gstin ?? '',
              company_website: data.company_website ?? '',
              bank_name: data.bank_name ?? '',
              bank_account_name: data.bank_account_name ?? '',
              bank_account_number: data.bank_account_number ?? '',
              bank_ifsc: data.bank_ifsc ?? '',
              upi_id: data.upi_id ?? '',
              payment_qr_image: data.payment_qr_image ?? null
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  // Keep document title synced with dynamic company name
  React.useEffect(() => {
    const fullName = [companyName, companySubtitle].filter(Boolean).join(' ').trim();
    document.title = fullName || 'CRM Portal';
  }, [companyName, companySubtitle]);

  const isSuperAdmin = currentUser?.role === 'super_admin';

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning,';
    if (hour < 18) return 'Good Afternoon,';
    return 'Good Evening,';
  };

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return { subtitle: getGreeting(), title: isSuperAdmin ? 'Super Admin' : 'Admin' };
      case '/raw-leads': return { subtitle: 'Enquiries', title: 'Add Enquiries' };
      case '/enquiries': return { subtitle: 'Lead Pool & Assignment', title: 'Assign Enquiries' };
      case '/clients':
      case '/students': return { subtitle: 'Commercial', title: 'Clients & Accounts' };
      case '/applications': return { subtitle: 'Orders', title: 'Confirmed Work Orders' };
      case '/courses': return { subtitle: 'Catalog', title: 'Products & Equipment' };
      case '/follow-up': return { subtitle: 'CRM Deals', title: 'Sales Pipeline' };
      case '/services': return { subtitle: 'Industrial Services', title: 'Services & Support' };
      case '/profile': return { subtitle: 'Account', title: 'My Profile' };
      case '/password-reset': return { subtitle: 'Security', title: 'Password Reset' };
      case '/admins': return { subtitle: 'System Control', title: 'Manage User' };
      default:
        if (location.pathname.startsWith('/leads/') || location.pathname.startsWith('/lead/')) {
          return { subtitle: 'CRM Deals', title: 'Lead & Deal Details' };
        }
        return { subtitle: 'Overview', title: 'Dashboard' };
    }
  };

  const pageTitle = getPageTitle();

  const handleLogin = (user) => {
    localStorage.setItem('shridatta_admin_auth', 'true');
    localStorage.setItem('edmoov_admin_auth', 'true');
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  if (location.pathname === '/login' || location.pathname === '/forgot-password') {
    return <Login onLogin={handleLogin} initialMode={location.pathname === '/forgot-password' ? 'forgot' : 'login'} />;
  }

  return (
    <ProtectedRoute isAuthenticated={isAuthenticated}>
      <div className="app-container">
        {/* STICKY NAV SECTION */}
        <nav className="nav-bar sticky-nav">
          <div
            className="brand"
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', transition: 'transform 0.2s ease' }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{
              background: '#ffffff',
              padding: '4px 10px',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
              height: '42px',
              minWidth: '42px',
              maxWidth: '130px',
              overflow: 'hidden',
              flexShrink: 0
            }}>
              <img
                src={logoUrl}
                alt={companyName || 'Company Logo'}
                style={{ height: '100%', width: 'auto', maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                onError={(e) => { e.currentTarget.src = '/logo-transparent.png'; }}
              />
            </div>
            {(companyName || companySubtitle) && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {companyName && (
                  <span style={{ color: '#ffffff', fontWeight: 800, fontSize: '1.05rem', letterSpacing: '0.4px', lineHeight: 1.15 }}>
                    {companyName}
                  </span>
                )}
                {companySubtitle && (
                  <span style={{ color: '#93c5fd', fontWeight: 600, fontSize: '0.7rem', letterSpacing: '1.8px', textTransform: 'uppercase' }}>
                    {companySubtitle}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="nav-links">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} /> Dashboard
            </NavLink>
            <NavLink to="/raw-leads" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <UserCircle size={16} /> Add Enquiries
            </NavLink>
            <NavLink to="/enquiries" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <UserCheck size={16} /> Assign Enquiries
            </NavLink>
            <NavLink to="/follow-up" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <MessageSquare size={16} /> Sales Pipeline
            </NavLink>
            <NavLink to="/clients" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={16} /> Clients
            </NavLink>
            <NavLink to="/courses" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Package size={16} /> Products
            </NavLink>
          </div>

          <div className="user-controls">
            {/* Gmail Integration Button */}
            <button
              type="button"
              onClick={() => setIsGmailModalOpen(true)}
              className="gmail-header-btn"
              title={integratedGmail ? `Integrated Gmail: ${integratedGmail.email}` : 'Integrate your Gmail with the CRM'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: integratedGmail ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.1)',
                border: integratedGmail ? '1.5px solid rgba(255, 255, 255, 0.35)' : '1px solid rgba(255, 255, 255, 0.2)',
                padding: '0.32rem 0.75rem',
                borderRadius: '99px',
                color: 'white',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: 600,
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                backdropFilter: 'blur(8px)',
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = integratedGmail ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
                flexShrink: 0
              }}>
                <GmailLogo size={14} />
              </div>
              <span className="hide-mobile" style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {integratedGmail ? integratedGmail.email.split('@')[0] : 'Gmail'}
              </span>
              {integratedGmail ? (
                <span 
                  style={{ 
                    width: '7px', 
                    height: '7px', 
                    borderRadius: '50%', 
                    background: '#10b981', 
                    boxShadow: '0 0 6px #10b981',
                    flexShrink: 0 
                  }} 
                  title={`Active: ${integratedGmail.email}`} 
                />
              ) : (
                <span style={{ 
                  fontSize: '0.68rem', 
                  background: 'rgba(59, 130, 246, 0.4)', 
                  border: '1px solid rgba(147, 197, 253, 0.4)',
                  padding: '1px 6px', 
                  borderRadius: '99px',
                  color: '#bfdbfe'
                }}>
                  Connect
                </span>
              )}
            </button>

            <div style={{ position: 'relative' }}>
              <div
                className="user-profile"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                {/* Avatar: show photo if set, otherwise show UserCircle icon */}
                {currentUser?.avatar ? (
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: '2px solid rgba(255,255,255,0.7)',
                    flexShrink: 0,
                    background: 'linear-gradient(135deg, #ff4500, #ff8c00)'
                  }}>
                    <img
                      src={currentUser.avatar.startsWith('http') ? currentUser.avatar : `${STORAGE_BASE_URL}/${currentUser.avatar}`}
                      alt={currentUser?.name || 'User'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  </div>
                ) : (
                  <UserCircle size={32} color="white" style={{ opacity: 0.9 }} />
                )}
                <div className="user-info hide-mobile" style={{ marginLeft: '0.4rem' }}>
                  <span className="user-name" style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem', letterSpacing: '0.3px' }}>
                    {currentUser?.name || (isSuperAdmin ? 'Super Admin' : 'Admin')}
                  </span>
                </div>
                <ChevronDown size={16} color="white" style={{ marginLeft: '0.4rem', opacity: 0.7 }} />
              </div>

              {isProfileOpen && (
                <>
                  <div
                    className="dropdown-overlay"
                    onClick={() => setIsProfileOpen(false)}
                    style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                  />
                  <div className="profile-dropdown slideUp fadeIn">
                    <div style={{ padding: '0.65rem 1rem', borderBottom: '1px solid #f1f5f9' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' }}>
                        {isSuperAdmin ? 'Super Admin' : 'Admin'}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        @{currentUser?.username || 'admin'}
                      </div>
                    </div>
                    {isSuperAdmin && (
                      <button
                        className="dropdown-item"
                        onClick={() => { setIsProfileOpen(false); navigate('/admins'); }}
                      >
                        <ShieldCheck size={16} /> Manage User
                      </button>
                    )}
                    <button
                      className="dropdown-item"
                      onClick={() => { setIsProfileOpen(false); navigate('/profile'); }}
                    >
                      <UserIcon size={16} /> My Profile
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={() => { setIsProfileOpen(false); setIsGmailModalOpen(true); }}
                    >
                      <Mail size={16} /> Gmail Integration
                    </button>
                    <button
                      className="dropdown-item"
                      onClick={() => { setIsProfileOpen(false); navigate('/password-reset'); }}
                    >
                      <Key size={16} /> Password Reset
                    </button>
                    <div className="dropdown-divider"></div>
                    <button
                      className="dropdown-item text-danger"
                      onClick={async () => {
                        setIsProfileOpen(false);
                        try {
                          await axios.post(`${API_BASE_URL}/logout`);
                        } catch (e) {
                          console.error('Logout error', e);
                        }
                        localStorage.removeItem('shridatta_admin_auth');
                        localStorage.removeItem('edmoov_admin_auth');
                        localStorage.removeItem('auth_token');
                        localStorage.removeItem('user');
                        delete axios.defaults.headers.common['Authorization'];
                        setCurrentUser(null);
                        setIsAuthenticated(false);
                      }}
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <button
              className="icon-btn mobile-menu-toggle"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </nav>

        {/* Mobile Native App Bottom Sheet Menu */}
        {isMobileMenuOpen && (
          <>
            <div
              className="mobile-bottom-sheet-overlay fadeIn"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="mobile-bottom-sheet slideUpSheet">
              <div className="sheet-drag-handle-bar">
                <div className="sheet-drag-handle"></div>
              </div>

              <div className="sheet-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                    <UserCircle size={26} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                      {isSuperAdmin ? 'Super Admin Portal' : 'Admin Portal'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      @{currentUser?.username || 'admin'} • {currentUser?.email || 'CRM Active'}
                    </div>
                  </div>
                </div>
                <button
                  className="sheet-close-btn"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sheet-section-title">ALL MODULES & CRM</div>
              <div className="sheet-grid-links">
                <NavLink to="/" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
                    <LayoutDashboard size={20} />
                  </div>
                  <span>Dashboard</span>
                </NavLink>

                <NavLink to="/raw-leads" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#fefce8', color: '#ca8a04' }}>
                    <UserCircle size={20} />
                  </div>
                  <span>Add Enquiries</span>
                </NavLink>

                <NavLink to="/enquiries" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                    <UserCheck size={20} />
                  </div>
                  <span>Assign Enquiries</span>
                </NavLink>

                <NavLink to="/follow-up" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#fff7ed', color: '#ea580c' }}>
                    <MessageSquare size={20} />
                  </div>
                  <span>Pipeline</span>
                </NavLink>

                <NavLink to="/clients" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                    <Users size={20} />
                  </div>
                  <span>Clients</span>
                </NavLink>

                <NavLink to="/courses" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#ecfeff', color: '#0891b2' }}>
                    <Package size={20} />
                  </div>
                  <span>Products</span>
                </NavLink>

                {isSuperAdmin && (
                  <NavLink to="/admins" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                    <div className="sheet-item-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
                      <ShieldCheck size={20} />
                    </div>
                    <span>Manage User</span>
                  </NavLink>
                )}
              </div>

              <div className="sheet-section-title" style={{ marginTop: '1.25rem' }}>ACCOUNT & PREFERENCES</div>
              <div className="sheet-list-links">
                <button
                  className="sheet-list-item"
                  onClick={() => { setIsMobileMenuOpen(false); setIsGmailModalOpen(true); }}
                >
                  <Mail size={18} color="#2563eb" />
                  <div style={{ flex: 1 }}>
                    <div>Gmail Integration</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {integratedGmail ? integratedGmail.email : 'Connect any Gmail address'}
                    </div>
                  </div>
                </button>
                <button
                  className="sheet-list-item"
                  onClick={() => { setIsMobileMenuOpen(false); navigate('/profile'); }}
                >
                  <UserIcon size={18} color="#64748b" />
                  <span>My Profile</span>
                </button>
                <button
                  className="sheet-list-item"
                  onClick={() => { setIsMobileMenuOpen(false); navigate('/password-reset'); }}
                >
                  <Key size={18} color="#64748b" />
                  <span>Password Reset</span>
                </button>
                <button
                  className="sheet-list-item danger"
                  onClick={async () => {
                    setIsMobileMenuOpen(false);
                    try {
                      await axios.post(`${API_BASE_URL}/logout`);
                    } catch (e) {
                      console.error('Logout error', e);
                    }
                    localStorage.removeItem('shridatta_admin_auth');
                    localStorage.removeItem('edmoov_admin_auth');
                    localStorage.removeItem('auth_token');
                    localStorage.removeItem('user');
                    delete axios.defaults.headers.common['Authorization'];
                    setCurrentUser(null);
                    setIsAuthenticated(false);
                  }}
                >
                  <LogOut size={18} color="#ef4444" />
                  <span>Log Out of CRM</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* Mobile Native App Bottom Navigation Bar */}
        <nav className="mobile-bottom-nav">
          <NavLink to="/" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/raw-leads" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <UserCircle size={20} />
            <span>Add Enquiries</span>
          </NavLink>
          <NavLink to="/follow-up" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <MessageSquare size={20} />
            <span>Pipeline</span>
          </NavLink>
          <NavLink to="/clients" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <Users size={20} />
            <span>Clients</span>
          </NavLink>
          <button
            type="button"
            className={`mobile-tab-item ${isMobileMenuOpen ? 'active' : ''}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            <Menu size={20} />
            <span>More</span>
          </button>
        </nav>

        <header className={`top-header ${location.pathname === '/' ? 'dashboard-header' : ''}`}>
          <div className="welcome-section">
            <div className="welcome-text">
              <h2>{pageTitle.subtitle}</h2>
              <h1>{pageTitle.title}</h1>
            </div>
          </div>
        </header>

        {/* MAIN CONTENT SECTION */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/raw-leads" element={<RawLeads />} />
            <Route path="/enquiries" element={<Enquiries />} />
            <Route path="/clients" element={<Students />} />
            <Route path="/students" element={<Navigate to="/clients" replace />} />
            <Route path="/applications" element={<Students isApplicationsPage={true} />} />
            <Route path="/universities" element={<Navigate to="/" replace />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/follow-up" element={<FollowUp />} />
            <Route path="/leads/:id" element={<LeadDetail />} />
            <Route path="/lead/:id" element={<LeadDetail />} />
            <Route path="/services" element={<Services />} />
            <Route path="/profile" element={<Profile onProfileUpdate={(updatedUser) => setCurrentUser(updatedUser)} />} />
            <Route path="/password-reset" element={<PasswordReset />} />
            <Route path="/admins" element={isSuperAdmin ? <AdminManagement /> : <Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Gmail Integration Modal */}
        <GmailIntegrationModal
          isOpen={isGmailModalOpen}
          initialRecipient={gmailRecipient}
          onClose={() => {
            setIsGmailModalOpen(false);
            setGmailRecipient('');
          }}
          onIntegrationUpdate={(updated) => setIntegratedGmail(updated)}
        />

        {/* Global Floating Follow-up Notification Toast Banner */}
        {globalReminderToast && (
          <div
            style={{
              position: 'fixed',
              bottom: '1.5rem',
              right: '1.5rem',
              maxWidth: '430px',
              width: 'calc(100vw - 3rem)',
              background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
              color: '#ffffff',
              padding: '1.25rem 1.35rem',
              borderRadius: '16px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.14), 0 0 25px rgba(99, 102, 241, 0.35)',
              zIndex: 999999,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              animation: 'slideInUp 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
              borderLeft: '5px solid #6366f1'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '12px',
                  background: 'rgba(99, 102, 241, 0.25)',
                  border: '1px solid rgba(129, 140, 248, 0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#818cf8',
                  flexShrink: 0
                }}>
                  <BellRing size={22} className="animate-pulse" />
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.9px', color: '#94a3b8', fontWeight: 700 }}>
                    Follow-up Alert Due Now
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', lineHeight: 1.25 }}>
                    {globalReminderToast.leadName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGlobalReminderToast(null)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => { e.currentTarget.style.color = '#fff'; e.currentTarget.style.background = 'rgba(255,255,255,0.2)'; }}
                onMouseOut={(e) => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{
              background: 'rgba(0, 0, 0, 0.3)',
              padding: '0.75rem 0.95rem',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              fontSize: '0.86rem',
              color: '#e2e8f0',
              lineHeight: 1.45
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#38bdf8', fontSize: '0.78rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                <Clock size={13} /> Scheduled: {globalReminderToast.reminderDate} @ {globalReminderToast.reminderTime}
              </div>
              <div>{globalReminderToast.note}</div>
              {globalReminderToast.phone && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#94a3b8', fontSize: '0.78rem', marginTop: '0.4rem' }}>
                  <Phone size={13} /> {globalReminderToast.phone}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => {
                  navigate(`/leads/${globalReminderToast.leadId}`);
                  setGlobalReminderToast(null);
                }}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  background: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(79, 70, 229, 0.4)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <ExternalLink size={15} /> Open Deal Details
              </button>
              <button
                type="button"
                onClick={() => setGlobalReminderToast(null)}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#cbd5e1',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}

export default App;
