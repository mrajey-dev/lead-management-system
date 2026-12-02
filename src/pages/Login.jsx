import React, { useState, useEffect } from 'react';
import {
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  Factory,
  Cpu,
  Boxes,
  Sparkles,
  Key,
  Mail,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

export default function Login({ onLogin, initialMode = 'login' }) {
  // Primary Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Mode: 'login' | 'forgot'
  const [mode, setMode] = useState(initialMode);

  // Forgot Password flow state
  // Steps: 'request' | 'otp' | 'reset' | 'success'
  const [forgotStep, setForgotStep] = useState('request');
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [branding, setBranding] = useState(() => {
    const savedName = localStorage.getItem('shridatta_company_name');
    const savedSub = localStorage.getItem('shridatta_company_subtitle');
    return {
      company_name: savedName !== null ? savedName : 'SHRI DATTA',
      company_subtitle: savedSub !== null ? savedSub : 'INDUSTRIES',
      company_logo: localStorage.getItem('shridatta_logo') || '/logo-transparent.png'
    };
  });

  useEffect(() => {
    axios.get(`${API_BASE_URL}/company-settings`)
      .then((res) => {
        if (res.data) {
          setBranding({
            company_name: res.data.company_name ?? '',
            company_subtitle: res.data.company_subtitle ?? '',
            company_logo: res.data.company_logo || '/logo-transparent.png'
          });
        }
      })
      .catch(() => {});
  }, []);

  const fullCompanyName = [branding.company_name, branding.company_subtitle].filter(Boolean).join(' ').trim();

  // Countdown for OTP resend
  useEffect(() => {
    let timer = null;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [resendTimer]);

  // Standard Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const cleanUsername = username.trim();

    try {
      const response = await axios.post(`${API_BASE_URL}/login`, {
        username: cleanUsername,
        password
      });

      const data = response.data;
      if (data.access_token) {
        localStorage.setItem('auth_token', data.access_token);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('shridatta_admin_auth', 'true');
        localStorage.setItem('edmoov_admin_auth', 'true');
        axios.defaults.headers.common['Authorization'] = `Bearer ${data.access_token}`;
        if (onLogin) {
          onLogin(data.user);
        }
        navigate('/');
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Login failed. Please check your credentials and try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: Send OTP to registered email
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (!forgotIdentifier.trim()) {
      setForgotError('Please enter your registered username or email.');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    setForgotSuccess('');

    try {
      const res = await axios.post(`${API_BASE_URL}/forgot-password/send-otp`, {
        identifier: forgotIdentifier.trim()
      });

      setMaskedEmail(res.data.masked_email || res.data.identifier);
      setForgotSuccess(res.data.message || 'OTP sent successfully!');
      setForgotStep('otp');
      setResendTimer(60); // 60s cooldown for resend
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send OTP. Please check your username/email.';
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setForgotError('Please enter the full 6-digit OTP code.');
      return;
    }

    setForgotLoading(true);
    setForgotError('');
    setForgotSuccess('');

    try {
      const res = await axios.post(`${API_BASE_URL}/forgot-password/verify-otp`, {
        identifier: forgotIdentifier.trim(),
        otp: cleanOtp
      });

      setForgotSuccess(res.data.message || 'OTP verified successfully!');
      setForgotStep('reset');
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid or expired OTP. Please try again.';
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 3: Reset password with verified OTP
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');

    if (newPassword.length < 6) {
      setForgotError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError('Password confirmation does not match.');
      return;
    }

    setForgotLoading(true);
    setForgotSuccess('');

    try {
      const res = await axios.post(`${API_BASE_URL}/forgot-password/reset`, {
        identifier: forgotIdentifier.trim(),
        otp: otp.trim(),
        password: newPassword,
        password_confirmation: confirmPassword
      });

      setForgotSuccess(res.data.message || 'Password reset successfully!');
      setForgotStep('success');
      // Pre-fill username for effortless login
      setUsername(forgotIdentifier.trim());
      setPassword('');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reset password. Please try again.';
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="awesome-login-page">
      {/* Background ambient lighting orbs */}
      <div className="ambient-orb orb-1"></div>
      <div className="ambient-orb orb-2"></div>
      <div className="ambient-orb orb-3"></div>

      <div className="login-card-container">
        {/* Left Showcase: Industrial Hero & Branding */}
        <div className="hero-showcase-panel">
          <div className="hero-bg-image" style={{ backgroundImage: `url('/login-bg.jpg')` }}></div>
          <div className="hero-gradient-overlay"></div>

          <div className="hero-content">
            {/* Top Brand Header */}
            <div className="hero-brand-card">
              <img
                src={branding.company_logo || '/logo-transparent.png'}
                alt={fullCompanyName}
                className="hero-logo-img"
                onError={(e) => { e.currentTarget.src = '/logo-transparent.png'; }}
              />
            </div>

            <div className="hero-copy">
              <div className="enterprise-badge">
                <Sparkles size={14} className="badge-sparkle" />
                <span>Next-Gen Industrial ERP</span>
              </div>
              <h1 className="hero-title">
                Precision Engineering <br />
                <span className="gradient-text">Operations & CRM</span>
              </h1>
              <p className="hero-description">
                Centralized platform for manufacturing workflows, plant management, product inventories, and high-velocity client relations.
              </p>
            </div>

            {/* Feature Highlights Grid */}
            <div className="feature-cards-grid">
              <div className="feature-pill">
                <div className="feature-icon-wrapper">
                  <Factory size={18} />
                </div>
                <div>
                  <div className="feature-title">Plant & Fabrication</div>
                  <div className="feature-sub">End-to-end tracking</div>
                </div>
              </div>

              <div className="feature-pill">
                <div className="feature-icon-wrapper">
                  <Boxes size={18} />
                </div>
                <div>
                  <div className="feature-title">Product Catalog</div>
                  <div className="feature-sub">Inventory & specs</div>
                </div>
              </div>

              <div className="feature-pill">
                <div className="feature-icon-wrapper">
                  <Cpu size={18} />
                </div>
                <div>
                  <div className="feature-title">Intelligent CRM</div>
                  <div className="feature-sub">Real-time pipeline</div>
                </div>
              </div>
            </div>

            {/* Live Operational Badge */}
            <div className="hero-footer-status">
              <span className="status-indicator">
                <span className="status-ping"></span>
                <span className="status-dot"></span>
              </span>
              <span className="status-text">Production Cloud System • Secure & Active</span>
            </div>
          </div>
        </div>

        {/* Right Form: Login / Forgot Password Panel */}
        <div className="form-portal-panel">
          <div className="portal-inner">
            
            {/* ========================================================
                VIEW A: STANDARD LOGIN VIEW
               ======================================================== */}
            {mode === 'login' ? (
              <>
                {/* Header */}
                <div className="portal-header">
                  <div className="mobile-brand-wrapper">
                    <img
                      src={branding.company_logo || '/logo-transparent.png'}
                      alt={fullCompanyName}
                      className="mobile-logo-img"
                      onError={(e) => { e.currentTarget.src = '/logo-transparent.png'; }}
                    />
                  </div>

                  <div className="portal-tag">
                    <ShieldCheck size={15} />
                    <span>Super Admin & Sales Portal</span>
                  </div>

                  <h2 className="portal-title">Welcome Back</h2>
                  <p className="portal-subtitle">Sign in to manage {fullCompanyName ? `${fullCompanyName} ` : ''}workspace</p>
                </div>

                {/* Form */}
                <form onSubmit={handleLogin} className="portal-form">
                  <div className="input-group">
                    <label className="input-label" htmlFor="login-username">Username or Email</label>
                    <div className="input-field-box">
                      <User className="field-icon" size={19} />
                      <input
                        id="login-username"
                        type="text"
                        placeholder="Username or email (e.g. prasad)"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoComplete="username"
                        required
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <div className="label-row">
                      <label className="input-label" htmlFor="login-password">Password</label>
                      <button
                        type="button"
                        className="forgot-password-link"
                        onClick={() => {
                          setMode('forgot');
                          setForgotStep('request');
                          setForgotIdentifier(username || '');
                          setForgotError('');
                          setForgotSuccess('');
                        }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="input-field-box">
                      <Lock className="field-icon" size={19} />
                      <input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className="password-reveal-btn"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex="-1"
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Error Message */}
                  {error && (
                    <div className="portal-error-banner">
                      <span className="error-dot"></span>
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button
                    type="submit"
                    className={`portal-submit-btn ${isLoading ? 'btn-loading' : ''}`}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="submit-loading-content">
                        <span className="spinner-ring"></span>
                        <span>Authenticating Workspace...</span>
                      </span>
                    ) : (
                      <span className="submit-content">
                        <span>Sign In to Dashboard</span>
                        <ArrowRight size={18} className="submit-arrow" />
                      </span>
                    )}
                  </button>
                </form>
              </>
            ) : (
              /* ========================================================
                  VIEW B: FORGOT PASSWORD & OTP VERIFICATION FLOW
                 ======================================================== */
              <>
                <div style={{ marginBottom: '1.25rem' }}>
                  <button
                    type="button"
                    className="back-link-btn"
                    onClick={() => {
                      setMode('login');
                      setError('');
                      setForgotError('');
                    }}
                  >
                    <ArrowLeft size={16} /> Back to Sign In
                  </button>
                </div>

                <div className="portal-header" style={{ marginBottom: '1.25rem' }}>
                  <div style={{ marginBottom: '0.6rem' }}>
                    <span className="otp-step-indicator">
                      <Key size={13} />
                      {forgotStep === 'request' && 'Step 1: Account Lookup'}
                      {forgotStep === 'otp' && 'Step 2: Enter OTP'}
                      {forgotStep === 'reset' && 'Step 3: New Password'}
                      {forgotStep === 'success' && 'Reset Complete'}
                    </span>
                  </div>

                  <h2 className="portal-title" style={{ fontSize: '1.65rem' }}>
                    {forgotStep === 'request' && 'Forgot Password'}
                    {forgotStep === 'otp' && 'Enter Verification OTP'}
                    {forgotStep === 'reset' && 'Set New Password'}
                    {forgotStep === 'success' && 'Password Changed!'}
                  </h2>
                  <p className="portal-subtitle" style={{ fontSize: '0.88rem' }}>
                    {forgotStep === 'request' && 'Enter your registered username or email. We will send a 6-digit OTP to your registered email address.'}
                    {forgotStep === 'otp' && (
                      <>
                        We sent a 6-digit OTP code to <strong style={{ color: '#0f172a' }}>{maskedEmail || 'your email'}</strong>. Enter it below to proceed.
                      </>
                    )}
                    {forgotStep === 'reset' && 'Create a strong, secure new password for your account.'}
                    {forgotStep === 'success' && 'Your account password has been updated. You can now log in.'}
                  </p>
                </div>

                {/* Status Banners */}
                {forgotError && (
                  <div className="portal-error-banner" style={{ marginBottom: '1.2rem' }}>
                    <span className="error-dot"></span>
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotSuccess && forgotStep !== 'success' && (
                  <div className="portal-success-banner" style={{ marginBottom: '1.2rem' }}>
                    <span className="success-dot"></span>
                    <span>{forgotSuccess}</span>
                  </div>
                )}

                {/* STEP 1: REQUEST OTP */}
                {forgotStep === 'request' && (
                  <form onSubmit={handleSendOtp} className="portal-form">
                    <div className="input-group">
                      <label className="input-label" htmlFor="forgot-identifier">Registered Username or Email</label>
                      <div className="input-field-box">
                        <Mail className="field-icon" size={19} />
                        <input
                          id="forgot-identifier"
                          type="text"
                          placeholder="e.g. prasad or admin@shridatta.com"
                          value={forgotIdentifier}
                          onChange={(e) => setForgotIdentifier(e.target.value)}
                          autoFocus
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className={`portal-submit-btn ${forgotLoading ? 'btn-loading' : ''}`}
                      disabled={forgotLoading}
                      style={{ background: 'linear-gradient(135deg, #ea580c 0%, #ff4500 100%)' }}
                    >
                      {forgotLoading ? (
                        <span className="submit-loading-content">
                          <span className="spinner-ring"></span>
                          <span>Sending OTP to Registered Email...</span>
                        </span>
                      ) : (
                        <span className="submit-content">
                          <span>Send Verification OTP</span>
                          <ArrowRight size={18} className="submit-arrow" />
                        </span>
                      )}
                    </button>
                  </form>
                )}

                {/* STEP 2: ENTER OTP */}
                {forgotStep === 'otp' && (
                  <form onSubmit={handleVerifyOtp} className="portal-form">
                    <div className="input-group">
                      <label className="input-label" htmlFor="otp-input" style={{ textAlign: 'center', display: 'block' }}>
                        Enter 6-Digit Verification Code
                      </label>
                      <div className="otp-box-wrapper">
                        <input
                          id="otp-input"
                          type="text"
                          className="otp-input-field"
                          placeholder="••••••"
                          maxLength={6}
                          inputMode="numeric"
                          value={otp}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setOtp(val);
                            if (forgotError) setForgotError('');
                          }}
                          autoFocus
                          required
                        />
                      </div>
                    </div>

                    {/* Resend / Change Email actions */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginTop: '-0.2rem' }}>
                      <button
                        type="button"
                        onClick={() => { setForgotStep('request'); setOtp(''); setForgotError(''); }}
                        style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        Change Username / Email
                      </button>

                      {resendTimer > 0 ? (
                        <span style={{ color: '#94a3b8' }}>
                          Resend in <strong>{resendTimer}s</strong>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSendOtp()}
                          disabled={forgotLoading}
                          style={{ background: 'none', border: 'none', color: '#ff4500', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          <RefreshCw size={13} /> Resend OTP
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      className={`portal-submit-btn ${forgotLoading ? 'btn-loading' : ''}`}
                      disabled={forgotLoading || otp.trim().length !== 6}
                      style={{ background: 'linear-gradient(135deg, #ea580c 0%, #ff4500 100%)' }}
                    >
                      {forgotLoading ? (
                        <span className="submit-loading-content">
                          <span className="spinner-ring"></span>
                          <span>Verifying Code...</span>
                        </span>
                      ) : (
                        <span className="submit-content">
                          <span>Verify OTP & Continue</span>
                          <ArrowRight size={18} className="submit-arrow" />
                        </span>
                      )}
                    </button>
                  </form>
                )}

                {/* STEP 3: SET NEW PASSWORD */}
                {forgotStep === 'reset' && (
                  <form onSubmit={handleResetPassword} className="portal-form">
                    <div className="input-group">
                      <label className="input-label" htmlFor="new-password">New Password</label>
                      <div className="input-field-box">
                        <Lock className="field-icon" size={19} />
                        <input
                          id="new-password"
                          type={showNewPassword ? "text" : "password"}
                          placeholder="Minimum 6 characters"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          autoComplete="new-password"
                          required
                          autoFocus
                        />
                        <button
                          type="button"
                          className="password-reveal-btn"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          tabIndex="-1"
                        >
                          {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="input-group">
                      <label className="input-label" htmlFor="confirm-password">Confirm New Password</label>
                      <div className="input-field-box">
                        <Lock className="field-icon" size={19} />
                        <input
                          id="confirm-password"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Re-enter new password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          autoComplete="new-password"
                          required
                        />
                        <button
                          type="button"
                          className="password-reveal-btn"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          tabIndex="-1"
                        >
                          {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className={`portal-submit-btn ${forgotLoading ? 'btn-loading' : ''}`}
                      disabled={forgotLoading}
                      style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                    >
                      {forgotLoading ? (
                        <span className="submit-loading-content">
                          <span className="spinner-ring"></span>
                          <span>Updating Password...</span>
                        </span>
                      ) : (
                        <span className="submit-content">
                          <span>Set New Password & Finish</span>
                          <CheckCircle2 size={18} />
                        </span>
                      )}
                    </button>
                  </form>
                )}

                {/* STEP 4: SUCCESS */}
                {forgotStep === 'success' && (
                  <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                    <div style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '50%',
                      background: '#dcfce7',
                      color: '#16a34a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1.25rem'
                    }}>
                      <CheckCircle2 size={36} />
                    </div>

                    <h3 style={{ fontSize: '1.25rem', color: '#0f172a', margin: '0 0 0.5rem 0' }}>
                      Password Reset Successfully!
                    </h3>
                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
                      Your password has been securely updated. You can now sign in using your new credentials.
                    </p>

                    <button
                      type="button"
                      className="portal-submit-btn"
                      onClick={() => {
                        setMode('login');
                        setForgotStep('request');
                        setOtp('');
                        setNewPassword('');
                        setConfirmPassword('');
                        setForgotError('');
                        setForgotSuccess('');
                      }}
                    >
                      <span>Proceed to Sign In</span>
                      <ArrowRight size={18} className="submit-arrow" />
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Portal Footer */}
            <div className="portal-footer">
              <div className="security-note">
                <ShieldCheck size={14} className="security-icon" />
                <span>Encrypted 256-bit SSL • Sanctum Token Auth</span>
              </div>
              <p className="copyright-note">
                © {new Date().getFullYear()} Shri Datta Industries. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
