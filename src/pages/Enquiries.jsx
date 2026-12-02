import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Inbox,
  Search,
  UserCheck,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  Mail,
  Phone,
  Tag,
  FileText,
  X,
  Loader2,
  ExternalLink,
  RefreshCw,
  CheckSquare,
  Square,
  Ship,
  Plane,
  Truck,
  MapPin,
  Package
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const SOURCES = [
  'Direct RFQ / Email',
  'Website Enquiry',
  'Client Referral',
  'Freight Portal / Trade Fair',
  'Existing Client Order',
  'Cold Call / Outreach',
  'Bulk Import',
  'Other'
];

const TRADE_TYPES = ['Import', 'Export', 'Cross-Trade'];
const TRANSPORT_MODES = ['Ocean', 'Air', 'Road'];
const SHIPMENT_MODES = ['LCL', 'FCL', 'Courier'];
const CONTAINER_TYPES = ['20ft GP', '40ft GP', '40ft HC', '20ft Reefer', '40ft Reefer', 'Open Top', 'Flat Rack'];
const INCOTERMS = ['FOB', 'CIF', 'EXW', 'DDP', 'DAP', 'CFR / CNF', 'FCA', 'FAS'];

export default function Enquiries() {
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const [enquiries, setEnquiries] = useState([]);
  const [salesPersons, setSalesPersons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'unassigned' | 'assigned'
  const [salesPersonFilter, setSalesPersonFilter] = useState('');

  // Selection & Assignment state
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkSalesPersonId, setBulkSalesPersonId] = useState('');
  const [rowAssigneeMap, setRowAssigneeMap] = useState({});
  const [isAssigning, setIsAssigning] = useState(false);
  const [assigningRowId, setAssigningRowId] = useState(null);

  // Notifications
  const [toast, setToast] = useState(null);

  // Edit Modal
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    trade_type: 'Import',
    transport_mode: 'Ocean',
    shipment_mode: 'LCL',
    container_type: '',
    origin_country: '',
    origin_port: '',
    destination_country: '',
    destination_port: '',
    incoterms: '',
    commodity: '',
    weight_kg: '',
    volume_cbm: '',
    packages: '',
    source: '',
    notes: ''
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { mode: 'single', item } or { mode: 'bulk', ids }
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const showToast = (type, message, showPipelineLink = false) => {
    setToast({ type, message, showPipelineLink });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 6000);
  };

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [enqRes, usersRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/raw-leads`),
        axios.get(`${API_BASE_URL}/admin/users-list`)
      ]);

      const fetchedEnquiries = Array.isArray(enqRes.data) ? enqRes.data : [];
      const fetchedUsers = Array.isArray(usersRes.data) ? usersRes.data : [];

      setEnquiries(fetchedEnquiries);
      setSalesPersons(fetchedUsers);

      // Initialize per-row dropdown selections from existing assigned_to
      const initialMap = {};
      fetchedEnquiries.forEach((item) => {
        if (item.status === 'Assigned' && (item.assigned_to || item.user_id)) {
          initialMap[item.id] = String(item.assigned_to || item.user_id);
        }
      });
      setRowAssigneeMap(initialMap);
    } catch (err) {
      console.error('Error loading enquiries:', err);
      showToast('error', 'Failed to load enquiries. Please try refreshing.');
    } finally {
      setIsLoading(false);
    }
  };

  const isRowAssigned = (item) => {
    return item.status === 'Assigned' || Boolean(item.assigned_to) || Boolean(item.lead_id);
  };

  const getAssignedUser = useCallback((item) => {
    if (!isRowAssigned(item)) return null;
    if (item.assigned_user) return item.assigned_user;
    if (item.assignedUser) return item.assignedUser;
    const targetId = item.assigned_to || item.user_id;
    return salesPersons.find((u) => String(u.id) === String(targetId)) || item.user || null;
  }, [salesPersons]);

  // KPIs
  const stats = useMemo(() => {
    const total = enquiries.length;
    const assigned = enquiries.filter(isRowAssigned).length;
    const unassigned = total - assigned;
    return { total, unassigned, assigned };
  }, [enquiries]);

  // Filtered Enquiries
  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return enquiries.filter((item) => {
      const assigned = isRowAssigned(item);
      if (statusFilter === 'unassigned' && assigned) return false;
      if (statusFilter === 'assigned' && !assigned) return false;

      if (salesPersonFilter) {
        const assignedId = assigned ? (item.assigned_to || item.user_id) : null;
        if (String(assignedId) !== String(salesPersonFilter)) return false;
      }

      if (!q) return true;

      const assignedUser = getAssignedUser(item);
      const fields = [
        item.name,
        item.contact_person,
        item.email,
        item.phone,
        item.trade_type,
        item.transport_mode,
        item.shipment_mode,
        item.origin_country,
        item.origin_port,
        item.destination_country,
        item.destination_port,
        item.commodity,
        item.incoterms,
        item.source,
        item.notes,
        item.dateAdded,
        assignedUser?.name,
        assignedUser?.username
      ];

      return fields.some((val) => val && String(val).toLowerCase().includes(q));
    });
  }, [enquiries, searchQuery, statusFilter, salesPersonFilter, getAssignedUser]);

  // Checkbox selection handlers
  const allVisibleSelected =
    filteredEnquiries.length > 0 &&
    filteredEnquiries.every((item) => selectedIds.includes(item.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredEnquiries.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredEnquiries.map((i) => i.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Assign single enquiry
  const handleAssignSingle = async (item, targetUserId) => {
    const salesPersonId = targetUserId || rowAssigneeMap[item.id];
    if (!salesPersonId) {
      showToast('error', 'Please select a sales person before assigning.');
      return;
    }

    try {
      setAssigningRowId(item.id);
      const res = await axios.post(`${API_BASE_URL}/raw-leads/assign`, {
        ids: [item.id],
        sales_person_id: Number(salesPersonId)
      });

      const updatedItem = res.data?.enquiries?.[0];
      if (updatedItem) {
        setEnquiries((prev) => prev.map((e) => (e.id === item.id ? updatedItem : e)));
      } else {
        await fetchData();
      }

      setSelectedIds((prev) => prev.filter((id) => id !== item.id));
      showToast(
        'success',
        res.data?.message || `"${item.name}" assigned and added to Sales Pipeline!`,
        true
      );
    } catch (err) {
      console.error('Error assigning enquiry:', err);
      showToast('error', err.response?.data?.message || 'Failed to assign enquiry.');
    } finally {
      setAssigningRowId(null);
    }
  };

  // Bulk assign selected enquiries
  const handleBulkAssign = async () => {
    if (selectedIds.length === 0) {
      showToast('error', 'Please select at least one enquiry.');
      return;
    }

    const targetSalesPersonId = isSuperAdmin ? bulkSalesPersonId : currentUser?.id;
    if (!targetSalesPersonId) {
      showToast('error', 'Please choose a sales person to assign the selected enquiries.');
      return;
    }

    try {
      setIsAssigning(true);
      const res = await axios.post(`${API_BASE_URL}/raw-leads/assign`, {
        ids: selectedIds,
        sales_person_id: Number(targetSalesPersonId)
      });

      const updatedList = res.data?.enquiries || [];
      if (updatedList.length > 0) {
        const updatedMap = new Map(updatedList.map((u) => [u.id, u]));
        setEnquiries((prev) => prev.map((e) => updatedMap.get(e.id) || e));
        setRowAssigneeMap((prev) => {
          const next = { ...prev };
          updatedList.forEach((u) => {
            next[u.id] = String(targetSalesPersonId);
          });
          return next;
        });
      } else {
        await fetchData();
      }

      setSelectedIds([]);
      setBulkSalesPersonId('');
      showToast(
        'success',
        res.data?.message || `${updatedList.length} enquiries assigned and added to Sales Pipeline!`,
        true
      );
    } catch (err) {
      console.error('Error bulk assigning enquiries:', err);
      showToast('error', err.response?.data?.message || 'Failed to assign selected enquiries.');
    } finally {
      setIsAssigning(false);
    }
  };

  // Edit Enquiry
  const openEditModal = (item) => {
    setEditingEnquiry(item);
    setEditForm({
      name: item.name || '',
      contact_person: item.contact_person || '',
      email: item.email || '',
      phone: item.phone || '',
      trade_type: item.trade_type || 'Import',
      transport_mode: item.transport_mode || 'Ocean',
      shipment_mode: item.shipment_mode || 'LCL',
      container_type: item.container_type || '',
      origin_country: item.origin_country || '',
      origin_port: item.origin_port || '',
      destination_country: item.destination_country || '',
      destination_port: item.destination_port || '',
      incoterms: item.incoterms || '',
      commodity: item.commodity || '',
      weight_kg: item.weight_kg || '',
      volume_cbm: item.volume_cbm || '',
      packages: item.packages || '',
      source: item.source || '',
      notes: item.notes || ''
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) {
      showToast('error', 'Company / Client Name is required.');
      return;
    }

    try {
      setIsSavingEdit(true);
      const res = await axios.put(`${API_BASE_URL}/raw-leads/${editingEnquiry.id}`, {
        name: editForm.name.trim(),
        contact_person: editForm.contact_person.trim() || null,
        email: editForm.email.trim(),
        phone: editForm.phone.trim() || 'N/A',
        trade_type: editForm.trade_type,
        transport_mode: editForm.transport_mode,
        shipment_mode: editForm.shipment_mode,
        container_type: editForm.shipment_mode === 'FCL' ? (editForm.container_type || null) : null,
        origin_country: editForm.origin_country.trim() || null,
        origin_port: editForm.origin_port.trim() || null,
        destination_country: editForm.destination_country.trim() || null,
        destination_port: editForm.destination_port.trim() || null,
        incoterms: editForm.incoterms || null,
        commodity: editForm.commodity.trim() || null,
        weight_kg: editForm.weight_kg.trim() || null,
        volume_cbm: editForm.volume_cbm.trim() || null,
        packages: editForm.packages.trim() || null,
        source: editForm.source.trim() || 'Website Enquiry',
        notes: editForm.notes.trim()
      });

      setEnquiries((prev) => prev.map((item) => (item.id === editingEnquiry.id ? res.data : item)));
      setEditingEnquiry(null);
      showToast('success', 'Enquiry details updated.');
    } catch (err) {
      console.error('Error updating enquiry:', err);
      showToast('error', err.response?.data?.message || 'Failed to update enquiry.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Delete single or bulk
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      if (deleteTarget.mode === 'single') {
        await axios.delete(`${API_BASE_URL}/raw-leads/${deleteTarget.item.id}`);
        setEnquiries((prev) => prev.filter((item) => item.id !== deleteTarget.item.id));
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.item.id));
        showToast('success', `Deleted enquiry "${deleteTarget.item.name}".`);
      } else {
        await axios.post(`${API_BASE_URL}/raw-leads/bulk-delete`, {
          ids: deleteTarget.ids
        });
        const deletedSet = new Set(deleteTarget.ids);
        setEnquiries((prev) => prev.filter((item) => !deletedSet.has(item.id)));
        setSelectedIds([]);
        showToast('success', `Deleted ${deleteTarget.ids.length} selected enquiries.`);
      }
      setDeleteTarget(null);
    } catch (err) {
      console.error('Error deleting enquiries:', err);
      showToast('error', err.response?.data?.message || 'Failed to delete enquiry.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fadeIn" style={{ paddingBottom: '3rem' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          className="slideUp"
          style={{
            position: 'fixed',
            bottom: '1.5rem',
            right: '1.5rem',
            zIndex: 9999,
            background: toast.type === 'success' ? '#065f46' : '#991b1b',
            color: 'white',
            padding: '0.9rem 1.25rem',
            borderRadius: '12px',
            boxShadow: '0 15px 35px rgba(0,0,0,0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            maxWidth: '460px'
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={20} color="#34d399" /> : <AlertCircle size={20} color="#fca5a5" />}
          <div style={{ flex: 1, fontSize: '0.88rem', fontWeight: 600, lineHeight: 1.4 }}>{toast.message}</div>
          {toast.showPipelineLink && (
            <button
              type="button"
              onClick={() => navigate('/follow-up')}
              style={{
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.3)',
                color: 'white',
                padding: '0.35rem 0.7rem',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                flexShrink: 0
              }}
            >
              Pipeline <ArrowRight size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '2px' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.15rem',
          marginBottom: '1.5rem'
        }}
      >
        <div
          className="card"
          onClick={() => setStatusFilter('all')}
          style={{
            padding: '1.15rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            cursor: 'pointer',
            border: statusFilter === 'all' ? '2px solid #2563eb' : '1px solid #e2e8f0'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Inbox size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              Total Enquiries
            </span>
            <h3 style={{ margin: 0, fontSize: '1.65rem', color: '#0f172a', fontWeight: 800 }}>{stats.total}</h3>
          </div>
        </div>

        <div
          className="card"
          onClick={() => setStatusFilter('unassigned')}
          style={{
            padding: '1.15rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            cursor: 'pointer',
            border: statusFilter === 'unassigned' ? '2px solid #f59e0b' : '1px solid #e2e8f0'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Clock size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              Pending Assignment
            </span>
            <h3 style={{ margin: 0, fontSize: '1.65rem', color: '#b45309', fontWeight: 800 }}>{stats.unassigned}</h3>
          </div>
        </div>

        <div
          className="card"
          onClick={() => setStatusFilter('assigned')}
          style={{
            padding: '1.15rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            cursor: 'pointer',
            border: statusFilter === 'assigned' ? '2px solid #10b981' : '1px solid #e2e8f0'
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <UserCheck size={22} />
          </div>
          <div>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              Assigned to Sales Team
            </span>
            <h3 style={{ margin: 0, fontSize: '1.65rem', color: '#047857', fontWeight: 800 }}>{stats.assigned}</h3>
          </div>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem'
        }}
      >
        {/* Search + Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', flex: '1 1 420px' }}>
          <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: '340px' }}>
            <Search
              size={17}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
            />
            <input
              type="text"
              placeholder="Search enquiries, email, phone, source..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '0.58rem 0.9rem 0.58rem 2.35rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.88rem',
                outline: 'none'
              }}
            />
          </div>

          {/* Status Tabs */}
          <div
            style={{
              display: 'inline-flex',
              background: '#f1f5f9',
              padding: '3px',
              borderRadius: '9px',
              gap: '2px'
            }}
          >
            {[
              { id: 'all', label: `All (${stats.total})` },
              { id: 'unassigned', label: `Unassigned (${stats.unassigned})` },
              { id: 'assigned', label: `Assigned (${stats.assigned})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  border: 'none',
                  padding: '0.42rem 0.85rem',
                  borderRadius: '7px',
                  fontSize: '0.8rem',
                  fontWeight: statusFilter === tab.id ? 700 : 500,
                  background: statusFilter === tab.id ? 'white' : 'transparent',
                  color: statusFilter === tab.id ? '#1e3a8a' : '#64748b',
                  boxShadow: statusFilter === tab.id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sales Person Filter (Super Admin) */}
          {isSuperAdmin && (
            <select
              value={salesPersonFilter}
              onChange={(e) => setSalesPersonFilter(e.target.value)}
              style={{
                padding: '0.55rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '0.84rem',
                color: '#334155',
                background: 'white',
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="">All Sales Persons</option>
              {salesPersons.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} (@{sp.username})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={fetchData}
            title="Refresh Enquiries"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.58rem 0.9rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              color: '#334155',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={15} /> Refresh
          </button>

          <button
            type="button"
            onClick={() => navigate('/raw-leads')}
            className="primary-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
              color: 'white',
              fontWeight: 700,
              padding: '0.6rem 1.1rem',
              borderRadius: '8px',
              fontSize: '0.86rem',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 3px 10px rgba(37, 99, 235, 0.25)'
            }}
          >
            <Plus size={16} /> Add / Import Enquiries
          </button>
        </div>
      </div>

      {/* Bulk Assignment Toolbar (Visible when 1+ rows selected) */}
      {selectedIds.length > 0 && (
        <div
          className="slideUp"
          style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #eef2ff 100%)',
            border: '1.5px solid #93c5fd',
            borderRadius: '12px',
            padding: '0.85rem 1.25rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.1)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span
              style={{
                background: '#2563eb',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.82rem',
                padding: '0.25rem 0.65rem',
                borderRadius: '999px'
              }}
            >
              {selectedIds.length} Selected
            </span>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e3a8a' }}>
              {isSuperAdmin
                ? 'Assign selected enquiries to a Sales Person (pushes them to Sales Pipeline):'
                : 'Move selected enquiries to your Sales Pipeline:'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            {isSuperAdmin && (
              <select
                value={bulkSalesPersonId}
                onChange={(e) => setBulkSalesPersonId(e.target.value)}
                style={{
                  padding: '0.52rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #93c5fd',
                  background: 'white',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: '#1e293b',
                  minWidth: '220px',
                  outline: 'none'
                }}
              >
                <option value="">-- Choose Sales Person --</option>
                {salesPersons.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} (@{sp.username}) {sp.role === 'super_admin' ? '★ Super Admin' : ''}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleBulkAssign}
              disabled={isAssigning}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.55rem 1.15rem',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #059669, #10b981)',
                color: 'white',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: isAssigning ? 'not-allowed' : 'pointer',
                boxShadow: '0 3px 10px rgba(16, 185, 129, 0.25)'
              }}
            >
              {isAssigning ? <Loader2 size={15} className="spinner" /> : <UserCheck size={15} />}
              {isSuperAdmin ? 'Assign & Push to Pipeline' : 'Move to My Pipeline'}
            </button>

            <button
              type="button"
              onClick={() => setDeleteTarget({ mode: 'bulk', ids: selectedIds })}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.55rem 0.9rem',
                borderRadius: '8px',
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#dc2626',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer'
              }}
            >
              <Trash2 size={15} /> Delete
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Enquiries Table Card */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div className="table-wrapper">
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '920px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: '0.9rem 1rem', width: '44px' }}>
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    title={allVisibleSelected ? 'Deselect all visible' : 'Select all visible'}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: allVisibleSelected ? '#2563eb' : '#94a3b8',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    {allVisibleSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Enquiry / Client
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Shipment &amp; Route
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Contact Details
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Source &amp; Date
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Status
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                  Assign to Sales Person
                </th>
                <th style={{ padding: '0.9rem 1rem', fontSize: '0.76rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700, textAlign: 'right' }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan="8" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    <Loader2 size={26} className="spinner" style={{ marginBottom: '0.5rem', color: '#2563eb' }} />
                    <div>Loading enquiries...</div>
                  </td>
                </tr>
              ) : filteredEnquiries.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ padding: '3.5rem', textAlign: 'center', color: '#64748b' }}>
                    <Inbox size={36} style={{ color: '#cbd5e1', marginBottom: '0.5rem' }} />
                    <div style={{ fontWeight: 700, color: '#334155', fontSize: '1rem', marginBottom: '0.3rem' }}>
                      No enquiries found
                    </div>
                    <div style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
                      {enquiries.length === 0
                        ? 'Add single enquiries or bulk import Excel/CSV files from the Add Enquiries page.'
                        : 'Try clearing your search or status filter.'}
                    </div>
                    {enquiries.length === 0 && (
                      <button
                        type="button"
                        onClick={() => navigate('/raw-leads')}
                        style={{
                          background: '#2563eb',
                          color: 'white',
                          border: 'none',
                          padding: '0.55rem 1.1rem',
                          borderRadius: '8px',
                          fontWeight: 600,
                          fontSize: '0.86rem',
                          cursor: 'pointer'
                        }}
                      >
                        Go to Add Enquiries
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredEnquiries.map((item) => {
                  const assigned = isRowAssigned(item);
                  const assignedUser = getAssignedUser(item);
                  const isChecked = selectedIds.includes(item.id);
                  const selectedAssignee = rowAssigneeMap[item.id] ?? '';
                  const isRowAssigning = assigningRowId === item.id;

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: '1px solid #f1f5f9',
                        background: isChecked ? '#eff6ff' : 'transparent',
                        transition: 'background 0.15s'
                      }}
                    >
                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(item.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: isChecked ? '#2563eb' : '#94a3b8',
                            display: 'flex',
                            alignItems: 'center',
                            marginTop: '2px'
                          }}
                        >
                          {isChecked ? <CheckSquare size={18} /> : <Square size={18} />}
                        </button>
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', maxWidth: '250px' }}>
                        <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.94rem', marginBottom: '0.15rem' }}>
                          {item.name || 'Unnamed Enquiry'}
                        </div>
                        {item.contact_person && (
                          <div style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600, marginBottom: '0.2rem' }}>
                            Attn: {item.contact_person}
                          </div>
                        )}
                        {item.commodity && (
                          <div style={{ fontSize: '0.77rem', color: '#1e3a8a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.2rem' }}>
                            <Package size={12} /> {item.commodity}
                          </div>
                        )}
                        {item.notes && (
                          <div
                            style={{
                              fontSize: '0.76rem',
                              color: '#64748b',
                              lineHeight: 1.4,
                              display: '-webkit-box',
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: 'vertical',
                              overflow: 'hidden'
                            }}
                            title={item.notes}
                          >
                            {item.notes}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', minWidth: '215px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.35rem' }}>
                          {item.trade_type && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 800, padding: '0.15rem 0.5rem', borderRadius: '999px', background: item.trade_type === 'Export' ? '#dbeafe' : item.trade_type === 'Cross-Trade' ? '#f3e8ff' : '#fef3c7', color: item.trade_type === 'Export' ? '#1d4ed8' : item.trade_type === 'Cross-Trade' ? '#7e22ce' : '#b45309' }}>
                              {item.trade_type}
                            </span>
                          )}
                          {(item.transport_mode || item.shipment_mode) && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.5rem', borderRadius: '999px', background: '#ecfdf5', color: '#065f46', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                              {item.transport_mode === 'Air' ? <Plane size={11} /> : item.transport_mode === 'Road' ? <Truck size={11} /> : <Ship size={11} />}
                              {[item.transport_mode, item.shipment_mode, item.container_type].filter(Boolean).join(' • ')}
                            </span>
                          )}
                          {item.incoterms && (
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '0.15rem 0.45rem', borderRadius: '6px', background: '#f1f5f9', color: '#334155' }}>
                              {item.incoterms}
                            </span>
                          )}
                        </div>
                        {(item.origin_port || item.origin_country || item.destination_port || item.destination_country) && (
                          <div style={{ fontSize: '0.77rem', color: '#334155', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.2rem' }}>
                            <MapPin size={12} color="#2563eb" style={{ flexShrink: 0 }} />
                            <span>
                              {[item.origin_port, item.origin_country].filter(Boolean).join(', ') || 'Origin'}
                              {' → '}
                              {[item.destination_port, item.destination_country].filter(Boolean).join(', ') || 'Destination'}
                            </span>
                          </div>
                        )}
                        {(item.weight_kg || item.volume_cbm || item.packages) && (
                          <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                            {[item.weight_kg && `Wt: ${item.weight_kg}`, item.volume_cbm && `Vol: ${item.volume_cbm}`, item.packages].filter(Boolean).join(' | ')}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.82rem', color: '#334155' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Mail size={13} color="#64748b" />
                            <span>{item.email || '—'}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Phone size={13} color="#64748b" />
                            <span>{item.phone || 'N/A'}</span>
                          </div>
                        </div>
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', alignItems: 'flex-start' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: 600
                            }}
                          >
                            <Tag size={11} /> {item.source || 'Direct RFQ'}
                          </span>
                          <span style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                            {item.dateAdded || (item.created_at ? new Date(item.created_at).toLocaleDateString() : '—')}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        {assigned ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                padding: '0.25rem 0.65rem',
                                borderRadius: '999px',
                                background: '#dcfce7',
                                color: '#15803d',
                                fontWeight: 700,
                                fontSize: '0.75rem'
                              }}
                            >
                              <UserCheck size={12} /> Assigned
                            </span>
                            {assignedUser && (
                              <span style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>
                                {assignedUser.name} (@{assignedUser.username})
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.25rem 0.65rem',
                              borderRadius: '999px',
                              background: '#fef3c7',
                              color: '#b45309',
                              fontWeight: 700,
                              fontSize: '0.75rem'
                            }}
                          >
                            <Clock size={12} /> Unassigned
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top' }}>
                        {isSuperAdmin ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <select
                              value={selectedAssignee}
                              onChange={(e) =>
                                setRowAssigneeMap((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value
                                }))
                              }
                              style={{
                                padding: '0.42rem 0.6rem',
                                borderRadius: '7px',
                                border: '1px solid #cbd5e1',
                                fontSize: '0.8rem',
                                color: '#1e293b',
                                background: 'white',
                                maxWidth: '175px',
                                outline: 'none'
                              }}
                            >
                              <option value="">Select Sales Person...</option>
                              {salesPersons.map((sp) => (
                                <option key={sp.id} value={sp.id}>
                                  {sp.name} (@{sp.username})
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={!selectedAssignee || isRowAssigning}
                              onClick={() => handleAssignSingle(item)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.44rem 0.75rem',
                                borderRadius: '7px',
                                border: 'none',
                                background: !selectedAssignee
                                  ? '#e2e8f0'
                                  : assigned
                                  ? '#4f46e5'
                                  : '#059669',
                                color: !selectedAssignee ? '#94a3b8' : 'white',
                                fontWeight: 700,
                                fontSize: '0.78rem',
                                cursor: !selectedAssignee || isRowAssigning ? 'not-allowed' : 'pointer',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {isRowAssigning ? (
                                <Loader2 size={13} className="spinner" />
                              ) : (
                                <UserCheck size={13} />
                              )}
                              {assigned ? 'Reassign' : 'Assign'}
                            </button>
                          </div>
                        ) : (
                          <div>
                            {!assigned ? (
                              <button
                                type="button"
                                disabled={isRowAssigning}
                                onClick={() => handleAssignSingle(item, currentUser?.id)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  padding: '0.44rem 0.8rem',
                                  borderRadius: '7px',
                                  border: 'none',
                                  background: '#059669',
                                  color: 'white',
                                  fontWeight: 700,
                                  fontSize: '0.78rem',
                                  cursor: 'pointer'
                                }}
                              >
                                <UserCheck size={13} /> Move to My Pipeline
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(item.lead_id ? `/leads/${item.lead_id}` : '/follow-up')
                                }
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  padding: '0.4rem 0.75rem',
                                  borderRadius: '7px',
                                  border: '1px solid #bfdbfe',
                                  background: '#eff6ff',
                                  color: '#1d4ed8',
                                  fontWeight: 600,
                                  fontSize: '0.78rem',
                                  cursor: 'pointer'
                                }}
                              >
                                <ExternalLink size={13} /> Open in Pipeline
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1rem', verticalAlign: 'top', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          {assigned && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(item.lead_id ? `/leads/${item.lead_id}` : '/follow-up')
                              }
                              title="Open in Sales Pipeline"
                              style={{
                                border: 'none',
                                background: '#eff6ff',
                                color: '#2563eb',
                                padding: '0.42rem',
                                borderRadius: '6px',
                                cursor: 'pointer'
                              }}
                            >
                              <ExternalLink size={15} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit Enquiry"
                            style={{
                              border: 'none',
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '0.42rem',
                              borderRadius: '6px',
                              cursor: 'pointer'
                            }}
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget({ mode: 'single', item })}
                            title="Delete Enquiry"
                            style={{
                              border: 'none',
                              background: '#fee2e2',
                              color: '#ef4444',
                              padding: '0.42rem',
                              borderRadius: '6px',
                              cursor: 'pointer'
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Enquiry Modal */}
      {editingEnquiry && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
        >
          <div
            className="slideUp"
            style={{
              background: 'white',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)'
            }}
          >
            <div
              style={{
                flexShrink: 0,
                padding: '1.15rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#f8fafc'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <FileText size={18} color="#2563eb" />
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0f172a' }}>Edit Freight Enquiry</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEnquiry(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', padding: '1.35rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                    Company / Client Name *
                  </label>
                  <input type="text" required value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                    Contact Person
                  </label>
                  <input type="text" value={editForm.contact_person} onChange={(e) => setEditForm((p) => ({ ...p, contact_person: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                    Email
                  </label>
                  <input type="email" value={editForm.email} onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>
                    Phone
                  </label>
                  <input type="text" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: '8px' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.65rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Trade Type</label>
                  <select value={editForm.trade_type} onChange={(e) => setEditForm((p) => ({ ...p, trade_type: e.target.value }))} style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white' }}>
                    {TRADE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Transport</label>
                  <select value={editForm.transport_mode} onChange={(e) => setEditForm((p) => ({ ...p, transport_mode: e.target.value }))} style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white' }}>
                    {TRANSPORT_MODES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Mode</label>
                  <select value={editForm.shipment_mode} onChange={(e) => setEditForm((p) => ({ ...p, shipment_mode: e.target.value }))} style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white' }}>
                    {SHIPMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Incoterms</label>
                  <select value={editForm.incoterms} onChange={(e) => setEditForm((p) => ({ ...p, incoterms: e.target.value }))} style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white' }}>
                    <option value="">—</option>
                    {INCOTERMS.map((i) => <option key={i} value={i}>{i}</option>)}
                  </select>
                </div>
              </div>

              {editForm.shipment_mode === 'FCL' && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Container Type</label>
                  <select value={editForm.container_type} onChange={(e) => setEditForm((p) => ({ ...p, container_type: e.target.value }))} style={{ width: '100%', padding: '0.52rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: 'white' }}>
                    <option value="">Select container...</option>
                    {CONTAINER_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Origin Country</label>
                  <input type="text" value={editForm.origin_country} onChange={(e) => setEditForm((p) => ({ ...p, origin_country: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Origin Port / City</label>
                  <input type="text" value={editForm.origin_port} onChange={(e) => setEditForm((p) => ({ ...p, origin_port: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Destination Country</label>
                  <input type="text" value={editForm.destination_country} onChange={(e) => setEditForm((p) => ({ ...p, destination_country: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Destination Port / City</label>
                  <input type="text" value={editForm.destination_port} onChange={(e) => setEditForm((p) => ({ ...p, destination_port: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.7rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Commodity</label>
                  <input type="text" value={editForm.commodity} onChange={(e) => setEditForm((p) => ({ ...p, commodity: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Weight (KG)</label>
                  <input type="text" value={editForm.weight_kg} onChange={(e) => setEditForm((p) => ({ ...p, weight_kg: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Volume (CBM)</label>
                  <input type="text" value={editForm.volume_cbm} onChange={(e) => setEditForm((p) => ({ ...p, volume_cbm: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Source</label>
                <select value={editForm.source} onChange={(e) => setEditForm((p) => ({ ...p, source: e.target.value }))} className="form-select" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                  <option value="">Select source...</option>
                  {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                  {editForm.source && !SOURCES.includes(editForm.source) && <option value={editForm.source}>{editForm.source}</option>}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '0.25rem' }}>Additional Notes</label>
                <textarea rows={2} value={editForm.notes} onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))} className="form-input" style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px', resize: 'vertical' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.7rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingEnquiry(null)}
                  style={{
                    padding: '0.58rem 1.1rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    color: '#475569',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  style={{
                    padding: '0.58rem 1.25rem',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#2563eb',
                    color: 'white',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '1rem'
          }}
        >
          <div
            className="slideUp"
            style={{
              background: 'white',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.85rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  background: '#fee2e2',
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Trash2 size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0f172a' }}>Confirm Deletion</h3>
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                  {deleteTarget.mode === 'single'
                    ? `Remove "${deleteTarget.item?.name}" from Enquiries?`
                    : `Remove ${deleteTarget.ids.length} selected enquiries?`}
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.7rem', marginTop: '1.25rem' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={{
                  padding: '0.55rem 1.05rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#475569',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                style={{
                  padding: '0.55rem 1.15rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#dc2626',
                  color: 'white',
                  fontWeight: 700,
                  cursor: isDeleting ? 'not-allowed' : 'pointer'
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
