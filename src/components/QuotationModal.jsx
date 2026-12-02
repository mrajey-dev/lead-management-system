import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import {
  X,
  Plus,
  Trash2,
  FileText,
  Download,
  Save,
  Loader2,
  Package,
  Calculator,
  Eye,
  Edit3,
  Building2,
  CreditCard,
  QrCode,
  Percent,
  ExternalLink
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';

const UNITS = ['Nos', 'Set', 'Unit', 'Kg', 'MT', 'CBM', 'CFT', 'Pallets', 'Cartons', 'Container', 'Shipment', 'Meter', 'Lot', 'Hours', 'Other'];

const getStoredCompanyDetails = () => {
  try {
    return JSON.parse(localStorage.getItem('shridatta_company_details') || '{}');
  } catch {
    return {};
  }
};

const numberToWords = (num, currency = 'INR') => {
  const n = Math.round(Number(num) || 0);
  if (n === 0) return `${currency} Zero Only`;

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x) => {
    if (x < 20) return ones[x];
    return tens[Math.floor(x / 10)] + (x % 10 ? ' ' + ones[x % 10] : '');
  };

  const threeDigits = (x) => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return (h ? ones[h] + ' Hundred' + (rem ? ' ' : '') : '') + (rem ? twoDigits(rem) : '');
  };

  let str = '';
  if (currency === 'INR') {
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;
    if (crore) str += twoDigits(crore) + ' Crore ';
    if (lakh) str += twoDigits(lakh) + ' Lakh ';
    if (thousand) str += twoDigits(thousand) + ' Thousand ';
    if (rest) str += threeDigits(rest);
    return `INR ${str.trim()} Only`;
  }

  const million = Math.floor(n / 1000000);
  const thousand = Math.floor((n % 1000000) / 1000);
  const rest = n % 1000;
  if (million) str += threeDigits(million) + ' Million ';
  if (thousand) str += threeDigits(thousand) + ' Thousand ';
  if (rest) str += threeDigits(rest);
  return `${currency} ${str.trim()} Only`;
};

const loadImageAsWhiteBackedDataUrl = (url) =>
  new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width: w,
          height: h
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });

const buildQrDataUrl = async (paymentDetails, companyName, grandTotal) => {
  if (!paymentDetails?.include_qr) return null;
  if (paymentDetails.qr_image) {
    const loaded = await loadImageAsWhiteBackedDataUrl(paymentDetails.qr_image);
    return loaded?.dataUrl || paymentDetails.qr_image;
  }
  const upiId = (paymentDetails.upi_id || '').trim();
  if (!upiId) return null;
  const pn = encodeURIComponent(companyName || paymentDetails.bank_account_name || 'Merchant');
  const am = Number(grandTotal) > 0 ? `&am=${Number(grandTotal).toFixed(2)}` : '';
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${pn}${am}&cu=INR`;
  try {
    return await QRCode.toDataURL(upiUri, { width: 220, margin: 1 });
  } catch {
    return null;
  }
};

export const downloadQuotationPDF = async (quotation) => {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const storedDetails = getStoredCompanyDetails();
  const compDetails = quotation.company_details || {};
  const payDetails = quotation.payment_details || {};

  const companyName = compDetails.company_name ?? localStorage.getItem('shridatta_company_name') ?? '';
  const companySubtitle = compDetails.company_subtitle ?? localStorage.getItem('shridatta_company_subtitle') ?? '';
  const companyAddress = compDetails.company_address ?? storedDetails.company_address ?? '';
  const companyPhone = compDetails.company_phone ?? storedDetails.company_phone ?? '';
  const companyEmail = compDetails.company_email ?? storedDetails.company_email ?? '';
  const companyGstin = compDetails.company_gstin ?? storedDetails.company_gstin ?? '';
  const companyWebsite = compDetails.company_website ?? storedDetails.company_website ?? '';

  const bankName = payDetails.bank_name ?? storedDetails.bank_name ?? '';
  const bankAccName = payDetails.bank_account_name ?? storedDetails.bank_account_name ?? '';
  const bankAccNum = payDetails.bank_account_number ?? storedDetails.bank_account_number ?? '';
  const bankIfsc = payDetails.bank_ifsc ?? storedDetails.bank_ifsc ?? '';
  const upiId = payDetails.upi_id ?? storedDetails.upi_id ?? '';
  const includeQr = payDetails.include_qr ?? Boolean(payDetails.qr_image || storedDetails.payment_qr_image || upiId);

  const gstType = quotation.gst_type || 'intrastate';
  const taxPct = gstType === 'export' ? 0 : Number(quotation.tax_percent ?? 18);
  const taxAmount = Number(quotation.tax_amount ?? 0);
  const discPct = Number(quotation.discount_percent ?? 0);
  const discAmt = Number(quotation.discount_amount ?? 0);

  const logoSrc = localStorage.getItem('shridatta_logo') || '/logo-transparent.png';
  const logoResult = await loadImageAsWhiteBackedDataUrl(logoSrc);
  const qrDataUrl = await buildQrDataUrl(
    {
      include_qr: includeQr,
      qr_image: payDetails.qr_image || storedDetails.payment_qr_image || null,
      upi_id: upiId,
      bank_account_name: bankAccName
    },
    companyName || bankAccName,
    quotation.grand_total
  );

  const currencyLabel = quotation.currency === 'USD' ? 'USD ' : 'INR ';
  const fmtMoney = (val) =>
    currencyLabel +
    Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  // Top Accent Stripe
  pdf.setFillColor(30, 58, 138);
  pdf.rect(0, 0, pageWidth, 4.5, 'F');
  pdf.setFillColor(16, 185, 129);
  pdf.rect(pageWidth * 0.65, 0, pageWidth * 0.35, 4.5, 'F');

  // Header: Logo + Company Details (Left) & QUOTATION Meta (Right)
  let leftY = 12;
  if (logoResult?.dataUrl) {
    try {
      const ratio = logoResult.width / logoResult.height;
      const maxH = 15;
      const maxW = 46;
      let drawW = maxH * ratio;
      let drawH = maxH;
      if (drawW > maxW) {
        drawW = maxW;
        drawH = maxW / ratio;
      }
      pdf.addImage(logoResult.dataUrl, 'PNG', margin, leftY, drawW, drawH, undefined, 'FAST');
      leftY += drawH + 3;
    } catch {
      // skip if image fails
    }
  }

  const fullBrand = [companyName, companySubtitle].filter(Boolean).join(' ').trim();
  if (fullBrand) {
    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text(fullBrand, margin, leftY + 2);
    leftY += 6;
  }

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.2);
  pdf.setTextColor(71, 85, 105);
  if (companyAddress) {
    const addrLines = pdf.splitTextToSize(companyAddress, 98);
    pdf.text(addrLines, margin, leftY + 1);
    leftY += addrLines.length * 3.8 + 1;
  }
  const contactLine = [
    companyPhone ? `Ph: ${companyPhone}` : '',
    companyEmail ? `Email: ${companyEmail}` : ''
  ].filter(Boolean).join('  |  ');
  if (contactLine) {
    pdf.text(contactLine, margin, leftY + 1);
    leftY += 4.2;
  }
  const taxWebLine = [
    companyGstin ? `GSTIN: ${companyGstin}` : '',
    companyWebsite ? `Web: ${companyWebsite}` : ''
  ].filter(Boolean).join('  |  ');
  if (taxWebLine) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(taxWebLine, margin, leftY + 1);
    leftY += 4.2;
  }

  // Right Side QUOTATION Box
  const rightBoxW = 68;
  const rightBoxX = pageWidth - margin - rightBoxW;
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(rightBoxX, 11, rightBoxW, 33, 2.5, 2.5, 'FD');

  pdf.setFillColor(30, 58, 138);
  pdf.roundedRect(rightBoxX, 11, rightBoxW, 9, 2.5, 2.5, 'F');
  pdf.rect(rightBoxX, 16, rightBoxW, 4, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text('QUOTATION', rightBoxX + rightBoxW / 2, 17.2, { align: 'center' });

  pdf.setFontSize(8.3);
  pdf.setTextColor(51, 65, 85);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Quote No:', rightBoxX + 4, 25.5);
  pdf.text('Date:', rightBoxX + 4, 30.5);
  pdf.text('Valid Until:', rightBoxX + 4, 35.5);
  pdf.text('Supply Type:', rightBoxX + 4, 40.5);

  const supplyLabel =
    gstType === 'interstate' ? 'Interstate (IGST)' : gstType === 'export' ? 'Export (0%)' : 'Intrastate';

  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(15, 23, 42);
  pdf.text(String(quotation.quote_number || 'DRAFT'), rightBoxX + rightBoxW - 4, 25.5, { align: 'right' });
  pdf.text(String(quotation.quote_date || '-'), rightBoxX + rightBoxW - 4, 30.5, { align: 'right' });
  pdf.text(String(quotation.valid_until || '-'), rightBoxX + rightBoxW - 4, 35.5, { align: 'right' });
  pdf.text(supplyLabel, rightBoxX + rightBoxW - 4, 40.5, { align: 'right' });

  let y = Math.max(leftY + 4, 49);
  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 5;

  // Client Box
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);
  pdf.roundedRect(margin, y, contentWidth, 27, 2, 2, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.6);
  pdf.setTextColor(100, 116, 139);
  pdf.text('QUOTATION FOR / BILL TO', margin + 4, y + 5.5);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10.5);
  pdf.setTextColor(15, 23, 42);
  pdf.text(String(quotation.client_name || 'Valued Client'), margin + 4, y + 11.2);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.3);
  pdf.setTextColor(51, 65, 85);
  const clientContact = [
    quotation.client_email ? `Email: ${quotation.client_email}` : '',
    quotation.client_phone ? `Ph: ${quotation.client_phone}` : ''
  ].filter(Boolean).join('   |   ');
  if (clientContact) pdf.text(clientContact, margin + 4, y + 16.5);
  if (quotation.client_address) {
    const addr = pdf.splitTextToSize(`Address: ${quotation.client_address}`, contentWidth - 10);
    pdf.text(addr.slice(0, 2), margin + 4, y + 21.5);
  }

  y += 32;

  if (quotation.subject) {
    pdf.setFillColor(239, 246, 255);
    pdf.setDrawColor(191, 219, 254);
    pdf.roundedRect(margin, y, contentWidth, 8.5, 1.5, 1.5, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.8);
    pdf.setTextColor(30, 58, 138);
    pdf.text(`Subject: ${quotation.subject}`, margin + 4, y + 5.7);
    y += 12;
  }

  // Table Header
  const colWidths = [9, 68, 20, 14, 15, 24, 12, 20];
  const headers = ['#', 'Item Description & Specification', 'HSN', 'Qty', 'Unit', 'Rate', 'Disc%', 'Amount'];

  const drawTableHeader = (startY) => {
    pdf.setFillColor(30, 58, 138);
    pdf.rect(margin, startY, contentWidth, 8.5, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.8);

    let cx = margin;
    headers.forEach((h, idx) => {
      const alignRight = idx >= 3 && idx !== 4;
      if (alignRight) {
        pdf.text(h, cx + colWidths[idx] - 2, startY + 5.5, { align: 'right' });
      } else {
        pdf.text(h, cx + 2, startY + 5.5);
      }
      cx += colWidths[idx];
    });
    return startY + 8.5;
  };

  y = drawTableHeader(y);

  const items = Array.isArray(quotation.items) ? quotation.items : [];
  items.forEach((item, index) => {
    const descLines = pdf.splitTextToSize(String(item.description || ''), colWidths[1] - 4);
    const rowHeight = Math.max(8.5, descLines.length * 4.2 + 3.5);

    if (y + rowHeight > pageHeight - 60) {
      pdf.addPage();
      y = drawTableHeader(16);
    }

    if (index % 2 === 1) {
      pdf.setFillColor(248, 250, 252);
      pdf.rect(margin, y, contentWidth, rowHeight, 'F');
    }

    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, y + rowHeight, margin + contentWidth, y + rowHeight);

    pdf.setTextColor(15, 23, 42);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.2);

    let cx = margin;
    pdf.text(String(index + 1), cx + 2, y + 5.3);
    cx += colWidths[0];

    pdf.text(descLines, cx + 2, y + 5.3);
    cx += colWidths[1];

    pdf.text(String(item.hsn || '-'), cx + 2, y + 5.3);
    cx += colWidths[2];

    pdf.text(String(item.qty ?? 1), cx + colWidths[3] - 2, y + 5.3, { align: 'right' });
    cx += colWidths[3];

    pdf.text(String(item.unit || 'Nos'), cx + 2, y + 5.3);
    cx += colWidths[4];

    pdf.text(Number(item.rate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }), cx + colWidths[5] - 2, y + 5.3, { align: 'right' });
    cx += colWidths[5];

    pdf.text(`${Number(item.discount || 0)}%`, cx + colWidths[6] - 2, y + 5.3, { align: 'right' });
    cx += colWidths[6];

    pdf.setFont('helvetica', 'bold');
    pdf.text(Number(item.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }), cx + colWidths[7] - 2, y + 5.3, { align: 'right' });

    y += rowHeight;
  });

  y += 6;
  if (y > pageHeight - 90) {
    pdf.addPage();
    y = 18;
  }

  // Totals Rows calculation for PDF
  const taxRows = [];
  taxRows.push({ label: 'Subtotal:', value: fmtMoney(quotation.subtotal) });
  if (discAmt > 0) {
    taxRows.push({ label: `Discount (${discPct}%):`, value: `- ${fmtMoney(discAmt)}` });
  }
  if (gstType === 'export') {
    taxRows.push({ label: 'Export / Zero-Rated (GST 0%):', value: fmtMoney(0) });
  } else if (gstType === 'interstate') {
    taxRows.push({ label: `IGST (${taxPct}%):`, value: fmtMoney(taxAmount) });
  } else {
    const halfPct = Number((taxPct / 2).toFixed(2));
    const halfAmt = Number((taxAmount / 2).toFixed(2));
    taxRows.push({ label: `CGST (${halfPct}%):`, value: fmtMoney(halfAmt) });
    taxRows.push({ label: `SGST (${halfPct}%):`, value: fmtMoney(taxAmount - halfAmt) });
  }

  const totalsWidth = 78;
  const totalsX = pageWidth - margin - totalsWidth;
  const leftSummaryW = contentWidth - totalsWidth - 6;
  const totalsBoxHeight = 14 + taxRows.length * 5.6;

  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);
  pdf.roundedRect(margin, y, leftSummaryW, totalsBoxHeight, 2, 2, 'FD');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.6);
  pdf.setTextColor(100, 116, 139);
  pdf.text('AMOUNT IN WORDS', margin + 4, y + 6);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.8);
  pdf.setTextColor(15, 23, 42);
  const wordsLines = pdf.splitTextToSize(numberToWords(quotation.grand_total, quotation.currency || 'INR'), leftSummaryW - 8);
  pdf.text(wordsLines, margin + 4, y + 12);

  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(203, 213, 225);
  pdf.roundedRect(totalsX, y, totalsWidth, totalsBoxHeight, 2, 2, 'FD');

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.4);
  pdf.setTextColor(51, 65, 85);

  let rowY = y + 6;
  taxRows.forEach((tr) => {
    pdf.text(tr.label, totalsX + 4, rowY);
    pdf.text(tr.value, totalsX + totalsWidth - 4, rowY, { align: 'right' });
    rowY += 5.6;
  });

  pdf.setFillColor(30, 58, 138);
  pdf.rect(totalsX, y + totalsBoxHeight - 9.5, totalsWidth, 9.5, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text('Grand Total:', totalsX + 4, y + totalsBoxHeight - 3.2);
  pdf.text(fmtMoney(quotation.grand_total), totalsX + totalsWidth - 4, y + totalsBoxHeight - 3.2, { align: 'right' });

  y += totalsBoxHeight + 6;

  // Payment & Bank Details + Optional QR Code Card
  const hasBankInfo = Boolean(bankName || bankAccName || bankAccNum || bankIfsc || upiId || qrDataUrl);
  if (hasBankInfo) {
    if (y > pageHeight - 62) {
      pdf.addPage();
      y = 18;
    }

    const boxHeight = qrDataUrl ? 37 : 31;
    pdf.setFillColor(240, 253, 244);
    pdf.setDrawColor(167, 243, 208);
    pdf.roundedRect(margin, y, contentWidth, boxHeight, 2.5, 2.5, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(6, 95, 70);
    pdf.text('BANK & PAYMENT DETAILS', margin + 4, y + 6);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.3);
    pdf.setTextColor(30, 41, 59);
    let payY = y + 11.5;
    if (bankName) {
      pdf.text(`Bank Name: ${bankName}`, margin + 4, payY);
      payY += 4.8;
    }
    if (bankAccName) {
      pdf.text(`Account Name: ${bankAccName}`, margin + 4, payY);
      payY += 4.8;
    }
    const accIfscLine = [
      bankAccNum ? `A/c No: ${bankAccNum}` : '',
      bankIfsc ? `IFSC: ${bankIfsc}` : ''
    ].filter(Boolean).join('   |   ');
    if (accIfscLine) {
      pdf.text(accIfscLine, margin + 4, payY);
      payY += 4.8;
    }
    if (upiId) {
      pdf.setFont('helvetica', 'bold');
      pdf.text(`UPI ID: ${upiId}`, margin + 4, payY);
    }

    if (qrDataUrl) {
      try {
        const qrSize = 27;
        const qrX = pageWidth - margin - qrSize - 4;
        const qrY = y + 3;
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(qrX - 1.5, qrY - 1, qrSize + 3, qrSize + 6.5, 1.5, 1.5, 'F');
        pdf.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(6.8);
        pdf.setTextColor(6, 95, 70);
        pdf.text('Scan to Pay', qrX + qrSize / 2, qrY + qrSize + 3.8, { align: 'center' });
      } catch {
        // ignore qr error
      }
    }

    y += boxHeight + 6;
  }

  // Terms & Conditions
  const drawTermBlock = (label, value) => {
    if (!value) return;
    if (y > pageHeight - 28) {
      pdf.addPage();
      y = 18;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.3);
    pdf.setTextColor(30, 41, 59);
    pdf.text(`${label}:`, margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(71, 85, 105);
    const lines = pdf.splitTextToSize(String(value), contentWidth);
    pdf.text(lines, margin, y + 4.3);
    y += 4.3 + lines.length * 4 + 2.5;
  };

  drawTermBlock('Payment Terms', quotation.payment_terms);
  drawTermBlock('Delivery & Freight Terms', quotation.delivery_terms);
  drawTermBlock('Additional Notes', quotation.notes);

  // Footer Signature
  pdf.setDrawColor(226, 232, 240);
  pdf.line(margin, pageHeight - 20, pageWidth - margin, pageHeight - 20);
  pdf.setFont('helvetica', 'italic');
  pdf.setFontSize(7.8);
  pdf.setTextColor(148, 163, 184);
  pdf.text('Thank you for your business!', margin, pageHeight - 11);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(30, 41, 59);
  pdf.text(`For ${fullBrand || 'Authorized Signatory'}`, pageWidth - margin, pageHeight - 14, { align: 'right' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(7.8);
  pdf.setTextColor(100, 116, 139);
  pdf.text('Authorized Signatory', pageWidth - margin, pageHeight - 9.5, { align: 'right' });

  const safeClient = String(quotation.client_name || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_');
  pdf.save(`${quotation.quote_number || 'Quotation'}_${safeClient}.pdf`);
};

const inputStyle = {
  width: '100%',
  padding: '0.52rem 0.78rem',
  borderRadius: '8px',
  border: '1px solid #cbd5e1',
  fontSize: '0.86rem',
  background: 'white',
  color: '#0f172a',
  outline: 'none'
};

const labelStyle = {
  display: 'block',
  fontSize: '0.76rem',
  fontWeight: 700,
  color: '#475569',
  marginBottom: '0.28rem'
};

export default function QuotationModal({
  isOpen,
  onClose,
  lead,
  existingQuotation = null,
  onSaved
}) {
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const [activeTab, setActiveTab] = useState('edit'); // 'edit' | 'preview'
  const [products, setProducts] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewQrDataUrl, setPreviewQrDataUrl] = useState(null);

  const [form, setForm] = useState({
    quote_number: '',
    quote_date: '',
    valid_until: '',
    client_name: '',
    client_email: '',
    client_phone: '',
    client_address: '',
    subject: '',
    currency: 'INR',
    discount_percent: 0,
    gst_type: 'intrastate', // 'intrastate' | 'interstate' | 'export'
    tax_percent: 18,
    payment_terms: '50% Advance along with Purchase Order, 50% prior to dispatch.',
    delivery_terms: 'Ex-Works / Freight Extra at actuals. Dispatch within 2-3 weeks from PO & drawing approval.',
    notes: '',
    status: 'Draft'
  });

  const [companyDetails, setCompanyDetails] = useState({
    company_name: '',
    company_subtitle: '',
    company_address: '',
    company_phone: '',
    company_email: '',
    company_gstin: '',
    company_website: ''
  });

  const [paymentDetails, setPaymentDetails] = useState({
    bank_name: '',
    bank_account_name: '',
    bank_account_number: '',
    bank_ifsc: '',
    upi_id: '',
    include_qr: false,
    qr_image: null
  });

  const [items, setItems] = useState([
    { description: '', hsn: '', qty: 1, unit: 'Nos', rate: 0, discount: 0, amount: 0 }
  ]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    setActiveTab('edit');

    const todayStr = new Date().toISOString().slice(0, 10);
    const validDateObj = new Date();
    validDateObj.setDate(validDateObj.getDate() + 15);
    const defaultValidStr = validDateObj.toISOString().slice(0, 10);

    axios
      .get(`${API_BASE_URL}/products`)
      .then((res) => {
        if (Array.isArray(res.data)) setProducts(res.data);
      })
      .catch(() => {});

    // Always pull latest company & payment details from Profile Settings
    axios
      .get(`${API_BASE_URL}/company-settings`)
      .then((res) => {
        const s = res.data;
        if (!s) return;
        const freshDetails = {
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
        localStorage.setItem('shridatta_company_details', JSON.stringify(freshDetails));
        if (s.company_name !== undefined) localStorage.setItem('shridatta_company_name', s.company_name ?? '');
        if (s.company_subtitle !== undefined) localStorage.setItem('shridatta_company_subtitle', s.company_subtitle ?? '');
        if (s.company_logo) localStorage.setItem('shridatta_logo', s.company_logo);

        setCompanyDetails({
          company_name: s.company_name ?? '',
          company_subtitle: s.company_subtitle ?? '',
          company_address: freshDetails.company_address,
          company_phone: freshDetails.company_phone,
          company_email: freshDetails.company_email,
          company_gstin: freshDetails.company_gstin,
          company_website: freshDetails.company_website
        });

        setPaymentDetails((prev) => ({
          bank_name: freshDetails.bank_name,
          bank_account_name: freshDetails.bank_account_name,
          bank_account_number: freshDetails.bank_account_number,
          bank_ifsc: freshDetails.bank_ifsc,
          upi_id: freshDetails.upi_id,
          include_qr: existingQuotation
            ? Boolean(existingQuotation.payment_details?.include_qr)
            : Boolean(freshDetails.payment_qr_image || freshDetails.upi_id),
          qr_image: freshDetails.payment_qr_image
        }));
      })
      .catch(() => {});

    const stored = getStoredCompanyDetails();
    const storedName = localStorage.getItem('shridatta_company_name') ?? '';
    const storedSub = localStorage.getItem('shridatta_company_subtitle') ?? '';

    if (existingQuotation) {
      setForm({
        quote_number: existingQuotation.quote_number || '',
        quote_date: existingQuotation.quote_date || todayStr,
        valid_until: existingQuotation.valid_until || defaultValidStr,
        client_name: existingQuotation.client_name || lead?.name || '',
        client_email: existingQuotation.client_email || lead?.email || '',
        client_phone: existingQuotation.client_phone || lead?.phone || '',
        client_address: existingQuotation.client_address || '',
        subject: existingQuotation.subject || '',
        currency: existingQuotation.currency || 'INR',
        discount_percent: existingQuotation.discount_percent ?? 0,
        gst_type: existingQuotation.gst_type || 'intrastate',
        tax_percent: existingQuotation.tax_percent ?? 18,
        payment_terms: existingQuotation.payment_terms || '',
        delivery_terms: existingQuotation.delivery_terms || '',
        notes: existingQuotation.notes || '',
        status: existingQuotation.status || 'Draft'
      });

      const cd = existingQuotation.company_details || {};
      setCompanyDetails({
        company_name: cd.company_name ?? storedName,
        company_subtitle: cd.company_subtitle ?? storedSub,
        company_address: cd.company_address ?? stored.company_address ?? '',
        company_phone: cd.company_phone ?? stored.company_phone ?? '',
        company_email: cd.company_email ?? stored.company_email ?? '',
        company_gstin: cd.company_gstin ?? stored.company_gstin ?? '',
        company_website: cd.company_website ?? stored.company_website ?? ''
      });

      const pd = existingQuotation.payment_details || {};
      setPaymentDetails({
        bank_name: pd.bank_name ?? stored.bank_name ?? '',
        bank_account_name: pd.bank_account_name ?? stored.bank_account_name ?? '',
        bank_account_number: pd.bank_account_number ?? stored.bank_account_number ?? '',
        bank_ifsc: pd.bank_ifsc ?? stored.bank_ifsc ?? '',
        upi_id: pd.upi_id ?? stored.upi_id ?? '',
        include_qr: Boolean(pd.include_qr),
        qr_image: pd.qr_image ?? stored.payment_qr_image ?? null
      });

      setItems(
        Array.isArray(existingQuotation.items) && existingQuotation.items.length > 0
          ? existingQuotation.items
          : [{ description: '', hsn: '', qty: 1, unit: 'Nos', rate: 0, discount: 0, amount: 0 }]
      );
    } else if (lead) {
      const linkedClient = lead.client || lead.student;
      const originStr = [lead.origin_port, lead.origin_country].filter(Boolean).join(', ');
      const destStr = [lead.destination_port, lead.destination_country].filter(Boolean).join(', ');
      const routeStr = (originStr && destStr) ? `${originStr} → ${destStr}` : (lead.location || '');
      const freightSummary = [
        lead.trade_type,
        lead.transport_mode ? `${lead.transport_mode} Freight` : '',
        lead.shipment_mode ? `(${lead.shipment_mode}${lead.container_type ? ` - ${lead.container_type}` : ''})` : ''
      ].filter(Boolean).join(' ');
      const defaultProduct =
        [freightSummary, routeStr, lead.commodity].filter(Boolean).join(' | ') ||
        linkedClient?.preferred_course ||
        lead.program ||
        'Freight Forwarding & Logistics Charges';
      const isExport = String(lead.trade_type || '').toLowerCase() === 'export';

      setForm({
        quote_number: '',
        quote_date: todayStr,
        valid_until: defaultValidStr,
        client_name: lead.name || '',
        client_email: lead.email || '',
        client_phone: lead.phone && lead.phone !== 'N/A' ? lead.phone : '',
        client_address: destStr || linkedClient?.preferred_country || lead.location || '',
        subject: `Commercial Quotation - ${freightSummary || defaultProduct}`,
        currency: 'INR',
        discount_percent: 0,
        gst_type: isExport ? 'export' : 'intrastate',
        tax_percent: isExport ? 0 : 18,
        payment_terms:
          linkedClient?.grades_percentage ||
          '50% Advance along with Purchase Order, 50% prior to dispatch.',
        delivery_terms:
          lead.incoterms ? `Incoterms: ${lead.incoterms}. Transit & clearance as per schedule.` : 'Ex-Works / Freight Extra at actuals. Transit & clearance as per schedule.',
        notes: '',
        status: 'Draft'
      });

      setCompanyDetails({
        company_name: storedName,
        company_subtitle: storedSub,
        company_address: stored.company_address || '',
        company_phone: stored.company_phone || '',
        company_email: stored.company_email || '',
        company_gstin: stored.company_gstin || '',
        company_website: stored.company_website || ''
      });

      setPaymentDetails({
        bank_name: stored.bank_name || '',
        bank_account_name: stored.bank_account_name || '',
        bank_account_number: stored.bank_account_number || '',
        bank_ifsc: stored.bank_ifsc || '',
        upi_id: stored.upi_id || '',
        include_qr: Boolean(stored.payment_qr_image || stored.upi_id),
        qr_image: stored.payment_qr_image || null
      });

      setItems([
        {
          description: defaultProduct,
          hsn: '',
          qty: 1,
          unit: 'Nos',
          rate: 0,
          discount: 0,
          amount: 0
        }
      ]);
    }
  }, [isOpen, lead, existingQuotation]);

  const recalcLine = (row) => {
    const qty = Number(row.qty) || 0;
    const rate = Number(row.rate) || 0;
    const disc = Math.min(100, Math.max(0, Number(row.discount) || 0));
    const amount = Number((qty * rate * (1 - disc / 100)).toFixed(2));
    return { ...row, amount };
  };

  const handleItemChange = (idx, field, value) => {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? recalcLine({ ...row, [field]: value }) : row))
    );
  };

  const handlePickProduct = (idx, productId) => {
    const prod = products.find((p) => String(p.id) === String(productId));
    if (!prod) return;
    const numericFee = Number(String(prod.fee || '').replace(/[^0-9.]/g, '')) || 0;
    const desc = [prod.name, prod.university ? `(${prod.university})` : ''].filter(Boolean).join(' ');
    setItems((prev) =>
      prev.map((row, i) =>
        i === idx ? recalcLine({ ...row, description: desc, rate: numericFee || row.rate }) : row
      )
    );
  };

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      { description: '', hsn: '', qty: 1, unit: 'Nos', rate: 0, discount: 0, amount: 0 }
    ]);
  };

  const removeItemRow = (idx) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const totals = useMemo(() => {
    const subtotal = Number(items.reduce((sum, r) => sum + (Number(r.amount) || 0), 0).toFixed(2));
    const discPct = Math.min(100, Math.max(0, Number(form.discount_percent) || 0));
    const discountAmount = Number(((subtotal * discPct) / 100).toFixed(2));
    const taxableValue = Number(Math.max(0, subtotal - discountAmount).toFixed(2));

    const effectiveTaxPct = form.gst_type === 'export' ? 0 : Math.max(0, Number(form.tax_percent) || 0);
    const taxAmount = Number(((taxableValue * effectiveTaxPct) / 100).toFixed(2));
    const cgstAmount = form.gst_type === 'intrastate' ? Number((taxAmount / 2).toFixed(2)) : 0;
    const sgstAmount = form.gst_type === 'intrastate' ? Number((taxAmount - cgstAmount).toFixed(2)) : 0;
    const igstAmount = form.gst_type === 'interstate' ? taxAmount : 0;
    const grandTotal = Number((taxableValue + taxAmount).toFixed(2));

    return {
      subtotal,
      discPct,
      discountAmount,
      taxableValue,
      effectiveTaxPct,
      taxAmount,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal
    };
  }, [items, form.discount_percent, form.tax_percent, form.gst_type]);

  useEffect(() => {
    let active = true;
    buildQrDataUrl(paymentDetails, companyDetails.company_name, totals.grandTotal).then((url) => {
      if (active) setPreviewQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [paymentDetails, companyDetails.company_name, totals.grandTotal]);

  if (!isOpen || !lead) return null;

  const currencySymbol = form.currency === 'USD' ? '$' : '₹';
  const logoUrl = localStorage.getItem('shridatta_logo') || '/logo-transparent.png';
  const fullCompanyName = [companyDetails.company_name, companyDetails.company_subtitle].filter(Boolean).join(' ').trim();

  const handleSubmit = async (alsoDownloadPdf) => {
    setErrorMsg('');

    if (!form.client_name.trim()) {
      setErrorMsg('Client Name is required.');
      return;
    }

    const validItems = items.filter((r) => String(r.description || '').trim() !== '');
    if (validItems.length === 0) {
      setErrorMsg('Please add at least one line item with a description.');
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        lead_id: Number(lead.id),
        quote_number: form.quote_number.trim() || null,
        quote_date: form.quote_date,
        valid_until: form.valid_until || null,
        client_name: form.client_name.trim(),
        client_email: form.client_email.trim(),
        client_phone: form.client_phone.trim(),
        client_address: form.client_address.trim(),
        subject: form.subject.trim(),
        company_details: companyDetails,
        items: validItems.map((r) => ({
          description: r.description.trim(),
          hsn: (r.hsn || '').trim(),
          qty: Number(r.qty) || 1,
          unit: r.unit || 'Nos',
          rate: Number(r.rate) || 0,
          discount: Number(r.discount) || 0,
          amount: Number(r.amount) || 0
        })),
        subtotal: totals.subtotal,
        discount_percent: totals.discPct,
        discount_amount: totals.discountAmount,
        tax_percent: totals.effectiveTaxPct,
        gst_type: form.gst_type,
        tax_amount: totals.taxAmount,
        grand_total: totals.grandTotal,
        currency: form.currency,
        payment_terms: form.payment_terms.trim(),
        delivery_terms: form.delivery_terms.trim(),
        payment_details: paymentDetails,
        notes: form.notes.trim(),
        status: form.status
      };

      let saved;
      if (existingQuotation?.id) {
        const res = await axios.put(`${API_BASE_URL}/quotations/${existingQuotation.id}`, payload);
        saved = res.data;
      } else {
        const res = await axios.post(`${API_BASE_URL}/quotations`, payload);
        saved = res.data;
      }

      if (alsoDownloadPdf && saved) {
        await downloadQuotationPDF(saved);
      }

      if (onSaved) onSaved(saved);
      onClose();
    } catch (err) {
      console.error('Failed to save quotation:', err);
      setErrorMsg(err.response?.data?.message || 'Failed to save quotation. Please check your inputs.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay fadeIn"
      onClick={() => !isSaving && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem'
      }}
    >
      <div
        className="slideUp"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '1020px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px -12px rgba(0,0,0,0.42)'
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            flexShrink: 0,
            padding: '1.05rem 1.5rem',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '11px',
                background: 'rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <FileText size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
                {existingQuotation ? `Edit Quotation (${existingQuotation.quote_number})` : 'Create New Quotation'}
              </h3>
              <span style={{ fontSize: '0.78rem', color: '#dbeafe' }}>
                For Enquiry: {lead.name}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'rgba(255,255,255,0.16)',
                padding: '3px',
                borderRadius: '10px',
                gap: '3px'
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('edit')}
                style={{
                  border: 'none',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: activeTab === 'edit' ? 'white' : 'transparent',
                  color: activeTab === 'edit' ? '#1e3a8a' : 'white'
                }}
              >
                <Edit3 size={13} /> Edit Details
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                style={{
                  border: 'none',
                  padding: '0.42rem 0.9rem',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: activeTab === 'preview' ? 'white' : 'transparent',
                  color: activeTab === 'preview' ? '#1e3a8a' : 'white'
                }}
              >
                <Eye size={13} /> Live Preview
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                color: 'white',
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Body (block layout so children never flex-shrink to 0) */}
        <div
          style={{
            flex: '1 1 auto',
            minHeight: 0,
            overflowY: 'auto',
            display: 'block',
            padding: '1.35rem 1.5rem',
            background: activeTab === 'preview' ? '#e2e8f0' : '#f8fafc'
          }}
        >
          {errorMsg && (
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: '10px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#dc2626',
                fontSize: '0.86rem',
                fontWeight: 600,
                marginBottom: '1.15rem'
              }}
            >
              {errorMsg}
            </div>
          )}

          {activeTab === 'edit' ? (
            <div>
              {/* Section 1: Quote Info & Client Details */}
              <div
                style={{
                  background: 'white',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '1.15rem 1.25rem',
                  marginBottom: '1.15rem',
                  boxShadow: '0 1px 4px rgba(15,23,42,0.03)'
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                    gap: '0.85rem',
                    paddingBottom: '1rem',
                    marginBottom: '1rem',
                    borderBottom: '1px solid #f1f5f9'
                  }}
                >
                  <div>
                    <label style={labelStyle}>Quote Number (Auto if blank)</label>
                    <input
                      type="text"
                      value={form.quote_number}
                      onChange={(e) => setForm((p) => ({ ...p, quote_number: e.target.value }))}
                      placeholder="Auto-generated"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Quote Date *</label>
                    <input
                      type="date"
                      value={form.quote_date}
                      onChange={(e) => setForm((p) => ({ ...p, quote_date: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Valid Until</label>
                    <input
                      type="date"
                      value={form.valid_until}
                      onChange={(e) => setForm((p) => ({ ...p, valid_until: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Currency &amp; Status</label>
                    <div style={{ display: 'flex', gap: '0.45rem' }}>
                      <select
                        value={form.currency}
                        onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                        style={{ ...inputStyle, flex: 1, padding: '0.52rem 0.5rem' }}
                      >
                        <option value="INR">INR (₹)</option>
                        <option value="USD">USD ($)</option>
                      </select>
                      <select
                        value={form.status}
                        onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                        style={{ ...inputStyle, flex: 1, padding: '0.52rem 0.5rem' }}
                      >
                        <option value="Draft">Draft</option>
                        <option value="Sent">Sent</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label style={labelStyle}>Client / Company Name *</label>
                    <input
                      type="text"
                      value={form.client_name}
                      onChange={(e) => setForm((p) => ({ ...p, client_name: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Client Email</label>
                    <input
                      type="email"
                      value={form.client_email}
                      onChange={(e) => setForm((p) => ({ ...p, client_email: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Client Phone</label>
                    <input
                      type="text"
                      value={form.client_phone}
                      onChange={(e) => setForm((p) => ({ ...p, client_phone: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem' }}>
                  <div>
                    <label style={labelStyle}>Quotation Subject</label>
                    <input
                      type="text"
                      value={form.subject}
                      onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Client Address / Location</label>
                    <input
                      type="text"
                      value={form.client_address}
                      onChange={(e) => setForm((p) => ({ ...p, client_address: e.target.value }))}
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Line Items & Pricing */}
              <div
                style={{
                  background: 'white',
                  border: '1.5px solid #cbd5e1',
                  borderRadius: '14px',
                  marginBottom: '1.15rem',
                  boxShadow: '0 2px 8px rgba(15,23,42,0.04)'
                }}
              >
                <div
                  style={{
                    background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
                    padding: '0.8rem 1.15rem',
                    borderBottom: '1px solid #e2e8f0',
                    borderTopLeftRadius: '13px',
                    borderTopRightRadius: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Package size={16} color="#2563eb" />
                    <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#0f172a' }}>
                      Line Items &amp; Pricing ({items.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={addItemRow}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: '#2563eb',
                      color: 'white',
                      border: 'none',
                      padding: '0.45rem 0.9rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(37,99,235,0.25)'
                    }}
                  >
                    <Plus size={14} /> Add More Line Item
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '780px' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                        <th style={{ padding: '0.6rem 0.75rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '36px' }}>#</th>
                        <th style={{ padding: '0.6rem 0.65rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase' }}>Description / Product</th>
                        <th style={{ padding: '0.6rem 0.45rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '82px' }}>HSN</th>
                        <th style={{ padding: '0.6rem 0.45rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '74px' }}>Qty</th>
                        <th style={{ padding: '0.6rem 0.45rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '84px' }}>Unit</th>
                        <th style={{ padding: '0.6rem 0.45rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '120px' }}>Unit Rate</th>
                        <th style={{ padding: '0.6rem 0.45rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '78px' }}>Disc %</th>
                        <th style={{ padding: '0.6rem 0.75rem', fontSize: '0.72rem', color: '#64748b', textTransform: 'uppercase', width: '120px', textAlign: 'right' }}>Total Amount</th>
                        <th style={{ width: '42px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', verticalAlign: 'top' }}>
                          <td style={{ padding: '0.75rem 0.75rem', fontSize: '0.82rem', fontWeight: 700, color: '#64748b' }}>
                            {idx + 1}
                          </td>
                          <td style={{ padding: '0.55rem 0.65rem' }}>
                            {products.length > 0 && (
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) handlePickProduct(idx, e.target.value);
                                }}
                                style={{
                                  width: '100%',
                                  marginBottom: '0.35rem',
                                  padding: '0.3rem 0.55rem',
                                  borderRadius: '6px',
                                  border: '1px solid #dbeafe',
                                  background: '#eff6ff',
                                  color: '#1e40af',
                                  fontSize: '0.74rem',
                                  fontWeight: 600
                                }}
                              >
                                <option value="">Quick-fill from Products Catalog...</option>
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} {p.fee ? `(${p.fee})` : ''}
                                  </option>
                                ))}
                              </select>
                            )}
                            <input
                              type="text"
                              value={row.description}
                              onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                              placeholder="Enter product / service description..."
                              style={{ ...inputStyle, padding: '0.45rem 0.65rem', fontSize: '0.84rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.55rem 0.4rem' }}>
                            <input
                              type="text"
                              value={row.hsn}
                              onChange={(e) => handleItemChange(idx, 'hsn', e.target.value)}
                              placeholder="8419"
                              style={{ ...inputStyle, padding: '0.45rem 0.5rem', fontSize: '0.82rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.55rem 0.4rem' }}>
                            <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={row.qty}
                              onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                              style={{ ...inputStyle, padding: '0.45rem 0.5rem', fontSize: '0.82rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.55rem 0.4rem' }}>
                            {(() => {
                              const isPreset = UNITS.includes(row.unit) && row.unit !== 'Other';
                              const selectVal = isPreset ? row.unit : 'Other';
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                  <select
                                    value={selectVal}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      handleItemChange(idx, 'unit', val === 'Other' ? '' : val);
                                    }}
                                    style={{ ...inputStyle, padding: '0.45rem 0.35rem', fontSize: '0.82rem' }}
                                  >
                                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                                  </select>
                                  {selectVal === 'Other' && (
                                    <input
                                      type="text"
                                      value={row.unit === 'Other' ? '' : row.unit}
                                      onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                                      placeholder="Custom unit"
                                      style={{ ...inputStyle, padding: '0.32rem 0.45rem', fontSize: '0.76rem' }}
                                    />
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td style={{ padding: '0.55rem 0.4rem' }}>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={row.rate}
                              onChange={(e) => handleItemChange(idx, 'rate', e.target.value)}
                              placeholder="0.00"
                              style={{ ...inputStyle, padding: '0.45rem 0.5rem', fontSize: '0.82rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.55rem 0.4rem' }}>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={row.discount}
                              onChange={(e) => handleItemChange(idx, 'discount', e.target.value)}
                              placeholder="0"
                              style={{ ...inputStyle, padding: '0.45rem 0.5rem', fontSize: '0.82rem' }}
                            />
                          </td>
                          <td style={{ padding: '0.75rem 0.75rem', textAlign: 'right', fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>
                            {currencySymbol}{Number(row.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td style={{ padding: '0.65rem 0.4rem', textAlign: 'center' }}>
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeItemRow(idx)}
                                style={{ background: '#fee2e2', border: 'none', color: '#dc2626', cursor: 'pointer', padding: '5px', borderRadius: '6px' }}
                                title="Remove line item"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Bar of Items Card */}
                <div
                  style={{
                    padding: '0.75rem 1.15rem',
                    background: '#f8fafc',
                    borderTop: '1px solid #e2e8f0',
                    borderBottomLeftRadius: '13px',
                    borderBottomRightRadius: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <button
                    type="button"
                    onClick={addItemRow}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: 'white',
                      color: '#2563eb',
                      border: '1.5px dashed #93c5fd',
                      padding: '0.42rem 0.9rem',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <Plus size={14} /> Add Another Row
                  </button>

                  <div style={{ fontSize: '0.88rem', color: '#334155', fontWeight: 700 }}>
                    Items Subtotal:{' '}
                    <span style={{ color: '#0f172a', fontWeight: 800, fontSize: '0.96rem' }}>
                      {currencySymbol}{totals.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Section 3: Commercial Terms + GST & Totals Breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.15rem', marginBottom: '1.15rem', alignItems: 'start' }}>
                <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0f172a' }}>Commercial Terms &amp; Notes</div>
                  <div>
                    <label style={labelStyle}>Payment Terms</label>
                    <input type="text" value={form.payment_terms} onChange={(e) => setForm((p) => ({ ...p, payment_terms: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Delivery &amp; Freight Terms</label>
                    <input type="text" value={form.delivery_terms} onChange={(e) => setForm((p) => ({ ...p, delivery_terms: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Additional Remarks / Notes</label>
                    <textarea rows={2} value={form.notes} onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional scope exclusions, warranty, inspection notes..." style={{ ...inputStyle, resize: 'vertical' }} />
                  </div>
                </div>

                {/* GST & Discount & Total Amount Card */}
                <div style={{ background: 'white', border: '1.5px solid #bfdbfe', borderRadius: '14px', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', boxShadow: '0 2px 8px rgba(37,99,235,0.06)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#1e3a8a', fontSize: '0.92rem' }}>
                    <Calculator size={16} /> Tax, Optional Discount &amp; Total Amount
                  </div>

                  {/* GST Type Selector */}
                  <div>
                    <label style={labelStyle}>GST Supply Type</label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem' }}>
                      {[
                        { id: 'intrastate', label: 'Intrastate', sub: 'CGST + SGST' },
                        { id: 'interstate', label: 'Interstate', sub: 'IGST' },
                        { id: 'export', label: 'Export', sub: 'GST = 0%' }
                      ].map((opt) => {
                        const active = form.gst_type === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                gst_type: opt.id,
                                tax_percent: opt.id === 'export' ? 0 : (p.tax_percent === 0 ? 18 : p.tax_percent)
                              }))
                            }
                            style={{
                              padding: '0.45rem 0.4rem',
                              borderRadius: '8px',
                              border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                              background: active ? '#eff6ff' : '#f8fafc',
                              color: active ? '#1d4ed8' : '#475569',
                              cursor: 'pointer',
                              textAlign: 'center',
                              transition: 'all 0.15s'
                            }}
                          >
                            <div style={{ fontSize: '0.78rem', fontWeight: 800 }}>{opt.label}</div>
                            <div style={{ fontSize: '0.68rem', fontWeight: 600, opacity: 0.85 }}>{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Overall Discount & GST % Inputs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                    <div>
                      <label style={labelStyle}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Percent size={12} /> Discount % (Optional)
                        </span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        value={form.discount_percent}
                        onChange={(e) => setForm((p) => ({ ...p, discount_percent: e.target.value }))}
                        placeholder="0"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>GST Rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        disabled={form.gst_type === 'export'}
                        value={form.gst_type === 'export' ? 0 : form.tax_percent}
                        onChange={(e) => setForm((p) => ({ ...p, tax_percent: e.target.value }))}
                        style={{
                          ...inputStyle,
                          background: form.gst_type === 'export' ? '#f1f5f9' : 'white',
                          color: form.gst_type === 'export' ? '#94a3b8' : '#0f172a'
                        }}
                      />
                    </div>
                  </div>

                  {/* Breakdown Lines */}
                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.84rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                      <span>Subtotal</span>
                      <span style={{ fontWeight: 700, color: '#0f172a' }}>{currencySymbol}{totals.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>

                    {totals.discountAmount > 0 && (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#dc2626' }}>
                          <span>Discount ({totals.discPct}%)</span>
                          <span style={{ fontWeight: 700 }}>- {currencySymbol}{totals.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                          <span>Taxable Value</span>
                          <span style={{ fontWeight: 700, color: '#0f172a' }}>{currencySymbol}{totals.taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </>
                    )}

                    {form.gst_type === 'export' ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                        <span>Export Supply (GST 0%)</span>
                        <span style={{ fontWeight: 700 }}>{currencySymbol}0.00</span>
                      </div>
                    ) : form.gst_type === 'interstate' ? (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                        <span>IGST ({totals.effectiveTaxPct}%)</span>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>{currencySymbol}{totals.igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                          <span>CGST ({Number((totals.effectiveTaxPct / 2).toFixed(2))}%)</span>
                          <span style={{ fontWeight: 700, color: '#0f172a' }}>{currencySymbol}{totals.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                          <span>SGST ({Number((totals.effectiveTaxPct / 2).toFixed(2))}%)</span>
                          <span style={{ fontWeight: 700, color: '#0f172a' }}>{currencySymbol}{totals.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                        </div>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      background: 'linear-gradient(135deg, #eff6ff 0%, #ecfdf5 100%)',
                      border: '1px solid #a7f3d0',
                      borderRadius: '10px',
                      padding: '0.75rem 0.9rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span style={{ fontWeight: 800, fontSize: '0.96rem', color: '#1e3a8a' }}>Total Amount</span>
                    <span style={{ fontWeight: 900, fontSize: '1.25rem', color: '#059669' }}>
                      {currencySymbol}{totals.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.73rem', color: '#64748b', fontStyle: 'italic' }}>
                    {numberToWords(totals.grandTotal, form.currency)}
                  </div>
                </div>
              </div>

              {/* Section 4: Profile Company & Payment Details Summary + Optional QR Toggle */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '0.95rem 1.15rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.85rem'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.8rem', color: '#475569' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, color: '#0f172a', fontSize: '0.84rem' }}>
                    <Building2 size={14} color="#2563eb" />
                    <span>Company &amp; Payment Details</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, background: '#e0e7ff', color: '#4338ca', padding: '1px 7px', borderRadius: '999px' }}>
                      From Profile Settings
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                    <span>
                      <strong>Company:</strong> {fullCompanyName || 'Logo Only'}
                      {companyDetails.company_gstin ? ` • GSTIN: ${companyDetails.company_gstin}` : ''}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <CreditCard size={13} color="#059669" />
                      <strong>Bank/UPI:</strong>{' '}
                      {paymentDetails.bank_name || paymentDetails.upi_id
                        ? [paymentDetails.bank_name, paymentDetails.upi_id ? `UPI: ${paymentDetails.upi_id}` : ''].filter(Boolean).join(' • ')
                        : 'Not configured yet'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                  {(paymentDetails.upi_id || paymentDetails.qr_image) && (
                    <label
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        background: paymentDetails.include_qr ? '#ecfdf5' : 'white',
                        border: paymentDetails.include_qr ? '1px solid #86efac' : '1px solid #cbd5e1',
                        padding: '0.42rem 0.8rem',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color: paymentDetails.include_qr ? '#065f46' : '#475569',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={paymentDetails.include_qr}
                        onChange={(e) => setPaymentDetails((p) => ({ ...p, include_qr: e.target.checked }))}
                      />
                      <QrCode size={13} /> Include Payment QR
                    </label>
                  )}

                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate('/profile');
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.44rem 0.85rem',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        background: 'white',
                        color: '#1e3a8a',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      Edit in Profile <ExternalLink size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* LIVE A4 DOCUMENT PREVIEW TAB */
            <div
              style={{
                background: 'white',
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                boxShadow: '0 8px 28px rgba(15,23,42,0.08)',
                overflow: 'hidden',
                maxWidth: '820px',
                margin: '0 auto'
              }}
            >
              <div style={{ height: '6px', background: 'linear-gradient(90deg, #1e3a8a 65%, #10b981 35%)' }} />

              <div style={{ padding: '1.75rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1.25rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxWidth: '420px' }}>
                    <img
                      src={logoUrl}
                      alt={fullCompanyName || 'Company Logo'}
                      style={{ height: '48px', width: 'auto', maxWidth: '190px', objectFit: 'contain', objectPosition: 'left' }}
                      onError={(e) => { e.currentTarget.src = '/logo-transparent.png'; }}
                    />
                    {fullCompanyName && (
                      <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0f172a', marginTop: '0.2rem' }}>{fullCompanyName}</div>
                    )}
                    {companyDetails.company_address && (
                      <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.4 }}>{companyDetails.company_address}</div>
                    )}
                    <div style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                      {companyDetails.company_phone && <span>Ph: {companyDetails.company_phone}</span>}
                      {companyDetails.company_email && <span>Email: {companyDetails.company_email}</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#1e293b', fontWeight: 600, display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                      {companyDetails.company_gstin && <span>GSTIN: {companyDetails.company_gstin}</span>}
                      {companyDetails.company_website && <span>Web: {companyDetails.company_website}</span>}
                    </div>
                  </div>

                  <div style={{ minWidth: '235px', borderRadius: '10px', border: '1px solid #cbd5e1', overflow: 'hidden', background: '#f8fafc' }}>
                    <div style={{ background: '#1e3a8a', color: 'white', textAlign: 'center', fontWeight: 800, fontSize: '0.95rem', padding: '0.45rem', letterSpacing: '1px' }}>
                      QUOTATION
                    </div>
                    <div style={{ padding: '0.7rem 0.9rem', display: 'flex', flexDirection: 'column', gap: '0.32rem', fontSize: '0.8rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b', fontWeight: 600 }}>Quote No:</span><strong style={{ color: '#0f172a' }}>{form.quote_number || 'Auto'}</strong></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b', fontWeight: 600 }}>Date:</span><span style={{ color: '#0f172a' }}>{form.quote_date}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b', fontWeight: 600 }}>Valid Until:</span><span style={{ color: '#0f172a' }}>{form.valid_until || '-'}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: '#64748b', fontWeight: 600 }}>Supply Type:</span><span style={{ color: '#1d4ed8', fontWeight: 700 }}>{form.gst_type === 'interstate' ? 'Interstate (IGST)' : form.gst_type === 'export' ? 'Export (0%)' : 'Intrastate'}</span></div>
                    </div>
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '0.9rem 1.1rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.6px', marginBottom: '0.3rem' }}>
                    QUOTATION FOR / BILL TO
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a' }}>{form.client_name || 'Client Name'}</div>
                  <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.2rem', display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
                    {form.client_email && <span>Email: {form.client_email}</span>}
                    {form.client_phone && <span>Phone: {form.client_phone}</span>}
                  </div>
                  {form.client_address && <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.15rem' }}>Address: {form.client_address}</div>}
                </div>

                {form.subject && (
                  <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '0.55rem 0.9rem', fontSize: '0.86rem', fontWeight: 700, color: '#1e3a8a' }}>
                    Subject: {form.subject}
                  </div>
                )}

                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: '#1e3a8a', color: 'white', textAlign: 'left' }}>
                      <th style={{ padding: '0.55rem 0.65rem' }}>#</th>
                      <th style={{ padding: '0.55rem 0.65rem' }}>Description</th>
                      <th style={{ padding: '0.55rem 0.5rem' }}>HSN</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>Qty</th>
                      <th style={{ padding: '0.55rem 0.5rem' }}>Unit</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>Rate</th>
                      <th style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>Disc%</th>
                      <th style={{ padding: '0.55rem 0.65rem', textAlign: 'right' }}>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((row, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0', background: idx % 2 === 1 ? '#f8fafc' : 'white' }}>
                        <td style={{ padding: '0.55rem 0.65rem' }}>{idx + 1}</td>
                        <td style={{ padding: '0.55rem 0.65rem', fontWeight: 600, color: '#0f172a' }}>{row.description || '-'}</td>
                        <td style={{ padding: '0.55rem 0.5rem', color: '#475569' }}>{row.hsn || '-'}</td>
                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>{row.qty}</td>
                        <td style={{ padding: '0.55rem 0.5rem' }}>{row.unit}</td>
                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>{Number(row.rate || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>{Number(row.discount || 0)}%</td>
                        <td style={{ padding: '0.55rem 0.65rem', textAlign: 'right', fontWeight: 700 }}>{Number(row.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '1rem', alignItems: 'stretch' }}>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem 1rem' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#64748b', marginBottom: '0.25rem' }}>AMOUNT IN WORDS</div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>{numberToWords(totals.grandTotal, form.currency)}</div>
                  </div>
                  <div style={{ border: '1px solid #cbd5e1', borderRadius: '8px', overflow: 'hidden', background: '#f8fafc' }}>
                    <div style={{ padding: '0.45rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                      <span>Subtotal</span>
                      <strong>{currencySymbol}{totals.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                    </div>
                    {totals.discountAmount > 0 && (
                      <div style={{ padding: '0.45rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#dc2626' }}>
                        <span>Discount ({totals.discPct}%)</span>
                        <strong>- {currencySymbol}{totals.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                      </div>
                    )}
                    {form.gst_type === 'export' ? (
                      <div style={{ padding: '0.45rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#059669' }}>
                        <span>Export Supply (GST 0%)</span>
                        <strong>{currencySymbol}0.00</strong>
                      </div>
                    ) : form.gst_type === 'interstate' ? (
                      <div style={{ padding: '0.45rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                        <span>IGST ({totals.effectiveTaxPct}%)</span>
                        <strong>{currencySymbol}{totals.igstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                      </div>
                    ) : (
                      <>
                        <div style={{ padding: '0.35rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                          <span>CGST ({Number((totals.effectiveTaxPct / 2).toFixed(2))}%)</span>
                          <strong>{currencySymbol}{totals.cgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                        <div style={{ padding: '0.35rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                          <span>SGST ({Number((totals.effectiveTaxPct / 2).toFixed(2))}%)</span>
                          <strong>{currencySymbol}{totals.sgstAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                        </div>
                      </>
                    )}
                    <div style={{ background: '#1e3a8a', color: 'white', padding: '0.55rem 0.85rem', display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.95rem' }}>
                      <span>Grand Total</span>
                      <span>{currencySymbol}{totals.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {(paymentDetails.bank_name || paymentDetails.bank_account_number || paymentDetails.upi_id || previewQrDataUrl) && (
                  <div style={{ background: '#f0fdf4', border: '1px solid #a7f3d0', borderRadius: '10px', padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ fontSize: '0.82rem', color: '#1e293b', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.74rem', color: '#065f46', letterSpacing: '0.5px', marginBottom: '0.15rem' }}>
                        BANK &amp; PAYMENT DETAILS
                      </div>
                      {paymentDetails.bank_name && <div><strong>Bank:</strong> {paymentDetails.bank_name}</div>}
                      {paymentDetails.bank_account_name && <div><strong>Account Name:</strong> {paymentDetails.bank_account_name}</div>}
                      {(paymentDetails.bank_account_number || paymentDetails.bank_ifsc) && (
                        <div>
                          {paymentDetails.bank_account_number && <span><strong>A/c No:</strong> {paymentDetails.bank_account_number}</span>}
                          {paymentDetails.bank_account_number && paymentDetails.bank_ifsc && '  |  '}
                          {paymentDetails.bank_ifsc && <span><strong>IFSC:</strong> {paymentDetails.bank_ifsc}</span>}
                        </div>
                      )}
                      {paymentDetails.upi_id && <div><strong>UPI ID:</strong> {paymentDetails.upi_id}</div>}
                    </div>

                    {previewQrDataUrl && (
                      <div style={{ background: 'white', padding: '0.5rem', borderRadius: '8px', border: '1px solid #bbf7d0', textAlign: 'center' }}>
                        <img src={previewQrDataUrl} alt="Payment QR" style={{ width: '92px', height: '92px', objectFit: 'contain', display: 'block' }} />
                        <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#065f46', marginTop: '0.2rem' }}>Scan to Pay</div>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ fontSize: '0.8rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.35rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.85rem' }}>
                  {form.payment_terms && <div><strong style={{ color: '#0f172a' }}>Payment Terms:</strong> {form.payment_terms}</div>}
                  {form.delivery_terms && <div><strong style={{ color: '#0f172a' }}>Delivery Terms:</strong> {form.delivery_terms}</div>}
                  {form.notes && <div><strong style={{ color: '#0f172a' }}>Notes:</strong> {form.notes}</div>}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            flexShrink: 0,
            padding: '0.95rem 1.5rem',
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>
            Total Amount:{' '}
            <strong style={{ color: '#059669', fontSize: '1.05rem', fontWeight: 800 }}>
              {currencySymbol}{totals.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </strong>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              style={{ padding: '0.58rem 1.1rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSubmit(false)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.58rem 1.2rem', borderRadius: '9px', border: 'none', background: '#1e3a8a', color: 'white', fontWeight: 700, fontSize: '0.85rem', cursor: isSaving ? 'not-allowed' : 'pointer' }}
            >
              {isSaving ? <Loader2 size={15} className="spinner" /> : <Save size={15} />}
              Save Quotation
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleSubmit(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.58rem 1.3rem', borderRadius: '9px', border: 'none', background: 'linear-gradient(135deg, #059669, #10b981)', color: 'white', fontWeight: 700, fontSize: '0.85rem', cursor: isSaving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)' }}
            >
              {isSaving ? <Loader2 size={15} className="spinner" /> : <Download size={15} />}
              Save &amp; Download PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
