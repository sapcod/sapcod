'use client';

import React, { useState } from 'react';
import { Mail, Plus, Printer, Trash2 } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

type TemplateKey = 'fintech' | 'minimal' | 'gst';

interface LineItem {
  id: string;
  description: string;
  sac: string;
  qty: number;
  rate: number;
}

export default function ManualInvoiceBuilder({
  clients = [],
}: {
  clients?: Array<{ id: string; fullName: string; email: string }>;
}) {
  const [template, setTemplate] = useState<TemplateKey>('fintech');
  const [invoiceRef, setInvoiceRef] = useState('INV-001');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [clientGstin, setClientGstin] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  const [currency, setCurrency] = useState<'INR' | 'USD' | 'EUR' | 'GBP'>('INR');
  const [discountPct, setDiscountPct] = useState(0);
  const [taxPct, setTaxPct] = useState(18);
  const [paymentTerms, setPaymentTerms] = useState(
    'UPI / NEFT / IMPS • Bank: HDFC Bank • Pay within 7 days of invoice date.'
  );
  const [notes, setNotes] = useState('Thank you for partnering with SapCod Innovation Lab.');

  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: 'Custom SaaS & FinTech Engineering Milestone', sac: '998314', qty: 1, rate: 50000 },
  ]);

  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';
  const subtotal = items.reduce((sum, it) => sum + Number(it.qty || 0) * Number(it.rate || 0), 0);
  const discountAmt = (subtotal * Number(discountPct || 0)) / 100;
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxAmt = (taxable * Number(taxPct || 0)) / 100;
  const grandTotal = taxable + taxAmt;

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: '', sac: '998314', qty: 1, rate: 0 },
    ]);
  };

  const updateItem = (id: string, field: keyof LineItem, val: string | number) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: val } : it)));
  };

  const removeItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const buildPrintableHtml = () => {
    const rows = items
      .map(
        (it, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${it.description || 'Engineering Service'}</strong></td>
        ${template === 'gst' ? `<td>${it.sac || '998314'}</td>` : ''}
        <td style="text-align:center;">${it.qty}</td>
        <td style="text-align:right;">${symbol}${Number(it.rate).toLocaleString('en-IN')}</td>
        <td style="text-align:right;font-weight:700;">${symbol}${(Number(it.qty) * Number(it.rate)).toLocaleString('en-IN')}</td>
      </tr>`
      )
      .join('');

    const headerStyle =
      template === 'fintech'
        ? 'background:linear-gradient(135deg,#0B5D6B,#084853);color:#FFFFFF;padding:28px;border-radius:14px;'
        : template === 'minimal'
        ? 'border-bottom:2px solid #0F172A;padding-bottom:18px;color:#0F172A;'
        : 'border:2px solid #0B5D6B;background:#F4FAFB;padding:20px;color:#0F172A;';

    return `<!DOCTYPE html>
    <html>
      <head>
        <title>Invoice ${invoiceRef} — SapCod Innovation Lab</title>
        <style>
          @page { size: A4; margin: 14mm; }
          body { font-family: Inter, system-ui, sans-serif; padding: 36px; color: #0F172A; background: #FFFFFF; max-width: 794px; min-height: 1123px; margin: 0 auto; box-sizing: border-box; }
          .head { display:flex; justify-content:space-between; align-items:flex-start; gap:20px; ${headerStyle} }
          .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:20px; margin:24px 0; }
          .box { background:#F4FAFB; border:1px solid #E2ECEF; border-radius:10px; padding:14px 16px; font-size:13px; line-height:1.6; }
          table { width:100%; border-collapse:collapse; margin:18px 0; font-size:13px; }
          th { background:${template === 'minimal' ? '#F8FAFC' : '#0B5D6B'}; color:${template === 'minimal' ? '#0F172A' : '#FFFFFF'}; padding:10px 12px; text-align:left; font-size:11px; text-transform:uppercase; letter-spacing:0.05em; }
          td { padding:10px 12px; border-bottom:1px solid #E2ECEF; }
          .totals { width:300px; margin-left:auto; font-size:13px; }
          .totals-row { display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #E2ECEF; }
          .grand { font-size:18px; font-weight:800; color:#0B5D6B; border-bottom:none; padding-top:10px; }
          @media print { .no-print { display:none; } body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="head">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${window.location.origin}/assets/sapcod_logo.png" alt="SapCod Innovation Lab" style="height:42px;width:auto;object-fit:contain;background:#fff;padding:4px 8px;border-radius:8px;" />
            <div>
              <div style="font-size:21px;font-weight:800;">SapCod Innovation Lab</div>
              <div style="font-size:12px;opacity:0.85;margin-top:2px;">New Delhi, India • info@sapcod.com</div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:20px;font-weight:800;">${template === 'gst' ? 'TAX INVOICE' : 'INVOICE'} #${invoiceRef}</div>
            <div style="font-size:12px;opacity:0.85;margin-top:4px;">Issue Date: ${issueDate} | Due: ${dueDate}</div>
          </div>
        </div>
        <div class="grid2">
          <div class="box">
            <div style="font-size:11px;font-weight:800;color:#0B5D6B;text-transform:uppercase;">Billed To</div>
            <div style="font-size:15px;font-weight:700;margin-top:4px;">${clientName || 'Client Name'}</div>
            ${companyName ? `<div>${companyName}</div>` : ''}
            ${clientEmail ? `<div>${clientEmail}</div>` : ''}
            ${clientAddress ? `<div>${clientAddress}</div>` : ''}
            ${clientGstin ? `<div><strong>GSTIN:</strong> ${clientGstin}</div>` : ''}
          </div>
          <div class="box">
            <div style="font-size:11px;font-weight:800;color:#0B5D6B;text-transform:uppercase;">Payment Details</div>
            <div style="margin-top:4px;">${paymentTerms}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Description</th>
              ${template === 'gst' ? '<th>SAC/HSN</th>' : ''}
              <th style="text-align:center;">Qty</th>
              <th style="text-align:right;">Rate</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="totals">
          <div class="totals-row"><span>Subtotal</span><strong>${symbol}${subtotal.toLocaleString('en-IN')}</strong></div>
          ${discountPct > 0 ? `<div class="totals-row"><span>Discount (${discountPct}%)</span><strong>-${symbol}${discountAmt.toLocaleString('en-IN')}</strong></div>` : ''}
          <div class="totals-row"><span>${template === 'gst' ? `GST (${taxPct}%)` : `Tax (${taxPct}%)`}</span><strong>${symbol}${taxAmt.toLocaleString('en-IN')}</strong></div>
          <div class="totals-row grand"><span>Grand Total</span><span>${symbol}${grandTotal.toLocaleString('en-IN')} ${currency}</span></div>
        </div>
        <div style="margin-top:36px;padding-top:14px;border-top:1px solid #E2ECEF;display:flex;justify-content:space-between;align-items:flex-end;font-size:12px;color:#475569;">
          <div>${notes}</div>
          <div style="text-align:right;"><strong style="color:#0F172A;">Authorized Signatory</strong><br/>SapCod Innovation Lab</div>
        </div>
        <script>window.onload = function(){ window.print(); };</script>
      </body>
    </html>`;
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=880,height=1020');
    if (!win) return;
    win.document.write(buildPrintableHtml());
    win.document.close();
  };

  const handleSendEmail = async () => {
    if (!clientEmail.trim() || !clientName.trim()) {
      setNotice({ type: 'err', text: 'Please enter Client Name and Client Email before sending.' });
      return;
    }
    setSending(true);
    setNotice(null);
    const templateName =
      template === 'fintech'
        ? 'Modern FinTech Teal'
        : template === 'minimal'
        ? 'Executive Minimalist'
        : 'Classic GST Tax Invoice';

    const matchedClient = clients.find((c) => c.email.toLowerCase() === clientEmail.trim().toLowerCase());
    if (matchedClient) {
      await fetchJsonSafe('/api/portal/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientUserId: matchedClient.id,
          description: items.map((i) => i.description).filter(Boolean).join(', ') || 'Engineering Invoice',
          amount: Math.round(grandTotal),
          currency,
          dueDate,
          notes,
        }),
      });
    }

    const res = await fetchJsonSafe<{ success?: boolean; message?: string; error?: string }>(
      '/api/portal/invoices/send-custom',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceRef,
          clientName,
          clientEmail,
          companyName,
          currency,
          totalAmount: Math.round(grandTotal),
          dueDate,
          templateName,
          items,
          notes,
        }),
      }
    );
    setSending(false);
    if (res.ok && res.data?.success) {
      setNotice({ type: 'ok', text: res.data.message || 'Invoice emailed successfully!' });
    } else {
      setNotice({ type: 'err', text: res.data?.error || 'Could not send invoice email.' });
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px', alignItems: 'start' }}>
      {/* LEFT SIDE: Live Full A4 Invoice Format Preview */}
      <div
        className="portal-card"
        style={{
          padding: '18px',
          borderRadius: '14px',
          background: '#F4FAFB',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase' }}>
            LIVE A4 INVOICE PREVIEW
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {(
              [
                { id: 'fintech', label: 'FinTech Teal' },
                { id: 'minimal', label: 'Executive Minimal' },
                { id: 'gst', label: 'Classic GST' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '7px',
                  border: template === t.id ? '1.5px solid #45C4D6' : '1px solid #E2ECEF',
                  background: template === t.id ? '#E6F7FA' : '#FFFFFF',
                  color: template === t.id ? '#0B5D6B' : '#475569',
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* A4 Sheet (210 / 297 aspect ratio) */}
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #E2ECEF',
            borderRadius: '10px',
            padding: '22px',
            aspectRatio: '210 / 297',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            boxShadow: '0 14px 36px -14px rgba(15, 23, 42, 0.14)',
            color: '#0F172A',
            fontSize: '0.76rem',
            overflow: 'hidden',
          }}
        >
          <div>
            {/* Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                padding: template === 'minimal' ? '0 0 12px' : '16px',
                borderRadius: template === 'fintech' ? '10px' : '0',
                background:
                  template === 'fintech'
                    ? 'linear-gradient(135deg, #0B5D6B, #084853)'
                    : template === 'gst'
                    ? '#F4FAFB'
                    : 'transparent',
                color: template === 'fintech' ? '#FFFFFF' : '#0F172A',
                border: template === 'gst' ? '1.5px solid #0B5D6B' : 'none',
                borderBottom: template === 'minimal' ? '2px solid #0F172A' : undefined,
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <img
                  src="/assets/sapcod_logo.png"
                  alt="SapCod Innovation Lab"
                  style={{ height: '34px', width: 'auto', objectFit: 'contain', background: '#FFFFFF', padding: '3px 6px', borderRadius: '7px' }}
                />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>SapCod Innovation Lab</div>
                  <div style={{ fontSize: '0.68rem', opacity: 0.85 }}>New Delhi, India • info@sapcod.com</div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>
                  {template === 'gst' ? 'TAX INVOICE' : 'INVOICE'} #{invoiceRef}
                </div>
                <div style={{ fontSize: '0.66rem', opacity: 0.85 }}>
                  Date: {issueDate} | Due: {dueDate}
                </div>
              </div>
            </div>

            {/* Billed To & Payment */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '10px', borderRadius: '8px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0B5D6B' }}>BILLED TO</div>
                <div style={{ fontWeight: 700, marginTop: '2px' }}>{clientName || 'Client Name'}</div>
                {companyName && <div>{companyName}</div>}
                {clientEmail && <div>{clientEmail}</div>}
                {clientAddress && <div>{clientAddress}</div>}
                {clientGstin && <div>GSTIN: {clientGstin}</div>}
              </div>
              <div style={{ padding: '10px', borderRadius: '8px', background: '#F4FAFB', border: '1px solid #E2ECEF' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0B5D6B' }}>PAYMENT INFO</div>
                <div style={{ marginTop: '2px', fontSize: '0.7rem' }}>{paymentTerms}</div>
              </div>
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.72rem' }}>
              <thead>
                <tr style={{ background: template === 'minimal' ? '#F8FAFC' : '#0B5D6B', color: template === 'minimal' ? '#0F172A' : '#FFFFFF' }}>
                  <th style={{ padding: '7px 8px', textAlign: 'left' }}>Item</th>
                  {template === 'gst' && <th style={{ padding: '7px 6px', textAlign: 'left' }}>SAC</th>}
                  <th style={{ padding: '7px 6px', textAlign: 'center' }}>Qty</th>
                  <th style={{ padding: '7px 8px', textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} style={{ borderBottom: '1px solid #E2ECEF' }}>
                    <td style={{ padding: '7px 8px', fontWeight: 600 }}>{it.description || 'Service Item'}</td>
                    {template === 'gst' && <td style={{ padding: '7px 6px' }}>{it.sac}</td>}
                    <td style={{ padding: '7px 6px', textAlign: 'center' }}>{it.qty}</td>
                    <td style={{ padding: '7px 8px', textAlign: 'right', fontWeight: 700 }}>
                      {symbol}{(Number(it.qty) * Number(it.rate)).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ width: '210px', marginLeft: 'auto', marginTop: '12px', fontSize: '0.74rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2ECEF' }}>
                <span>Subtotal</span>
                <strong>{symbol}{subtotal.toLocaleString('en-IN')}</strong>
              </div>
              {discountPct > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2ECEF' }}>
                  <span>Discount ({discountPct}%)</span>
                  <strong>-{symbol}{discountAmt.toLocaleString('en-IN')}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #E2ECEF' }}>
                <span>{template === 'gst' ? `GST (${taxPct}%)` : `Tax (${taxPct}%)`}</span>
                <strong>{symbol}{taxAmt.toLocaleString('en-IN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px', fontSize: '0.92rem', fontWeight: 800, color: '#0B5D6B' }}>
                <span>Total</span>
                <span>{symbol}{Math.round(grandTotal).toLocaleString('en-IN')} {currency}</span>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #E2ECEF', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#475569' }}>
            <span>{notes}</span>
            <strong style={{ color: '#0F172A' }}>Authorized Signatory</strong>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Fillable Invoice Fields + Single-Click Download & Send */}
      <div className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Fill Invoice Details</h3>
          <p style={{ margin: '3px 0 0', fontSize: '0.82rem', color: 'var(--portal-text-muted)' }}>
            Everything you enter updates the A4 invoice on the left live.
          </p>
        </div>

        {notice && (
          <div style={{ padding: '10px 12px', borderRadius: '9px', background: notice.type === 'ok' ? '#ECFDF5' : '#FFF1F2', color: notice.type === 'ok' ? '#059669' : '#E11D48', fontWeight: 700, fontSize: '0.82rem' }}>
            {notice.text}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <input type="text" value={invoiceRef} onChange={(e) => setInvoiceRef(e.target.value)} placeholder="Invoice No." style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <select value={currency} onChange={(e) => setCurrency(e.target.value as any)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }}>
            <option value="INR">INR (₹)</option>
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
          </select>
          <input type="text" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client Name *" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="email" value={clientEmail} onChange={(e) => setClientEmail(e.target.value)} placeholder="Client Email *" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="text" value={clientGstin} onChange={(e) => setClientGstin(e.target.value)} placeholder="Client GSTIN" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        </div>

        <input type="text" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} placeholder="Billing Address" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0B5D6B' }}>LINE ITEMS</div>
          {items.map((it) => (
            <div key={it.id} style={{ display: 'grid', gridTemplateColumns: '2fr 0.6fr 0.8fr auto', gap: '6px', alignItems: 'center' }}>
              <input type="text" value={it.description} onChange={(e) => updateItem(it.id, 'description', e.target.value)} placeholder="Service / Item" style={{ padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              <input type="number" min={1} value={it.qty} onChange={(e) => updateItem(it.id, 'qty', Number(e.target.value))} placeholder="Qty" style={{ padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              <input type="number" min={0} value={it.rate} onChange={(e) => updateItem(it.id, 'rate', Number(e.target.value))} placeholder="Rate" style={{ padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              <button type="button" onClick={() => removeItem(it.id)} style={{ background: '#FFF1F2', color: '#E11D48', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer' }}>
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button type="button" onClick={addItem} style={{ alignSelf: 'flex-start', padding: '6px 11px', borderRadius: '8px', border: '1px solid #45C4D6', background: '#E6F7FA', color: '#0B5D6B', fontWeight: 700, fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
            <Plus size={14} /> Add Item
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>Discount %</label>
            <input type="number" min={0} max={100} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, marginBottom: '4px' }}>GST / Tax %</label>
            <input type="number" min={0} max={50} value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
          </div>
        </div>

        <input type="text" value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} placeholder="Payment Instructions / UPI / Bank" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
        <input type="text" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Footer Notes" style={{ padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '4px' }}>
          <button
            type="button"
            onClick={handlePrint}
            style={{
              padding: '11px',
              borderRadius: '10px',
              border: '1.5px solid #0B5D6B',
              background: '#FFFFFF',
              color: '#0B5D6B',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              cursor: 'pointer',
            }}
          >
            <Printer size={16} /> Download A4 PDF
          </button>

          <button
            type="button"
            onClick={handleSendEmail}
            disabled={sending}
            style={{
              padding: '11px',
              borderRadius: '10px',
              border: 'none',
              background: '#0B5D6B',
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.84rem',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              cursor: 'pointer',
            }}
          >
            <Mail size={16} /> {sending ? 'Sending...' : 'Send Invoice Email'}
          </button>
        </div>
      </div>
    </div>
  );
}
