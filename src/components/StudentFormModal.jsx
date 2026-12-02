import React, { useState } from 'react';
import { X, Building2, Plus, FileText, Download, Trash2, Loader2, Wrench, ShieldCheck, Factory, Briefcase } from 'lucide-react';
import axios from 'axios';
import PhoneInputWithCountry, { validatePhoneNumber } from './PhoneInputWithCountry';
import { API_BASE_URL, STORAGE_BASE_URL } from '../config/api';

const API_URL = `${API_BASE_URL}/clients`;

export default function StudentFormModal({ student = null, isEditing = false, onClose, onSuccess, onAddLater }) {
  const [activeTab, setActiveTab] = useState('company');
  const defaultForm = { 
    name: '', email: '', phone: '', program: '', status: 'Active',
    dob: '', passport_number: '', address: '',
    highest_qualification: 'Petrochemical & Refineries', passing_year: '', grades_percentage: '', english_proficiency: '',
    parents_occupation: '', family_annual_income: '',
    finance_source: 'Direct Purchase',
    preferred_country: 'Unit 1 - Heavy Fabrication', preferred_college: '', preferred_course: '',
    preferred_country_2: '', preferred_college_2: '', preferred_course_2: '',
    preferred_country_3: '', preferred_college_3: '', preferred_course_3: '',
    enrolled_date: ''
  };
  
  const [formData, setFormData] = useState(student ? { ...defaultForm, ...student } : defaultForm);
  const [documents, setDocuments] = useState([]);
  const [existingDocuments, setExistingDocuments] = useState(student?.documents || []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddDocument = () => setDocuments([...documents, { name: '', file: null }]);
  const handleRemoveDocument = (index) => setDocuments(documents.filter((_, i) => i !== index));
  const handleDocumentChange = (index, field, value) => {
    const newDocs = [...documents];
    newDocs[index][field] = value;
    setDocuments(newDocs);
  };

  const handleDeleteExistingDocument = async (docId) => {
    if (window.confirm('Are you sure you want to permanently delete this technical document?')) {
      try {
        setDeletingDocId(docId);
        await axios.delete(`${API_URL}/${student.id}/documents/${docId}`);
        setExistingDocuments(prev => prev.filter(d => d.id !== docId));
      } catch (error) {
        console.error('Error deleting document:', error);
      } finally {
        setDeletingDocId(null);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (activeTab === 'company') {
      setActiveTab('commercial');
      return;
    }
    if (activeTab === 'commercial') {
      setActiveTab('requirements');
      return;
    }
    if (activeTab === 'requirements') {
      setActiveTab('documents');
      return;
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      alert('Please enter a valid procurement / corporate email address (e.g. name@company.com).');
      return;
    }

    if (formData.phone) {
      const valRes = validatePhoneNumber(formData.phone);
      if (!valRes.isValid) {
        alert(valRes.message);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const data = new FormData();
      Object.keys(defaultForm).forEach(key => {
        if (formData[key] !== null && formData[key] !== undefined) {
          data.append(key, formData[key]);
        }
      });
      
      documents.forEach(doc => {
        if (doc.file) {
          data.append('documents[]', doc.file);
          data.append('document_names[]', doc.name || doc.file.name);
        }
      });

      let res;
      if (isEditing) {
        data.append('_method', 'PUT');
        res = await axios.post(`${API_URL}/${student.id}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await axios.post(API_URL, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (onSuccess) onSuccess(res?.data);
      onClose();
    } catch (error) {
      console.error('Error saving client account:', error);
      alert('Failed to save client account details. Please check the required fields.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay fadeIn">
      <div className="modal-content slideUp" style={{ padding: 0, overflow: 'hidden', maxWidth: '640px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
        
        {/* Modal Header */}
        <div className="profile-header">
          <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', height: '100px' }}></div>
          <button type="button" className="profile-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
          <div className="profile-avatar-wrapper" style={{ bottom: '-24px', left: '1.5rem', width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={26} color="var(--primary-dark)" />
          </div>
        </div>

        <div className="profile-body" style={{ padding: '2rem 1.5rem 1.5rem 1.5rem', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.25rem 0' }}>
              {isEditing ? 'Edit Client Account' : 'Register New Client Account'}
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.875rem' }}>
              Maintain commercial details, industry sector, tax info, and engineering specifications.
            </p>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem', overflowX: 'auto' }}>
            <button 
              type="button"
              style={{ background: 'none', border: 'none', padding: '0.5rem 0', borderBottom: activeTab === 'company' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'company' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'company' ? 600 : 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
              onClick={() => setActiveTab('company')}
            >Company & Contact</button>
            <button 
              type="button"
              style={{ background: 'none', border: 'none', padding: '0.5rem 0', borderBottom: activeTab === 'commercial' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'commercial' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'commercial' ? 600 : 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
              onClick={() => setActiveTab('commercial')}
            >Commercial & Terms</button>
            <button 
              type="button"
              style={{ background: 'none', border: 'none', padding: '0.5rem 0', borderBottom: activeTab === 'requirements' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'requirements' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'requirements' ? 600 : 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
              onClick={() => setActiveTab('requirements')}
            >Product & Plant Needs</button>
            <button 
              type="button"
              style={{ background: 'none', border: 'none', padding: '0.5rem 0', borderBottom: activeTab === 'documents' ? '2px solid var(--primary-main)' : '2px solid transparent', color: activeTab === 'documents' ? 'var(--primary-main)' : 'var(--text-muted)', fontWeight: activeTab === 'documents' ? 600 : 500, cursor: 'pointer', whiteSpace: 'nowrap' }}
              onClick={() => setActiveTab('documents')}
            >Drawings & Docs ({existingDocuments.length + documents.length})</button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
            <div style={{ overflowY: 'auto', paddingRight: '0.5rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {activeTab === 'company' && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Company / Enterprise Name</label>
                      <input required type="text" name="name" className="form-input" value={formData.name || ''} onChange={handleInputChange} placeholder="e.g. Bharat Petroleum Corp Ltd" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Corporate / Procurement Email</label>
                      <input required type="email" name="email" className="form-input" value={formData.email || ''} onChange={handleInputChange} placeholder="e.g. purchase@bpcl.in" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Phone / Mobile Number (with Country Code)</label>
                      <PhoneInputWithCountry
                        name="phone"
                        value={formData.phone || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="98230 00000"
                        required
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Key Contact Person & Designation</label>
                      <input type="text" name="program" className="form-input" value={formData.program || ''} onChange={handleInputChange} placeholder="e.g. Rajesh Sharma (Head of Procurement)" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>GSTIN / Tax Identification No.</label>
                      <input type="text" name="passport_number" className="form-input" value={formData.passport_number || ''} onChange={handleInputChange} placeholder="e.g. 27AAACB1234F1Z5" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Account Status</label>
                      <select name="status" className="form-select" value={formData.status || 'Active'} onChange={handleInputChange} style={{ backgroundColor: '#f8fafc' }}>
                        <option value="Active">Active Client</option>
                        <option value="Pending">Negotiation / Review</option>
                        <option value="Inactive">On Hold / Dormant</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Registered Office / Works Address</label>
                    <textarea name="address" className="form-input" value={formData.address || ''} onChange={handleInputChange} placeholder="Factory / billing address, city, state, pin code..." style={{ backgroundColor: '#f8fafc', minHeight: '60px' }}></textarea>
                  </div>
                </>
              )}

              {activeTab === 'commercial' && (
                <>
                  <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-dark)' }}>Industry Sector & Commercial Parameters</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Industry Sector</label>
                      <select name="highest_qualification" className="form-select" value={formData.highest_qualification || 'Petrochemical & Refineries'} onChange={handleInputChange} style={{ backgroundColor: '#f8fafc' }}>
                        <option value="Petrochemical & Refineries">Petrochemical & Refineries</option>
                        <option value="Chemical & Fertilizers">Chemical & Fertilizers</option>
                        <option value="Power & Energy">Power Generation & Energy</option>
                        <option value="Heavy Engineering">Heavy Engineering & EPC</option>
                        <option value="Steel & Metallurgy">Steel & Metal Processing</option>
                        <option value="Food & Pharma">Food, Dairy & Pharma</option>
                        <option value="Defense & Aerospace">Defense & Marine</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Annual Procurement Scale</label>
                      <input type="text" name="passing_year" className="form-input" value={formData.passing_year || ''} onChange={handleInputChange} placeholder="e.g. ₹20 Cr - ₹100 Cr" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Agreed Commercial Payment Terms</label>
                      <input type="text" name="grades_percentage" className="form-input" value={formData.grades_percentage || ''} onChange={handleInputChange} placeholder="e.g. 30% Advance, 70% against Proforma / LC" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Delivery Site / Port of Discharge</label>
                      <input type="text" name="english_proficiency" className="form-input" value={formData.english_proficiency || ''} onChange={handleInputChange} placeholder="e.g. Ex-Works Pune / JNPT Port" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>
                  
                  <h4 style={{ margin: '1rem 0 0 0', fontSize: '0.9rem', color: 'var(--primary-dark)' }}>Credit & Contract Profile</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Credit Rating / Payment History</label>
                      <input type="text" name="parents_occupation" className="form-input" value={formData.parents_occupation || ''} onChange={handleInputChange} placeholder="e.g. CRISIL A+, Prompt Payor" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Target Annual Budget (₹)</label>
                      <input type="text" name="family_annual_income" className="form-input" value={formData.family_annual_income || ''} onChange={handleInputChange} placeholder="e.g. ₹5,00,00,000" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'requirements' && (
                <>
                  <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-dark)' }}>Manufacturing & Product Requirements</h4>
                  
                  {/* Primary Requirement */}
                  <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '1rem', backgroundColor: '#fff' }}>
                    <h5 style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: 600 }}>Primary Equipment Requirement</h5>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Preferred Manufacturing Plant</label>
                        <select name="preferred_country" className="form-select" value={formData.preferred_country || ''} onChange={handleInputChange} style={{ backgroundColor: '#f8fafc' }}>
                          <option value="Unit 1 - Heavy Fabrication">Unit 1 - Heavy Fabrication</option>
                          <option value="Unit 2 - CNC Machining">Unit 2 - CNC Precision Machining</option>
                          <option value="Unit 3 - Heat Exchangers">Unit 3 - Heat Exchangers</option>
                          <option value="General Fabrication">General Structural Fabrication</option>
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Equipment / Product Line</label>
                        <input type="text" name="preferred_course" className="form-input" value={formData.preferred_course || ''} onChange={handleInputChange} placeholder="e.g. Heavy Pressure Vessels 50 Bar" style={{ backgroundColor: '#f8fafc' }} />
                      </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0, marginTop: '1rem' }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Order Scope & Quantity</label>
                      <input type="text" name="preferred_college" className="form-input" value={formData.preferred_college || ''} onChange={handleInputChange} placeholder="e.g. 4 Units / 120 Metric Tons" style={{ backgroundColor: '#f8fafc' }} />
                    </div>
                  </div>

                  {/* Secondary Requirement */}
                  <div style={{ padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '1rem', backgroundColor: '#fff' }}>
                    <h5 style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-main)', fontWeight: 600 }}>Secondary / Spares Requirement (Optional)</h5>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Manufacturing Unit</label>
                        <input type="text" name="preferred_country_2" className="form-input" value={formData.preferred_country_2 || ''} onChange={handleInputChange} placeholder="e.g. Unit 2" style={{ backgroundColor: '#f8fafc' }} />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Product Line</label>
                        <input type="text" name="preferred_course_2" className="form-input" value={formData.preferred_course_2 || ''} onChange={handleInputChange} placeholder="e.g. Tube Bundles / Flanges" style={{ backgroundColor: '#f8fafc' }} />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'documents' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h4 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--primary-dark)' }}>Technical Drawings, RFQs & POs</h4>
                    <button type="button" className="secondary-btn" onClick={handleAddDocument} style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Plus size={14} /> Add Drawing / Document
                    </button>
                  </div>

                  {/* Existing Documents */}
                  {existingDocuments.length > 0 && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <h5 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Attached Technical Files</h5>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {existingDocuments.map(doc => (
                          <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.85rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <FileText size={16} color="var(--primary-main)" />
                              <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{doc.name}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                              <a href={`${STORAGE_BASE_URL}/${doc.file_path}`} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Download">
                                <Download size={14} />
                              </a>
                              <button type="button" className="icon-btn delete" onClick={() => handleDeleteExistingDocument(doc.id)} disabled={deletingDocId === doc.id} title="Delete">
                                {deletingDocId === doc.id ? <Loader2 size={14} className="spin" /> : <Trash2 size={14} />}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* New Uploads */}
                  {documents.length > 0 && (
                    <div>
                      <h5 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>New Documents to Upload</h5>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {documents.map((doc, idx) => (
                          <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem', alignItems: 'center', padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            <input 
                              type="text" 
                              placeholder="Document Title (e.g. GA Drawing, RFQ)" 
                              className="form-input" 
                              value={doc.name} 
                              onChange={(e) => handleDocumentChange(idx, 'name', e.target.value)} 
                              style={{ backgroundColor: '#fff', fontSize: '0.85rem' }} 
                            />
                            <input 
                              type="file" 
                              className="form-input" 
                              onChange={(e) => handleDocumentChange(idx, 'file', e.target.files[0])} 
                              style={{ backgroundColor: '#fff', fontSize: '0.85rem' }} 
                            />
                            <button type="button" className="icon-btn delete" onClick={() => handleRemoveDocument(idx)}>
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {existingDocuments.length === 0 && documents.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', border: '1px dashed var(--border-color)', borderRadius: '8px' }}>
                      <FileText size={32} style={{ margin: '0 auto 0.5rem auto', opacity: 0.5 }} />
                      <p style={{ margin: 0, fontSize: '0.85rem' }}>No engineering drawings or RFQ documents attached yet.</p>
                      <button type="button" className="secondary-btn" onClick={handleAddDocument} style={{ marginTop: '0.75rem', fontSize: '0.8rem' }}>
                        Upload First Document
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="form-actions" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                {activeTab !== 'company' && (
                  <button 
                    type="button" 
                    className="secondary-btn" 
                    onClick={() => {
                      if (activeTab === 'commercial') setActiveTab('company');
                      if (activeTab === 'requirements') setActiveTab('commercial');
                      if (activeTab === 'documents') setActiveTab('requirements');
                    }}
                  >
                    Back
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button 
                  type="button" 
                  className="secondary-btn" 
                  onClick={onAddLater || onClose}
                  style={{ 
                    color: '#475569', 
                    backgroundColor: '#f1f5f9',
                    borderColor: '#cbd5e1'
                  }}
                >
                  Maybe Later
                </button>
                <button type="button" className="secondary-btn" onClick={onClose}>Cancel</button>
                <button type="submit" className="primary-btn" disabled={isSubmitting} style={{ backgroundColor: 'var(--primary-main)', color: 'white', padding: '0.65rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {isSubmitting ? (
                    <><Loader2 className="spin" size={16} /> Saving...</>
                  ) : activeTab === 'documents' ? (
                    isEditing ? 'Save Changes' : 'Register Account'
                  ) : (
                    'Next Step'
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
