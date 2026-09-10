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
  X
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import RawLeads from './pages/RawLeads';
import Universities from './pages/Universities';
import Courses from './pages/Courses';
import FollowUp from './pages/FollowUp';
import Services from './pages/Services';
import Login from './pages/Login';
import Profile from './pages/Profile';
import PasswordReset from './pages/PasswordReset';
import AdminManagement from './pages/AdminManagement';
import { downloadPageAsPDF } from './utils/pdfExport';
import axios from 'axios';
import { API_BASE_URL } from './config/api';

// Set axios default header if token exists
const token = localStorage.getItem('auth_token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

function ProtectedRoute({ isAuthenticated, children }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('edmoov_admin_auth') === 'true';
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
  const location = useLocation();
  const navigate = useNavigate();

  // Close mobile menu on route change
  React.useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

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
      case '/raw-leads': return { subtitle: 'Overview', title: 'Raw Leads' };
      case '/students': return { subtitle: 'Overview', title: 'Applicants' };
      case '/universities': return { subtitle: 'Overview', title: 'Universities' };
      case '/applications': return { subtitle: 'Overview', title: 'Approved Applications' };
      case '/courses': return { subtitle: 'Overview', title: 'Courses' };
      case '/follow-up': return { subtitle: 'Overview', title: 'Lead Management' };
      case '/services': return { subtitle: 'Overview', title: 'Services' };
      case '/profile': return { subtitle: 'Account', title: 'My Profile' };
      case '/password-reset': return { subtitle: 'Security', title: 'Password Reset' };
      case '/admins': return { subtitle: 'System Control', title: 'Admin Management' };
      default: return { subtitle: 'Overview', title: 'Dashboard' };
    }
  };

  const pageTitle = getPageTitle();

  const handleLogin = (user) => {
    localStorage.setItem('edmoov_admin_auth', 'true');
    setCurrentUser(user);
    setIsAuthenticated(true);
  };

  if (location.pathname === '/login') {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <ProtectedRoute isAuthenticated={isAuthenticated}>
      <div className="app-container">
        {/* STICKY NAV SECTION */}
        <nav className="nav-bar sticky-nav">
          <div
            className="brand"
            onClick={() => navigate('/')}
            style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', transition: 'transform 0.2s ease' }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <svg width="72" height="72" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M25 15 H75 V30 H45 V45 H70 V60 H45 V75 H75 V90 H25 Z" fill="#ff4500" />
              <path d="M10 70 Q 40 -10 90 20 Q 50 10 10 70 Z" fill="#facc15" />
              <path d="M40 50 Q 70 25 95 35 Q 70 40 40 50 Z" fill="#3b82f6" />
            </svg>
          </div>

          <div className="nav-links">
            <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={16} /> Dashboard
            </NavLink>
            <NavLink to="/raw-leads" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <UserCircle size={16} /> Raw lead
            </NavLink>
            <NavLink to="/follow-up" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <MessageSquare size={16} /> Lead Management
            </NavLink>
            <NavLink to="/students" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Users size={16} /> Applicants
            </NavLink>
            <NavLink to="/universities" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <Briefcase size={16} /> Universities
            </NavLink>
            <NavLink to="/courses" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <BookOpen size={16} /> Courses
            </NavLink>
          </div>

          <div className="user-controls">
            <div style={{ position: 'relative' }}>
              <div
                className="user-profile"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <UserCircle size={32} color="white" style={{ opacity: 0.9 }} />
                <div className="user-info hide-mobile" style={{ marginLeft: '0.4rem' }}>
                  <span className="user-name" style={{ color: 'white', fontWeight: 600, fontSize: '0.9rem', letterSpacing: '0.3px' }}>
                    {isSuperAdmin ? 'Super Admin' : 'Admin'}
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
                        <ShieldCheck size={16} /> Admins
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
                  <span>Raw Leads</span>
                </NavLink>

                <NavLink to="/follow-up" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#fff7ed', color: '#ea580c' }}>
                    <MessageSquare size={20} />
                  </div>
                  <span>Pipeline</span>
                </NavLink>

                <NavLink to="/students" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
                    <Users size={20} />
                  </div>
                  <span>Applicants</span>
                </NavLink>

                <NavLink to="/universities" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                    <Briefcase size={20} />
                  </div>
                  <span>Universities</span>
                </NavLink>

                <NavLink to="/courses" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                  <div className="sheet-item-icon" style={{ background: '#ecfeff', color: '#0891b2' }}>
                    <BookOpen size={20} />
                  </div>
                  <span>Courses</span>
                </NavLink>

                {isSuperAdmin && (
                  <NavLink to="/admins" className={({ isActive }) => `sheet-grid-item ${isActive ? 'active' : ''}`}>
                    <div className="sheet-item-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>
                      <ShieldCheck size={20} />
                    </div>
                    <span>Admins</span>
                  </NavLink>
                )}
              </div>

              <div className="sheet-section-title" style={{ marginTop: '1.25rem' }}>ACCOUNT & PREFERENCES</div>
              <div className="sheet-list-links">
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
            <span>Raw Leads</span>
          </NavLink>
          <NavLink to="/follow-up" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <MessageSquare size={20} />
            <span>Pipeline</span>
          </NavLink>
          <NavLink to="/students" className={({ isActive }) => `mobile-tab-item ${isActive ? 'active' : ''}`}>
            <Users size={20} />
            <span>Applicants</span>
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
            <Route path="/students" element={<Students />} />
            <Route path="/applications" element={<Students isApplicationsPage={true} />} />
            <Route path="/universities" element={<Universities />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/follow-up" element={<FollowUp />} />
            <Route path="/services" element={<Services />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/password-reset" element={<PasswordReset />} />
            <Route path="/admins" element={isSuperAdmin ? <AdminManagement /> : <Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </ProtectedRoute>
  );
}

export default App;
