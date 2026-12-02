import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Plus,
  FileText,
  User,
  Mail,
  Phone,
  Tag,
  Save,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  Inbox,
  Download,
  Plane,
  Ship,
  Truck,
  Globe,
  Package,
  MapPin,
  Box,
  Calendar
} from 'lucide-react';
import * as XLSX from 'xlsx';
import axios from 'axios';
import PhoneInputWithCountry, { validatePhoneNumber } from '../components/PhoneInputWithCountry';
import { API_BASE_URL } from '../config/api';

const TRADE_TYPES = [
  { id: 'Import', label: 'Import', desc: 'Other Country → My Country' },
  { id: 'Export', label: 'Export', desc: 'My Country → Other Country' },
  { id: 'Cross-Trade', label: 'Cross-Trade', desc: '3rd Country → Another Country' }
];

const TRANSPORT_MODES = [
  { id: 'Ocean', label: 'Ocean Freight', icon: Ship },
  { id: 'Air', label: 'Air Freight', icon: Plane },
  { id: 'Road', label: 'Road / Land', icon: Truck }
];

const SHIPMENT_MODES = [
  { id: 'LCL', label: 'LCL', desc: 'Less than Container Load' },
  { id: 'FCL', label: 'FCL', desc: 'Full Container Load' },
  { id: 'Courier', label: 'Courier Mode', desc: 'Express / Parcel' }
];

const CONTAINER_TYPES = ['20ft GP', '40ft GP', '40ft HC', '20ft Reefer', '40ft Reefer', 'Open Top', 'Flat Rack'];
const INCOTERMS = ['FOB', 'CIF', 'EXW', 'DDP', 'DAP', 'CFR / CNF', 'FCA', 'FAS'];
const CARGO_TYPES = ['General Cargo', 'Hazardous / DG', 'Perishable / Reefer', 'ODC / Heavy Lift', 'Fragile / High Value', 'Other'];
const WEIGHT_UNITS = ['KG', 'MT', 'LBS', 'Grams', 'Tons', 'Other'];
const VOLUME_UNITS = ['CBM', 'CFT', 'Liters', 'm³', 'Other'];
const PACKAGE_UNITS = ['Pallets', 'Cartons', 'Boxes', 'Drums', 'Bags', 'Crates', 'Rolls', 'Pieces', 'Containers', 'Other'];
const SOURCES = [
  'Direct RFQ / Email',
  'Website Enquiry',
  'Client Referral',
  'Freight Portal / Trade Fair',
  'Existing Client Order',
  'Cold Call / Outreach',
  'Other'
];

const INITIAL_FORM = {
  name: '',
  contact_person: '',
  email: '',
  phone: '',
  trade_type: 'Import',
  transport_mode: 'Ocean',
  shipment_mode: 'FCL',
  container_type: '20ft GP',
  origin_country: '',
  origin_port: '',
  destination_country: '',
  destination_port: '',
  incoterms: 'FOB',
  commodity: '',
  hs_code: '',
  weight_kg: '',
  weight_unit: 'KG',
  weight_custom_unit: '',
  volume_cbm: '',
  volume_unit: 'CBM',
  volume_custom_unit: '',
  packages: '',
  packages_unit: 'Pallets',
  packages_custom_unit: '',
  cargo_type: 'General Cargo',
  cargo_type_custom: '',
  expected_date: '',
  source: '',
  notes: ''
};

export default function RawLeads() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('manual');
  const [formData, setFormData] = useState(INITIAL_FORM);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg('Please enter a company or client name.');
      setTimeout(() => setErrorMsg(''), 4000);
      return;
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setErrorMsg('Please enter a valid corporate email address (e.g. name@company.com).');
      setTimeout(() => setErrorMsg(''), 4500);
      return;
    }

    if (formData.phone.trim()) {
      const valRes = validatePhoneNumber(formData.phone);
      if (!valRes.isValid) {
        setErrorMsg(valRes.message);
        setTimeout(() => setErrorMsg(''), 5000);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      const formatMeasurement = (val, unit, customUnit) => {
        const cleanVal = String(val || '').trim();
        if (!cleanVal) return null;
        const resolvedUnit = unit === 'Other' ? String(customUnit || '').trim() : unit;
        return resolvedUnit ? `${cleanVal} ${resolvedUnit}` : cleanVal;
      };

      const payload = {
        name: formData.name.trim(),
        contact_person: formData.contact_person.trim() || null,
        email: formData.email.trim(),
        phone: formData.phone.trim() || 'N/A',
        trade_type: formData.trade_type,
        transport_mode: formData.transport_mode,
        shipment_mode: formData.shipment_mode,
        container_type: formData.shipment_mode === 'FCL' ? formData.container_type : null,
        origin_country: formData.origin_country.trim() || null,
        origin_port: formData.origin_port.trim() || null,
        destination_country: formData.destination_country.trim() || null,
        destination_port: formData.destination_port.trim() || null,
        incoterms: formData.incoterms || null,
        commodity: formData.commodity.trim() || null,
        hs_code: formData.hs_code.trim() || null,
        weight_kg: formatMeasurement(formData.weight_kg, formData.weight_unit, formData.weight_custom_unit),
        volume_cbm: formatMeasurement(formData.volume_cbm, formData.volume_unit, formData.volume_custom_unit),
        packages: formatMeasurement(formData.packages, formData.packages_unit, formData.packages_custom_unit),
        cargo_type:
          formData.cargo_type === 'Other'
            ? formData.cargo_type_custom.trim() || 'Other'
            : formData.cargo_type || null,
        expected_date: formData.expected_date || null,
        source: formData.source || 'Website Enquiry',
        status: 'Unassigned',
        dateAdded: new Date().toISOString().split('T')[0],
        notes: formData.notes.trim()
      };

      await axios.post(`${API_BASE_URL}/raw-leads`, payload);

      setFormData(INITIAL_FORM);
      setSuccessMessage(
        `"${payload.name}" (${payload.trade_type} • ${payload.transport_mode} • ${payload.shipment_mode}) has been added to Assign Enquiries!`
      );
      setIsSuccess(true);
      setTimeout(() => setIsSuccess(false), 7000);
    } catch (err) {
      console.error('Error saving enquiry:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to save enquiry. Please ensure backend server is running.');
      setTimeout(() => setErrorMsg(''), 4000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadXlsxTemplate = () => {
    const sampleRows = [
      {
        'Company Name': 'Tata Global Logistics',
        'Contact Person': 'Rajesh Sharma',
        'Email': 'imports@tataglobal.com',
        'Phone': '+91 98220 12345',
        'Trade Type': 'Import',
        'Type of Transport': 'Ocean',
        'Shipment Mode': 'FCL',
        'Container Type': '40ft HC',
        'Origin Country': 'China',
        'Origin Port': 'Shanghai Port',
        'Destination Country': 'India',
        'Destination Port': 'Nhava Sheva (JNPT)',
        'Incoterms': 'CIF',
        'Commodity': 'Industrial Machinery Parts',
        'HS Code': '84798999',
        'Weight KG': '18500',
        'Volume CBM': '58',
        'Packages': '24 Pallets',
        'Cargo Type': 'General Cargo',
        'Source': 'Direct RFQ / Email',
        'Notes': 'Need customs clearance and port delivery'
      },
      {
        'Company Name': 'Reliance Exports Ltd',
        'Contact Person': 'Priya Patel',
        'Email': 'exports@relianceexports.com',
        'Phone': '+91 98110 54321',
        'Trade Type': 'Export',
        'Type of Transport': 'Air',
        'Shipment Mode': 'Courier',
        'Container Type': '',
        'Origin Country': 'India',
        'Origin Port': 'Mumbai Airport (BOM)',
        'Destination Country': 'UAE',
        'Destination Port': 'Dubai (DXB)',
        'Incoterms': 'DDP',
        'Commodity': 'Pharmaceutical Samples',
        'HS Code': '30049099',
        'Weight KG': '45',
        'Volume CBM': '0.35',
        'Packages': '3 Cartons',
        'Cargo Type': 'Perishable / Reefer',
        'Source': 'Website Enquiry',
        'Notes': 'Urgent temperature controlled courier'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Enquiries Template');
    XLSX.writeFile(wb, 'freight_enquiries_template.xlsx');
  };

  const processFile = (file) => {
    if (!file) return;

    setErrorMsg('');
    setIsSuccess(false);
    setIsImporting(true);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

        if (data.length < 2) {
          setErrorMsg('The uploaded file appears to be empty or missing data rows.');
          setIsImporting(false);
          return;
        }

        const headers = data[0].map((h) => (typeof h === 'string' ? h.toLowerCase().trim() : ''));
        const findCol = (...keywords) =>
          headers.findIndex((h) => keywords.some((k) => h.includes(k)));

        const nameIdx = findCol('company', 'client', 'name');
        const contactIdx = findCol('contact person', 'contact_person', 'representative');
        const emailIdx = findCol('email', 'mail');
        const phoneIdx = findCol('phone', 'mobile', 'tel');
        const tradeIdx = findCol('trade type', 'trade_type', 'direction');
        const transportIdx = findCol('transport', 'freight');
        const modeIdx = findCol('shipment mode', 'shipment_mode', 'mode', 'lcl', 'fcl');
        const containerIdx = findCol('container');
        const origCountryIdx = findCol('origin country', 'from country', 'pol country');
        const origPortIdx = findCol('origin port', 'pol', 'pickup', 'origin city');
        const destCountryIdx = findCol('destination country', 'to country', 'pod country');
        const destPortIdx = findCol('destination port', 'pod', 'delivery', 'destination city');
        const incoIdx = findCol('incoterm');
        const commIdx = findCol('commodity', 'goods', 'cargo desc', 'product');
        const hsIdx = findCol('hs code', 'hs_code', 'hsn');
        const weightIdx = findCol('weight');
        const volIdx = findCol('volume', 'cbm');
        const pkgIdx = findCol('package', 'carton', 'pallet');
        const cargoTypeIdx = findCol('cargo type', 'cargo_type', 'nature');
        const sourceIdx = findCol('source', 'channel');
        const notesIdx = findCol('note', 'remark', 'detail', 'spec');

        const cellStr = (row, idx) => (idx !== -1 && row[idx] != null ? String(row[idx]).trim() : '');

        const parsedLeads = [];
        const today = new Date().toISOString().split('T')[0];

        for (let i = 1; i < data.length; i++) {
          const row = data[i];
          if (!row || row.length === 0) continue;

          const leadName = cellStr(row, nameIdx);
          if (!leadName) continue;

          parsedLeads.push({
            name: leadName,
            contact_person: cellStr(row, contactIdx),
            email: cellStr(row, emailIdx),
            phone: cellStr(row, phoneIdx) || 'N/A',
            trade_type: cellStr(row, tradeIdx) || 'Import',
            transport_mode: cellStr(row, transportIdx) || 'Ocean',
            shipment_mode: cellStr(row, modeIdx) || 'LCL',
            container_type: cellStr(row, containerIdx),
            origin_country: cellStr(row, origCountryIdx),
            origin_port: cellStr(row, origPortIdx),
            destination_country: cellStr(row, destCountryIdx),
            destination_port: cellStr(row, destPortIdx),
            incoterms: cellStr(row, incoIdx),
            commodity: cellStr(row, commIdx),
            hs_code: cellStr(row, hsIdx),
            weight_kg: cellStr(row, weightIdx),
            volume_cbm: cellStr(row, volIdx),
            packages: cellStr(row, pkgIdx),
            cargo_type: cellStr(row, cargoTypeIdx),
            source: cellStr(row, sourceIdx) || 'Bulk Import',
            dateAdded: today,
            notes: cellStr(row, notesIdx)
          });
        }

        if (parsedLeads.length === 0) {
          setErrorMsg('No valid rows found in file. Please ensure company or client names are present.');
          setIsImporting(false);
          return;
        }

        try {
          await axios.post(`${API_BASE_URL}/raw-leads/bulk-import`, { leads: parsedLeads });
          setSuccessMessage(
            `Successfully imported ${parsedLeads.length} freight enquiries! Assign them to sales persons on the Assign Enquiries page.`
          );
          setIsSuccess(true);
          setTimeout(() => setIsSuccess(false), 8000);

          if (fileInputRef.current) fileInputRef.current.value = '';
        } catch (err) {
          console.error('Error saving imported enquiries:', err);
          setErrorMsg(err.response?.data?.message || 'Failed to save imported enquiries to the database.');
          setTimeout(() => setErrorMsg(''), 4000);
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Error parsing Excel file. Please ensure it is a valid .xlsx, .xls, or .csv file.');
      } finally {
        setIsImporting(false);
      }
    };
    reader.readAsBinaryString(file);
  };

  const sectionCardStyle = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '16px',
    padding: '1.25rem 1.35rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.95rem',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
  };

  const sectionHeadingStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    fontSize: '0.92rem',
    fontWeight: 800,
    color: '#0f172a',
    paddingBottom: '0.6rem',
    borderBottom: '1px solid #f1f5f9'
  };

  const labelStyle = {
    fontWeight: 600,
    fontSize: '0.8rem',
    color: '#334155',
    marginBottom: '0.32rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.35rem'
  };

  const routePreview =
    formData.origin_port || formData.origin_country || formData.destination_port || formData.destination_country
      ? `${[formData.origin_port, formData.origin_country].filter(Boolean).join(', ') || 'Origin'} → ${[formData.destination_port, formData.destination_country].filter(Boolean).join(', ') || 'Destination'}`
      : 'Route not specified yet';

  return (
    <div style={{ width: '100%', paddingBottom: '2.5rem' }}>
      {/* Full-Width Top Header & Tab Switcher */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 55%, #4f46e5 100%)',
          borderRadius: '18px',
          padding: '1.35rem 1.75rem',
          color: 'white',
          marginBottom: '1.25rem',
          boxShadow: '0 10px 25px -5px rgba(37, 99, 235, 0.28)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'rgba(255, 255, 255, 0.18)',
              padding: '0.22rem 0.7rem',
              borderRadius: '9999px',
              fontSize: '0.72rem',
              fontWeight: 700,
              marginBottom: '0.45rem',
              backdropFilter: 'blur(8px)'
            }}
          >
            <Sparkles size={12} /> IMPORT / EXPORT / CROSS-TRADE FREIGHT INTAKE
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.25rem 0', letterSpacing: '-0.02em' }}>
            Add Enquiries &amp; Freight Lead Intake
          </h1>
          <p style={{ margin: 0, fontSize: '0.85rem', color: '#e0e7ff' }}>
            All enquiries go to <strong>Assign Enquiries</strong> for Admin allocation before entering the <strong>Sales Pipeline</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              background: 'rgba(255, 255, 255, 0.16)',
              padding: '4px',
              borderRadius: '11px',
              gap: '4px'
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              style={{
                padding: '0.52rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'manual' ? 'white' : 'transparent',
                color: activeTab === 'manual' ? '#1e3a8a' : 'white',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <Plus size={15} /> Single Enquiry
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              style={{
                padding: '0.52rem 1rem',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'import' ? 'white' : 'transparent',
                color: activeTab === 'import' ? '#1e3a8a' : 'white',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <Upload size={15} /> Bulk Import (Excel / CSV)
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/enquiries')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              padding: '0.6rem 1.15rem',
              fontWeight: 700,
              fontSize: '0.86rem',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
              flexShrink: 0
            }}
          >
            <Inbox size={16} /> View &amp; Assign Enquiries <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Success Alert */}
      {isSuccess && (
        <div
          className="fadeIn"
          style={{
            padding: '0.95rem 1.25rem',
            backgroundColor: '#ecfdf5',
            border: '1.5px solid #a7f3d0',
            color: '#065f46',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            fontSize: '0.9rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <CheckCircle size={20} color="#10b981" />
            <span style={{ fontWeight: 600 }}>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/enquiries')}
            style={{
              background: '#059669',
              color: 'white',
              border: 'none',
              padding: '0.42rem 0.9rem',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              flexShrink: 0
            }}
          >
            Assign Enquiries <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Error Alert */}
      {errorMsg && (
        <div
          className="fadeIn"
          style={{
            padding: '0.95rem 1.25rem',
            backgroundColor: '#fef2f2',
            border: '1.5px solid #fecaca',
            color: '#991b1b',
            borderRadius: '12px',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.9rem',
            fontWeight: 600
          }}
        >
          <AlertCircle size={20} color="#ef4444" /> {errorMsg}
        </div>
      )}

      {activeTab === 'manual' ? (
        <form onSubmit={handleManualSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Full-Screen Responsive 2-Column Workspace */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
              gap: '1.25rem',
              alignItems: 'start'
            }}
          >
            {/* LEFT COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* 1. Client & Contact Information */}
              <div style={sectionCardStyle}>
                <div style={sectionHeadingStyle}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <User size={16} color="#2563eb" /> 1. Client &amp; Contact Information
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b' }}>Required: Company Name</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
                  <div>
                    <label style={labelStyle}>
                      Company / Client Name <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      className="form-input"
                      placeholder="e.g. Acme Global Traders"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Contact Person Name</label>
                    <input
                      type="text"
                      name="contact_person"
                      className="form-input"
                      placeholder="e.g. Mr. Rajesh Sharma"
                      value={formData.contact_person}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>
                      <Mail size={13} color="#2563eb" /> Corporate Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      className="form-input"
                      placeholder="logistics@company.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>
                      <Phone size={13} color="#2563eb" /> Phone / WhatsApp
                    </label>
                    <PhoneInputWithCountry
                      name="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="98200 00000"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Route: Origin -> Destination */}
              <div style={sectionCardStyle}>
                <div style={sectionHeadingStyle}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <MapPin size={16} color="#2563eb" /> 2. Route (Origin &rarr; Destination)
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: '999px' }}>
                    {routePreview}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
                  <div>
                    <label style={labelStyle}>Origin Country</label>
                    <input
                      type="text"
                      name="origin_country"
                      className="form-input"
                      placeholder="e.g. China / Germany / India"
                      value={formData.origin_country}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Origin Port / City (POL / Pickup)</label>
                    <input
                      type="text"
                      name="origin_port"
                      className="form-input"
                      placeholder="e.g. Shanghai Port / PVG Airport"
                      value={formData.origin_port}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Destination Country</label>
                    <input
                      type="text"
                      name="destination_country"
                      className="form-input"
                      placeholder="e.g. India / UAE / USA"
                      value={formData.destination_country}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Destination Port / City (POD / Delivery)</label>
                    <input
                      type="text"
                      name="destination_port"
                      className="form-input"
                      placeholder="e.g. Nhava Sheva (JNPT) / Mumbai"
                      value={formData.destination_port}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                </div>
              </div>

              {/* 3. Source, Target Date & Notes */}
              <div style={sectionCardStyle}>
                <div style={sectionHeadingStyle}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <FileText size={16} color="#2563eb" /> 3. Source, Schedule &amp; Notes
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
                  <div>
                    <label style={labelStyle}>
                      <Tag size={13} color="#2563eb" /> Enquiry Source
                    </label>
                    <select
                      name="source"
                      value={formData.source}
                      onChange={handleInputChange}
                      className="form-select"
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: 'white' }}
                    >
                      <option value="">Select source...</option>
                      {SOURCES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>
                      <Calendar size={13} color="#2563eb" /> Target Shipment Date
                    </label>
                    <input
                      type="date"
                      name="expected_date"
                      value={formData.expected_date}
                      onChange={handleInputChange}
                      className="form-input"
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={labelStyle}>Customs / Special Handling / Additional Notes</label>
                  <textarea
                    name="notes"
                    className="form-input"
                    rows={3}
                    placeholder="e.g. Door-to-door delivery required, customs clearance at destination, dimensions 120x80x100cm..."
                    value={formData.notes}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '0.62rem 0.85rem', borderRadius: '9px', resize: 'vertical' }}
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* 4. Trade Type, Transport & Mode (LCL, FCL, Courier) */}
              <div style={sectionCardStyle}>
                <div style={sectionHeadingStyle}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Globe size={16} color="#2563eb" /> 4. Trade Type, Transport &amp; Mode
                  </span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: '999px' }}>
                    {formData.trade_type} • {formData.transport_mode} • {formData.shipment_mode}
                  </span>
                </div>

                {/* Trade Type */}
                <div>
                  <label style={labelStyle}>Trade Direction / Shipment Type *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                    {TRADE_TYPES.map((t) => {
                      const active = formData.trade_type === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, trade_type: t.id }))}
                          style={{
                            padding: '0.6rem 0.75rem',
                            borderRadius: '10px',
                            border: active ? '2px solid #2563eb' : '1px solid #cbd5e1',
                            background: active ? '#eff6ff' : '#f8fafc',
                            color: active ? '#1e3a8a' : '#334155',
                            textAlign: 'left',
                            cursor: 'pointer',
                            transition: 'all 0.15s'
                          }}
                        >
                          <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{t.label}</div>
                          <div style={{ fontSize: '0.7rem', color: active ? '#2563eb' : '#64748b', marginTop: '0.15rem' }}>
                            {t.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Type of Transport */}
                <div>
                  <label style={labelStyle}>Type of Transport *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                    {TRANSPORT_MODES.map((tm) => {
                      const Icon = tm.icon;
                      const active = formData.transport_mode === tm.id;
                      return (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, transport_mode: tm.id }))}
                          style={{
                            padding: '0.65rem 0.5rem',
                            borderRadius: '10px',
                            border: active ? '2px solid #2563eb' : '1px solid #cbd5e1',
                            background: active ? '#eff6ff' : '#f8fafc',
                            color: active ? '#1d4ed8' : '#475569',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '0.45rem',
                            cursor: 'pointer',
                            fontWeight: 700,
                            fontSize: '0.84rem'
                          }}
                        >
                          <Icon size={17} />
                          <span>{tm.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Mode (LCL / FCL / Courier) */}
                <div>
                  <label style={labelStyle}>Shipment Mode (LCL / FCL / Courier) *</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
                    {SHIPMENT_MODES.map((sm) => {
                      const active = formData.shipment_mode === sm.id;
                      return (
                        <button
                          key={sm.id}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, shipment_mode: sm.id }))}
                          style={{
                            padding: '0.6rem 0.5rem',
                            borderRadius: '10px',
                            border: active ? '2px solid #059669' : '1px solid #cbd5e1',
                            background: active ? '#ecfdf5' : '#f8fafc',
                            color: active ? '#065f46' : '#475569',
                            textAlign: 'center',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{sm.id}</div>
                          <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>{sm.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Container Type (if FCL) + Incoterms */}
                <div style={{ display: 'grid', gridTemplateColumns: formData.shipment_mode === 'FCL' ? '1fr 1fr' : '1fr', gap: '0.9rem' }}>
                  {formData.shipment_mode === 'FCL' && (
                    <div>
                      <label style={labelStyle}>Container Type &amp; Size</label>
                      <select
                        name="container_type"
                        value={formData.container_type}
                        onChange={handleInputChange}
                        className="form-select"
                        style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: 'white' }}
                      >
                        {CONTAINER_TYPES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label style={labelStyle}>Incoterms</label>
                    <select
                      name="incoterms"
                      value={formData.incoterms}
                      onChange={handleInputChange}
                      className="form-select"
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: 'white' }}
                    >
                      <option value="">Select Incoterms...</option>
                      {INCOTERMS.map((inc) => (
                        <option key={inc} value={inc}>{inc}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* 5. Cargo & Packaging Specifications */}
              <div style={sectionCardStyle}>
                <div style={sectionHeadingStyle}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Box size={16} color="#2563eb" /> 5. Cargo &amp; Packaging Specifications
                  </span>
                </div>

                <div>
                  <label style={labelStyle}>
                    <Package size={13} color="#2563eb" /> Commodity / Cargo Description
                  </label>
                  <input
                    type="text"
                    name="commodity"
                    className="form-input"
                    placeholder="e.g. Auto Spare Parts, Machinery, Chemicals, Garments..."
                    value={formData.commodity}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
                  <div>
                    <label style={labelStyle}>HS Code</label>
                    <input
                      type="text"
                      name="hs_code"
                      className="form-input"
                      placeholder="e.g. 84798999"
                      value={formData.hs_code}
                      onChange={handleInputChange}
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Cargo Nature</label>
                    <select
                      name="cargo_type"
                      value={formData.cargo_type}
                      onChange={handleInputChange}
                      className="form-select"
                      style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: 'white' }}
                    >
                      {CARGO_TYPES.map((ct) => (
                        <option key={ct} value={ct}>{ct}</option>
                      ))}
                    </select>
                    {formData.cargo_type === 'Other' && (
                      <input
                        type="text"
                        name="cargo_type_custom"
                        className="form-input"
                        maxLength={60}
                        placeholder="Specify cargo nature (e.g. Liquid Bulk, Project Cargo...)"
                        value={formData.cargo_type_custom}
                        onChange={handleInputChange}
                        style={{ width: '100%', padding: '0.52rem 0.75rem', borderRadius: '8px', marginTop: '0.4rem', fontSize: '0.84rem' }}
                      />
                    )}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem' }}>
                  {/* Gross Weight + Unit */}
                  <div>
                    <label style={labelStyle}>Gross Weight</label>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <input
                        type="text"
                        name="weight_kg"
                        className="form-input"
                        placeholder="e.g. 2500"
                        value={formData.weight_kg}
                        onChange={handleInputChange}
                        style={{ flex: 1, minWidth: 0, padding: '0.6rem 0.7rem', borderRadius: '9px' }}
                      />
                      <select
                        name="weight_unit"
                        value={formData.weight_unit}
                        onChange={handleInputChange}
                        className="form-select"
                        style={{ width: '92px', padding: '0.6rem 0.45rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, fontSize: '0.8rem' }}
                      >
                        {WEIGHT_UNITS.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    {formData.weight_unit === 'Other' && (
                      <input
                        type="text"
                        name="weight_custom_unit"
                        className="form-input"
                        placeholder="Enter custom weight unit..."
                        value={formData.weight_custom_unit}
                        onChange={handleInputChange}
                        style={{ width: '100%', marginTop: '0.4rem', padding: '0.48rem 0.7rem', borderRadius: '8px', fontSize: '0.82rem' }}
                      />
                    )}
                  </div>

                  {/* Volume + Unit */}
                  <div>
                    <label style={labelStyle}>Volume</label>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <input
                        type="text"
                        name="volume_cbm"
                        className="form-input"
                        placeholder="e.g. 12.5"
                        value={formData.volume_cbm}
                        onChange={handleInputChange}
                        style={{ flex: 1, minWidth: 0, padding: '0.6rem 0.7rem', borderRadius: '9px' }}
                      />
                      <select
                        name="volume_unit"
                        value={formData.volume_unit}
                        onChange={handleInputChange}
                        className="form-select"
                        style={{ width: '92px', padding: '0.6rem 0.45rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, fontSize: '0.8rem' }}
                      >
                        {VOLUME_UNITS.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    {formData.volume_unit === 'Other' && (
                      <input
                        type="text"
                        name="volume_custom_unit"
                        className="form-input"
                        placeholder="Enter custom volume unit..."
                        value={formData.volume_custom_unit}
                        onChange={handleInputChange}
                        style={{ width: '100%', marginTop: '0.4rem', padding: '0.48rem 0.7rem', borderRadius: '8px', fontSize: '0.82rem' }}
                      />
                    )}
                  </div>

                  {/* Packages + Unit */}
                  <div>
                    <label style={labelStyle}>Packages / Qty</label>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <input
                        type="text"
                        name="packages"
                        className="form-input"
                        placeholder="e.g. 10"
                        value={formData.packages}
                        onChange={handleInputChange}
                        style={{ flex: 1, minWidth: 0, padding: '0.6rem 0.7rem', borderRadius: '9px' }}
                      />
                      <select
                        name="packages_unit"
                        value={formData.packages_unit}
                        onChange={handleInputChange}
                        className="form-select"
                        style={{ width: '105px', padding: '0.6rem 0.45rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700, fontSize: '0.8rem' }}
                      >
                        {PACKAGE_UNITS.map((u) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                    {formData.packages_unit === 'Other' && (
                      <input
                        type="text"
                        name="packages_custom_unit"
                        className="form-input"
                        placeholder="Enter custom package unit..."
                        value={formData.packages_custom_unit}
                        onChange={handleInputChange}
                        style={{ width: '100%', marginTop: '0.4rem', padding: '0.48rem 0.7rem', borderRadius: '8px', fontSize: '0.82rem' }}
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Bottom Action Bar */}
          <div
            style={{
              background: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '14px',
              padding: '0.95rem 1.35rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.84rem', color: '#475569' }}>
              <span style={{ fontWeight: 700, color: '#0f172a' }}>Ready to Save:</span>
              <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '0.25rem 0.65rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>
                {formData.trade_type} • {formData.transport_mode} • {formData.shipment_mode}{formData.shipment_mode === 'FCL' && formData.container_type ? ` (${formData.container_type})` : ''}
              </span>
              {formData.incoterms && (
                <span style={{ background: '#f1f5f9', color: '#334155', padding: '0.25rem 0.65rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.78rem' }}>
                  {formData.incoterms}
                </span>
              )}
              <span style={{ color: '#64748b', fontSize: '0.8rem' }}>{routePreview}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setFormData(INITIAL_FORM)}
                style={{
                  padding: '0.72rem 1.2rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer'
                }}
              >
                Reset Form
              </button>

              <button
                type="submit"
                className="primary-btn"
                disabled={isSubmitting}
                style={{
                  padding: '0.75rem 1.75rem',
                  fontSize: '0.95rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #1d4ed8 100%)',
                  boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}
              >
                <Save size={18} color="#ffffff" />
                <span>{isSubmitting ? 'Saving Enquiry...' : 'Save Freight Enquiry for Assignment'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* Tab 2: Full-Width Bulk Excel / CSV Import */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
            gap: '1.25rem',
            alignItems: 'stretch'
          }}
        >
          <div style={{ ...sectionCardStyle, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={sectionHeadingStyle}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <FileSpreadsheet size={18} color="#2563eb" /> Freight Import Template &amp; Guidelines
                </span>
              </div>

              <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.6 }}>
                Download the pre-formatted spreadsheet template containing all Import/Export logistics columns:
                <strong> Company Name, Contact Person, Email, Phone, Trade Type, Type of Transport, Shipment Mode (LCL/FCL/Courier), Container Type, Origin &amp; Destination Ports, Incoterms, Commodity, HS Code, Weight, Volume,</strong> and <strong>Notes</strong>.
              </p>

              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '1rem', fontSize: '0.82rem', color: '#1e3a8a', lineHeight: 1.55 }}>
                All imported rows are queued on the <strong>Assign Enquiries</strong> page so Admin can review and assign them to Sales Persons before moving them into the Sales Pipeline.
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
              <button
                type="button"
                onClick={handleDownloadXlsxTemplate}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.68rem 1.25rem',
                  fontSize: '0.88rem',
                  fontWeight: 700,
                  color: 'white',
                  backgroundColor: '#2563eb',
                  border: 'none',
                  borderRadius: '9px',
                  cursor: 'pointer'
                }}
              >
                <Download size={16} /> Download Excel (.xlsx)
              </button>

              <a
                href="/shri_datta_raw_leads_template.csv"
                download="freight_enquiries_template.csv"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.68rem 1.15rem',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  color: '#1e40af',
                  backgroundColor: 'white',
                  border: '1px solid #bfdbfe',
                  borderRadius: '9px',
                  textDecoration: 'none'
                }}
              >
                <Download size={15} /> Download CSV
              </a>
            </div>
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={(e) => { e.preventDefault(); setIsDragOver(false); }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files?.length > 0) processFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            style={{
              ...sectionCardStyle,
              border: isDragOver ? '2.5px dashed #2563eb' : '2.5px dashed #cbd5e1',
              padding: '3.5rem 2rem',
              textAlign: 'center',
              backgroundColor: isDragOver ? '#eff6ff' : '#ffffff',
              cursor: isImporting ? 'wait' : 'pointer',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isImporting ? (
              <>
                <div className="spinner" style={{ width: '44px', height: '44px', border: '3px solid #bfdbfe', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1e3a8a' }}>Importing freight enquiries...</div>
                <div style={{ fontSize: '0.84rem', color: '#64748b' }}>Please wait while enquiries are saved to Assign Enquiries.</div>
              </>
            ) : (
              <>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4338ca' }}>
                  <Upload size={28} />
                </div>
                <div>
                  <span style={{ fontWeight: 700, color: '#2563eb', fontSize: '1.05rem' }}>Click to browse</span>
                  <span style={{ color: '#64748b', fontSize: '1.05rem' }}> or drag and drop your spreadsheet here</span>
                </div>
                <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                  Supported formats: Microsoft Excel (.xlsx, .xls) and CSV (.csv)
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => processFile(e.target.files[0])}
                  accept=".xlsx, .xls, .csv"
                  style={{ display: 'none' }}
                  disabled={isImporting}
                />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
