import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Edit2, Trash2, X, Building2, Search, Loader2, Mail, Phone, MapPin, FileText, Download, Briefcase, Factory, ShieldCheck, CheckCircle } from 'lucide-react';
import axios from 'axios';
import StudentFormModal from '../components/StudentFormModal';
import { API_BASE_URL, STORAGE_BASE_URL } from '../config/api';

const BASE_API_URL = API_BASE_URL;

export default function Students({ isApplicationsPage = false }) {
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const [selectedAdminId, setSelectedAdminId] = useState(null);

  const API_URL = isApplicationsPage ? `${BASE_API_URL}/client-applications` : `${BASE_API_URL}/clients`;
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const initialLeadType = searchParams.get('lead_type') || 'all';
  
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [leadTypeFilter, setLeadTypeFilter] = useState(initialLeadType);
  const [statusFilter, setStatusFilter] = useState('all');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchStudents();
  }, [location.search, selectedAdminId]);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      let url = API_URL;
      if (selectedAdminId) {
        url += url.includes('?') ? `&user_id=${selectedAdminId}` : `?user_id=${selectedAdminId}`;
      }
      const res = await axios.get(url);
      setStudents(res.data);
    } catch (error) {
      console.error("Error fetching clients:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (student = null) => {
    setEditingStudent(student);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStudent(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this client account?')) {
      try {
        setDeletingId(id);
        await axios.delete(`${API_URL}/${id}`);
        fetchStudents();
      } catch (error) {
        console.error('Error deleting client:', error);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Active': return <span className="stat-badge positive">Active Account</span>;
      case 'Pending': return <span className="stat-badge warning">In Negotiation</span>;
      case 'Inactive': return <span className="stat-badge" style={{ backgroundColor: '#f1f5f9', color: '#64748b' }}>Dormant</span>;
      default: return <span className="stat-badge">{status}</span>;
    }
  };

  const filteredStudents = students.filter(student => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      student.name?.toLowerCase().includes(searchLower) ||
      student.email?.toLowerCase().includes(searchLower) ||
      student.phone?.toLowerCase().includes(searchLower) ||
      student.program?.toLowerCase().includes(searchLower) ||
      student.passport_number?.toLowerCase().includes(searchLower) ||
      student.highest_qualification?.toLowerCase().includes(searchLower);

    const matchesType = leadTypeFilter === 'all' || (student.lead_type && student.lead_type.toLowerCase() === leadTypeFilter.toLowerCase());
    const matchesStatus = statusFilter === 'all' || (student.status && student.status.toLowerCase() === statusFilter.toLowerCase());
    const matchesSector = sectorFilter === 'all' || (student.highest_qualification && student.highest_qualification.toLowerCase() === sectorFilter.toLowerCase());
    
    return matchesSearch && matchesType && matchesStatus && matchesSector;
  });

  const availableSectors = [...new Set(students.map(s => s.highest_qualification).filter(Boolean))].sort();

  return (
    <div>
      <div className="card" style={{ minHeight: '600px' }}>
        <div className="card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
            <div className="search-container" style={{ minWidth: '240px' }}>
              <Search size={18} className="search-icon" color="var(--text-muted)" />
              <input 
                type="text" 
                className="search-input"
                placeholder={isApplicationsPage ? "Search work orders..." : "Search clients, GSTIN, contacts..."}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <select 
              value={leadTypeFilter} 
              onChange={(e) => setLeadTypeFilter(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-main)', fontSize: '0.875rem' }}
            >
              <option value="all">All Deal Stages</option>
              <option value="hot">Hot Deal</option>
              <option value="warm">Warm</option>
              <option value="cold">Cold</option>
              <option value="approved">PO Confirmed</option>
              <option value="dead">Closed / Lost</option>
            </select>
            
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-main)', fontSize: '0.875rem' }}
            >
              <option value="all">All Account Statuses</option>
              <option value="active">Active Client</option>
              <option value="pending">In Review</option>
              <option value="inactive">Dormant</option>
            </select>

            <select 
              value={sectorFilter} 
              onChange={(e) => setSectorFilter(e.target.value)}
              style={{ padding: '0.55rem', borderRadius: '6px', border: '1px solid var(--border-color)', outline: 'none', backgroundColor: 'var(--bg-secondary)', color: 'var(--text-main)', fontSize: '0.875rem' }}
            >
              <option value="all">All Industry Sectors</option>
              {availableSectors.map(sector => (
                <option key={sector} value={sector.toLowerCase()}>{sector}</option>
              ))}
            </select>
          </div>

          <button className="primary-btn" onClick={() => handleOpenModal()} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={18} /> Register Client Account
          </button>
        </div>
        
        <div className="table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ whiteSpace: 'nowrap' }}>
            <thead>
              <tr>
                <th>Company / Client Name</th>
                <th>Primary Contact</th>
                <th>Industry Sector</th>
                <th>GSTIN / Tax ID</th>
                <th>Phone / Mobile</th>
                <th>Email</th>
                <th>Delivery Site</th>
                <th>Target Plant / Equipment</th>
                {isSuperAdmin && <th>Account Owner</th>}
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
                      <span>Loading client accounts...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="11" style={{ textAlign: 'center', padding: '4rem 0', color: 'var(--text-muted)' }}>
                    No commercial clients found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => (
                  <tr key={student.id}>
                    <td 
                      style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', color: 'var(--primary-main)' }}
                      onClick={() => setViewingStudent(student)}
                    >
                      <div className="stat-icon blue" style={{ width: 32, height: 32, padding: 0, flexShrink: 0, background: '#eff6ff', color: '#2563eb' }}>
                        <Building2 size={16} />
                      </div>
                      <span style={{ maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{student.name}</span>
                    </td>
                    <td style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {student.program || 'Procurement Dept.'}
                    </td>
                    <td>
                      <span style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: '4px', fontSize: '0.8rem', color: '#475569' }}>
                        {student.highest_qualification || 'Industrial'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500, color: '#334155' }}>{student.passport_number || '-'}</td>
                    <td>{student.phone}</td>
                    <td>{student.email}</td>
                    <td style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {student.english_proficiency || student.address || '-'}
                    </td>
                    <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {student.preferred_course ? `${student.preferred_course}` : (student.preferred_country || '-')}
                    </td>
                    {isSuperAdmin && (
                      <td style={{ color: '#64748b', fontSize: '0.85rem' }}>
                        {student.user?.name || 'Super Admin'}
                      </td>
                    )}
                    <td>{getStatusBadge(student.status)}</td>
                    <td style={{ textAlign: 'right', position: 'sticky', right: 0, background: 'white', zIndex: 1, boxShadow: '-2px 0 5px rgba(0,0,0,0.05)' }}>
                      <button className="action-btn" onClick={() => handleOpenModal(student)} title="Edit Account">
                        <Edit2 size={16} />
                      </button>
                      <button className="action-btn delete" onClick={() => handleDelete(student.id)} disabled={deletingId === student.id} title="Delete">
                        {deletingId === student.id ? <Loader2 className="spin" size={16} /> : <Trash2 size={16} />}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Client Account Form Modal */}
        {isModalOpen && (
          <StudentFormModal 
            student={editingStudent}
            isEditing={!!editingStudent}
            onClose={handleCloseModal}
            onSuccess={fetchStudents}
          />
        )}

        {/* View Client Dossier Modal */}
        {viewingStudent && (
          <div className="modal-overlay fadeIn">
            <div className="modal-content slideUp" style={{ padding: 0, overflow: 'hidden', maxWidth: '800px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
              
              {/* Header */}
              <div className="profile-header">
                <div className="profile-cover" style={{ background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', height: '120px' }}></div>
                <button className="profile-close-btn" onClick={() => setViewingStudent(null)}>
                  <X size={20} />
                </button>
                <div className="profile-avatar-wrapper" style={{ bottom: '-30px', left: '2rem', width: '80px', height: '80px', border: '4px solid white', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px', boxShadow: 'var(--shadow-md)' }}>
                  <Building2 size={40} color="var(--primary-dark)" />
                </div>
              </div>

              {/* Body */}
              <div className="profile-body" style={{ padding: '3rem 2rem 2rem 2rem', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                  <div>
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.5rem 0', color: 'var(--primary-dark)' }}>{viewingStudent.name}</h2>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Mail size={16} /> {viewingStudent.email}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Phone size={16} /> {viewingStudent.phone}</span>
                    </div>
                  </div>
                  {getStatusBadge(viewingStudent.status)}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                  {/* Commercial Profile */}
                  <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Briefcase size={16} /> Commercial & Tax Details
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Key Contact</span>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{viewingStudent.program || 'Procurement Team'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Industry Sector</span>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingStudent.highest_qualification || '-'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>GSTIN / Tax ID</span>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem', color: '#0f172a' }}>{viewingStudent.passport_number || '-'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Agreed Terms</span>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingStudent.grades_percentage || 'Standard Advance'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Requirements & Plant Allocation */}
                  <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Factory size={16} /> Engineering & Plant Allocation
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Assigned Plant</span>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{viewingStudent.preferred_country || 'Unit 1'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Equipment Line</span>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingStudent.preferred_course || '-'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Scope / Volume</span>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingStudent.preferred_college || '-'}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Delivery Destination</span>
                        <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{viewingStudent.english_proficiency || 'Ex-Works'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Address */}
                {viewingStudent.address && (
                  <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                    <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <MapPin size={16} /> Factory / Registered Address
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-main)', lineHeight: 1.5 }}>{viewingStudent.address}</p>
                  </div>
                )}

                {/* Documents / Drawings */}
                <div style={{ padding: '1.25rem', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary-dark)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <FileText size={16} /> Technical Drawings & Specifications ({viewingStudent.documents?.length || 0})
                  </h3>
                  {viewingStudent.documents && viewingStudent.documents.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      {viewingStudent.documents.map(doc => (
                        <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem', backgroundColor: '#fff', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileText size={16} color="var(--primary-main)" />
                            <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{doc.name}</span>
                          </div>
                          <a href={`${STORAGE_BASE_URL}/${doc.file_path}`} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Download">
                            <Download size={14} />
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>No drawings or technical files uploaded for this client.</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="form-actions" style={{ padding: '1rem 2rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', backgroundColor: '#fff' }}>
                <button className="secondary-btn" onClick={() => { setViewingStudent(null); handleOpenModal(viewingStudent); }}>
                  <Edit2 size={16} style={{ marginRight: '0.5rem' }} /> Edit Client Details
                </button>
                <button className="primary-btn" onClick={() => setViewingStudent(null)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
