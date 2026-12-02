import React, { useState, useEffect, useRef } from 'react';
import { User, Mail, MapPin, Save, UserCircle, Loader2, Camera, CheckCircle2, AlertCircle, ShieldCheck, Image, Building2, CreditCard, QrCode, X } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL, STORAGE_BASE_URL } from '../config/api';
import PhoneInputWithCountry, { validatePhoneNumber } from '../components/PhoneInputWithCountry';

export default function Profile({ onProfileUpdate }) {
  const fileInputRef = useRef(null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  });

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    location: '',
    bio: '',
    avatar: ''
  });

  const [avatarPreview, setAvatarPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [phoneError, setPhoneError] = useState('');

  // Company Branding & Logo state (super admin only)
  const logoFileInputRef = useRef(null);
  const qrFileInputRef = useRef(null);
  const [logoPreview, setLogoPreview] = useState(() => localStorage.getItem('shridatta_logo') || null);
  const [companyName, setCompanyName] = useState(() => {
    const saved = localStorage.getItem('shridatta_company_name');
    return saved !== null ? saved : 'SHRI DATTA';
  });
  const [companySubtitle, setCompanySubtitle] = useState(() => {
    const saved = localStorage.getItem('shridatta_company_subtitle');
    return saved !== null ? saved : 'INDUSTRIES';
  });
  const [companyBrandingDetails, setCompanyBrandingDetails] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('shridatta_company_details') || '{}');
    } catch {
      return {};
    }
  });
  const [isLogoSaving, setIsLogoSaving] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const [res, settingsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/user/profile`),
        axios.get(`${API_BASE_URL}/company-settings`).catch(() => ({ data: null }))
      ]);
      const user = res.data;
      if (user) {
        setFormData({
          name: user.name || '',
          username: user.username || '',
          email: user.email || '',
          phone: user.phone || '',
          location: user.location || '',
          bio: user.bio || '',
          avatar: user.avatar || ''
        });
        setCurrentUser(user);
        localStorage.setItem('user', JSON.stringify(user));
        if (user.avatar) {
          const avatarUrl = user.avatar.startsWith('http') ? user.avatar : `${STORAGE_BASE_URL}/${user.avatar}`;
          setAvatarPreview(avatarUrl);
        }
      }
      if (settingsRes?.data) {
        const s = settingsRes.data;
        if (s.company_name !== undefined) {
          const val = s.company_name ?? '';
          setCompanyName(val);
          localStorage.setItem('shridatta_company_name', val);
        }
        if (s.company_subtitle !== undefined) {
          const val = s.company_subtitle ?? '';
          setCompanySubtitle(val);
          localStorage.setItem('shridatta_company_subtitle', val);
        }
        if (s.company_logo) {
          setLogoPreview(s.company_logo);
          localStorage.setItem('shridatta_logo', s.company_logo);
        }
        const detailsPayload = {
          company_address: s.company_address || '',
          company_phone: s.company_phone || '',
          company_email: s.company_email || '',
          company_gstin: s.company_gstin || '',
          company_website: s.company_website || '',
          bank_name: s.bank_name || '',
          bank_account_name: s.bank_account_name || '',
          bank_account_number: s.bank_account_number || '',
          bank_ifsc: s.bank_ifsc || '',
          upi_id: s.upi_id || '',
          payment_qr_image: s.payment_qr_image || null
        };
        setCompanyBrandingDetails(detailsPayload);
        localStorage.setItem('shridatta_company_details', JSON.stringify(detailsPayload));
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      // Fallback to localStorage data
      const cached = JSON.parse(localStorage.getItem('user') || '{}');
      if (cached) {
        setFormData({
          name: cached.name || 'Admin',
          username: cached.username || 'admin',
          email: cached.email || 'admin@shridatta.com',
          phone: cached.phone || '',
          location: cached.location || 'Pune, India',
          bio: cached.bio || 'Administrator for Shri Datta Industries CRM Platform.',
          avatar: cached.avatar || ''
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
        setErrorMessage(`Profile image size (${sizeMb} MB) exceeds the 2 MB limit. Please select an image under 2 MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      setAvatarPreview(URL.createObjectURL(file));
      setErrorMessage('');
    }
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setErrorMessage(`Company logo size (${sizeMb} MB) exceeds the 2 MB limit. Please select an image under 2 MB.`);
      if (logoFileInputRef.current) logoFileInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      setLogoPreview(dataUrl);
    };
    reader.readAsDataURL(file);
    setErrorMessage('');
  };

  const handleQrFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setErrorMessage('QR Code image size must be under 1 MB.');
      if (qrFileInputRef.current) qrFileInputRef.current.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCompanyBrandingDetails((prev) => ({ ...prev, payment_qr_image: ev.target.result }));
    };
    reader.readAsDataURL(file);
    setErrorMessage('');
  };

  const handleSaveBranding = async (e) => {
    if (e) e.preventDefault();
    const cleanName = companyName.trim();
    const cleanSubtitle = companySubtitle.trim();

    setIsLogoSaving(true);
    setErrorMessage('');
    try {
      const payload = {
        company_name: cleanName || null,
        company_subtitle: cleanSubtitle || null,
        company_logo: logoPreview || null,
        company_address: (companyBrandingDetails.company_address || '').trim() || null,
        company_phone: (companyBrandingDetails.company_phone || '').trim() || null,
        company_email: (companyBrandingDetails.company_email || '').trim() || null,
        company_gstin: (companyBrandingDetails.company_gstin || '').trim() || null,
        company_website: (companyBrandingDetails.company_website || '').trim() || null,
        bank_name: (companyBrandingDetails.bank_name || '').trim() || null,
        bank_account_name: (companyBrandingDetails.bank_account_name || '').trim() || null,
        bank_account_number: (companyBrandingDetails.bank_account_number || '').trim() || null,
        bank_ifsc: (companyBrandingDetails.bank_ifsc || '').trim() || null,
        upi_id: (companyBrandingDetails.upi_id || '').trim() || null,
        payment_qr_image: companyBrandingDetails.payment_qr_image || null
      };
      const res = await axios.post(`${API_BASE_URL}/company-settings`, payload);

      const savedName = res.data?.company_name ?? cleanName;
      const savedSubtitle = res.data?.company_subtitle ?? cleanSubtitle;
      const savedLogo = res.data?.company_logo ?? logoPreview ?? null;

      localStorage.setItem('shridatta_company_name', savedName);
      localStorage.setItem('shridatta_company_subtitle', savedSubtitle);
      if (savedLogo) {
        localStorage.setItem('shridatta_logo', savedLogo);
      } else {
        localStorage.removeItem('shridatta_logo');
      }

      const savedDetails = {
        company_address: res.data?.company_address ?? '',
        company_phone: res.data?.company_phone ?? '',
        company_email: res.data?.company_email ?? '',
        company_gstin: res.data?.company_gstin ?? '',
        company_website: res.data?.company_website ?? '',
        bank_name: res.data?.bank_name ?? '',
        bank_account_name: res.data?.bank_account_name ?? '',
        bank_account_number: res.data?.bank_account_number ?? '',
        bank_ifsc: res.data?.bank_ifsc ?? '',
        upi_id: res.data?.upi_id ?? '',
        payment_qr_image: res.data?.payment_qr_image ?? null
      };
      setCompanyBrandingDetails(savedDetails);
      localStorage.setItem('shridatta_company_details', JSON.stringify(savedDetails));

      window.dispatchEvent(
        new CustomEvent('shridatta_branding_changed', {
          detail: {
            company_name: savedName,
            company_subtitle: savedSubtitle,
            company_logo: savedLogo || '/logo-transparent.png'
          }
        })
      );

      setSuccessMessage('Company branding, details & payment settings updated!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Error updating company branding:', err);
      setErrorMessage(err.response?.data?.message || 'Failed to save company branding.');
    } finally {
      setIsLogoSaving(false);
    }
  };

  const handleRemoveLogo = async () => {
    setLogoPreview(null);
    localStorage.removeItem('shridatta_logo');
    try {
      await axios.post(`${API_BASE_URL}/company-settings`, {
        company_name: companyName.trim() || null,
        company_subtitle: companySubtitle.trim() || null,
        company_logo: null
      });
    } catch (err) {
      console.error('Error resetting logo:', err);
    }
    window.dispatchEvent(new CustomEvent('shridatta_logo_changed', { detail: '/logo-transparent.png' }));
    setSuccessMessage('Logo reset to default.');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');
    setPhoneError('');

    // Country-wise Phone Validation
    if (formData.phone && formData.phone.trim()) {
      const phoneValidation = validatePhoneNumber(formData.phone);
      if (!phoneValidation.isValid) {
        setPhoneError(phoneValidation.message);
        setErrorMessage(phoneValidation.message);
        return;
      }
    }

    setIsSaving(true);

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('email', formData.email);
      data.append('phone', formData.phone || '');
      data.append('location', formData.location || '');
      data.append('bio', formData.bio || '');

      if (selectedFile) {
        data.append('avatar', selectedFile);
      }

      const res = await axios.post(`${API_BASE_URL}/user/profile`, data, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (res.data?.user) {
        const updatedUser = res.data.user;
        setCurrentUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        if (updatedUser.avatar) {
          const avatarUrl = updatedUser.avatar.startsWith('http') ? updatedUser.avatar : `${STORAGE_BASE_URL}/${updatedUser.avatar}`;
          setAvatarPreview(avatarUrl);
        }
        // Notify parent (App.jsx) so navbar avatar updates instantly
        if (onProfileUpdate) onProfileUpdate(updatedUser);
      }

      setSuccessMessage('Profile and photo updated successfully!');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error('Error updating profile:', err);
      const msg = err.response?.data?.message || (err.response?.data?.errors ? Object.values(err.response.data.errors)[0][0] : 'Failed to update profile.');
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const isSuperAdmin = currentUser?.role === 'super_admin';

  return (
    <div className="card fadeIn" style={{ maxWidth: '850px', margin: '0 auto', minHeight: '620px', padding: '2rem' }}>
      <div className="card-header" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '1.25rem', marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', margin: 0, fontSize: '1.4rem', color: '#0f172a' }}>
          <UserCircle size={26} color="#ff4500" /> My Profile
        </h2>
        {isSuperAdmin ? (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#fef3c7', color: '#b45309', padding: '0.3rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 700 }}>
            <ShieldCheck size={14} /> Super Admin
          </span>
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', background: '#e0e7ff', color: '#4338ca', padding: '0.3rem 0.75rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 600 }}>
            <User size={14} /> Administrator
          </span>
        )}
      </div>

      {successMessage && (
        <div style={{
          padding: '0.85rem 1.25rem',
          borderRadius: '8px',
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          fontWeight: 600
        }}>
          <CheckCircle2 size={18} />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div style={{
          padding: '0.85rem 1.25rem',
          borderRadius: '8px',
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.65rem',
          fontWeight: 600
        }}>
          <AlertCircle size={18} />
          <span>{errorMessage}</span>
        </div>
      )}

      {isLoading ? (
        <div style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
          <Loader2 className="spin" size={32} style={{ margin: '0 auto 1rem' }} />
          Loading profile details...
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '2.5rem', flexWrap: 'wrap' }}>
          {/* Profile Sidebar & Avatar Upload */}
          <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', background: '#f8fafc', padding: '2rem 1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', height: 'fit-content' }}>
            <div style={{ position: 'relative' }}>
              <div style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ff4500, #ff8c00)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                overflow: 'hidden',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                border: '3px solid white'
              }}>
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={formData.name || 'User Profile'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={() => setAvatarPreview(null)}
                  />
                ) : (
                  <span style={{ fontSize: '2.4rem', fontWeight: 800 }}>
                    {formData.name?.charAt(0).toUpperCase() || 'A'}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload Profile Photo"
                style={{
                  position: 'absolute',
                  bottom: '2px',
                  right: '2px',
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  background: '#0f172a',
                  color: 'white',
                  border: '2px solid white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                }}
              >
                <Camera size={16} />
              </button>
            </div>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              style={{ display: 'none' }}
            />

            <div style={{ textAlign: 'center' }}>
              <h3 style={{ margin: '0 0 0.25rem 0', color: '#0f172a', fontSize: '1.2rem', fontWeight: 700 }}>
                {formData.name || 'Administrator'}
              </h3>
              <span style={{ color: '#64748b', fontSize: '0.85rem' }}>
                @{formData.username || 'admin'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="icon-btn"
              style={{
                background: 'linear-gradient(135deg, #ff4500, #ff6b3d)',
                color: 'white',
                width: '100%',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                padding: '0.65rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                cursor: 'pointer',
                border: 'none'
              }}
            >
              <Camera size={16} /> Change Photo
            </button>
            <span style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', marginTop: '-0.35rem' }}>
              Max file size: 2 MB (JPG, PNG, WebP)
            </span>
          </div>

          {/* Profile Form */}
          <div style={{ flex: '2 1 400px' }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>Full Name *</label>
                  <div style={{ position: 'relative' }}>
                    <User size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 1rem 0.65rem 2.4rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>Username</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', fontWeight: 700 }}>@</span>
                    <input 
                      type="text" 
                      disabled
                      value={formData.username}
                      style={{ width: '100%', padding: '0.65rem 1rem 0.65rem 2.4rem', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.9rem', background: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>Email Address *</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                      type="email" 
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      style={{ width: '100%', padding: '0.65rem 1rem 0.65rem 2.4rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>
                    Phone Number (Country-wise Validated)
                  </label>
                  <PhoneInputWithCountry
                    name="phone"
                    value={formData.phone || ''}
                    onChange={(e) => {
                      const val = e?.target?.value !== undefined ? e.target.value : e;
                      setFormData(prev => ({ ...prev, phone: val }));
                      if (phoneError) setPhoneError('');
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="98200 00000"
                  />
                  {phoneError && (
                    <span style={{ fontSize: '0.78rem', color: '#ef4444', fontWeight: 500, marginTop: '0.2rem' }}>
                      {phoneError}
                    </span>
                  )}
                </div>
              </div>

              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>Location / Plant Facility</label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                  <input 
                    type="text" 
                    placeholder="e.g. Pune Heavy Fabrication Plant, Maharashtra"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    style={{ width: '100%', padding: '0.65rem 1rem 0.65rem 2.4rem', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.9rem' }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155' }}>Professional Bio / Role Description</label>
                <textarea 
                  placeholder="Enter a brief description of your role, responsibilities, or plant department..."
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid #cbd5e1', borderRadius: '8px', minHeight: '90px', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={isSaving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'linear-gradient(135deg, #ff4500, #ff6b3d)',
                    color: 'white',
                    fontWeight: 600,
                    padding: '0.75rem 1.75rem',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {isSaving ? <Loader2 className="spin" size={18} /> : <Save size={18} />} Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Company Branding & Logo Settings – Super Admin Only */}
      {isSuperAdmin && !isLoading && (
        <div className="card fadeIn" style={{ marginTop: '1.5rem', padding: '1.5rem 2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
            <Image size={20} color="#7c3aed" />
            <div>
              <span style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>Company Branding & Logo</span>
              <span style={{ display: 'block', fontSize: '0.78rem', color: '#64748b' }}>Customize the navbar company name, subtitle, and logo (Super Admin only)</span>
            </div>
          </div>

          <form onSubmit={handleSaveBranding} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Company Name (Line 1) <span style={{ fontWeight: 400, color: '#94a3b8' }}>(Optional)</span>
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Leave blank to show logo only"
                  style={{ width: '100%', padding: '0.62rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', fontWeight: 600 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
                  Company Subtitle (Line 2)
                </label>
                <input
                  type="text"
                  value={companySubtitle}
                  onChange={(e) => setCompanySubtitle(e.target.value)}
                  placeholder="e.g. INDUSTRIES"
                  style={{ width: '100%', padding: '0.62rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.75rem', flexWrap: 'wrap' }}>
              {/* Logo Preview */}
              <div style={{ minWidth: '140px', maxWidth: '200px', height: '64px', padding: '8px 14px', borderRadius: '12px', background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: '2px solid #e2e8f0', flexShrink: 0 }}>
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo Preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={() => setLogoPreview(null)} />
                ) : (
                  <img src="/logo-transparent.png" alt="Default Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                )}
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <input
                  type="file"
                  ref={logoFileInputRef}
                  onChange={handleLogoFileChange}
                  accept="image/*"
                  style={{ display: 'none' }}
                />
                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', color: '#334155' }}
                  >
                    <Camera size={15} /> Choose Logo
                  </button>
                  <button
                    type="submit"
                    disabled={isLogoSaving}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', color: 'white', border: 'none', borderRadius: '8px', padding: '0.5rem 1.1rem', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer', opacity: isLogoSaving ? 0.6 : 1 }}
                  >
                    {isLogoSaving ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Save Branding
                  </button>
                  {logoPreview && logoPreview !== '/logo-transparent.png' && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}
                    >
                      Reset Logo
                    </button>
                  )}
                </div>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#94a3b8' }}>Recommended: transparent PNG or SVG, max 2MB. Company name and logo apply across the CRM.</p>
              </div>
            </div>

            {/* Company Contact & Tax Details (Used on Quotations) */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem', color: '#0f172a', fontWeight: 700, fontSize: '0.92rem' }}>
                <Building2 size={16} color="#2563eb" /> Company Contact &amp; Tax Details (Shown on Quotations)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Registered Office / Plant Address</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.company_address || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, company_address: e.target.value }))}
                    placeholder="e.g. Plot No. 42, MIDC Industrial Area, Pune - 411026"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Company Phone</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.company_phone || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, company_phone: e.target.value }))}
                    placeholder="+91 98200 00000"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Company Email</label>
                  <input
                    type="email"
                    value={companyBrandingDetails.company_email || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, company_email: e.target.value }))}
                    placeholder="sales@company.com"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>GSTIN / Tax ID</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.company_gstin || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, company_gstin: e.target.value }))}
                    placeholder="27AAAAA0000A1Z5"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Website</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.company_website || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, company_website: e.target.value }))}
                    placeholder="www.company.com"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
              </div>
            </div>

            {/* Default Bank & Payment Details + Optional QR Code */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.15rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem', color: '#0f172a', fontWeight: 700, fontSize: '0.92rem' }}>
                <CreditCard size={16} color="#059669" /> Default Payment &amp; Bank Details (Shown on Quotations)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Bank Name</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.bank_name || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, bank_name: e.target.value }))}
                    placeholder="e.g. HDFC Bank / State Bank of India"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Account Holder Name</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.bank_account_name || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, bank_account_name: e.target.value }))}
                    placeholder="Account Name"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Account Number</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.bank_account_number || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, bank_account_number: e.target.value }))}
                    placeholder="Account No."
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>IFSC / Swift Code</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.bank_ifsc || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, bank_ifsc: e.target.value }))}
                    placeholder="HDFC0001234"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>UPI ID (Auto-generates QR)</label>
                  <input
                    type="text"
                    value={companyBrandingDetails.upi_id || ''}
                    onChange={(e) => setCompanyBrandingDetails((p) => ({ ...p, upi_id: e.target.value }))}
                    placeholder="company@okicici"
                    style={{ width: '100%', padding: '0.55rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>Custom Payment QR (Optional)</label>
                  <input type="file" ref={qrFileInputRef} onChange={handleQrFileChange} accept="image/*" style={{ display: 'none' }} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => qrFileInputRef.current?.click()}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.5rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#f8fafc', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer', color: '#334155' }}
                    >
                      <QrCode size={14} /> {companyBrandingDetails.payment_qr_image ? 'Change QR' : 'Upload QR'}
                    </button>
                    {companyBrandingDetails.payment_qr_image && (
                      <>
                        <img src={companyBrandingDetails.payment_qr_image} alt="QR" style={{ width: '36px', height: '36px', objectFit: 'contain', border: '1px solid #e2e8f0', borderRadius: '6px' }} />
                        <button
                          type="button"
                          onClick={() => setCompanyBrandingDetails((p) => ({ ...p, payment_qr_image: null }))}
                          title="Remove custom QR"
                          style={{ border: 'none', background: '#fee2e2', color: '#dc2626', padding: '4px', borderRadius: '6px', cursor: 'pointer' }}
                        >
                          <X size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={isLogoSaving}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: 'white', border: 'none', borderRadius: '8px', padding: '0.6rem 1.35rem', fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer', opacity: isLogoSaving ? 0.6 : 1 }}
                >
                  {isLogoSaving ? <Loader2 className="spin" size={15} /> : <Save size={15} />} Save All Company &amp; Payment Settings
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
