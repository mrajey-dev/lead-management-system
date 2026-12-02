import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Package,
  Calendar,
  Clock,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Check,
  CheckCircle2,
  Copy,
  Send,
  Bell,
  BellRing,
  Sparkles,
  Loader2,
  Briefcase,
  Factory,
  MessageSquare,
  X,
  FileText,
  Download,
  Plus,
  Ship,
  Plane,
  Truck,
  Globe,
  Box
} from 'lucide-react';
import axios from 'axios';
import PhoneInputWithCountry, { validatePhoneNumber } from '../components/PhoneInputWithCountry';
import StudentFormModal from '../components/StudentFormModal';
import QuotationModal, { downloadQuotationPDF } from '../components/QuotationModal';
import { API_BASE_URL } from '../config/api';

const API_URL = `${API_BASE_URL}/leads`;
const STORAGE_KEY_COLUMNS = 'shridatta_pipeline_columns';
const STORAGE_KEY_REMINDERS = 'shridatta_pipeline_reminders';

const DEFAULT_COLUMNS = {
  raw: { title: 'Raw Leads', color: '#6366f1' },
  hot: { title: 'Hot Deals', color: '#ff4500' },
  warm: { title: 'Active Quotations', color: '#facc15' },
  cold: { title: 'Technical Feasibility', color: '#3b82f6' },
  closed: { title: 'Closed / Lost', color: '#64748b' },
  approved: { title: 'PO Confirmed / Client', color: '#10b981', isApproved: true }
};

// Audio chime for reminder trigger
const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.18);
    gain2.gain.setValueAtTime(0.3, now + 0.18);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.65);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.65);
  } catch (err) {
    console.warn('Audio chime failed:', err);
  }
};

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Columns & Reminders state
  const [columns, setColumns] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COLUMNS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return DEFAULT_COLUMNS;
  });

  const [reminders, setReminders] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REMINDERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {};
  });

  // Edit Lead State
  const [isEditingLead, setIsEditingLead] = useState(false);
  const [isSavingLead, setIsSavingLead] = useState(false);
  const [leadEditForm, setLeadEditForm] = useState({
    name: '',
    contact_person: '',
    program: '',
    email: '',
    phone: '',
    location: '',
    trade_type: '',
    transport_mode: '',
    shipment_mode: '',
    container_type: '',
    origin_country: '',
    origin_port: '',
    destination_country: '',
    destination_port: '',
    incoterms: '',
    commodity: '',
    hs_code: '',
    weight_kg: '',
    volume_cbm: '',
    packages: '',
    cargo_type: '',
    expected_date: '',
    industry_sector: '',
    payment_terms: '',
    assigned_plant: '',
    delivery_port: '',
    product_equipment: ''
  });

  // Reminder State
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [reminderNote, setReminderNote] = useState('');
  const [isEditingReminder, setIsEditingReminder] = useState(false);
  const [reminderStatusMsg, setReminderStatusMsg] = useState('');
  const [notifPermission, setNotifPermission] = useState(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
  });

  // Notes State
  const [newNote, setNewNote] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [savingNoteId, setSavingNoteId] = useState(null);
  const [deletingNoteId, setDeletingNoteId] = useState(null);

  // Copy feedback
  const [copiedField, setCopiedField] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  // Quotations state
  const [quotations, setQuotations] = useState([]);
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [isLoadingQuotations, setIsLoadingQuotations] = useState(false);

  useEffect(() => {
    const handleColsUpdated = (e) => {
      if (e.detail) setColumns(e.detail);
    };
    window.addEventListener('shridatta_columns_updated', handleColsUpdated);
    return () => window.removeEventListener('shridatta_columns_updated', handleColsUpdated);
  }, []);

  useEffect(() => {
    fetchLeadData();
    fetchQuotations();
  }, [id]);

  const fetchQuotations = async () => {
    if (!id) return;
    setIsLoadingQuotations(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/quotations?lead_id=${id}`);
      setQuotations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.warn('Could not load quotations:', err);
    } finally {
      setIsLoadingQuotations(false);
    }
  };

  const handleUpdateQuotationStatus = async (quotation, newStatus) => {
    try {
      const res = await axios.put(`${API_BASE_URL}/quotations/${quotation.id}`, { status: newStatus });
      setQuotations((prev) => prev.map((q) => (q.id === quotation.id ? res.data : q)));
    } catch (err) {
      console.error('Failed to update quotation status:', err);
      alert('Failed to update quotation status.');
    }
  };

  const handleDeleteQuotation = async (quotationId) => {
    if (!window.confirm('Delete this quotation?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/quotations/${quotationId}`);
      setQuotations((prev) => prev.filter((q) => q.id !== quotationId));
    } catch (err) {
      console.error('Failed to delete quotation:', err);
      alert('Failed to delete quotation.');
    }
  };

  const fetchLeadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API_URL}/${id}`);
      const raw = res.data;
      const formatted = {
        ...raw,
        id: raw.id.toString(),
        column: raw.type,
        program: raw.location,
        avatar: (raw.id % 7) + 1,
        date: new Date(raw.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        notes: typeof raw.notes === 'string' ? JSON.parse(raw.notes) : (raw.notes || [])
      };
      setLead(formatted);

      setLeadEditForm({
        name: formatted.name || '',
        contact_person: formatted.contact_person || '',
        program: formatted.program || formatted.location || '',
        email: formatted.email || '',
        phone: formatted.phone || '',
        location: formatted.location || '',
        trade_type: formatted.trade_type || '',
        transport_mode: formatted.transport_mode || '',
        shipment_mode: formatted.shipment_mode || '',
        container_type: formatted.container_type || '',
        origin_country: formatted.origin_country || '',
        origin_port: formatted.origin_port || '',
        destination_country: formatted.destination_country || '',
        destination_port: formatted.destination_port || '',
        incoterms: formatted.incoterms || '',
        commodity: formatted.commodity || '',
        hs_code: formatted.hs_code || '',
        weight_kg: formatted.weight_kg || '',
        volume_cbm: formatted.volume_cbm || '',
        packages: formatted.packages || '',
        cargo_type: formatted.cargo_type || '',
        expected_date: formatted.expected_date || '',
        industry_sector: formatted.student?.highest_qualification || formatted.client?.highest_qualification || '',
        payment_terms: formatted.student?.grades_percentage || formatted.client?.grades_percentage || '',
        assigned_plant: formatted.student?.preferred_country || formatted.client?.preferred_country || '',
        delivery_port: formatted.student?.preferred_college || formatted.client?.preferred_college || '',
        product_equipment: formatted.student?.preferred_course || formatted.client?.preferred_course || ''
      });

      const existingRem = reminders[formatted.id];
      if (existingRem) {
        setReminderDate(existingRem.reminderDate || '');
        setReminderTime(existingRem.reminderTime || '');
        setReminderNote(existingRem.note || '');
      } else {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setReminderDate(tomorrow.toISOString().slice(0, 10));
        setReminderTime('10:00');
        setReminderNote('');
      }
    } catch (err) {
      console.error('Failed to load lead details:', err);
      setError('Could not load deal details. The deal may have been removed or you may lack permissions.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleStatusChange = async (newColumn) => {
    if (!lead) return;
    const previous = lead.column;
    setLead(prev => ({ ...prev, column: newColumn, type: newColumn }));
    try {
      await axios.put(`${API_URL}/${lead.id}`, { type: newColumn });
    } catch (err) {
      console.error('Failed to update stage:', err);
      setLead(prev => ({ ...prev, column: previous, type: previous }));
      alert('Failed to update deal stage on server.');
    }
  };

  const handleSaveLeadDetails = async (e) => {
    e.preventDefault();
    if (!lead) return;

    if (leadEditForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(leadEditForm.email.trim())) {
      alert('Please enter a valid corporate email address.');
      return;
    }
    if (leadEditForm.phone.trim()) {
      const valRes = validatePhoneNumber(leadEditForm.phone);
      if (!valRes.isValid) {
        alert(valRes.message);
        return;
      }
    }

    setIsSavingLead(true);
    try {
      const originStr = [leadEditForm.origin_port, leadEditForm.origin_country].filter(Boolean).join(', ');
      const destStr = [leadEditForm.destination_port, leadEditForm.destination_country].filter(Boolean).join(', ');
      const autoRoute = (originStr && destStr) ? `${originStr} → ${destStr}` : '';
      const modeSummary = [
        leadEditForm.trade_type,
        leadEditForm.transport_mode,
        leadEditForm.shipment_mode ? `(${leadEditForm.shipment_mode})` : ''
      ].filter(Boolean).join(' • ');

      const payload = {
        name: leadEditForm.name.trim(),
        contact_person: leadEditForm.contact_person.trim() || null,
        location: leadEditForm.location.trim() || autoRoute || leadEditForm.program.trim(),
        program: modeSummary || leadEditForm.program.trim(),
        email: leadEditForm.email.trim(),
        phone: leadEditForm.phone.trim(),
        trade_type: leadEditForm.trade_type || null,
        transport_mode: leadEditForm.transport_mode || null,
        shipment_mode: leadEditForm.shipment_mode || null,
        container_type: leadEditForm.shipment_mode === 'FCL' ? (leadEditForm.container_type || null) : null,
        origin_country: leadEditForm.origin_country.trim() || null,
        origin_port: leadEditForm.origin_port.trim() || null,
        destination_country: leadEditForm.destination_country.trim() || null,
        destination_port: leadEditForm.destination_port.trim() || null,
        incoterms: leadEditForm.incoterms || null,
        commodity: leadEditForm.commodity.trim() || null,
        hs_code: leadEditForm.hs_code.trim() || null,
        weight_kg: leadEditForm.weight_kg.trim() || null,
        volume_cbm: leadEditForm.volume_cbm.trim() || null,
        packages: leadEditForm.packages.trim() || null,
        cargo_type: leadEditForm.cargo_type || null,
        expected_date: leadEditForm.expected_date || null
      };

      await axios.put(`${API_URL}/${lead.id}`, payload);

      setLead(prev => ({
        ...prev,
        ...payload
      }));

      setIsEditingLead(false);
    } catch (err) {
      console.error('Failed to update deal:', err);
      alert('Failed to update deal details: ' + (err.response?.data?.message || err.message));
    } finally {
      setIsSavingLead(false);
    }
  };

  const handleRequestPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        const perm = await Notification.requestPermission();
        setNotifPermission(perm);
      } catch (err) {
        console.warn('Notification permission error:', err);
      }
    }
  };

  const handleTestNotification = async () => {
    playChime();
    const notifTitle = `🔔 Follow-up Reminder: ${lead?.name || 'Client Deal'}`;
    const notifBody = reminderNote || `Scheduled follow-up meeting with ${lead?.name || 'Client'}`;

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      if ('serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            reg.showNotification(notifTitle, {
              body: notifBody,
              icon: '/logo-icon.png',
              badge: '/logo-icon.png',
              requireInteraction: true,
              data: { url: `/leads/${lead?.id}`, leadId: lead?.id }
            });
            setReminderStatusMsg('✓ Windows test alert triggered (Audio chime played)!');
            setTimeout(() => setReminderStatusMsg(''), 4000);
            return;
          }
        } catch (e) {}
      }

      try {
        new Notification(notifTitle, {
          body: notifBody,
          icon: '/logo-icon.png'
        });
      } catch (err) {
        console.warn('Desktop notification error:', err);
      }
    }
    setReminderStatusMsg('✓ Test alert triggered (Audio chime played)!');
    setTimeout(() => setReminderStatusMsg(''), 4000);
  };

  const applyReminderPreset = (preset) => {
    const now = new Date();
    if (preset === '2h') {
      const in2h = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      setReminderDate(in2h.toISOString().slice(0, 10));
      setReminderTime(in2h.toTimeString().slice(0, 5));
    } else if (preset === 'tomorrow') {
      const tom = new Date();
      tom.setDate(tom.getDate() + 1);
      setReminderDate(tom.toISOString().slice(0, 10));
      setReminderTime('10:00');
    } else if (preset === '2days') {
      const in2d = new Date();
      in2d.setDate(in2d.getDate() + 2);
      setReminderDate(in2d.toISOString().slice(0, 10));
      setReminderTime('10:00');
    } else if (preset === 'nextweek') {
      const nextMon = new Date();
      const day = nextMon.getDay();
      const diff = 8 - (day === 0 ? 7 : day);
      nextMon.setDate(nextMon.getDate() + diff);
      setReminderDate(nextMon.toISOString().slice(0, 10));
      setReminderTime('10:00');
    }
  };

  const handleSaveReminder = async (e) => {
    if (e) e.preventDefault();
    if (!lead || !reminderDate || !reminderTime) return;

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifPermission(perm);
      } catch (err) {}
    }

    const newReminder = {
      id: Date.now().toString(),
      leadId: lead.id,
      leadName: lead.name,
      email: lead.email,
      phone: lead.phone,
      program: lead.program,
      reminderDate,
      reminderTime,
      note: reminderNote.trim() || 'Follow-up with client',
      isCompleted: false,
      notified: false,
      createdAt: new Date().toISOString()
    };

    const updated = { ...reminders, [lead.id]: newReminder };
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
    setIsEditingReminder(false);
    setReminderStatusMsg(`✓ Reminder set for ${reminderDate} at ${reminderTime}!`);
    setTimeout(() => setReminderStatusMsg(''), 4000);

    // Sync log note
    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });
    const reminderLog = {
      id: Date.now().toString(),
      text: `⏰ Follow-up reminder scheduled for ${reminderDate} at ${reminderTime}${reminderNote.trim() ? `: "${reminderNote.trim()}"` : ''}`,
      author: 'Reminder Bot',
      time: timestamp,
      isReminder: true
    };
    const updatedNotes = [...(lead.notes || []), reminderLog];
    try {
      await axios.put(`${API_URL}/${lead.id}`, { notes: updatedNotes });
      setLead(prev => ({ ...prev, notes: updatedNotes }));
    } catch (err) {
      console.warn('Failed to log reminder note to backend:', err);
    }
  };

  const handleDeleteReminder = () => {
    if (!lead) return;
    const updated = { ...reminders };
    delete updated[lead.id];
    delete updated[String(lead.id)];
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
    setIsEditingReminder(false);
    setReminderStatusMsg('Reminder cleared.');
    setTimeout(() => setReminderStatusMsg(''), 3000);
  };

  const handleMarkReminderComplete = () => {
    if (!lead || !reminders[lead.id]) return;
    const updated = {
      ...reminders,
      [lead.id]: {
        ...reminders[lead.id],
        isCompleted: true
      }
    };
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
    setReminderStatusMsg('✓ Follow-up marked as completed!');
    setTimeout(() => setReminderStatusMsg(''), 4000);
  };

  // Notes operations
  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim() || !lead) return;
    setIsSubmittingNote(true);

    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const newEntry = {
      id: Date.now().toString(),
      text: newNote.trim(),
      author: currentUser?.name || currentUser?.username || 'Admin',
      time: timestamp
    };

    const updatedNotes = [...(lead.notes || []), newEntry];
    try {
      await axios.put(`${API_URL}/${lead.id}`, { notes: updatedNotes });
      setLead(prev => ({ ...prev, notes: updatedNotes }));
      setNewNote('');
    } catch (err) {
      console.error(err);
      alert('Failed to post note.');
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!lead) return;
    const updatedNotes = (lead.notes || []).filter(n => n.id !== noteId);
    setDeletingNoteId(noteId);
    try {
      await axios.put(`${API_URL}/${lead.id}`, { notes: updatedNotes });
      setLead(prev => ({ ...prev, notes: updatedNotes }));
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingNoteId(null);
    }
  };

  const handleSaveEdit = async (noteId) => {
    if (!editNoteText.trim() || !lead) return;
    const updatedNotes = (lead.notes || []).map(n =>
      n.id === noteId ? { ...n, text: editNoteText.trim() } : n
    );
    setSavingNoteId(noteId);
    try {
      await axios.put(`${API_URL}/${lead.id}`, { notes: updatedNotes });
      setLead(prev => ({ ...prev, notes: updatedNotes }));
      setEditingNoteId(null);
      setEditNoteText('');
    } catch (err) {
      console.error(err);
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleDeleteLeadConfirm = async () => {
    if (!lead) return;
    setIsDeleting(true);
    try {
      await axios.delete(`${API_URL}/${lead.id}`);
      // Remove reminder
      const savedReminders = JSON.parse(localStorage.getItem(STORAGE_KEY_REMINDERS) || '{}');
      delete savedReminders[lead.id];
      delete savedReminders[String(lead.id)];
      localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(savedReminders));

      navigate('/follow-up');
    } catch (err) {
      console.error('Failed to delete deal:', err);
      alert('Failed to delete deal: ' + (err.response?.data?.message || err.message));
      setIsDeleting(false);
      setDeleteConfirmOpen(false);
    }
  };

  if (isLoading) {
    return (
      <div style={{
        minHeight: '520px',
        background: 'white',
        borderRadius: '20px',
        border: '1.5px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4rem 2rem',
        gap: '1.25rem',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)'
      }}>
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
          border: '2px solid #bfdbfe',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <Loader2 size={32} className="spinner" style={{ color: '#2563eb' }} />
        </div>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
            Loading Deal Information...
          </h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
            Fetching customer profile, quotation terms, and technical discussion notes
          </p>
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div style={{
        padding: '3rem 2rem',
        background: 'white',
        borderRadius: '20px',
        border: '1.5px solid #fee2e2',
        textAlign: 'center'
      }}>
        <h3 style={{ color: '#dc2626', margin: '0 0 0.5rem 0', fontWeight: 800 }}>Deal Not Found</h3>
        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
          {error || 'The requested deal could not be found or has been deleted.'}
        </p>
        <Link
          to="/follow-up"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.6rem 1.25rem',
            background: '#2563eb',
            color: 'white',
            borderRadius: '10px',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '0.88rem'
          }}
        >
          <ArrowLeft size={16} /> Return to Sales Pipeline
        </Link>
      </div>
    );
  }

  const activeReminder = reminders[lead.id];
  const stageColor = columns[lead.column]?.color || '#3b82f6';

  return (
    <div className="fadeIn" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      
      {/* Top Breadcrumb Navigation & Quick Actions Bar */}
      <div style={{
        background: 'white',
        borderRadius: '16px',
        padding: '0.85rem 1.5rem',
        border: '1.5px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.85rem',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button
            type="button"
            onClick={() => navigate('/follow-up')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#f8fafc',
              border: '1.5px solid #cbd5e1',
              color: '#1e293b',
              padding: '0.5rem 0.95rem',
              borderRadius: '10px',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#e2e8f0'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#f8fafc'}
          >
            <ArrowLeft size={16} /> Back to Pipeline
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', color: '#64748b' }}>
            <span style={{ cursor: 'pointer', color: '#2563eb', fontWeight: 600 }} onClick={() => navigate('/follow-up')}>
              Sales Pipeline
            </span>
            <span>/</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{lead.name}</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setEditingQuotation(null);
              setIsQuotationModalOpen(true);
            }}
            style={{
              padding: '0.5rem 1.15rem',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
              color: 'white',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              boxShadow: '0 3px 10px rgba(16, 185, 129, 0.28)',
              transition: 'all 0.15s ease'
            }}
          >
            <FileText size={14} /> Create Quotation
          </button>

          <button
            type="button"
            onClick={() => setIsEditingLead(!isEditingLead)}
            style={{
              padding: '0.5rem 1.1rem',
              borderRadius: '10px',
              border: isEditingLead ? '1.5px solid #bfdbfe' : '1.5px solid #cbd5e1',
              background: isEditingLead ? '#eff6ff' : '#ffffff',
              color: isEditingLead ? '#1d4ed8' : '#334155',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.15s ease'
            }}
          >
            <Edit2 size={14} />
            {isEditingLead ? 'Cancel Edit' : 'Edit Deal'}
          </button>

          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            style={{
              padding: '0.5rem 1.05rem',
              borderRadius: '10px',
              border: '1.5px solid #fecaca',
              background: '#fef2f2',
              color: '#dc2626',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = '#fee2e2'}
            onMouseLeave={(e) => e.currentTarget.style.background = '#fef2f2'}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {/* Main Lead Profile Header Card */}
      <div style={{
        background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 45%, #6366f1 100%)',
        borderRadius: '20px',
        padding: '2rem 2.25rem',
        color: 'white',
        boxShadow: '0 8px 30px rgba(37, 99, 235, 0.25)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Subtle decorative circles */}
        <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '200px', height: '200px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: '-40px', left: '20%', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.3) 0%, transparent 70%)', pointerEvents: 'none' }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1.25rem', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              border: '4px solid rgba(255, 255, 255, 0.85)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
              overflow: 'hidden',
              background: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <img
                src={`https://i.pravatar.cc/150?u=${lead.avatar}`}
                alt={lead.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement.innerHTML = `<span style="font-size: 1.75rem; font-weight: 800; color: #1e40af;">${(lead.name || 'C').charAt(0).toUpperCase()}</span>`;
                }}
              />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: '#e0f2fe'
                }}>
                  <Package size={13} /> {lead.program || 'Industrial Fabrication & Supply'}
                </span>

                {activeReminder && !activeReminder.isCompleted && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    background: 'rgba(251, 191, 36, 0.25)',
                    border: '1px solid rgba(251, 191, 36, 0.5)',
                    padding: '0.25rem 0.7rem',
                    borderRadius: '9999px',
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: '#fef08a'
                  }}>
                    <BellRing size={12} className="bell-ring" /> Follow-up Scheduled ({activeReminder.reminderDate})
                  </span>
                )}
              </div>

              <h1 style={{
                margin: '0 0 0.35rem 0',
                fontSize: '1.85rem',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: 'white',
                lineHeight: 1.2
              }}>
                {lead.name}
              </h1>

              <span style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                Enquiry created on {lead.date} {lead.user ? `• Assigned to @${lead.user.username}` : ''}
              </span>
            </div>
          </div>

          {/* Stage Dropdown Selector */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.15)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.3)',
            borderRadius: '16px',
            padding: '0.75rem 1.15rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#e0f2fe' }}>Pipeline Stage:</span>
            <select
              value={lead.column || Object.keys(columns)[0]}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={{
                backgroundColor: 'white',
                color: stageColor,
                border: 'none',
                fontWeight: 800,
                borderRadius: '9999px',
                padding: '0.45rem 1.1rem',
                fontSize: '0.86rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                outline: 'none'
              }}
            >
              {Object.entries(columns).map(([key, col]) => (
                <option key={key} value={key} style={{ color: '#0f172a', fontWeight: 700 }}>
                  {col.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* PO Confirmed Client Registration / Linked Account Banner */}
      {(lead.column === 'approved' || columns[lead.column]?.isApproved) && (
        !lead.student && !lead.client ? (
          <div style={{
            background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
            border: '1.5px solid #a7f3d0',
            borderRadius: '16px',
            padding: '1.25rem 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: '0 4px 16px rgba(16, 185, 129, 0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: '#10b981',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)'
              }}>
                <Building2 size={22} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#065f46' }}>
                  PO Confirmed Stage — Client Account Registration
                </h4>
                <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.8rem', color: '#047857' }}>
                  Register formal corporate client account, technical drawing specs & commercial terms.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsConverting(true)}
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                padding: '0.65rem 1.25rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
              }}
            >
              <Building2 size={16} /> Complete Client Registration
            </button>
          </div>
        ) : (
          <div style={{ 
            padding: '1.25rem', 
            borderRadius: '16px', 
            border: '1.5px solid #cbd5e1', 
            background: '#f8fafc', 
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={16} color="#2563eb" /> Confirmed Client & Commercial Terms
              </h4>
              <a
                href={`/clients?search=${encodeURIComponent(lead.email || lead.name)}`}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#2563eb',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <Building2 size={13} /> View Client Account
              </a>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Industry Sector</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem' }}>{(lead.student || lead.client)?.highest_qualification || '-'}</p>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Payment Terms</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem' }}>{(lead.student || lead.client)?.grades_percentage || '-'}</p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
              <div>
                <span style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Assigned Plant</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem' }}>{(lead.student || lead.client)?.preferred_country || '-'}</p>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Delivery Port / Site</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={(lead.student || lead.client)?.preferred_college}>{(lead.student || lead.client)?.preferred_college || '-'}</p>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Product / Equipment</span>
                <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: '#0f172a', fontSize: '0.9rem' }}>{(lead.student || lead.client)?.preferred_course || '-'}</p>
              </div>
            </div>
          </div>
        )
      )}

      {/* Main Body: Either Edit Form or Detailed Workspace */}
      {isEditingLead ? (
        <form onSubmit={handleSaveLeadDetails} style={{
          background: 'white',
          borderRadius: '20px',
          padding: '2rem',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 4px 18px rgba(0, 0, 0, 0.03)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem'
        }}>
          <div style={{
            background: 'linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)',
            border: '1.5px solid #bfdbfe',
            borderRadius: '14px',
            padding: '1rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#2563eb',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Edit2 size={18} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1e3a8a' }}>
                  Edit Customer &amp; Commercial Terms
                </h4>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569' }}>
                  Update company contact details, delivery site, and industrial equipment specs
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button
                type="button"
                onClick={() => setIsEditingLead(false)}
                className="secondary-btn"
                style={{ padding: '0.5rem 1rem', fontSize: '0.84rem' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingLead}
                className="primary-btn"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                {isSavingLead ? <Loader2 size={15} className="spinner" /> : <Check size={15} />}
                {isSavingLead ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>

          {/* Form Fields Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Company / Customer Name *
              </label>
              <input
                type="text"
                required
                className="form-input"
                value={leadEditForm.name}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, name: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Category / Industry Segment
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.program}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, program: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Corporate Email
              </label>
              <input
                type="email"
                className="form-input"
                value={leadEditForm.email}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, email: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Contact Phone
              </label>
              <PhoneInputWithCountry
                value={leadEditForm.phone}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, phone: e?.target ? e.target.value : e }))}
                placeholder="Enter contact number"
              />
            </div>

            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Site / Route Summary
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.location}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g. Shanghai, China → Nhava Sheva, India"
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Contact Person
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.contact_person}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, contact_person: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Trade Type
              </label>
              <select
                className="form-select"
                value={leadEditForm.trade_type}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, trade_type: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem', border: '1px solid #cbd5e1', background: 'white' }}
              >
                <option value="">Select Trade Type...</option>
                <option value="Import">Import (Other Country → My Country)</option>
                <option value="Export">Export (My Country → Other Country)</option>
                <option value="Cross-Trade">Cross-Trade (3rd Country → Another Country)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Type of Transport
              </label>
              <select
                className="form-select"
                value={leadEditForm.transport_mode}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, transport_mode: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem', border: '1px solid #cbd5e1', background: 'white' }}
              >
                <option value="">Select Transport...</option>
                <option value="Ocean">Ocean Freight</option>
                <option value="Air">Air Freight</option>
                <option value="Road">Road / Land</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Shipment Mode (LCL / FCL / Courier)
              </label>
              <select
                className="form-select"
                value={leadEditForm.shipment_mode}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, shipment_mode: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem', border: '1px solid #cbd5e1', background: 'white' }}
              >
                <option value="">Select Mode...</option>
                <option value="LCL">LCL (Less than Container Load)</option>
                <option value="FCL">FCL (Full Container Load)</option>
                <option value="Courier">Courier Mode</option>
              </select>
            </div>

            {leadEditForm.shipment_mode === 'FCL' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                  Container Type
                </label>
                <input
                  type="text"
                  className="form-input"
                  value={leadEditForm.container_type}
                  onChange={(e) => setLeadEditForm(prev => ({ ...prev, container_type: e.target.value }))}
                  placeholder="e.g. 20ft GP / 40ft HC"
                  style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Incoterms
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.incoterms}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, incoterms: e.target.value }))}
                placeholder="FOB, CIF, EXW, DDP..."
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Origin Country
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.origin_country}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, origin_country: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Origin Port / City
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.origin_port}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, origin_port: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Destination Country
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.destination_country}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, destination_country: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Destination Port / City
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.destination_port}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, destination_port: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Commodity / Cargo
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.commodity}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, commodity: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Gross Weight (KG)
              </label>
              <input
                type="text"
                className="form-input"
                value={leadEditForm.weight_kg}
                onChange={(e) => setLeadEditForm(prev => ({ ...prev, weight_kg: e.target.value }))}
                style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.9rem', fontSize: '0.92rem' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.4rem' }}>
                Volume (CBM) / Packages
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="CBM"
                  value={leadEditForm.volume_cbm}
                  onChange={(e) => setLeadEditForm(prev => ({ ...prev, volume_cbm: e.target.value }))}
                  style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.75rem', fontSize: '0.9rem' }}
                />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Packages"
                  value={leadEditForm.packages}
                  onChange={(e) => setLeadEditForm(prev => ({ ...prev, packages: e.target.value }))}
                  style={{ width: '100%', borderRadius: '10px', padding: '0.65rem 0.75rem', fontSize: '0.9rem' }}
                />
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(360px, 1.25fr)', gap: '1.5rem', alignItems: 'start' }}>
          
          {/* Left Column: Follow-up Card & Contact Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            
            {/* NEXT FOLLOW-UP & PUSH NOTIFICATION SCHEDULER CARD */}
            <div style={{
              background: 'linear-gradient(135deg, #f0f7ff 0%, #f5f3ff 100%)',
              border: '1.5px solid #c7d2fe',
              borderRadius: '18px',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(99, 102, 241, 0.08)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #4f46e5, #3b82f6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
                  }}>
                    <BellRing size={18} className={activeReminder && !activeReminder.isCompleted ? 'bell-ring' : ''} />
                  </div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#1e1b4b' }}>
                      Follow-up &amp; Push Alerts
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#6b7280' }}>
                      Desktop notification &amp; synthesized audio alert
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  {notifPermission === 'granted' ? (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      color: '#15803d',
                      background: '#dcfce7',
                      border: '1px solid #bbf7d0',
                      padding: '0.2rem 0.65rem',
                      borderRadius: '9999px'
                    }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
                      Push Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestPermission}
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#b45309',
                        background: '#fef3c7',
                        border: '1px solid #fde68a',
                        padding: '0.25rem 0.65rem',
                        borderRadius: '9999px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem'
                      }}
                    >
                      <Bell size={12} /> Enable Push
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleTestNotification}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#4338ca',
                      background: '#e0e7ff',
                      border: '1px solid #c7d2fe',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem'
                    }}
                    title="Test desktop push notification & chime"
                  >
                    <Sparkles size={11} /> Test Push
                  </button>
                </div>
              </div>

              {reminderStatusMsg && (
                <div style={{
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#065f46',
                  padding: '0.55rem 0.85rem',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  marginBottom: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}>
                  <CheckCircle2 size={16} color="#059669" /> {reminderStatusMsg}
                </div>
              )}

              {/* Active Reminder Display */}
              {activeReminder && !isEditingReminder ? (
                <div style={{
                  background: 'white',
                  border: '1.5px solid #e0e7ff',
                  borderRadius: '14px',
                  padding: '1.15rem',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      padding: '0.22rem 0.65rem',
                      borderRadius: '9999px',
                      background: activeReminder.isCompleted ? '#dcfce7' : '#eff6ff',
                      color: activeReminder.isCompleted ? '#15803d' : '#1d4ed8',
                      border: `1px solid ${activeReminder.isCompleted ? '#bbf7d0' : '#bfdbfe'}`
                    }}>
                      {activeReminder.isCompleted ? '✓ Completed' : '🏆 Follow-up Scheduled'}
                    </span>
                    <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Clock size={13} color="#2563eb" /> {activeReminder.reminderDate} at {activeReminder.reminderTime}
                    </span>
                  </div>

                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: '#334155', lineHeight: 1.5 }}>
                    <strong>Agenda:</strong> {activeReminder.note || 'Follow-up with client regarding quotation and delivery terms'}
                  </p>

                  <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                    {!activeReminder.isCompleted && (
                      <button
                        type="button"
                        onClick={handleMarkReminderComplete}
                        style={{
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          padding: '0.42rem 0.85rem',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem'
                        }}
                      >
                        <CheckCircle2 size={13} /> Mark Done
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsEditingReminder(true)}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#1d4ed8',
                        padding: '0.42rem 0.85rem',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      <Edit2 size={13} /> Reschedule
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteReminder}
                      style={{
                        background: '#fef2f2',
                        border: '1px solid #fecaca',
                        color: '#dc2626',
                        padding: '0.42rem 0.65rem',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      title="Clear Reminder"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                /* Schedule New / Reschedule Form */
                <form onSubmit={handleSaveReminder} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: 600, alignSelf: 'center', marginRight: '0.2rem' }}>Quick:</span>
                    {[
                      { label: '+2 Hours', val: '2h' },
                      { label: 'Tomorrow 10 AM', val: 'tomorrow' },
                      { label: '+2 Days', val: '2days' },
                      { label: 'Next Mon', val: 'nextweek' }
                    ].map(p => (
                      <button
                        key={p.val}
                        type="button"
                        onClick={() => applyReminderPreset(p.val)}
                        style={{
                          background: 'white',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          padding: '0.25rem 0.55rem',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          color: '#334155'
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '0.65rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>Date</label>
                      <input
                        type="date"
                        required
                        className="form-input"
                        value={reminderDate}
                        onChange={(e) => setReminderDate(e.target.value)}
                        style={{ width: '100%', borderRadius: '8px', padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>Time</label>
                      <input
                        type="time"
                        required
                        className="form-input"
                        value={reminderTime}
                        onChange={(e) => setReminderTime(e.target.value)}
                        style={{ width: '100%', borderRadius: '8px', padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>Follow-up Agenda</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Call to discuss revised pricing & inspection date"
                      value={reminderNote}
                      onChange={(e) => setReminderNote(e.target.value)}
                      style={{ width: '100%', borderRadius: '8px', padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '0.55rem', marginTop: '0.35rem' }}>
                    <button
                      type="submit"
                      style={{
                        background: '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '0.5rem 1.15rem',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                    >
                      <BellRing size={13} /> {activeReminder ? 'Update Reminder' : 'Set Reminder'}
                    </button>
                    {isEditingReminder && (
                      <button
                        type="button"
                        onClick={() => setIsEditingReminder(false)}
                        className="secondary-btn"
                        style={{ padding: '0.5rem 0.85rem', fontSize: '0.82rem', borderRadius: '8px' }}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* CONTACT & COMMERCIAL TILES */}
            <div style={{
              background: 'white',
              borderRadius: '18px',
              padding: '1.5rem',
              border: '1.5px solid #e2e8f0',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem'
            }}>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Building2 size={16} color="#2563eb" /> Contact &amp; Site Details
              </h4>

              {/* Corporate Email Tile */}
              <div style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '0.9rem',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Mail size={13} color="#2563eb" /> Corporate Email
                  </span>
                  {lead.email && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(lead.email, 'email')}
                      style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                    >
                      {copiedField === 'email' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                      {copiedField === 'email' ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', wordBreak: 'break-all' }}>
                    {lead.email || '-'}
                  </span>
                  {lead.email && (
                    <button
                      type="button"
                      onClick={() => {
                        window.dispatchEvent(new CustomEvent('shridatta_open_email', { detail: { email: lead.email } }));
                      }}
                      style={{
                        background: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        color: '#2563eb',
                        borderRadius: '8px',
                        padding: '0.3rem 0.75rem',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <Send size={11} /> Direct Mail
                    </button>
                  )}
                </div>
              </div>

              {/* Contact Phone Tile */}
              <div style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '0.9rem',
                border: '1px solid #e2e8f0'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Phone size={13} color="#10b981" /> Contact Phone
                  </span>
                  {lead.phone && (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(lead.phone, 'phone')}
                      style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                    >
                      {copiedField === 'phone' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                      {copiedField === 'phone' ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>

                <a href={`tel:${lead.phone}`} style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a', textDecoration: 'none' }}>
                  {lead.phone || '-'}
                </a>
              </div>

              {/* Site / Delivery Location Tile */}
              <div style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '0.9rem',
                border: '1px solid #e2e8f0'
              }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <MapPin size={13} color="#f59e0b" /> Site / Delivery Location
                </span>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                  {lead.location || '-'}
                </span>
              </div>

              {/* Enquiry Date Tile */}
              <div style={{
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '0.9rem',
                border: '1px solid #e2e8f0'
              }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.35rem' }}>
                  <Clock size={13} color="#8b5cf6" /> Enquiry / RFQ Date
                </span>
                <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                  {lead.date || 'Recent'}
                </span>
              </div>
            </div>

            {/* FREIGHT & SHIPMENT SPECIFICATIONS CARD */}
            {(lead.trade_type || lead.transport_mode || lead.shipment_mode || lead.origin_country || lead.destination_country || lead.commodity) && (
              <div style={{
                background: 'white',
                borderRadius: '18px',
                padding: '1.5rem',
                border: '1.5px solid #e2e8f0',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem'
              }}>
                <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Globe size={16} color="#059669" /> Shipment &amp; Freight Specifications
                </h4>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {lead.trade_type && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '999px', background: '#dbeafe', color: '#1d4ed8' }}>
                      {lead.trade_type}
                    </span>
                  )}
                  {lead.transport_mode && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '999px', background: '#ecfdf5', color: '#065f46', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      {lead.transport_mode === 'Air' ? <Plane size={12} /> : lead.transport_mode === 'Road' ? <Truck size={12} /> : <Ship size={12} />}
                      {lead.transport_mode} Freight
                    </span>
                  )}
                  {lead.shipment_mode && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.25rem 0.65rem', borderRadius: '999px', background: '#fef3c7', color: '#b45309' }}>
                      Mode: {lead.shipment_mode}{lead.container_type ? ` (${lead.container_type})` : ''}
                    </span>
                  )}
                  {lead.incoterms && (
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.65rem', borderRadius: '999px', background: '#f1f5f9', color: '#334155' }}>
                      Incoterm: {lead.incoterms}
                    </span>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', fontSize: '0.82rem' }}>
                  <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>ORIGIN (POL)</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                      {[lead.origin_port, lead.origin_country].filter(Boolean).join(', ') || '—'}
                    </div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '0.65rem 0.8rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>DESTINATION (POD)</div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.15rem' }}>
                      {[lead.destination_port, lead.destination_country].filter(Boolean).join(', ') || '—'}
                    </div>
                  </div>
                </div>

                {(lead.commodity || lead.hs_code || lead.cargo_type) && (
                  <div style={{ background: '#f8fafc', padding: '0.7rem 0.85rem', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '0.82rem' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Box size={12} color="#2563eb" /> COMMODITY &amp; CARGO
                    </div>
                    <div style={{ fontWeight: 700, color: '#0f172a', marginTop: '0.2rem' }}>{lead.commodity || '—'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.2rem' }}>
                      {[lead.hs_code && `HS: ${lead.hs_code}`, lead.cargo_type, lead.contact_person && `Attn: ${lead.contact_person}`].filter(Boolean).join(' • ')}
                    </div>
                  </div>
                )}

                {(lead.weight_kg || lead.volume_cbm || lead.packages) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.55rem', fontSize: '0.8rem' }}>
                    <div style={{ background: '#f8fafc', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>WEIGHT</div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{lead.weight_kg || '—'}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>VOLUME</div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{lead.volume_cbm || '—'}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: '0.55rem 0.7rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>PACKAGES</div>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>{lead.packages || '—'}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Discussion History & Technical Notes */}
          <div style={{
            background: 'white',
            borderRadius: '18px',
            padding: '1.75rem',
            border: '1.5px solid #e2e8f0',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: '#eff6ff',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <MessageSquare size={16} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                    Deal &amp; Technical Notes
                  </h4>
                  <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748b' }}>
                    Chronological activity log, quotation updates &amp; engineering remarks
                  </p>
                </div>
              </div>

              <span style={{
                background: '#f1f5f9',
                color: '#475569',
                borderRadius: '9999px',
                padding: '0.2rem 0.65rem',
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                {(lead.notes || []).length} {(lead.notes || []).length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {/* Add Note Input Form */}
            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '0.65rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Add engineering remark, price negotiation, or follow-up summary..."
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                style={{ flex: 1, backgroundColor: '#f8fafc', borderRadius: '10px', padding: '0.65rem 0.95rem', fontSize: '0.88rem' }}
              />
              <button
                type="submit"
                disabled={!newNote.trim() || isSubmittingNote}
                className="primary-btn"
                style={{
                  padding: '0.65rem 1.25rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  whiteSpace: 'nowrap'
                }}
              >
                {isSubmittingNote ? <Loader2 size={15} className="spinner" /> : <MessageSquare size={15} />}
                {isSubmittingNote ? 'Saving...' : 'Post Note'}
              </button>
            </form>

            {/* Notes List */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              maxHeight: '520px',
              overflowY: 'auto',
              paddingRight: '0.35rem'
            }}>
              {(lead.notes || []).length > 0 ? (
                (lead.notes || []).map((note, nIdx) => (
                  <div
                    key={note.id || nIdx}
                    style={{
                      background: note.isReminder ? '#f0f9ff' : '#f8fafc',
                      border: note.isReminder ? '1px solid #bae6fd' : '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '0.9rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.76rem', fontWeight: 800, color: note.isReminder ? '#0369a1' : '#1e293b' }}>
                        {note.author || 'Admin'}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>{note.time}</span>
                        {!note.isReminder && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditNoteText(note.text);
                              }}
                              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}
                              title="Edit Note"
                            >
                              <Edit2 size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(note.id)}
                              disabled={deletingNoteId === note.id}
                              style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 0 }}
                              title="Delete Note"
                            >
                              {deletingNoteId === note.id ? <Loader2 size={12} className="spinner" /> : <Trash2 size={12} />}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {editingNoteId === note.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.35rem' }}>
                        <textarea
                          rows={2}
                          className="form-input"
                          value={editNoteText}
                          onChange={(e) => setEditNoteText(e.target.value)}
                          style={{ width: '100%', borderRadius: '8px', padding: '0.5rem', fontSize: '0.86rem' }}
                        />
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(note.id)}
                            disabled={savingNoteId === note.id}
                            className="primary-btn"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          >
                            {savingNoteId === note.id ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="secondary-btn"
                            style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: '0.88rem', color: '#334155', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                        {note.text}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#94a3b8', fontSize: '0.86rem' }}>
                  No engineering or discussion notes recorded yet. Use the input above to log client updates.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quotations History Card for this Enquiry */}
      <div
        style={{
          background: 'white',
          borderRadius: '18px',
          padding: '1.5rem 1.75rem',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.03)'
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.85rem',
            marginBottom: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <FileText size={18} />
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                Quotations ({quotations.length})
              </h4>
              <p style={{ margin: 0, fontSize: '0.76rem', color: '#64748b' }}>
                Commercial proposals &amp; PDF quotes generated for {lead.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingQuotation(null);
              setIsQuotationModalOpen(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#059669',
              color: 'white',
              border: 'none',
              padding: '0.5rem 1rem',
              borderRadius: '9px',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <Plus size={15} /> Create Quotation
          </button>
        </div>

        {isLoadingQuotations ? (
          <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.86rem' }}>
            Loading quotations...
          </div>
        ) : quotations.length === 0 ? (
          <div
            style={{
              padding: '1.5rem',
              borderRadius: '12px',
              border: '1px dashed #cbd5e1',
              background: '#f8fafc',
              textAlign: 'center',
              color: '#64748b',
              fontSize: '0.86rem'
            }}
          >
            No quotations created for this enquiry yet. Click <strong>Create Quotation</strong> to generate one.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '680px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase' }}>Quote #</th>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase' }}>Subject &amp; Items</th>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase' }}>Date / Valid Until</th>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase' }}>Grand Total</th>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '0.65rem 0.85rem', fontSize: '0.74rem', color: '#64748b', textTransform: 'uppercase', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((qt) => {
                  const sym = qt.currency === 'USD' ? '$' : '₹';
                  const itemCount = Array.isArray(qt.items) ? qt.items.length : 0;
                  return (
                    <tr key={qt.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.75rem 0.85rem', fontWeight: 800, color: '#1e3a8a', fontSize: '0.86rem' }}>
                        {qt.quote_number}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.86rem' }}>
                          {qt.subject || 'Commercial Quotation'}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                          {itemCount} {itemCount === 1 ? 'item' : 'items'}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontSize: '0.82rem', color: '#475569' }}>
                        <div>{qt.quote_date}</div>
                        {qt.valid_until && (
                          <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>Valid till {qt.valid_until}</div>
                        )}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', fontWeight: 800, color: '#059669', fontSize: '0.9rem' }}>
                        {sym}{Number(qt.grand_total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem' }}>
                        <select
                          value={qt.status || 'Draft'}
                          onChange={(e) => handleUpdateQuotationStatus(qt, e.target.value)}
                          style={{
                            padding: '0.3rem 0.55rem',
                            borderRadius: '999px',
                            border: '1px solid #cbd5e1',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            background:
                              qt.status === 'Approved'
                                ? '#dcfce7'
                                : qt.status === 'Sent'
                                ? '#dbeafe'
                                : qt.status === 'Rejected'
                                ? '#fee2e2'
                                : '#f1f5f9',
                            color:
                              qt.status === 'Approved'
                                ? '#15803d'
                                : qt.status === 'Sent'
                                ? '#1d4ed8'
                                : qt.status === 'Rejected'
                                ? '#dc2626'
                                : '#334155',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Sent">Sent</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td style={{ padding: '0.75rem 0.85rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => downloadQuotationPDF(qt)}
                            title="Download PDF"
                            style={{
                              border: 'none',
                              background: '#ecfdf5',
                              color: '#059669',
                              padding: '0.42rem 0.65rem',
                              borderRadius: '7px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.76rem',
                              fontWeight: 700
                            }}
                          >
                            <Download size={13} /> PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingQuotation(qt);
                              setIsQuotationModalOpen(true);
                            }}
                            title="Edit Quotation"
                            style={{
                              border: 'none',
                              background: '#f1f5f9',
                              color: '#334155',
                              padding: '0.42rem',
                              borderRadius: '7px',
                              cursor: 'pointer'
                            }}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuotation(qt.id)}
                            title="Delete Quotation"
                            style={{
                              border: 'none',
                              background: '#fee2e2',
                              color: '#dc2626',
                              padding: '0.42rem',
                              borderRadius: '7px',
                              cursor: 'pointer'
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Deal Confirmation Modal */}
      {deleteConfirmOpen && (
        <div className="modal-overlay fadeIn" onClick={() => !isDeleting && setDeleteConfirmOpen(false)}>
          <div
            className="modal-content slideUp"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '440px', padding: '1.75rem', borderRadius: '18px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trash2 size={20} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>Delete Deal Record</h3>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>This action cannot be undone</p>
              </div>
            </div>

            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete <strong>&ldquo;{lead.name}&rdquo;</strong> from the sales pipeline?
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                className="secondary-btn"
                disabled={isDeleting}
                onClick={() => setDeleteConfirmOpen(false)}
                style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', fontSize: '0.84rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteLeadConfirm}
                style={{
                  background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
                  color: 'white',
                  border: 'none',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  cursor: isDeleting ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)'
                }}
              >
                {isDeleting ? <Loader2 size={14} className="spinner" /> : <Trash2 size={14} />}
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Convert to Client Account Modal */}
      {isConverting && (
        <StudentFormModal
          student={lead}
          onClose={() => setIsConverting(false)}
          onSuccess={(clientData) => {
            setLead(prev => ({
              ...prev,
              client: clientData || prev.client || true,
              student: clientData || prev.student || true
            }));
            setIsConverting(false);
            fetchLeadData();
          }}
          onAddLater={() => setIsConverting(false)}
        />
      )}

      {/* Create / Edit Quotation Modal */}
      <QuotationModal
        isOpen={isQuotationModalOpen}
        onClose={() => {
          setIsQuotationModalOpen(false);
          setEditingQuotation(null);
        }}
        lead={lead}
        existingQuotation={editingQuotation}
        onSaved={() => {
          fetchQuotations();
          fetchLeadData();
        }}
      />
    </div>
  );
}
