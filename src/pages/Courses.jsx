import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Package, Search, Loader2, Layers, Wrench, ShieldCheck, Clock, AlignLeft, CheckCircle, FileText, IndianRupee } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config/api';

const API_URL = `${API_BASE_URL}/products`;

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);
  
  const defaultForm = { 
    name: '', university: '', level: 'Pressure Vessels', description: '', status: 'Active',
    duration: '', intake_months: '', fee: '', application_fee: '', currency: '₹',
    min_gpa_percentage: '', english_req: ''
  };
  const [formData, setFormData] = useState(defaultForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(API_URL);
      setCourses(res.data);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (course = null) => {
    if (course) {
      setEditingCourse(course);
      setFormData(course);
    } else {
      setEditingCourse(null);
      setFormData(defaultForm);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCourse(null);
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

      if (editingCourse) {
        await axios.put(`${API_URL}/${editingCourse.id}`, payload);
      } else {
        await axios.post(API_URL, payload);
      }
      fetchCourses();
      handleCloseModal();
    } catch (error) {
      console.error('Error saving product:', error);
      alert(error.response?.data?.message || 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product from the catalog?')) {
      try {
        setDeletingId(id);
        await axios.delete(`${API_URL}/${id}`);
        fetchCourses();
      } catch (error) {
        console.error('Error deleting product:', error);
        alert(error.response?.data?.message || 'Failed to delete product');
      } finally {
        setDeletingId(null);
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active': return <span className="stat-badge positive">Available</span>;
      case 'Inactive': return <span className="stat-badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>Discontinued</span>;
      default: return <span className="stat-badge">{status}</span>;
    }
  };

  const filteredCourses = courses.filter(course => 
    course.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.university?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.level?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="card" style={{ minHeight: '600px' }}>
      <div className="card-header" style={{ justifyContent: 'space-between' }}>
        <div className="search-container">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            className="search-input" 
            placeholder="Search products, SKU, categories..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="primary-btn" onClick={() => handleOpenModal()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Plus size={18} /> Add New Product
        </button>
      </div>
      
      <div className="table-wrapper" style={{ overflowX: 'auto' }}>
        <table className="data-table" style={{ whiteSpace: 'nowrap' }}>
          <thead>
            <tr>
              <th>Product Name</th>
              <th>SKU / Model</th>
              <th>Category</th>
              <th>Material Grade</th>
              <th>Capacity / Specs</th>
              <th>Lead Time</th>
              <th>Base Price</th>
              <th>Design Standard</th>
              <th>QC & Testing</th>
              <th>Status</th>
              <th style={{ textAlign: 'right', position: 'sticky', right: 0, background: 'white', zIndex: 1 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="11" style={{ textAlign: 'center', padding: '4rem 0' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                    <Loader2 size={40} className="spinner" style={{ color: 'var(--primary-main)' }} />
                    <span>Loading products catalog...</span>
                  </div>
                </td>
              </tr>
            ) : filteredCourses.length === 0 ? (
              <tr>
                <td colSpan="11" style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                  No manufactured products found in the catalog.
                </td>
              </tr>
            ) : (
              filteredCourses.map(course => (
                <tr key={course.id}>
                  <td 
                    style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', color: 'var(--primary-main)' }}
                    onClick={() => setViewingCourse(course)}
                  >
                    <div className="stat-icon yellow" style={{ width: 32, height: 32, padding: 0, flexShrink: 0, background: '#eff6ff', color: '#2563eb' }}>
                      <Package size={16} />
                    </div>
                    <span style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{course.name}</span>
                  </td>
                  <td style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 500, color: '#334155' }}>
                    {course.university || 'SDI-STD'}
                  </td>
                  <td>
                    <span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px', fontSize: '0.8rem', color: '#475569' }}>
                      {course.level || 'Fabrication'}
                    </span>
                  </td>
                  <td>{course.intake_months || 'SS316 / CS'}</td>
                  <td>{course.application_fee || '-'}</td>
                  <td>{course.duration || '2-4 Weeks'}</td>
                  <td style={{ fontWeight: 600, color: '#0f172a' }}>{course.currency || '₹'}{course.fee || '-'}</td>
                  <td>{course.min_gpa_percentage || 'ASME / IS'}</td>
                  <td style={{ color: '#059669', fontSize: '0.8rem' }}>{course.english_req || 'Hydro-tested'}</td>
                  <td>{getStatusBadge(course.status)}</td>
                  <td style={{ textAlign: 'right', position: 'sticky', right: 0, background: 'white', zIndex: 1, boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }}>
                    <button className="action-btn" onClick={() => handleOpenModal(course)} title="Edit Specifications">
                      <Edit2 size={16} />
                    </button>
                    <button className="action-btn delete" onClick={() => handleDelete(course.id)} disabled={deletingId === course.id} title="Delete">
                      {deletingId === course.id ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />}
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
              <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', height: '100px' }}></div>
              <button className="profile-close-btn" onClick={handleCloseModal}>
                <X size={20} />
              </button>
              <div className="profile-avatar-wrapper" style={{ bottom: '-24px', left: '1.5rem', width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Package size={26} color="var(--primary-dark)" />
              </div>
            </div>

            <div className="profile-body" style={{ padding: '2rem 1.5rem 1.5rem 1.5rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.25rem 0' }}>
                  {editingCourse ? 'Edit Product Specifications' : 'Add New Product / Equipment'}
                </h2>
                <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.875rem' }}>
                  {editingCourse ? 'Update engineering specifications and catalog attributes.' : 'Enter technical specifications to register a new manufactured product in the catalog.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', overflowY: 'auto', paddingRight: '0.5rem' }}>
                
                {/* Section: Product Overview */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Package size={16} /> Equipment & Model Details
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Product Name</label>
                      <input required type="text" name="name" className="form-input" value={formData.name || ''} onChange={handleInputChange} placeholder="e.g. Industrial Pressure Vessel" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>SKU / Model Number</label>
                      <input required type="text" name="university" className="form-input" value={formData.university || ''} onChange={handleInputChange} placeholder="e.g. SDI-PV-5000" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Product Category</label>
                      <select name="level" className="form-select" value={formData.level || 'Pressure Vessels'} onChange={handleInputChange}>
                        <option value="Pressure Vessels">Pressure Vessels</option>
                        <option value="Heat Exchangers">Heat Exchangers</option>
                        <option value="Storage Silos & Tanks">Storage Silos & Tanks</option>
                        <option value="Reaction Columns">Reaction Columns & Vessels</option>
                        <option value="Piping & Ducting">Piping & Ducting Systems</option>
                        <option value="Machined Components">CNC Machined Components</option>
                        <option value="Heavy Fabrication">Heavy Structural Fabrication</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Catalog Status</label>
                      <select name="status" className="form-select" value={formData.status || 'Active'} onChange={handleInputChange}>
                        <option value="Active">Available / Active</option>
                        <option value="Inactive">Discontinued</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Technical Description & Scope</label>
                    <textarea name="description" className="form-input" value={formData.description || ''} onChange={handleInputChange} placeholder="Design parameters, industrial applications, pressure ratings, and build specifications..." style={{ minHeight: '80px', resize: 'vertical' }}></textarea>
                  </div>
                </div>

                {/* Section: Metallurgy & Engineering Specs */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Wrench size={16} /> Engineering & Metallurgy
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Material Grade</label>
                      <input type="text" name="intake_months" className="form-input" value={formData.intake_months || ''} onChange={handleInputChange} placeholder="e.g. SS316L / SA 516 Gr 70" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Capacity / Dimensions</label>
                      <input type="text" name="application_fee" className="form-input" value={formData.application_fee || ''} onChange={handleInputChange} placeholder="e.g. 5000 Liters / Ø 1800mm" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Design Code / Standard</label>
                      <input type="text" name="min_gpa_percentage" className="form-input" value={formData.min_gpa_percentage || ''} onChange={handleInputChange} placeholder="e.g. ASME Sec VIII Div 1 / IS 2825" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Testing & QA Certifications</label>
                      <input type="text" name="english_req" className="form-input" value={formData.english_req || ''} onChange={handleInputChange} placeholder="e.g. 100% Radiography, Hydro-tested" />
                    </div>
                  </div>
                </div>

                {/* Section: Commercial & Lead Time */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={16} /> Commercial & Production Schedule
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Manufacturing Lead Time</label>
                      <input required type="text" name="duration" className="form-input" value={formData.duration || ''} onChange={handleInputChange} placeholder="e.g. 4-6 Weeks" />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Base Estimated Price (₹)</label>
                      <input required type="text" name="fee" className="form-input" value={formData.fee || ''} onChange={handleInputChange} placeholder="e.g. 8,50,000" />
                    </div>
                  </div>
                </div>

                <div className="form-actions" style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button type="button" className="secondary-btn" onClick={handleCloseModal}>Cancel</button>
                  <button type="submit" className="primary-btn" disabled={isSubmitting} style={{ backgroundColor: 'var(--primary-main)', color: 'white', padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {isSubmitting ? <><Loader2 className="spin" size={16} /> Saving...</> : (editingCourse ? 'Save Changes' : 'Add to Catalog')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Product Specification Modal */}
      {viewingCourse && (
        <div className="modal-overlay fadeIn">
          <div className="modal-content slideUp" style={{ padding: 0, overflow: 'hidden', maxWidth: '800px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            
            {/* Modal Header */}
            <div className="profile-header">
              <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', height: '120px' }}></div>
              <button className="profile-close-btn" onClick={() => setViewingCourse(null)}>
                <X size={20} />
              </button>
              <div className="profile-avatar-wrapper" style={{ bottom: '-30px', left: '2rem', width: '80px', height: '80px', border: '4px solid white', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px', boxShadow: 'var(--shadow-md)' }}>
                <Package size={40} color="var(--primary-dark)" />
              </div>
            </div>

            <div className="profile-body" style={{ padding: '3rem 2rem 2rem 2rem', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--primary-dark)' }}>{viewingCourse.name}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600, color: '#334155' }}>
                      SKU: {viewingCourse.university || 'SDI-STD'}
                    </span>
                    <span>•</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Layers size={16} /> {viewingCourse.level}</span>
                  </div>
                </div>
                {getStatusBadge(viewingCourse.status)}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                {/* Engineering Specs */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Wrench size={16} /> Technical Specifications
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Material Grade</span>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{viewingCourse.intake_months || 'SS316L / Carbon Steel'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Capacity / Specs</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingCourse.application_fee || 'Per Drawing'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Design Code</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingCourse.min_gpa_percentage || 'ASME / IS Standard'}</span>
                    </div>
                  </div>
                </div>

                {/* Commercial & Production */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Clock size={16} /> Commercial & Quality
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Base Price</span>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--accent-green)' }}>
                        {viewingCourse.currency || '₹'}{viewingCourse.fee || 'Upon Request'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Lead Time</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingCourse.duration || '2-4 Weeks'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Quality Testing</span>
                      <span style={{ fontWeight: 500, fontSize: '0.875rem', color: '#059669' }}>{viewingCourse.english_req || '100% Hydro-tested'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description Section */}
              <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlignLeft size={16} /> Technical Scope & Applications
                </h3>
                <p style={{ color: 'var(--text-main)', fontSize: '0.875rem', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                  {viewingCourse.description || 'Custom engineered and manufactured by Shri Datta Industries in compliance with international industrial standards.'}
                </p>
              </div>
            </div>

            <div className="form-actions" style={{ padding: '1rem 2rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', backgroundColor: '#fff' }}>
              <button className="secondary-btn" onClick={() => { setViewingCourse(null); handleOpenModal(viewingCourse); }}>
                <Edit2 size={16} style={{ marginRight: '0.5rem' }} /> Edit Product
              </button>
              <button className="primary-btn" onClick={() => setViewingCourse(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
