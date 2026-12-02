import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Factory, Search, Loader2, MapPin, Calendar, Award, Wrench, ShieldCheck, AlignLeft, Info } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const API_URL = `${API_BASE_URL}/plants`;

export default function Universities() {
  const [universities, setUniversities] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingUniversity, setViewingUniversity] = useState(null);
  const [editingUniversity, setEditingUniversity] = useState(null);
  
  const defaultForm = {
    name: '', country: 'Maharashtra, India', city: '', rank: 'Unit #1', status: 'Active',
    established_year: '', acceptance_rate: '', international_students: '',
    campus_facilities: '', description: '', website: '', cut_off: 'ISO 9001:2015, ASME'
  };
  const [formData, setFormData] = useState(defaultForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchUniversities();
  }, []);

  const fetchUniversities = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(API_URL);
      setUniversities(res.data);
    } catch (error) {
      console.error("Error fetching plants:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (university = null) => {
    if (university) {
      setEditingUniversity(university);
      setFormData(university);
    } else {
      setEditingUniversity(null);
      setFormData(defaultForm);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUniversity(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const payload = { ...formData };
      delete payload.user;
      delete payload.created_at;
      delete payload.updated_at;

      if (editingUniversity) {
        await axios.put(`${API_URL}/${editingUniversity.id}`, payload);
      } else {
        await axios.post(API_URL, payload);
      }
      fetchUniversities();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving plant:', error);
      alert(error.response?.data?.message || 'Failed to save plant facility');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this manufacturing facility?')) {
      try {
        setDeletingId(id);
        await axios.delete(`${API_URL}/${id}`);
        fetchUniversities();
      } catch (error) {
        console.error('Error deleting plant:', error);
        alert(error.response?.data?.message || 'Failed to delete plant facility');
      } finally {
        setDeletingId(null);
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active': return <span className="stat-badge positive">Operational</span>;
      case 'Pending': return <span className="stat-badge warning">Under Maintenance</span>;
      case 'Inactive': return <span className="stat-badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>Standby</span>;
      default: return <span className="stat-badge">{status}</span>;
    }
  };

  const filteredUniversities = universities.filter(uni => 
    uni.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    uni.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    uni.country?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    uni.rank?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="card" style={{ minHeight: '600px' }}>
      <div className="card-header" style={{ justifyContent: 'space-between' }}>
        <div className="search-container">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            className="search-input" 
            placeholder="Search plants, industrial areas, unit codes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="primary-btn" onClick={() => handleOpenModal()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add New Plant / Unit
        </button>
      </div>
      
      <div className="table-wrapper" style={{ overflowX: 'auto' }}>
        <table className="data-table" style={{ whiteSpace: 'nowrap' }}>
          <thead>
            <tr>
              <th>Plant / Facility Name</th>
              <th>Industrial Location</th>
              <th>Unit Code</th>
              <th>Commissioned</th>
              <th>Plant Head</th>
              <th>Annual Capacity</th>
              <th>Certifications</th>
              <th>Status</th>
              <th style={{ textAlign: 'right', position: 'sticky', right: 0, background: 'white', zIndex: 1 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '4rem 0' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                    <Loader2 size={40} className="spinner" style={{ color: 'var(--primary-main)' }} />
                    <span>Loading plant facilities...</span>
                  </div>
                </td>
              </tr>
            ) : filteredUniversities.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  No manufacturing facilities found.
                </td>
              </tr>
            ) : (
              filteredUniversities.map(uni => (
                <tr key={uni.id}>
                  <td 
                    style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', color: 'var(--primary-main)' }}
                    onClick={() => setViewingUniversity(uni)}
                  >
                    <div className="stat-icon blue" style={{ width: 32, height: 32, padding: 0, flexShrink: 0, background: '#f5f3ff', color: '#7c3aed' }}>
                      <Factory size={16} />
                    </div>
                    <span style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{uni.name}</span>
                  </td>
                  <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={14} color="#64748b" />
                      {uni.city ? `${uni.city}, ` : ''}{uni.country}
                    </span>
                  </td>
                  <td>
                    <span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600, color: '#334155' }}>
                      {uni.rank || 'Unit #1'}
                    </span>
                  </td>
                  <td>{uni.established_year || '-'}</td>
                  <td>{uni.acceptance_rate || '-'}</td>
                  <td style={{ fontWeight: 600, color: '#0f172a' }}>{uni.international_students || '-'}</td>
                  <td style={{ color: '#059669', fontSize: '0.8rem' }}>{uni.cut_off || 'ISO 9001'}</td>
                  <td>{getStatusBadge(uni.status)}</td>
                  <td style={{ textAlign: 'right', position: 'sticky', right: 0, background: 'white', zIndex: 1, boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }}>
                    <button className="action-btn" onClick={() => handleOpenModal(uni)} title="Edit Facility">
                      <Edit2 size={16} />
                    </button>
                    <button className="action-btn delete" onClick={() => handleDelete(uni.id)} disabled={deletingId === uni.id} title="Delete">
                      {deletingId === uni.id ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="modal-overlay fadeIn">
          <div className="modal-content slideUp" style={{ padding: 0, overflow: 'hidden', maxWidth: '640px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            
            {/* Modal Header */}
            <div className="profile-header">
              <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)', height: '100px' }}></div>
              <button className="profile-close-btn" onClick={handleCloseModal}>
                <X size={20} />
              </button>
              <div className="profile-avatar-wrapper" style={{ bottom: '-24px', left: '1.5rem', width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Factory size={26} color="var(--primary-dark)" />
              </div>
            </div>

            <div className="profile-body" style={{ padding: '2rem 1.5rem 1.5rem 1.5rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.25rem 0' }}>
                  {editingUniversity ? 'Edit Plant Details' : 'Register New Manufacturing Plant'}
                </h2>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.875rem' }}>
                  {editingUniversity ? 'Update operational specifications for this facility.' : 'Enter operational parameters to register a production plant or unit.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
                
                {/* Facility Overview */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Factory size={16} /> Facility Information
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Plant / Unit Name</label>
                      <input required type="text" name="name" className="form-input" value={formData.name || ''} onChange={handleInputChange} placeholder="e.g. Unit 1 - Heavy Fabrication" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Unit Identifier Code</label>
                      <input required type="text" name="rank" className="form-input" value={formData.rank || ''} onChange={handleInputChange} placeholder="e.g. Unit #1, SDI-PLANT-01" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Industrial Area / MIDC</label>
                      <input required type="text" name="city" className="form-input" value={formData.city || ''} onChange={handleInputChange} placeholder="e.g. Bhosari MIDC, Pune" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>State / Region</label>
                      <input required type="text" name="country" className="form-input" value={formData.country || ''} onChange={handleInputChange} placeholder="e.g. Maharashtra, India" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Operational Status</label>
                      <select name="status" className="form-select" value={formData.status || 'Active'} onChange={handleInputChange}>
                        <option value="Active">Operational</option>
                        <option value="Pending">Under Maintenance</option>
                        <option value="Inactive">Standby</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Commissioning Year</label>
                      <input type="text" name="established_year" className="form-input" value={formData.established_year || ''} onChange={handleInputChange} placeholder="e.g. 2015" />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Capabilities & Infrastructure Overview</label>
                    <textarea name="description" className="form-input" value={formData.description || ''} onChange={handleInputChange} placeholder="Fabrication capabilities, maximum crane height, plate rolling capacities, testing pits..." style={{ minHeight: '80px', resize: 'vertical' }}></textarea>
                  </div>
                </div>

                {/* Capacity & Production */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Wrench size={16} /> Capacity & Equipment
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Plant Head / Manager</label>
                      <input type="text" name="acceptance_rate" className="form-input" value={formData.acceptance_rate || ''} onChange={handleInputChange} placeholder="e.g. Er. Rajesh Patil" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Annual Output Capacity</label>
                      <input type="text" name="international_students" className="form-input" value={formData.international_students || ''} onChange={handleInputChange} placeholder="e.g. 12,000 MT / Year" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Quality Certifications</label>
                      <input type="text" name="cut_off" className="form-input" value={formData.cut_off || ''} onChange={handleInputChange} placeholder="e.g. ISO 9001:2015, ASME 'U' Stamp" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Covered Shop Floor Area</label>
                      <input type="text" name="website" className="form-input" value={formData.website || ''} onChange={handleInputChange} placeholder="e.g. 65,000 Sq. Ft." />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginTop: '1rem', marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Heavy Machinery & Cranes</label>
                    <input type="text" name="campus_facilities" className="form-input" value={formData.campus_facilities || ''} onChange={handleInputChange} placeholder="e.g. 50T EOT Cranes, CNC Plate Bending, SAW Automatic Welding" />
                  </div>
                </div>

                <div className="form-actions" style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="secondary-btn" onClick={handleCloseModal}>Cancel</button>
                  <button type="submit" className="primary-btn" disabled={isSubmitting} style={{ backgroundColor: 'var(--primary-main)', color: 'white', padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {isSubmitting ? <><Loader2 className="spin" size={16} /> Saving...</> : (editingUniversity ? 'Save Changes' : 'Register Plant')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Plant Details Modal */}
      {viewingUniversity && (
        <div className="modal-overlay fadeIn">
          <div className="modal-content slideUp" style={{ padding: 0, overflow: 'hidden', maxWidth: '800px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            
            {/* Modal Header */}
            <div className="profile-header">
              <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #7c3aed)', height: '120px' }}></div>
              <button className="profile-close-btn" onClick={() => setViewingUniversity(null)}>
                <X size={20} />
              </button>
              <div className="profile-avatar-wrapper" style={{ bottom: '-30px', left: '2rem', width: '80px', height: '80px', border: '4px solid white', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px', boxShadow: 'var(--shadow-md)' }}>
                <Factory size={40} color="var(--primary-dark)" />
              </div>
            </div>

            <div className="profile-body" style={{ padding: '3rem 2rem 2rem 2rem', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--primary-dark)' }}>{viewingUniversity.name}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <MapPin size={16} /> {viewingUniversity.city ? `${viewingUniversity.city}, ` : ''}{viewingUniversity.country}
                    </span>
                    <span>•</span>
                    <span style={{ fontWeight: 600, color: '#334155' }}>Code: {viewingUniversity.rank || 'Unit #1'}</span>
                  </div>
                </div>
                {getStatusBadge(viewingUniversity.status)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                {/* Operations & Capacity */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Award size={16} /> Operations & Production
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Plant Head</span>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{viewingUniversity.acceptance_rate || 'Plant Director'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Annual Output</span>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--accent-green)' }}>{viewingUniversity.international_students || '10,000 MT'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Commissioned Year</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingUniversity.established_year || '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Standards & Infrastructure */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={16} /> Quality & Infrastructure
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Certifications</span>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: '#059669' }}>{viewingUniversity.cut_off || 'ISO 9001:2015'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Shop Floor Area</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingUniversity.website || 'Covered Bay'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Machinery Setup</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem', maxWidth: '200px', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {viewingUniversity.campus_facilities || 'Heavy Cranes & Bending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlignLeft size={16} /> Technical Infrastructure
                </h3>
                <p style={{ color: 'var(--text-main)', fontSize: '0.875rem', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                  {viewingUniversity.description || 'Equipped with heavy fabrication bays, automated submerged arc welding, plate rolling machines, and in-house NDT radiography testing bunkers.'}
                </p>
              </div>
            </div>

            <div className="form-actions" style={{ padding: '1rem 2rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', backgroundColor: '#fff' }}>
              <button className="secondary-btn" onClick={() => { setViewingUniversity(null); handleOpenModal(viewingUniversity); }}>
                <Edit2 size={16} style={{ marginRight: '0.5rem' }} /> Edit Plant
              </button>
              <button className="primary-btn" onClick={() => setViewingUniversity(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
