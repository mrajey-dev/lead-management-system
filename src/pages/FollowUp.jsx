import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  DndContext, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragOverlay,
  useDroppable
} from '@dnd-kit/core';
import { 
  SortableContext, 
  arrayMove, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  MoreHorizontal, 
  Calendar, 
  Package, 
  X, 
  MessageSquare, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  Building2, 
  Loader2, 
  Factory, 
  Briefcase,
  Sliders,
  RotateCcw,
  Palette,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  BellRing,
  Clock,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  Copy,
  ExternalLink,
  Sparkles,
  ChevronDown,
  Send,
  Globe,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw
} from 'lucide-react';
import axios from 'axios';
import StudentFormModal from '../components/StudentFormModal';
import AdminFilterBar from '../components/AdminFilterBar';
import PhoneInputWithCountry, { validatePhoneNumber } from '../components/PhoneInputWithCountry';
import { API_BASE_URL } from '../config/api';

const API_URL = `${API_BASE_URL}/leads`;
const STORAGE_KEY_COLUMNS = 'shridatta_pipeline_columns';
const STORAGE_KEY_REMINDERS = 'shridatta_pipeline_reminders';

const TRADE_TYPE_FILTERS = [
  { id: 'all', label: 'All', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe' },
  { id: 'import', label: 'Import', color: '#059669', bg: '#ecfdf5', border: '#a7f3d0' },
  { id: 'export', label: 'Export', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { id: 'cross_trade', label: 'Cross Trade', color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' }
];

const getNormalizedTradeType = (item) => {
  const raw = String(item?.trade_type || '').trim().toLowerCase();
  if (raw) {
    if (raw === 'import') return 'import';
    if (raw === 'export') return 'export';
    if (raw.includes('cross')) return 'cross_trade';
    return raw;
  }
  const prog = String(item?.program || '').trim().toLowerCase();
  if (prog.startsWith('import') || prog.includes('import •')) return 'import';
  if (prog.startsWith('export') || prog.includes('export •')) return 'export';
  if (prog.includes('cross-trade') || prog.includes('cross trade')) return 'cross_trade';
  return '';
};

// Synthesized audio chime for follow-up reminders
const playChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.3, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.18); // A5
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

const DEFAULT_COLUMNS = {
  raw: { title: 'Raw Leads', color: '#6366f1' },
  hot: { title: 'Hot Deals', color: '#ff4500' },
  warm: { title: 'Active Quotations', color: '#facc15' },
  cold: { title: 'Technical Feasibility', color: '#3b82f6' },
  dead: { title: 'Closed / Lost', color: '#64748b' },
  approved: { title: 'PO Confirmed / Client', color: '#10b981', isApproved: true }
};

const PRESET_COLORS = [
  '#ff4500', // Hot Orange
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#3b82f6', // Royal Blue
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#f43f5e', // Rose
  '#64748b'  // Slate
];

function SortableItem({ item, onClick, isApprovedColumn, onOpenConvert, reminder }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const showConvertAction = isApprovedColumn || item.column === 'approved';

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      onClick={() => {
        // Only trigger click if not actively dragging
        if (!isDragging) {
          onClick(item);
        }
      }}
      className={`kanban-card ${isDragging ? 'is-dragging' : ''}`}
    >
      <div className="lead-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="lead-name" style={{ flex: 1 }}>{item.name}</span>
        {showConvertAction && (
          <button 
             className="primary-btn" 
             onClick={(e) => { 
                e.stopPropagation(); 
                if (item.student || item.client) {
                    window.location.href = `/clients?search=${encodeURIComponent(item.email || item.name)}`; 
                } else {
                    if (onOpenConvert) {
                      onOpenConvert(item);
                    } else {
                      onClick(item);
                    }
                }
             }} 
             style={{ fontSize: '0.65rem', padding: '0.25rem 0.5rem', border: 'none', borderRadius: '4px', cursor: 'pointer', marginRight: '4px', background: item.student || item.client ? '#3b82f6' : '#f59e0b', color: 'white' }}
             title={item.student || item.client ? "View Client Account" : "Register Client Account & Technical Specs"}
          >
             {item.student || item.client ? 'View Client' : 'Add Specs / PO'}
          </button>
        )}
        <span className="lead-meta"><MoreHorizontal size={14}/></span>
      </div>
      <div className="lead-program" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
          <Package size={14} /> {item.program || 'Freight / Logistics'}
        </span>
        {(() => {
          const tt = getNormalizedTradeType(item);
          if (!tt) return null;
          const badgeCfg = tt === 'import'
            ? { label: 'Import', bg: '#ecfdf5', color: '#059669', border: '#a7f3d0' }
            : tt === 'export'
              ? { label: 'Export', bg: '#f0f9ff', color: '#0284c7', border: '#bae6fd' }
              : { label: 'Cross Trade', bg: '#f5f3ff', color: '#7c3aed', border: '#ddd6fe' };
          return (
            <span style={{
              fontSize: '0.64rem',
              fontWeight: 700,
              padding: '0.1rem 0.42rem',
              borderRadius: '999px',
              background: badgeCfg.bg,
              color: badgeCfg.color,
              border: `1px solid ${badgeCfg.border}`,
              flexShrink: 0
            }}>
              {badgeCfg.label}
            </span>
          );
        })()}
      </div>
      {reminder && !reminder.isCompleted && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          margin: '0.35rem 0',
          fontSize: '0.72rem',
          color: '#1e40af',
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          padding: '0.22rem 0.5rem',
          borderRadius: '5px',
          fontWeight: 600
        }} title={`Follow-up reminder set for ${reminder.reminderDate} at ${reminder.reminderTime}: "${reminder.note || ''}"`}>
          <Clock size={11} color="#2563eb" />
          <span>Follow-up: {reminder.reminderDate} @ {reminder.reminderTime}</span>
        </div>
      )}
      <div className="lead-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <img src={`https://i.pravatar.cc/150?u=${item.avatar}`} alt="Avatar" className="lead-avatar" />
          {item.user && (
            <span style={{
              fontSize: '0.68rem',
              color: '#4f46e5',
              background: '#eef2ff',
              padding: '2px 6px',
              borderRadius: '4px',
              fontWeight: 600
            }}>
              @{item.user.username}
            </span>
          )}
        </div>
        <div className="lead-date" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          <Calendar size={12} /> {item.date}
        </div>
      </div>
    </div>
  );
}

function KanbanColumn({ 
  columnId, 
  columnData, 
  items, 
  totalCount = 0,
  isSearchActive = false,
  reminders = {},
  onCardClick, 
  onOpenConvert,
  onEditSection, 
  onDeleteSection, 
  canEdit = true,
  canDelete = false,
  onInsertAfter,
  onMoveLeft,
  onMoveRight,
  isFirst,
  isLast,
  isSuperAdmin
}) {
  const { setNodeRef } = useDroppable({
    id: columnId,
  });

  const isApprovedColumn = columnId === 'approved' || columnData?.isApproved;
  const isRaw = columnId === 'raw';

  return (
    <div className="kanban-column" ref={setNodeRef} style={{ position: 'relative' }}>
      <div className="kanban-column-header" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.85rem 0.75rem',
        gap: '0.35rem'
      }}>
        {/* Left Side: Left Arrow at Corner (Super Admin only, not on raw) + Dot + Title + Count */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: 1, minWidth: 0 }}>
          {isSuperAdmin && !isRaw && (
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); onMoveLeft(columnId); }}
              disabled={isFirst}
              title={isFirst ? "First movable stage in pipeline" : "Move stage left"}
              className="icon-btn"
              style={{ 
                width: '22px', 
                height: '22px', 
                padding: 0, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: isFirst ? '#cbd5e1' : '#64748b', 
                background: 'transparent', 
                border: 'none', 
                cursor: isFirst ? 'not-allowed' : 'pointer', 
                borderRadius: '4px',
                flexShrink: 0
              }}
            >
              <ChevronLeft size={14} />
            </button>
          )}

          <div className="kanban-dot" style={{ backgroundColor: columnData?.color || '#3b82f6', flexShrink: 0 }}></div>
          
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700 }} title={columnData?.title || columnId}>
            {columnData?.title || columnId}
          </span>

          <span 
            className="kanban-count" 
            style={{ 
              flexShrink: 0,
              backgroundColor: isSearchActive && items.length > 0 ? '#dbeafe' : undefined,
              color: isSearchActive && items.length > 0 ? '#1d4ed8' : undefined,
              fontWeight: isSearchActive && items.length > 0 ? 700 : undefined
            }}
            title={isSearchActive ? `${items.length} matching of ${totalCount} total deals` : `${items.length} deals`}
          >
            {isSearchActive ? `${items.length}/${totalCount}` : items.length}
          </span>
        </div>
        
        {/* Right Side: Edit, Delete + Right Arrow at Corner (Super Admin only) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', flexShrink: 0 }}>
          {isSuperAdmin && canEdit && (
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); onEditSection(columnId, columnData); }}
              title="Edit Section Name & Color"
              className="icon-btn"
              style={{ width: '22px', height: '22px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: '4px' }}
            >
              <Edit2 size={12} />
            </button>
          )}

          {isSuperAdmin && canDelete && (
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); onDeleteSection(columnId, columnData); }}
              title="Delete Section"
              className="icon-btn"
              style={{ width: '22px', height: '22px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: '4px' }}
            >
              <Trash2 size={12} />
            </button>
          )}

          {isSuperAdmin && !isRaw && (
            <button 
              type="button" 
              onClick={(e) => { e.stopPropagation(); onMoveRight(columnId); }}
              disabled={isLast}
              title={isLast ? "Last stage in pipeline" : "Move stage right"}
              className="icon-btn"
              style={{ 
                width: '22px', 
                height: '22px', 
                padding: 0, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                color: isLast ? '#cbd5e1' : '#64748b', 
                background: 'transparent', 
                border: 'none', 
                cursor: isLast ? 'not-allowed' : 'pointer', 
                borderRadius: '4px',
                flexShrink: 0
              }}
            >
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>
      
      <div className="kanban-column-content">
        <SortableContext 
          id={columnId}
          items={items.map(i => i.id)}
          strategy={verticalListSortingStrategy}
        >
          {items.map(item => (
            <SortableItem key={item.id} item={item} onClick={onCardClick} isApprovedColumn={isApprovedColumn} onOpenConvert={onOpenConvert} reminder={reminders[item.id]} />
          ))}
          {items.length === 0 && isSearchActive && (
            <div style={{
              textAlign: 'center',
              padding: '1.5rem 0.75rem',
              color: '#94a3b8',
              fontSize: '0.8rem',
              fontStyle: 'italic',
              background: 'rgba(255, 255, 255, 0.45)',
              borderRadius: '8px',
              border: '1px dashed #cbd5e1'
            }}>
              No matching deals
            </div>
          )}
        </SortableContext>
      </div>

      {/* Hover edge insert button to insert stage between columns (Super Admin only) */}
      {isSuperAdmin && (
        <div 
          className="kanban-column-edge-insert" 
          onClick={(e) => { e.stopPropagation(); onInsertAfter(columnId); }}
          title={`Insert new stage after "${columnData?.title || columnId}"`}
        >
          <div className="kanban-edge-insert-btn">
            <Plus size={13} />
          </div>
        </div>
      )}
    </div>
  );
}

export default function FollowUp() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTradeType, setSelectedTradeType] = useState('all');
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = currentUser?.role === 'super_admin';
  const [selectedAdminId, setSelectedAdminId] = useState(null);

  // Dynamic Pipeline Columns State
  const [columns, setColumns] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COLUMNS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          if (!parsed.raw) {
            const updated = {
              raw: { title: 'Raw Leads', color: '#6366f1' },
              ...parsed
            };
            try { localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(updated)); } catch (e) {}
            return updated;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load saved pipeline columns:', e);
    }
    return DEFAULT_COLUMNS;
  });

  // Reminders State
  const [reminders, setReminders] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REMINDERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load reminders:', e);
    }
    return {};
  });

  const [activeNotificationToast, setActiveNotificationToast] = useState(null);
  const [copiedField, setCopiedField] = useState(null);

  // Reminder form state for modal
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [reminderNote, setReminderNote] = useState('');
  const [isEditingReminder, setIsEditingReminder] = useState(false);
  const [reminderStatusMsg, setReminderStatusMsg] = useState('');
  const [notifPermission, setNotifPermission] = useState(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
  });

  // Lead Edit State for Modal
  const [isEditingLead, setIsEditingLead] = useState(false);
  const [isSavingLead, setIsSavingLead] = useState(false);
  const [leadEditForm, setLeadEditForm] = useState({
    name: '',
    program: '',
    email: '',
    phone: '',
    location: '',
    industry_sector: '',
    payment_terms: '',
    assigned_plant: '',
    delivery_port: '',
    product_equipment: ''
  });

  // Synchronize reminders when updated globally by App.jsx or other components
  useEffect(() => {
    const handleRemindersUpdated = (e) => {
      if (e.detail) {
        setReminders(e.detail);
      }
    };
    window.addEventListener('shridatta_reminders_updated', handleRemindersUpdated);
    return () => window.removeEventListener('shridatta_reminders_updated', handleRemindersUpdated);
  }, []);

  // Section Modal State
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingColumnKey, setEditingColumnKey] = useState(null);
  const [sectionForm, setSectionForm] = useState({
    title: '',
    color: '#3b82f6',
    isApproved: false,
    targetPosition: 'end'
  });

  // Delete Section Confirmation Modal State
  const [deleteSectionConfirm, setDeleteSectionConfirm] = useState(null); // { columnId, columnData, message }
  const [deleteLeadConfirm, setDeleteLeadConfirm] = useState(null); // lead object to delete
  const [isDeletingLead, setIsDeletingLead] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, [selectedAdminId]);

  const fetchLeads = async () => {
    setIsLoading(true);
    try {
      const url = selectedAdminId ? `${API_URL}?user_id=${selectedAdminId}` : API_URL;
      const response = await axios.get(url);
      const fetchedItems = response.data.map(lead => ({
        ...lead,
        id: lead.id.toString(),
        column: lead.type,
        program: lead.location, // UI uses program
        avatar: (lead.id % 7) + 1, // pseudo random avatar
        date: new Date(lead.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        notes: typeof lead.notes === 'string' ? JSON.parse(lead.notes) : (lead.notes || [])
      }));
      setItems(fetchedItems);

      // Auto-register any lead types from backend that might not be in columns
      const existingKeys = Object.keys(columns);
      const missingTypes = [...new Set(fetchedItems.map(i => i.column).filter(col => col && !existingKeys.includes(col)))];
      if (missingTypes.length > 0) {
        setColumns(prev => {
          const updated = { ...prev };
          missingTypes.forEach((type, idx) => {
            const formattedTitle = type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            updated[type] = {
              title: formattedTitle,
              color: PRESET_COLORS[(Object.keys(updated).length + idx) % PRESET_COLORS.length]
            };
          });
          localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(updated));
          return updated;
        });
      }
    } catch (error) {
      console.error('Error fetching leads:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const tradeTypeCounts = useMemo(() => {
    const counts = { all: items.length, import: 0, export: 0, cross_trade: 0 };
    items.forEach((item) => {
      const tt = getNormalizedTradeType(item);
      if (tt === 'import') counts.import += 1;
      else if (tt === 'export') counts.export += 1;
      else if (tt === 'cross_trade') counts.cross_trade += 1;
    });
    return counts;
  }, [items]);

  // Universal Search & Trade Type Filter across all attributes
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return items.filter(item => {
      if (selectedTradeType !== 'all' && getNormalizedTradeType(item) !== selectedTradeType) {
        return false;
      }

      if (!q) return true;

      // 1. Core deal / RFQ fields
      if (item.name && String(item.name).toLowerCase().includes(q)) return true;
      if (item.email && String(item.email).toLowerCase().includes(q)) return true;
      if (item.phone && String(item.phone).toLowerCase().includes(q)) return true;
      if (item.program && String(item.program).toLowerCase().includes(q)) return true;
      if (item.location && String(item.location).toLowerCase().includes(q)) return true;
      if (item.trade_type && String(item.trade_type).toLowerCase().includes(q)) return true;
      if (item.date && String(item.date).toLowerCase().includes(q)) return true;
      if (item.id && String(item.id).toLowerCase().includes(q)) return true;
      if (item.source && String(item.source).toLowerCase().includes(q)) return true;

      // 2. Stage Name
      const stage = columns[item.column];
      if (stage?.title && stage.title.toLowerCase().includes(q)) return true;

      // 3. Assigned sales rep / admin
      if (item.user) {
        if (item.user.username && String(item.user.username).toLowerCase().includes(q)) return true;
        if (item.user.name && String(item.user.name).toLowerCase().includes(q)) return true;
        if (item.user.email && String(item.user.email).toLowerCase().includes(q)) return true;
      }

      // 4. Notes content & authors
      if (Array.isArray(item.notes)) {
        const matchedNote = item.notes.some(n => 
          (n?.text && String(n.text).toLowerCase().includes(q)) ||
          (n?.author && String(n.author).toLowerCase().includes(q)) ||
          (n?.time && String(n.time).toLowerCase().includes(q))
        );
        if (matchedNote) return true;
      }

      // 5. Linked Client Account details (student specs)
      if (item.student) {
        const studentValues = [
          item.student.name,
          item.student.email,
          item.student.phone,
          item.student.highest_qualification,
          item.student.grades_percentage,
          item.student.preferred_country,
          item.student.preferred_college,
          item.student.preferred_course,
          item.student.passport_number,
          item.student.intake_term
        ];
        if (studentValues.some(val => val && String(val).toLowerCase().includes(q))) {
          return true;
        }
      }

      return false;
    });
  }, [items, searchQuery, selectedTradeType, columns]);

  const handleOpenSectionModal = (key = null, data = null, options = {}) => {
    if (!isSuperAdmin || key === 'raw') return; // Only super admin can edit/add sections; Raw Lead section cannot be edited
    const colEntries = Object.entries(columns);
    if (key && data) {
      setEditingColumnKey(key);
      setSectionForm({
        title: data.title || '',
        color: data.color || '#3b82f6',
        isApproved: key === 'approved' || !!data.isApproved,
        targetPosition: options.targetPosition || 'current'
      });
    } else {
      setEditingColumnKey(null);
      let defaultPos = 'end';
      if (options.insertAfterKey) {
        defaultPos = `after_${options.insertAfterKey}`;
      } else if (options.targetPosition) {
        defaultPos = options.targetPosition;
      }
      setSectionForm({
        title: '',
        color: PRESET_COLORS[colEntries.length % PRESET_COLORS.length] || '#3b82f6',
        isApproved: false,
        targetPosition: defaultPos
      });
    }
    setSectionModalOpen(true);
  };

  const handleMoveColumn = (columnKey, direction) => {
    if (!isSuperAdmin || columnKey === 'raw') return;
    setColumns(prev => {
      const entries = Object.entries(prev);
      const currentIndex = entries.findIndex(([k]) => k === columnKey);
      if (currentIndex <= 0) return prev; // Cannot move raw lead or not found

      const targetIndex = direction === 'left' ? currentIndex - 1 : currentIndex + 1;
      // Cannot move to index 0 because raw lead is permanently fixed at index 0
      if (targetIndex < 1 || targetIndex >= entries.length) return prev;

      const updatedEntries = [...entries];
      const [moved] = updatedEntries.splice(currentIndex, 1);
      updatedEntries.splice(targetIndex, 0, moved);

      // Enforce raw lead remains fixed at index 0
      const rawEntry = updatedEntries.find(([k]) => k === 'raw') || ['raw', { title: 'Raw Leads', color: '#6366f1' }];
      const rest = updatedEntries.filter(([k]) => k !== 'raw');
      const finalEntries = [rawEntry, ...rest];

      const updated = Object.fromEntries(finalEntries);
      localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('shridatta_columns_updated', { detail: updated }));
      return updated;
    });
  };

  const handleSaveSection = (e) => {
    e.preventDefault();
    if (!isSuperAdmin || !sectionForm.title.trim()) return;

    const title = sectionForm.title.trim();
    const color = sectionForm.color || '#3b82f6';
    const isApproved = !!sectionForm.isApproved;
    const targetPosition = sectionForm.targetPosition || 'end';

    setColumns(prev => {
      const entries = Object.entries(prev);
      let updatedEntries;

      if (editingColumnKey) {
        const existingData = prev[editingColumnKey] || {};
        const newColData = {
          ...existingData,
          title,
          color,
          isApproved
        };

        if (targetPosition === 'current') {
          updatedEntries = entries.map(([k, v]) => k === editingColumnKey ? [k, newColData] : [k, v]);
        } else {
          const filtered = entries.filter(([k]) => k !== editingColumnKey);
          let insertIndex = filtered.length;

          if (targetPosition === 'start') {
            insertIndex = 1; // Position right after raw lead
          } else if (targetPosition.startsWith('after_')) {
            const afterKey = targetPosition.replace('after_', '');
            const idx = filtered.findIndex(([k]) => k === afterKey);
            insertIndex = idx !== -1 ? idx + 1 : filtered.length;
          } else if (targetPosition === 'end') {
            insertIndex = filtered.length;
          }

          filtered.splice(insertIndex, 0, [editingColumnKey, newColData]);
          updatedEntries = filtered;
        }
      } else {
        let baseKey = title.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 24) || 'stage';
        if (/^\d/.test(baseKey)) {
          baseKey = `stage_${baseKey}`;
        }
        let key = baseKey;
        let counter = 1;
        while (prev[key]) {
          key = `${baseKey}_${counter++}`;
        }

        const newColData = {
          title,
          color,
          isApproved
        };

        let insertIndex = entries.length;
        if (targetPosition === 'start') {
          insertIndex = 1; // Position right after raw lead
        } else if (targetPosition.startsWith('after_')) {
          const afterKey = targetPosition.replace('after_', '');
          const idx = entries.findIndex(([k]) => k === afterKey);
          insertIndex = idx !== -1 ? idx + 1 : entries.length;
        } else if (targetPosition === 'end') {
          insertIndex = entries.length;
        }

        const newEntries = [...entries];
        newEntries.splice(insertIndex, 0, [key, newColData]);
        updatedEntries = newEntries;
      }

      // Enforce raw lead is permanently fixed at index 0
      const rawEntry = updatedEntries.find(([k]) => k === 'raw') || ['raw', { title: 'Raw Leads', color: '#6366f1' }];
      const rest = updatedEntries.filter(([k]) => k !== 'raw');
      const finalEntries = [rawEntry, ...rest];

      const updated = Object.fromEntries(finalEntries);
      localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('shridatta_columns_updated', { detail: updated }));
      return updated;
    });

    setSectionModalOpen(false);
  };

  const handleDeleteSection = (columnId, columnData) => {
    if (!isSuperAdmin || columnId === 'raw') return; // Only super admin can delete; Raw Lead cannot be deleted
    const columnKeys = Object.keys(columns);
    if (columnKeys.length <= 1) return;

    const itemsInColumn = items.filter(item => item.column === columnId);
    const remainingKeys = columnKeys.filter(k => k !== columnId);
    const fallbackKey = remainingKeys[0];
    const fallbackTitle = columns[fallbackKey]?.title || fallbackKey;

    let message = `Are you sure you want to delete the "${columnData?.title || columnId}" stage?`;
    if (itemsInColumn.length > 0) {
      message = `The stage "${columnData?.title || columnId}" has ${itemsInColumn.length} active deal(s). They will be moved to "${fallbackTitle}" automatically.`;
    }

    setDeleteSectionConfirm({ columnId, columnData, message, fallbackKey, itemsInColumn });
  };

  const confirmDeleteSection = async () => {
    if (!isSuperAdmin || !deleteSectionConfirm || deleteSectionConfirm.columnId === 'raw') return;
    const { columnId, fallbackKey, itemsInColumn } = deleteSectionConfirm;

    if (itemsInColumn.length > 0) {
      setItems(prev => prev.map(item =>
        item.column === columnId ? { ...item, column: fallbackKey, type: fallbackKey } : item
      ));
      for (const item of itemsInColumn) {
        try {
          await axios.put(`${API_URL}/${item.id}`, { type: fallbackKey });
        } catch (err) {
          console.error(`Failed to update lead ${item.id} stage:`, err);
        }
      }
    }

    setColumns(prev => {
      const updated = { ...prev };
      delete updated[columnId];
      localStorage.setItem(STORAGE_KEY_COLUMNS, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('shridatta_columns_updated', { detail: updated }));
      return updated;
    });
    setDeleteSectionConfirm(null);
  };

  const handleResetColumns = () => {
    if (window.confirm('Reset all pipeline sections to default Shri Datta stages (Hot Deals, Active Quotations, Technical Feasibility, Closed / Lost, PO Confirmed / Client)?')) {
      setColumns(DEFAULT_COLUMNS);
      localStorage.removeItem(STORAGE_KEY_COLUMNS);
      window.dispatchEvent(new CustomEvent('shridatta_columns_updated', { detail: DEFAULT_COLUMNS }));
    }
  };

  const [activeId, setActiveId] = useState(null);
  
  // Modal State
  const [selectedLead, setSelectedLead] = useState(null);
  const [newNote, setNewNote] = useState('');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState(null);
  const [savingNoteId, setSavingNoteId] = useState(null);
  
  const [convertingLead, setConvertingLead] = useState(null);
  const [dragOriginalColumn, setDragOriginalColumn] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
    const item = items.find(i => i.id === event.active.id);
    if (item) setDragOriginalColumn(item.column);
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    setItems((prevItems) => {
      const activeIndex = prevItems.findIndex(t => t.id === activeId);
      const overIndex = prevItems.findIndex(t => t.id === overId);

      if (activeIndex === -1) return prevItems;

      let overColumn = Object.keys(columns).includes(overId) 
        ? overId 
        : (overIndex !== -1 ? prevItems[overIndex].column : null);

      if (!overColumn) overColumn = over.data?.current?.sortable?.containerId;
      
      if (overColumn && prevItems[activeIndex].column !== overColumn) {
         const updatedItems = [...prevItems];
         updatedItems[activeIndex] = { ...updatedItems[activeIndex], column: overColumn, type: overColumn };
         return updatedItems;
      }
      return prevItems;
    });
  };

  const handleDragEnd = async (event) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    let newColumn = Object.keys(columns).includes(overId) 
        ? overId 
        : over.data?.current?.sortable?.containerId;

    setItems((prevItems) => {
      const activeIndex = prevItems.findIndex(t => t.id === activeId);
      const overIndex = prevItems.findIndex(t => t.id === overId);
      
      if (activeIndex === -1) return prevItems;

      if (!newColumn && overIndex !== -1) {
          newColumn = prevItems[overIndex].column;
      }

      const updatedItems = [...prevItems];
      if (newColumn && updatedItems[activeIndex].column !== newColumn) {
          updatedItems[activeIndex] = { ...updatedItems[activeIndex], column: newColumn, type: newColumn };
      }

      if (activeIndex !== -1 && overIndex !== -1 && updatedItems[activeIndex].column === updatedItems[overIndex].column && activeIndex !== overIndex) {
         return arrayMove(updatedItems, activeIndex, overIndex);
      }
      return updatedItems;
    });

    if (newColumn && activeId) {
      // 1. Persist the lead stage in database immediately
      try {
        await axios.put(`${API_URL}/${activeId}`, { type: newColumn });
      } catch (err) {
        console.error('Failed to update lead status:', err);
      }

      // 2. If moved into a PO Confirm stage and client specs are not registered yet, prompt conversion modal
      const isTargetPOConfirm = newColumn === 'approved' || !!columns[newColumn]?.isApproved;
      if (isTargetPOConfirm) {
        const lead = items.find(i => i.id === activeId);
        if (lead && !lead.student && !lead.client) {
          setConvertingLead({
            ...lead,
            column: newColumn,
            type: newColumn,
            targetColumn: newColumn
          });
        }
      }
    }
  };

  const activeItem = activeId ? items.find(i => i.id === activeId) : null;

  const handleCancelConvert = () => {
    // The enquiry was placed in its new section; dismiss modal without moving away
    setConvertingLead(null);
  };

  const handleAddLater = async () => {
    if (!convertingLead) return;
    const targetCol = convertingLead.targetColumn || convertingLead.column || convertingLead.type || 'approved';
    try {
      await axios.put(`${API_URL}/${convertingLead.id}`, { type: targetCol });
      setItems((prevItems) => prevItems.map(item => 
        item.id === convertingLead.id ? { ...item, column: targetCol, type: targetCol } : item
      ));
    } catch (err) {
      console.error('Failed to update lead status:', err);
    }
    setConvertingLead(null);
  };

  const handleConvertSuccess = async (studentData) => {
    if (!convertingLead) return;
    const targetCol = convertingLead.targetColumn || convertingLead.column || convertingLead.type || 'approved';
    try {
       await axios.put(`${API_URL}/${convertingLead.id}`, { type: targetCol });
       setItems((prevItems) => prevItems.map(item => 
          item.id === convertingLead.id ? { 
            ...item, 
            type: targetCol, 
            column: targetCol, 
            student: studentData || item.student || true,
            client: studentData || item.client || true
          } : item
       ));
       setConvertingLead(null);
       fetchLeads();
    } catch (err) {
       console.error("Failed to convert lead to student", err);
    }
  };

  const handleOpenConvert = (item) => {
    setConvertingLead({
      ...item,
      targetColumn: item.column || item.type
    });
  };

  const handleCardClick = (item) => {
    navigate(`/leads/${item.id}`);
  };

  const handleCloseModal = () => {
    setSelectedLead(null);
    setIsEditingLead(false);
    setIsSavingLead(false);
    setNewNote('');
    setEditingNoteId(null);
    setEditNoteText('');
    setIsEditingReminder(false);
    setReminderStatusMsg('');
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
    if (!selectedLead || !reminderDate || !reminderTime) return;

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        const perm = await Notification.requestPermission();
        setNotifPermission(perm);
      } catch (err) {
        console.warn('Notification permission error:', err);
      }
    }

    const newReminder = {
      id: Date.now().toString(),
      leadId: selectedLead.id,
      leadName: selectedLead.name,
      email: selectedLead.email,
      phone: selectedLead.phone,
      program: selectedLead.program,
      reminderDate,
      reminderTime,
      note: reminderNote.trim() || 'Follow-up with client',
      isCompleted: false,
      notified: false,
      createdAt: new Date().toISOString()
    };

    const updated = { ...reminders, [selectedLead.id]: newReminder };
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
    setIsEditingReminder(false);
    setReminderStatusMsg(`Reminder set for ${reminderDate} at ${reminderTime}!`);
    setTimeout(() => setReminderStatusMsg(''), 4000);

    // Sync note to backend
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
    const updatedNotes = [...(selectedLead.notes || []), reminderLog];
    try {
      await axios.put(`${API_URL}/${selectedLead.id}`, { notes: updatedNotes });
      setSelectedLead(prev => ({ ...prev, notes: updatedNotes }));
      setItems(prev => prev.map(item => item.id === selectedLead.id ? { ...item, notes: updatedNotes } : item));
    } catch (err) {
      console.warn('Failed to log reminder note to backend:', err);
    }
  };

  const handleDeleteReminder = () => {
    if (!selectedLead) return;
    const updated = { ...reminders };
    delete updated[selectedLead.id];
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
    setIsEditingReminder(false);
    setReminderStatusMsg('Reminder cleared.');
    setTimeout(() => setReminderStatusMsg(''), 3000);
  };

  const handleToggleCompleteReminder = () => {
    if (!selectedLead || !reminders[selectedLead.id]) return;
    const current = reminders[selectedLead.id];
    const updated = {
      ...reminders,
      [selectedLead.id]: {
        ...current,
        isCompleted: !current.isCompleted
      }
    };
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('shridatta_reminders_updated', { detail: updated }));
  };

  const handleTestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      alert('Desktop notifications are not supported in this browser.');
      return;
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
      setNotifPermission(perm);
    }
    if (perm === 'granted') {
      playChime();
      const notifTitle = `🔔 Follow-up Reminder: ${selectedLead?.name || 'Deal'}`;
      const notifBody = `Scheduled for ${reminderDate || 'today'} at ${reminderTime || 'now'}.\nNote: ${reminderNote || 'Follow-up with customer'}`;
      
      if ('serviceWorker' in navigator) {
        try {
          const reg = await navigator.serviceWorker.ready;
          if (reg && reg.showNotification) {
            reg.showNotification(notifTitle, {
              body: notifBody,
              icon: '/logo-icon.png',
              badge: '/logo-icon.png',
              requireInteraction: true,
              data: { url: `/leads/${selectedLead?.id}`, leadId: selectedLead?.id }
            });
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
        console.warn('Test notification error:', err);
      }
    } else {
      alert(`Notification permission is "${perm}". Please enable notifications for this site in your browser address bar.`);
    }
  };

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
    } catch (err) {
      console.warn('Error requesting permission:', err);
    }
  };

  const copyToClipboard = (text, fieldName) => {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleSaveLeadDetails = async (e) => {
    if (e) e.preventDefault();
    if (!selectedLead) return;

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

    try {
      setIsSavingLead(true);

      const payload = {
        name: leadEditForm.name.trim() || selectedLead.name,
        email: leadEditForm.email.trim(),
        phone: leadEditForm.phone.trim(),
        location: leadEditForm.location.trim()
      };

      try {
        await axios.put(`${API_URL}/${selectedLead.id}`, payload);
      } catch (apiErr) {
        console.warn('Primary lead API update warning:', apiErr?.response?.data || apiErr?.message);
      }

      let updatedStudent = selectedLead.student || selectedLead.client;
      const clientId = selectedLead.student?.id || selectedLead.client?.id;
      if (clientId) {
        try {
          const clientPayload = {
            highest_qualification: leadEditForm.industry_sector,
            grades_percentage: leadEditForm.payment_terms,
            preferred_country: leadEditForm.assigned_plant,
            preferred_college: leadEditForm.delivery_port,
            preferred_course: leadEditForm.product_equipment
          };
          if (leadEditForm.program) clientPayload.program = leadEditForm.program;
          await axios.put(`${API_BASE_URL}/clients/${clientId}`, clientPayload);
          updatedStudent = {
            ...updatedStudent,
            ...clientPayload
          };
        } catch (clientErr) {
          console.warn('Failed to update linked client record:', clientErr);
        }
      }

      const updatedLead = {
        ...selectedLead,
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        location: payload.location,
        program: leadEditForm.program.trim() || selectedLead.program,
        student: updatedStudent,
        client: updatedStudent
      };

      setSelectedLead(updatedLead);
      setItems(prev => prev.map(i => i.id === selectedLead.id ? { ...i, ...updatedLead } : i));

      // Synchronize reminder if lead name or phone changed
      if (reminders[selectedLead.id]) {
        const updatedRem = {
          ...reminders[selectedLead.id],
          leadName: updatedLead.name,
          email: updatedLead.email,
          phone: updatedLead.phone,
          program: updatedLead.program
        };
        const newReminders = { ...reminders, [selectedLead.id]: updatedRem };
        setReminders(newReminders);
        localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(newReminders));
      }

      setIsEditingLead(false);
      setReminderStatusMsg('✓ Customer and commercial deal details updated successfully!');
      setTimeout(() => setReminderStatusMsg(''), 4000);
    } catch (err) {
      console.error('Failed to update lead:', err);
      alert('Failed to save changes. Please try again.');
    } finally {
      setIsSavingLead(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedLead) return;
    try {
      await axios.put(`${API_URL}/${selectedLead.id}`, { type: newStatus });
      setItems((prevItems) => prevItems.map(item => 
        item.id === selectedLead.id ? { ...item, column: newStatus, type: newStatus } : item
      ));
      setSelectedLead((prev) => ({ ...prev, column: newStatus, type: newStatus }));
    } catch (err) {
      console.error('Failed to update lead status:', err);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!newNote.trim()) return;

    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
    });

    const noteObj = {
      id: Date.now().toString(),
      text: newNote.trim(),
      author: 'Admin',
      time: timestamp
    };

    const updatedNotes = [...(selectedLead.notes || []), noteObj];

    try {
      setIsSubmittingNote(true);
      await axios.put(`${API_URL}/${selectedLead.id}`, { notes: updatedNotes });
      const updatedItems = items.map(item => {
        if (item.id === selectedLead.id) {
          setSelectedLead({ ...item, notes: updatedNotes });
          return { ...item, notes: updatedNotes };
        }
        return item;
      });
      setItems(updatedItems);
      setNewNote('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    const updatedNotes = selectedLead.notes.filter(n => n.id !== noteId);
    try {
      setDeletingNoteId(noteId);
      await axios.put(`${API_URL}/${selectedLead.id}`, { notes: updatedNotes });
      const updatedItems = items.map(item => {
        if (item.id === selectedLead.id) {
          setSelectedLead({ ...item, notes: updatedNotes });
          return { ...item, notes: updatedNotes };
        }
        return item;
      });
      setItems(updatedItems);
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingNoteId(null);
    }
  };

  const handleDeleteLead = (lead) => {
    if (!lead) return;
    setDeleteLeadConfirm(lead);
  };

  const confirmDeleteLead = async () => {
    if (!deleteLeadConfirm) return;
    const leadId = deleteLeadConfirm.id;
    try {
      setIsDeletingLead(true);
      await axios.delete(`${API_URL}/${leadId}`);
      setItems(prev => prev.filter(item => String(item.id) !== String(leadId)));
      
      // Clean up local reminder if exists
      try {
        const savedReminders = JSON.parse(localStorage.getItem(STORAGE_KEY_REMINDERS) || '{}');
        delete savedReminders[leadId];
        delete savedReminders[String(leadId)];
        localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(savedReminders));
        setReminders(savedReminders);
      } catch (e) {}

      setDeleteLeadConfirm(null);
      setSelectedLead(null);
    } catch (err) {
      console.error('Failed to delete deal:', err);
      alert(err.response?.data?.message || 'Failed to delete deal record.');
    } finally {
      setIsDeletingLead(false);
    }
  };

  const startEditingNote = (note) => {
    setEditingNoteId(note.id);
    setEditNoteText(note.text);
  };

  const handleSaveEdit = async (noteId) => {
    if (!editNoteText.trim()) return;
    const updatedNotes = selectedLead.notes.map(n => 
      n.id === noteId ? { ...n, text: editNoteText.trim() } : n
    );
    try {
      setSavingNoteId(noteId);
      await axios.put(`${API_URL}/${selectedLead.id}`, { notes: updatedNotes });
      const updatedItems = items.map(item => {
        if (item.id === selectedLead.id) {
          setSelectedLead({ ...item, notes: updatedNotes });
          return { ...item, notes: updatedNotes };
        }
        return item;
      });
      setItems(updatedItems);
      setEditingNoteId(null);
      setEditNoteText('');
    } catch (err) {
      console.error(err);
    } finally {
      setSavingNoteId(null);
    }
  };

  return (
    <div style={{ padding: '0 0' }}>
      {/* Unified Sales Pipeline Header & Super Admin Filter Section */}
      <div className="fadeIn" style={{
        background: 'white',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
        marginBottom: '1rem',
        overflow: 'hidden'
      }}>
        {isSuperAdmin && (
          <AdminFilterBar
            selectedAdminId={selectedAdminId}
            onChange={setSelectedAdminId}
            embedded={true}
          />
        )}
        
        {/* Pipeline Controls Bar */}
        <div style={{
          padding: '0.85rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.85rem'
        }}>
          {/* Left: Section count & title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '220px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <Sliders size={18} />
            </div>
            <div>
              <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', display: 'block' }}>
                Sales Pipeline ({Object.keys(columns).length} Stages • {isLoading ? 'Loading...' : `${items.length} Total Deals`})
              </span>
              <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                Drag & drop cards across stages or configure custom columns
              </span>
            </div>
          </div>

          {/* Center: Universal Pipeline Search Bar */}
          <div style={{ flex: '1 1 320px', maxWidth: '460px', position: 'relative' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search 
                size={16} 
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} 
              />
              <input 
                type="text"
                className="search-input"
                placeholder="Search anything: client, phone, email, RFQ, specs, notes, user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.55rem 2.2rem 0.55rem 2.4rem',
                  fontSize: '0.86rem',
                  borderRadius: '999px',
                  border: searchQuery ? '1px solid #3b82f6' : '1px solid #cbd5e1',
                  backgroundColor: searchQuery ? '#ffffff' : '#f8fafc',
                  boxShadow: searchQuery ? '0 0 0 3px rgba(59, 130, 246, 0.15)' : 'none',
                  transition: 'all 0.2s ease',
                  boxSizing: 'border-box'
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: '0.65rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: '#e2e8f0',
                    border: 'none',
                    borderRadius: '50%',
                    width: '18px',
                    height: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#64748b',
                    padding: 0
                  }}
                  title="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Right: Actions (Super Admin only) */}
          {isSuperAdmin && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button 
                type="button" 
                className="primary-btn" 
                onClick={() => handleOpenSectionModal()}
                style={{ 
                  fontSize: '0.85rem', 
                  padding: '0.45rem 1rem', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.4rem', 
                  background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
                  cursor: 'pointer'
                }}
              >
                <Plus size={16} /> Add Section
              </button>
            </div>
          )}
        </div>

        {/* Trade Type Filter Bar: All, Import, Export, Cross Trade */}
        <div style={{
          padding: '0.65rem 1.25rem',
          borderTop: '1px solid #f1f5f9',
          background: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '0.65rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: '0.25rem' }}>
              Trade Type:
            </span>
            {TRADE_TYPE_FILTERS.map((opt) => {
              const isActive = selectedTradeType === opt.id;
              const Icon = opt.id === 'all' ? Globe : opt.id === 'import' ? ArrowDownLeft : opt.id === 'export' ? ArrowUpRight : RefreshCw;
              const count = tradeTypeCounts[opt.id] ?? 0;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedTradeType(opt.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.38rem 0.85rem',
                    borderRadius: '999px',
                    border: isActive ? `1.5px solid ${opt.color}` : '1px solid #e2e8f0',
                    background: isActive ? opt.bg : '#ffffff',
                    color: isActive ? opt.color : '#475569',
                    fontSize: '0.82rem',
                    fontWeight: isActive ? 700 : 600,
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Icon size={14} />
                  <span>{opt.label}</span>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '0.05rem 0.42rem',
                    borderRadius: '999px',
                    background: isActive ? opt.color : '#f1f5f9',
                    color: isActive ? '#ffffff' : '#64748b',
                    minWidth: '18px',
                    textAlign: 'center'
                  }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedTradeType !== 'all' && (
            <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
              Showing <strong>{filteredItems.length}</strong> {TRADE_TYPE_FILTERS.find(t => t.id === selectedTradeType)?.label} deal{filteredItems.length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>

      {/* Active Search / Trade Filter Banner */}
      {(searchQuery.trim() || selectedTradeType !== 'all') && (
        <div className="fadeIn" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '8px',
          padding: '0.55rem 1rem',
          marginBottom: '1rem',
          fontSize: '0.86rem',
          color: '#1e40af'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Search size={15} color="#2563eb" />
            <span>
              Showing <strong>{filteredItems.length}</strong> matching {filteredItems.length === 1 ? 'deal' : 'deals'} across stages
              {selectedTradeType !== 'all' && (
                <> in <strong>{TRADE_TYPE_FILTERS.find(t => t.id === selectedTradeType)?.label}</strong></>
              )}
              {searchQuery.trim() && (
                <> for &ldquo;<strong>{searchQuery}</strong>&rdquo;</>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedTradeType('all');
            }}
            style={{
              background: 'white',
              border: '1px solid #93c5fd',
              color: '#2563eb',
              borderRadius: '6px',
              padding: '0.2rem 0.65rem',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            <X size={12} /> Clear Filters
          </button>
        </div>
      )}
      
      {isLoading ? (
        <div className="fadeIn" style={{
          minHeight: '440px',
          background: 'white',
          borderRadius: '16px',
          border: '1.5px solid #e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '4rem 2rem',
          gap: '1.25rem',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
          marginTop: '0.5rem'
        }}>
          <div style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <div style={{
              width: '68px',
              height: '68px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
              border: '2px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(37, 99, 235, 0.15)'
            }}>
              <Loader2 size={34} className="spinner" style={{ color: '#2563eb' }} />
            </div>
          </div>

          <div style={{ textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              Loading Sales Pipeline Deals...
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748b' }}>
              Synchronizing stage enquiries, quotations &amp; client follow-up schedules
            </p>
          </div>

          {/* Realistic pipeline skeleton columns preview */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            marginTop: '1rem',
            width: '100%',
            maxWidth: '860px',
            justifyContent: 'center',
            opacity: 0.85
          }}>
            {[
              { title: 'Raw Leads', color: '#6366f1' },
              { title: 'Hot Deals', color: '#ff4500' },
              { title: 'Active Quotations', color: '#facc15' },
              { title: 'Technical Feasibility', color: '#3b82f6' }
            ].map((col, idx) => (
              <div key={idx} style={{
                flex: 1,
                minWidth: '150px',
                background: '#f8fafc',
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                padding: '0.85rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.65rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: col.color }} />
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>{col.title}</span>
                  </div>
                  <div style={{ width: '22px', height: '14px', borderRadius: '4px', background: '#e2e8f0' }} />
                </div>
                <div style={{
                  height: '56px',
                  background: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  padding: '0.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ height: '10px', width: '70%', background: '#f1f5f9', borderRadius: '4px' }} />
                  <div style={{ height: '8px', width: '45%', background: '#f8fafc', borderRadius: '4px' }} />
                </div>
                <div style={{
                  height: '56px',
                  background: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  padding: '0.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div style={{ height: '10px', width: '60%', background: '#f1f5f9', borderRadius: '4px' }} />
                  <div style={{ height: '8px', width: '40%', background: '#f8fafc', borderRadius: '4px' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="kanban-board">
            {Object.entries(columns).map(([columnId, columnData], index, arr) => {
              const columnFilteredItems = filteredItems.filter(item => item.column === columnId);
              const totalInColumn = items.filter(item => item.column === columnId).length;
              const isRaw = columnId === 'raw';
              return (
                <KanbanColumn 
                  key={columnId} 
                  columnId={columnId} 
                  columnData={columnData}
                  items={columnFilteredItems} 
                  totalCount={totalInColumn}
                  isSearchActive={!!searchQuery.trim() || selectedTradeType !== 'all'}
                  reminders={reminders}
                  onCardClick={handleCardClick}
                  onOpenConvert={handleOpenConvert}
                  onEditSection={handleOpenSectionModal}
                  onDeleteSection={handleDeleteSection}
                  canEdit={!isRaw && isSuperAdmin}
                  canDelete={!isRaw && arr.length > 1 && isSuperAdmin}
                  onInsertAfter={(colKey) => handleOpenSectionModal(null, null, { insertAfterKey: colKey })}
                  onMoveLeft={(colKey) => handleMoveColumn(colKey, 'left')}
                  onMoveRight={(colKey) => handleMoveColumn(colKey, 'right')}
                  isFirst={index <= 1}
                  isLast={index === arr.length - 1}
                  isSuperAdmin={isSuperAdmin}
                />
              );
            })}

            {/* Add Section Quick Tile (Super Admin only) */}
            {isSuperAdmin && (
              <div 
                onClick={() => handleOpenSectionModal(null, null, { targetPosition: 'end' })}
                style={{
                  flex: '0 0 260px',
                  minHeight: '220px',
                  maxHeight: '100%',
                  border: '2px dashed #cbd5e1',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.65rem',
                  cursor: 'pointer',
                  color: '#64748b',
                  background: 'rgba(255, 255, 255, 0.5)',
                  transition: 'all 0.2s ease',
                  padding: '1.5rem',
                  boxSizing: 'border-box'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#3b82f6';
                  e.currentTarget.style.color = '#2563eb';
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.color = '#64748b';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.5)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Plus size={20} />
                </div>
                <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Add Pipeline Section</span>
                <span style={{ fontSize: '0.75rem', color: '#94a3b8', textAlign: 'center' }}>
                  Click to create a custom stage for your deals
                </span>
              </div>
            )}
          </div>

          <DragOverlay>
            {activeItem ? (
               <div className="kanban-card" style={{ cursor: 'grabbing', opacity: 0.8, transform: 'scale(1.05)', boxShadow: 'var(--shadow-lg)' }}>
                <div className="lead-header">
                  <span className="lead-name">{activeItem.name}</span>
                  <span className="lead-meta"><MoreHorizontal size={14}/></span>
                </div>
                <div className="lead-program">
                  <Package size={14} /> {activeItem.program || 'Industrial Supply'}
                </div>
                <div className="lead-footer">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <img src={`https://i.pravatar.cc/150?u=${activeItem.avatar}`} alt="Avatar" className="lead-avatar" />
                  </div>
                  <div className="lead-date" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Calendar size={12} /> {activeItem.date}
                  </div>
                </div>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Floating System Notification Toast Banner */}
      {activeNotificationToast && (
        <div 
          className="slideInRight"
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 99999,
            maxWidth: '420px',
            width: 'calc(100vw - 48px)',
            background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
            border: '2px solid #3b82f6',
            borderRadius: '16px',
            boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.5), 0 0 25px rgba(59, 130, 246, 0.35)',
            padding: '1.25rem',
            color: 'white',
            backdropFilter: 'blur(16px)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              flexShrink: 0,
              boxShadow: '0 0 15px rgba(59, 130, 246, 0.6)'
            }}>
              <BellRing size={22} className="bell-ring" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#60a5fa' }}>
                  ⏰ Follow-up Reminder Due
                </span>
                <button 
                  onClick={() => setActiveNotificationToast(null)}
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0 }}
                  title="Dismiss notification"
                >
                  <X size={16} />
                </button>
              </div>
              <h4 style={{ margin: '0 0 0.35rem 0', fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc' }}>
                {activeNotificationToast.title}
              </h4>
              <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.85rem', color: '#cbd5e1', lineHeight: 1.4 }}>
                {activeNotificationToast.message}
              </p>
              {activeNotificationToast.lead?.phone && (
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Phone size={13} color="#38bdf8" /> {activeNotificationToast.lead.phone}
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => {
                    if (activeNotificationToast.lead) {
                      handleCardClick(activeNotificationToast.lead);
                    }
                    setActiveNotificationToast(null);
                  }}
                  style={{
                    flex: 1,
                    padding: '0.5rem 0.85rem',
                    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 600,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem'
                  }}
                >
                  <ExternalLink size={14} /> View Deal
                </button>
                <button
                  onClick={() => setActiveNotificationToast(null)}
                  style={{
                    padding: '0.5rem 0.85rem',
                    background: 'rgba(255, 255, 255, 0.1)',
                    color: '#e2e8f0',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    borderRadius: '8px',
                    fontWeight: 500,
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Deal Details & Follow-Up Modal (Moved to dedicated full page at /leads/:id) */}
      {false && selectedLead && (
        <div className="modal-overlay fadeIn" onClick={handleCloseModal}>
          <div 
            className="modal-content slideUp" 
            onClick={(e) => e.stopPropagation()} 
            style={{ 
              maxWidth: '680px', 
              width: '100%',
              borderRadius: '24px',
              overflow: 'hidden',
              boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.05)'
            }}
          >
            
            {/* Executive Header Banner */}
            <div style={{
              position: 'relative',
              background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 45%, #6366f1 100%)',
              padding: '1.75rem 2rem 2.75rem 2rem',
              color: 'white'
            }}>
              {/* Subtle ambient circle highlights */}
              <div style={{ position: 'absolute', top: '-40px', right: '-40px', width: '160px', height: '160px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, transparent 70%)', pointerEvents: 'none' }}></div>
              <div style={{ position: 'absolute', bottom: '-20px', left: '30%', width: '120px', height: '120px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)', pointerEvents: 'none' }}></div>

              {/* Header Action Buttons (Edit Deal & Close) */}
              <div style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                zIndex: 10
              }}>
                <button
                  type="button"
                  onClick={() => setIsEditingLead(!isEditingLead)}
                  style={{
                    background: isEditingLead ? 'white' : 'rgba(255, 255, 255, 0.2)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.35)',
                    color: isEditingLead ? '#1d4ed8' : 'white',
                    padding: '0.45rem 0.95rem',
                    borderRadius: '9999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                  }}
                  onMouseOver={(e) => {
                    if (!isEditingLead) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.32)';
                  }}
                  onMouseOut={(e) => {
                    if (!isEditingLead) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                  }}
                  title={isEditingLead ? "Exit Edit Mode" : "Edit Customer & Commercial Deal Details"}
                >
                  <Edit2 size={13} />
                  {isEditingLead ? 'Cancel Edit' : 'Edit Deal'}
                </button>

                <button 
                  type="button"
                  onClick={handleCloseModal}
                  style={{
                    position: 'relative',
                    background: 'rgba(255, 255, 255, 0.2)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.35)',
                    color: 'white',
                    width: '34px',
                    height: '34px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                    flexShrink: 0
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.35)'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'}
                  title="Close"
                >
                  <X size={17} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span style={{ 
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'rgba(255, 255, 255, 0.18)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                  color: '#e0f2fe'
                }}>
                  <Package size={13} /> {selectedLead.program || 'Industrial Fabrication & Supply'}
                </span>
                {reminders[selectedLead.id] && !reminders[selectedLead.id].isCompleted && (
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    background: 'rgba(251, 191, 36, 0.25)',
                    border: '1px solid rgba(251, 191, 36, 0.5)',
                    backdropFilter: 'blur(8px)',
                    padding: '0.25rem 0.65rem',
                    borderRadius: '9999px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: '#fef08a'
                  }}>
                    <BellRing size={12} className="bell-ring" /> Follow-up Scheduled
                  </span>
                )}
              </div>

              <h2 style={{ 
                fontSize: '1.75rem', 
                fontWeight: 800, 
                margin: '0 0 0.35rem 0',
                letterSpacing: '-0.02em',
                textShadow: '0 2px 4px rgba(0,0,0,0.15)'
              }}>
                {selectedLead.name}
              </h2>
            </div>

            {/* Profile Avatar & Pipeline Stage Row */}
            <div style={{ 
              padding: '0 2rem', 
              position: 'relative', 
              display: 'flex', 
              alignItems: 'flex-end', 
              justifyContent: 'space-between',
              marginTop: '-36px',
              marginBottom: '1rem',
              zIndex: 2
            }}>
              <div style={{
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                border: '4px solid white',
                boxShadow: '0 8px 20px -4px rgba(0, 0, 0, 0.15)',
                overflow: 'hidden',
                background: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <img 
                  src={`https://i.pravatar.cc/150?u=${selectedLead.avatar}`} 
                  alt={selectedLead.name} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    e.currentTarget.parentElement.innerHTML = `<span style="font-size: 1.5rem; font-weight: 800; color: #1e40af;">${(selectedLead.name || 'C').charAt(0).toUpperCase()}</span>`;
                  }}
                />
              </div>

              {/* Status Picker with pill styling */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>Pipeline Stage:</span>
                <select 
                  value={selectedLead.column || Object.keys(columns)[0]} 
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="form-select"
                  style={{ 
                    width: 'auto', 
                    backgroundColor: (columns[selectedLead.column]?.color || '#3b82f6') + '15', 
                    color: columns[selectedLead.column]?.color || '#3b82f6',
                    border: `1.5px solid ${columns[selectedLead.column]?.color || '#3b82f6'}50`,
                    fontWeight: 700,
                    borderRadius: '9999px',
                    padding: '0.45rem 1rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                  }}
                >
                  {Object.entries(columns).map(([key, col]) => (
                    <option key={key} value={key}>{col.title}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="profile-body" style={{ padding: '0.5rem 2rem 2rem 2rem', maxHeight: '72vh', overflowY: 'auto' }}>
              {isEditingLead ? (
                <form onSubmit={handleSaveLeadDetails} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '1rem' }}>
                  {/* Edit Mode Header Banner */}
                  <div style={{
                    background: 'linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)',
                    border: '1.5px solid #bfdbfe',
                    borderRadius: '14px',
                    padding: '0.9rem 1.15rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    boxShadow: '0 2px 8px rgba(37, 99, 235, 0.08)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <div style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '9px',
                        background: '#2563eb',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)'
                      }}>
                        <Edit2 size={16} />
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: '#1e3a8a' }}>
                          Edit Customer & Commercial Deal Terms
                        </h4>
                        <p style={{ margin: 0, fontSize: '0.74rem', color: '#475569' }}>
                          Update company contact details, delivery site, and confirmed engineering specs
                        </p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setIsEditingLead(false)}
                        className="secondary-btn"
                        style={{ padding: '0.42rem 0.85rem', fontSize: '0.8rem', borderRadius: '8px' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingLead}
                        style={{
                          padding: '0.45rem 1.1rem',
                          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          boxShadow: '0 2px 8px rgba(37, 99, 235, 0.3)'
                        }}
                      >
                        {isSavingLead ? <Loader2 className="spin" size={14} /> : <Check size={14} />}
                        {isSavingLead ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  </div>

                  {/* Section 1: Customer Profile & Contact Details */}
                  <div style={{
                    background: '#ffffff',
                    border: '1.5px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '1.25rem',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
                  }}>
                    <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Building2 size={16} color="#2563eb" /> Customer Profile & Contact Details
                    </h4>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Company / Customer Name *
                        </label>
                        <input
                          type="text"
                          required
                          className="form-input"
                          value={leadEditForm.name}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g. Arch Enterprises"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Category / Industry Segment
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.program}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, program: e.target.value }))}
                          placeholder="e.g. Industrial Fabrication & Supply"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Corporate Email
                        </label>
                        <input
                          type="email"
                          className="form-input"
                          value={leadEditForm.email}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, email: e.target.value }))}
                          placeholder="e.g. procurement@archenterprises.com"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Contact Phone
                        </label>
                        <PhoneInputWithCountry
                          value={leadEditForm.phone}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, phone: e?.target ? e.target.value : e }))}
                          placeholder="Contact phone number"
                        />
                      </div>

                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Site / Delivery Location
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.location}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, location: e.target.value }))}
                          placeholder="e.g. Pune, Maharashtra / JNPT Port"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Confirmed Commercial & Engineering Terms */}
                  <div style={{
                    background: '#f8fafc',
                    border: '1.5px solid #cbd5e1',
                    borderRadius: '16px',
                    padding: '1.25rem',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
                  }}>
                    <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.92rem', fontWeight: 700, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Briefcase size={16} color="#2563eb" /> Commercial & Engineering Terms
                    </h4>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Industry Sector
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.industry_sector}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, industry_sector: e.target.value }))}
                          placeholder="e.g. Petrochemical & Refineries"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem', backgroundColor: 'white' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Payment Terms
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.payment_terms}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, payment_terms: e.target.value }))}
                          placeholder="e.g. 30% Advance, 70% Against BL"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem', backgroundColor: 'white' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Assigned Plant
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.assigned_plant}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, assigned_plant: e.target.value }))}
                          placeholder="e.g. Unit 1 – Heavy Fab"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem', backgroundColor: 'white' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Delivery Port / Site
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.delivery_port}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, delivery_port: e.target.value }))}
                          placeholder="e.g. JNPT / Mundra Port"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem', backgroundColor: 'white' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '0.35rem' }}>
                          Product / Equipment
                        </label>
                        <input
                          type="text"
                          className="form-input"
                          value={leadEditForm.product_equipment}
                          onChange={(e) => setLeadEditForm(prev => ({ ...prev, product_equipment: e.target.value }))}
                          placeholder="e.g. Pressure Vessel 50KL"
                          style={{ width: '100%', borderRadius: '8px', padding: '0.55rem 0.75rem', fontSize: '0.88rem', backgroundColor: 'white' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Form Actions Footer */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '0.75rem',
                    marginTop: '0.5rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid #e2e8f0'
                  }}>
                    <button
                      type="button"
                      onClick={() => setIsEditingLead(false)}
                      className="secondary-btn"
                      style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      disabled={isSavingLead}
                      style={{
                        padding: '0.55rem 1.5rem',
                        background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                      }}
                    >
                      {isSavingLead ? <Loader2 className="spin" size={15} /> : <Check size={15} />}
                      {isSavingLead ? 'Saving Changes...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* ==========================================================
                      NEXT FOLLOW-UP & PUSH NOTIFICATION SCHEDULER
                      ========================================================== */}
              <div style={{
                background: 'linear-gradient(135deg, #f0f7ff 0%, #f5f3ff 100%)',
                border: '1.5px solid #c7d2fe',
                borderRadius: '16px',
                padding: '1.25rem',
                marginBottom: '1.5rem',
                boxShadow: '0 4px 16px rgba(99, 102, 241, 0.08)',
                position: 'relative'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #4f46e5, #3b82f6)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      boxShadow: '0 2px 6px rgba(79, 70, 229, 0.3)'
                    }}>
                      <BellRing size={16} className={reminders[selectedLead.id] && !reminders[selectedLead.id].isCompleted ? 'bell-ring' : ''} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#1e1b4b' }}>
                        Next Follow-up & System Push Notification
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>
                        Desktop push alert will be triggered at the scheduled date & time
                      </p>
                    </div>
                  </div>

                  {/* Browser Push Permission Status & Test Alert */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    {notifPermission === 'granted' ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#15803d',
                        background: '#dcfce7',
                        border: '1px solid #bbf7d0',
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px'
                      }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#16a34a' }}></span>
                        Push Alerts Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestPermission}
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#b45309',
                          background: '#fef3c7',
                          border: '1px solid #fde68a',
                          padding: '0.25rem 0.6rem',
                          borderRadius: '9999px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem'
                        }}
                        title="Click to enable system desktop push notifications in browser"
                      >
                        <Bell size={12} /> Enable Desktop Push
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleTestNotification}
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: '#4338ca',
                        background: '#e0e7ff',
                        border: '1px solid #c7d2fe',
                        padding: '0.25rem 0.6rem',
                        borderRadius: '9999px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        transition: 'all 0.15s ease'
                      }}
                      title="Trigger an instant test desktop notification & audio chime"
                    >
                      <Sparkles size={11} /> Test Push
                    </button>
                  </div>
                </div>

                {/* Reminder Status Message Banner */}
                {reminderStatusMsg && (
                  <div style={{
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#065f46',
                    padding: '0.5rem 0.85rem',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    marginBottom: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem'
                  }}>
                    <CheckCircle2 size={15} color="#059669" /> {reminderStatusMsg}
                  </div>
                )}

                {/* Existing Reminder Scheduled Banner */}
                {reminders[selectedLead.id] && !isEditingReminder ? (
                  <div style={{
                    background: 'white',
                    border: '1px solid #e0e7ff',
                    borderRadius: '12px',
                    padding: '1rem',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                          <span style={{
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            padding: '0.2rem 0.55rem',
                            borderRadius: '9999px',
                            background: reminders[selectedLead.id].isCompleted ? '#dcfce7' : '#e0e7ff',
                            color: reminders[selectedLead.id].isCompleted ? '#166534' : '#3730a3',
                            border: `1px solid ${reminders[selectedLead.id].isCompleted ? '#bbf7d0' : '#c7d2fe'}`
                          }}>
                            {reminders[selectedLead.id].isCompleted ? '✓ Follow-up Completed' : '⏳ Follow-up Scheduled'}
                          </span>
                          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Clock size={15} color="#4f46e5" />
                            {new Date(`${reminders[selectedLead.id].reminderDate}T${reminders[selectedLead.id].reminderTime || '00:00'}:00`).toLocaleString('en-US', {
                              weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
                            })}
                          </span>
                        </div>
                        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.88rem', color: '#334155', fontWeight: 500 }}>
                          <span style={{ color: '#64748b', fontWeight: 600 }}>Agenda: </span>
                          {reminders[selectedLead.id].note || 'Follow up with customer regarding proposal & specifications.'}
                        </p>
                      </div>

                      {/* Reminder Action Buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <button
                          type="button"
                          onClick={handleToggleCompleteReminder}
                          style={{
                            padding: '0.4rem 0.75rem',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            borderRadius: '8px',
                            border: '1px solid #cbd5e1',
                            background: reminders[selectedLead.id].isCompleted ? '#f1f5f9' : '#10b981',
                            color: reminders[selectedLead.id].isCompleted ? '#475569' : 'white',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                        >
                          <CheckCircle2 size={13} />
                          {reminders[selectedLead.id].isCompleted ? 'Mark Pending' : 'Mark Done'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingReminder(true)}
                          style={{
                            padding: '0.4rem 0.75rem',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            borderRadius: '8px',
                            border: '1px solid #c7d2fe',
                            background: '#eff6ff',
                            color: '#2563eb',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          <Edit2 size={12} /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteReminder}
                          style={{
                            padding: '0.4rem 0.6rem',
                            fontSize: '0.78rem',
                            borderRadius: '8px',
                            border: '1px solid #fee2e2',
                            background: '#fff1f2',
                            color: '#e11d48',
                            cursor: 'pointer'
                          }}
                          title="Remove reminder"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Reminder Scheduler Form */
                  <form onSubmit={handleSaveReminder} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {/* Quick Presets */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Quick Presets:</span>
                      <button type="button" className="reminder-preset-chip" onClick={() => applyReminderPreset('2h')}>
                        ⚡ Today +2 Hours
                      </button>
                      <button type="button" className="reminder-preset-chip" onClick={() => applyReminderPreset('tomorrow')}>
                        📅 Tomorrow 10 AM
                      </button>
                      <button type="button" className="reminder-preset-chip" onClick={() => applyReminderPreset('2days')}>
                        🗓️ In 2 Days
                      </button>
                      <button type="button" className="reminder-preset-chip" onClick={() => applyReminderPreset('nextweek')}>
                        🗓️ Next Week
                      </button>
                    </div>

                    {/* Date & Time Picker Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                          Follow-up Date <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input 
                          type="date" 
                          required
                          value={reminderDate}
                          onChange={(e) => setReminderDate(e.target.value)}
                          className="form-input"
                          style={{ 
                            width: '100%', 
                            padding: '0.55rem 0.75rem',
                            borderRadius: '8px', 
                            border: '1.5px solid #cbd5e1',
                            fontSize: '0.88rem',
                            backgroundColor: 'white'
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                          Alert Time <span style={{ color: '#ef4444' }}>*</span>
                        </label>
                        <input 
                          type="time" 
                          required
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="form-input"
                          style={{ 
                            width: '100%', 
                            padding: '0.55rem 0.75rem',
                            borderRadius: '8px', 
                            border: '1.5px solid #cbd5e1',
                            fontSize: '0.88rem',
                            backgroundColor: 'white'
                          }}
                        />
                      </div>
                    </div>

                    {/* Agenda / Follow-up Note */}
                    <div>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
                        Follow-up Agenda / Note
                      </label>
                      <input 
                        type="text" 
                        placeholder="e.g. Call regarding quotation revision, technical query or inspection schedule..."
                        value={reminderNote}
                        onChange={(e) => setReminderNote(e.target.value)}
                        className="form-input"
                        style={{ 
                          width: '100%', 
                          padding: '0.6rem 0.85rem',
                          borderRadius: '8px', 
                          border: '1.5px solid #cbd5e1',
                          fontSize: '0.88rem',
                          backgroundColor: 'white'
                        }}
                      />
                    </div>

                    {/* Submit Row */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                      {isEditingReminder && (
                        <button 
                          type="button" 
                          className="secondary-btn" 
                          onClick={() => setIsEditingReminder(false)}
                          style={{ padding: '0.5rem 1rem', fontSize: '0.82rem' }}
                        >
                          Cancel
                        </button>
                      )}
                      <button 
                        type="submit" 
                        style={{ 
                          padding: '0.55rem 1.25rem',
                          background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: 700,
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                        }}
                      >
                        <BellRing size={15} /> Save & Schedule Push Alert
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* ==========================================================
                  CUSTOMER & COMMERCIAL CONTACT TILES
                  ========================================================== */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '0.85rem',
                marginBottom: '1.5rem'
              }}>
                {/* Corporate Email */}
                <div className="deal-info-tile">
                  <div className="deal-info-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Mail size={13} color="#2563eb" /> Corporate Email
                    </span>
                    {selectedLead.email && selectedLead.email !== '-' && (
                      <button 
                        type="button"
                        onClick={() => copyToClipboard(selectedLead.email, 'email')} 
                        className="deal-copy-btn"
                        title="Copy Email"
                      >
                        {copiedField === 'email' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                        <span style={{ marginLeft: '2px' }}>{copiedField === 'email' ? 'Copied!' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                  <p className="deal-info-value" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    {selectedLead.email ? (
                      <span style={{ color: '#0f172a', wordBreak: 'break-all' }}>
                        {selectedLead.email}
                      </span>
                    ) : '-'}
                    {selectedLead.email && selectedLead.email !== '-' && (
                      <button
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent('shridatta_open_email', { detail: { email: selectedLead.email } }));
                        }}
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          color: '#2563eb',
                          background: '#eff6ff',
                          border: '1px solid #bfdbfe',
                          padding: '0.25rem 0.6rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                          flexShrink: 0
                        }}
                        title="Directly send email from website"
                      >
                        <Send size={11} /> Direct Mail
                      </button>
                    )}
                  </p>
                </div>

                {/* Contact Phone */}
                <div className="deal-info-tile">
                  <div className="deal-info-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Phone size={13} color="#10b981" /> Contact Phone
                    </span>
                    {selectedLead.phone && selectedLead.phone !== '-' && (
                      <button 
                        type="button"
                        onClick={() => copyToClipboard(selectedLead.phone, 'phone')} 
                        className="deal-copy-btn"
                        title="Copy Phone"
                      >
                        {copiedField === 'phone' ? <CheckCircle2 size={12} color="#16a34a" /> : <Copy size={12} />}
                        <span style={{ marginLeft: '2px' }}>{copiedField === 'phone' ? 'Copied!' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                  <p className="deal-info-value">
                    {selectedLead.phone ? (
                      <a href={`tel:${selectedLead.phone}`} style={{ color: '#0f172a', textDecoration: 'none' }} title="Call Client">
                        {selectedLead.phone}
                      </a>
                    ) : '-'}
                  </p>
                </div>

                {/* Site / Delivery Location */}
                <div className="deal-info-tile">
                  <div className="deal-info-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <MapPin size={13} color="#f59e0b" /> Site / Delivery Location
                    </span>
                  </div>
                  <p className="deal-info-value">
                    {selectedLead.location || '-'}
                  </p>
                </div>

                {/* Enquiry / RFQ Date */}
                <div className="deal-info-tile">
                  <div className="deal-info-label">
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Clock size={13} color="#8b5cf6" /> Enquiry / RFQ Date
                    </span>
                  </div>
                  <p className="deal-info-value">
                    {selectedLead.date || 'Recent'}
                  </p>
                </div>
              </div>

              {/* Complete Client Registration Action (if in approved column) */}
              {!selectedLead.student && (selectedLead.column === 'approved' || columns[selectedLead.column]?.isApproved) && (
                <div style={{ marginTop: '0.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'center' }}>
                  <button 
                    className="primary-btn" 
                    onClick={() => {
                       setConvertingLead({ ...selectedLead, targetColumn: selectedLead.column });
                       setSelectedLead(null);
                    }}
                    style={{ 
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', 
                      border: 'none', 
                      color: 'white', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem', 
                      padding: '0.75rem 2rem', 
                      borderRadius: '9999px',
                      boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                      fontWeight: 700
                    }}
                  >
                    <Building2 size={18} /> Complete Client Account Registration
                  </button>
                </div>
              )}

              {/* Confirmed Client & Commercial Terms */}
              {selectedLead.student && (
                <div style={{ 
                  padding: '1.25rem', 
                  borderRadius: '16px', 
                  border: '1px solid #e2e8f0', 
                  background: '#f8fafc', 
                  marginBottom: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                }}>
                  <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.95rem', fontWeight: 700, color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building2 size={16} /> Confirmed Client & Commercial Terms
                  </h4>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Industry Sector</span>
                      <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{selectedLead.student.highest_qualification || '-'}</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Payment Terms</span>
                      <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{selectedLead.student.grades_percentage || '-'}</p>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Assigned Plant</span>
                      <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{selectedLead.student.preferred_country || '-'}</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Delivery Port / Site</span>
                      <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={selectedLead.student.preferred_college}>{selectedLead.student.preferred_college || '-'}</p>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem', textTransform: 'uppercase', display: 'block', fontWeight: 700 }}>Product / Equipment</span>
                      <p style={{ margin: '0.25rem 0 0 0', fontWeight: 600, color: 'var(--text-main)', fontSize: '0.9rem' }}>{selectedLead.student.preferred_course || '-'}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Deal & Technical Notes Section */}
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between',
                marginBottom: '1rem', 
                borderBottom: '1px solid var(--border-color)', 
                paddingBottom: '0.65rem' 
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MessageSquare size={17} color="#2563eb"/>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Deal & Technical Notes</h3>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                  {Array.isArray(selectedLead.notes) ? selectedLead.notes.length : 0} notes
                </span>
              </div>

              {/* Timeline Notes */}
              <div className="notes-container" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {Array.isArray(selectedLead.notes) && selectedLead.notes.length > 0 ? (
                  selectedLead.notes.map((note) => (
                    <div 
                      key={note.id} 
                      className="note-item" 
                      style={{
                        background: note.isReminder ? '#f5f3ff' : '#f8fafc',
                        border: note.isReminder ? '1px solid #ddd6fe' : '1px solid #e2e8f0',
                        borderRadius: '12px',
                        padding: '0.85rem 1rem'
                      }}
                    >
                      <div className="note-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          {note.isReminder ? (
                            <BellRing size={13} color="#7c3aed" />
                          ) : (
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6' }}></span>
                          )}
                          <span className="note-author" style={{ fontWeight: 700, fontSize: '0.85rem', color: note.isReminder ? '#6d28d9' : '#1e293b' }}>
                            {note.author}
                          </span>
                          <span className="note-time" style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                            {note.time}
                          </span>
                        </div>
                        {editingNoteId !== note.id && (
                          <div className="note-actions">
                            <button className="note-action-btn" onClick={() => startEditingNote(note)} title="Edit Note"><Edit2 size={13} /></button>
                            <button className="note-action-btn delete" onClick={() => handleDeleteNote(note.id)} disabled={deletingNoteId === note.id} title="Delete Note">
                              {deletingNoteId === note.id ? <Loader2 className="spin" size={13} /> : <Trash2 size={13} />}
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {editingNoteId === note.id ? (
                        <div style={{ marginTop: '0.5rem' }}>
                          <input 
                            type="text" 
                            className="form-input" 
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            style={{ width: '100%', padding: '0.55rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                          />
                          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                            <button className="primary-btn" onClick={() => handleSaveEdit(note.id)} disabled={savingNoteId === note.id} style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              {savingNoteId === note.id ? <Loader2 className="spin" size={13} /> : 'Save'}
                            </button>
                            <button className="secondary-btn" onClick={() => setEditingNoteId(null)} style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p className="note-text" style={{ margin: '0.4rem 0 0 0', fontSize: '0.88rem', color: '#334155', lineHeight: 1.45 }}>
                          {note.text}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem 0', fontSize: '0.85rem' }}>
                    No technical notes or discussion history recorded yet.
                  </div>
                )}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} style={{ display: 'flex', gap: '0.65rem', marginTop: '1rem' }}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Type an engineering note, client discussion log, or quotation update..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  style={{ flex: 1, backgroundColor: '#f8fafc', borderRadius: '10px', padding: '0.65rem 0.85rem' }}
                />
                <button 
                  type="submit" 
                  className="primary-btn" 
                  style={{ 
                    padding: '0.65rem 1.25rem', 
                    borderRadius: '10px',
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.4rem',
                    fontWeight: 600,
                    fontSize: '0.85rem'
                  }} 
                  disabled={!newNote.trim() || isSubmittingNote}
                >
                  {isSubmittingNote ? <><Loader2 className="spin" size={15} /> Posting...</> : <><MessageSquare size={15} /> Log Note</>}
                </button>
              </form>

              {/* Footer Actions */}
              <div style={{ 
                marginTop: '1.75rem', 
                paddingTop: '1.25rem', 
                borderTop: '1px solid var(--border-color)', 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <button 
                  type="button"
                  onClick={() => handleDeleteLead(selectedLead)} 
                  style={{ 
                    padding: '0.55rem 1rem', 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '0.45rem', 
                    background: '#fee2e2', 
                    color: '#b91c1c', 
                    border: 'none', 
                    borderRadius: '8px', 
                    cursor: 'pointer', 
                    fontWeight: 600, 
                    fontSize: '0.82rem', 
                    transition: 'background 0.2s' 
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#fca5a5'}
                  onMouseOut={(e) => e.currentTarget.style.background = '#fee2e2'}
                >
                  <Trash2 size={14} /> Delete Record
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setIsEditingLead(true)}
                    style={{
                      padding: '0.55rem 1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      border: '1px solid #bfdbfe',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = '#dbeafe'}
                    onMouseOut={(e) => e.currentTarget.style.background = '#eff6ff'}
                  >
                    <Edit2 size={13} /> Edit Details
                  </button>

                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="secondary-btn"
                    style={{ padding: '0.55rem 1.25rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: 600 }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )}

      {/* Convert to Client Account Modal */}
      {convertingLead && (
        <StudentFormModal 
          student={convertingLead} 
          onClose={handleCancelConvert} 
          onSuccess={handleConvertSuccess}
          onAddLater={handleAddLater}
        />
      )}

      {/* Add / Edit Section Modal */}
      {sectionModalOpen && (
        <div className="modal-overlay fadeIn" onClick={() => setSectionModalOpen(false)}>
          <div className="modal-content slideUp" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px', padding: '1.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: sectionForm.color }}></div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  {editingColumnKey ? 'Edit Pipeline Section' : 'Add New Pipeline Section'}
                </h3>
              </div>
              <button 
                type="button" 
                onClick={() => setSectionModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveSection} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>
                  Section / Stage Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Technical Feasibility, Drawing Review, Quality Check" 
                  className="form-input"
                  value={sectionForm.title}
                  onChange={(e) => setSectionForm(prev => ({ ...prev, title: e.target.value }))}
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Palette size={14} /> Stage Color
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                  {PRESET_COLORS.map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSectionForm(prev => ({ ...prev, color: c }))}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: c,
                        border: sectionForm.color === c ? '3px solid #0f172a' : '2px solid white',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                        cursor: 'pointer',
                        transform: sectionForm.color === c ? 'scale(1.15)' : 'scale(1)',
                        transition: 'all 0.15s'
                      }}
                      title={c}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <input 
                    type="color" 
                    value={sectionForm.color}
                    onChange={(e) => setSectionForm(prev => ({ ...prev, color: e.target.value }))}
                    style={{ width: '42px', height: '36px', border: '1px solid #cbd5e1', borderRadius: '6px', cursor: 'pointer', padding: '2px', background: 'white' }}
                  />
                  <input 
                    type="text"
                    value={sectionForm.color}
                    onChange={(e) => setSectionForm(prev => ({ ...prev, color: e.target.value }))}
                    placeholder="#hex code"
                    className="form-input"
                    style={{ flex: 1, fontFamily: 'monospace' }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sliders size={14} /> Column Placement / Position
                </label>
                <select 
                  className="form-select"
                  value={sectionForm.targetPosition}
                  onChange={(e) => setSectionForm(prev => ({ ...prev, targetPosition: e.target.value }))}
                  style={{ cursor: 'pointer', background: 'white' }}
                >
                  {editingColumnKey && (
                    <option value="current">Current position (no change)</option>
                  )}
                  <option value="start">Immediately after Raw Leads (2nd stage)</option>
                  {Object.entries(columns).map(([colKey, colData], idx) => {
                    if (editingColumnKey && colKey === editingColumnKey) return null;
                    return (
                      <option key={colKey} value={`after_${colKey}`}>
                        After "{colData.title || colKey}" (Stage {idx + 1} of {Object.keys(columns).length})
                      </option>
                    );
                  })}
                  <option value="end">At the end (last stage)</option>
                </select>
                <span style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.35rem', display: 'block' }}>
                  Choose where to place this status column anywhere in the pipeline sequence.
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <input 
                  type="checkbox" 
                  id="isApprovedStage"
                  checked={sectionForm.isApproved}
                  onChange={(e) => setSectionForm(prev => ({ ...prev, isApproved: e.target.checked }))}
                  style={{ marginTop: '0.2rem', cursor: 'pointer' }}
                />
                <label htmlFor="isApprovedStage" style={{ fontSize: '0.82rem', color: '#334155', cursor: 'pointer', lineHeight: '1.4' }}>
                  <strong>PO Confirmed / Client Conversion Stage</strong>
                  <span style={{ display: 'block', color: '#64748b', fontSize: '0.75rem', marginTop: '0.15rem' }}>
                    Dropping deals into this section prompts for formal Client Account registration and technical drawing specs.
                  </span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  className="secondary-btn" 
                  onClick={() => setSectionModalOpen(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="primary-btn" 
                  style={{ background: 'linear-gradient(135deg, #1e3a8a, #2563eb)', color: 'white', border: 'none', padding: '0.55rem 1.25rem', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
                >
                  {editingColumnKey ? 'Save Changes' : 'Create Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Section Confirmation Modal */}
      {deleteSectionConfirm && (
        <div className="modal-overlay fadeIn" onClick={() => setDeleteSectionConfirm(null)}>
          <div className="modal-content slideUp" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px', padding: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Trash2 size={22} color="#ef4444" />
              </div>
              <div>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' }}>Delete Pipeline Stage</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>{deleteSectionConfirm.message}</p>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setDeleteSectionConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteSection}
                style={{ background: 'linear-gradient(135deg, #dc2626, #ef4444)', color: 'white', border: 'none', padding: '0.6rem 1.25rem', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <Trash2 size={15} /> Yes, Delete Stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Lead / Deal Record Confirmation Modal */}
      {deleteLeadConfirm && (
        <div className="modal-overlay fadeIn" style={{ zIndex: 100000 }} onClick={() => !isDeletingLead && setDeleteLeadConfirm(null)}>
          <div className="modal-content slideUp" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px', padding: '2rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Trash2 size={22} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>Delete Deal Record</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                  Are you sure you want to permanently delete <strong>{deleteLeadConfirm.name}</strong> from the pipeline? This action cannot be undone.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="secondary-btn"
                disabled={isDeletingLead}
                onClick={() => setDeleteLeadConfirm(null)}
                style={{ padding: '0.55rem 1.1rem', borderRadius: '8px', fontSize: '0.85rem' }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingLead}
                onClick={confirmDeleteLead}
                style={{
                  background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
                  color: 'white',
                  border: 'none',
                  padding: '0.55rem 1.25rem',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: isDeletingLead ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)'
                }}
              >
                {isDeletingLead ? <Loader2 className="spin" size={15} /> : <Trash2 size={15} />}
                {isDeletingLead ? 'Deleting...' : 'Yes, Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
