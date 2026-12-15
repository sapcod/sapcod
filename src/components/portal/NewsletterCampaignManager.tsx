'use client';

import React, { useState } from 'react';
import { Code2, Eye, FileText, Image as ImageIcon, Mail, Paperclip, Send, Sparkles, Trash2, Upload } from 'lucide-react';
import { fetchJsonSafe } from '@/lib/fetch-safe';

interface Subscriber {
  id: string;
  email: string;
  source?: string | null;
  isActive?: boolean;
  createdAt: string;
}

interface EmailTemplate {
  id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  ctaText: string;
  ctaLink: string;
  htmlCode: string;
}

const FIVE_EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'launch',
    name: '1. Product Launch & Feature Drop',
    category: 'Announcement',
    subject: 'Introducing SapCod 2.0: Faster SaaS MVPs, AI Agents & SEBI Autopilot',
    body: `Hi there,\n\nWe have just rolled out our upgraded engineering stack at SapCod Innovation Lab.\n\nNow you can launch revenue-ready SaaS MVPs in 30 days, deploy sub-500ms Hindi/English AI Voice & WhatsApp agents, and automate SEBI RA/IA compliance in 48 hours.\n\nReply to this email or book a free 15-minute architecture call to see it live.`,
    ctaText: 'Explore New Capabilities',
    ctaLink: 'https://www.sapcod.com/checkout',
    htmlCode: `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F4FAFB;font-family:Inter,Arial,sans-serif;color:#0F172A;"><div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #C5ECF2;"><div style="background:linear-gradient(135deg,#0B5D6B,#0F172A);padding:28px;color:#FFFFFF;"><div style="font-size:11px;font-weight:800;letter-spacing:1px;color:#45C4D6;">SAPCOD INNOVATION LAB • LAUNCH</div><h1 style="margin:8px 0 0;font-size:22px;">Introducing SapCod 2.0 Engineering Suite</h1></div><div style="padding:26px;font-size:14px;line-height:1.65;color:#334155;"><p>Hi there,</p><p>Launch revenue-ready <strong>SaaS MVPs in 30 days</strong>, deploy <strong>24/7 AI Voice & WhatsApp Agents</strong>, and automate <strong>SEBI RA/IA compliance</strong> with zero revenue share.</p><p style="margin-top:20px;"><a href="https://www.sapcod.com/checkout" style="display:inline-block;padding:12px 22px;background:#0B5D6B;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;">Explore New Capabilities →</a></p></div></div></body></html>`,
  },
  {
    id: 'promo-offer',
    name: '2. Limited-Time Coupon Offer (SAPCOD10)',
    category: 'Promotion',
    subject: 'Flash Offer: Flat 10% Off Across All SapCod Services (Code: SAPCOD10)',
    body: `Hello,\n\nFor a limited time, use coupon code SAPCOD10 at checkout to get an instant 10% discount on any SapCod service or SaaS suite.\n\nIncluded in every order:\n- Instant Client Portal access & live milestone tracking\n- Direct Senior Architect support\n- 100% source code & IP ownership\n\nClaim your slot before this week's sprint capacity fills up.`,
    ctaText: 'Apply SAPCOD10 at Checkout',
    ctaLink: 'https://www.sapcod.com/checkout?coupon=SAPCOD10',
    htmlCode: `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F4FAFB;font-family:Inter,Arial,sans-serif;"><div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid #A7F3D0;overflow:hidden;"><div style="background:#059669;color:#FFFFFF;padding:24px;text-align:center;"><div style="font-size:11px;font-weight:800;letter-spacing:1px;">LIMITED TIME OFFER</div><h1 style="margin:6px 0 0;font-size:24px;">Flat 10% Off With Code SAPCOD10</h1></div><div style="padding:26px;font-size:14px;line-height:1.6;color:#334155;"><p>Use code <strong style="background:#ECFDF5;color:#059669;padding:3px 8px;border-radius:6px;">SAPCOD10</strong> on checkout to unlock instant savings on Web/SaaS MVPs, AI Agents, n8n Automation & SEBI RA/IA Suites.</p><p style="text-align:center;margin-top:22px;"><a href="https://www.sapcod.com/checkout?coupon=SAPCOD10" style="display:inline-block;padding:12px 24px;background:#0B5D6B;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;">Claim 10% Off Now →</a></p></div></div></body></html>`,
  },
  {
    id: 'ai-digest',
    name: '3. Monthly AI & Tech Insights Digest',
    category: 'Newsletter',
    subject: 'How High-Growth Teams Cut Ops Costs by 60% Using Self-Hosted n8n & AI',
    body: `Hey Innovator,\n\nHere are 3 practical engineering shifts our clients are using this month:\n\n1. Self-Hosted n8n replacing ₹3L/year Zapier bills with zero per-task fees.\n2. Sub-500ms Hindi/English AI Voice Agents qualifying leads within 30 seconds.\n3. Smart LLM Routing cutting OpenAI/Gemini token costs by up to 60%.\n\nWant a 15-minute blueprint for your business? Book a free audit anytime.`,
    ctaText: 'Book Free Tech Audit',
    ctaLink: 'https://www.sapcod.com/#quote',
    htmlCode: `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F8FAFC;font-family:Inter,Arial,sans-serif;"><div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;padding:28px;"><div style="font-size:11px;font-weight:800;color:#0B5D6B;letter-spacing:1px;">SAPCOD TECH DIGEST</div><h2 style="margin:8px 0 14px;color:#0F172A;">3 Engineering Shifts Cutting Ops Costs by 60%</h2><ul style="padding-left:18px;line-height:1.7;color:#334155;font-size:14px;"><li><strong>Self-Hosted n8n:</strong> Zero per-task Zapier fees &amp; self-healing retries.</li><li><strong>AI Voice &amp; WhatsApp Agents:</strong> Instant 30-second lead qualification.</li><li><strong>Smart LLM Routing:</strong> Up to 60% lower monthly AI API bills.</li></ul><p style="margin-top:20px;"><a href="https://www.sapcod.com/#quote" style="display:inline-block;padding:11px 20px;background:#0B5D6B;color:#FFFFFF;text-decoration:none;border-radius:9px;font-weight:700;">Get Your Custom Blueprint →</a></p></div></body></html>`,
  },
  {
    id: 'sebi-update',
    name: '4. SEBI RA/IA & FinTech Compliance Brief',
    category: 'FinTech',
    subject: 'SEBI RA/IA Autopilot: Automated CVL KRA, Digio eSign & 5-Year Audit Vault',
    body: `Dear Research Analyst / Investment Advisor,\n\nManual PDF invoices, scattered WhatsApp screenshots, and unverified Telegram channels create huge compliance risk.\n\nSapCod SEBI RA/IA Autopilot automates:\n- CVL KRA + Digio Aadhaar eSign onboarding in under 2 minutes\n- Direct Meta WhatsApp API & Auto-Telegram channel expiry removal\n- 5-Year tamper-proof Reg 25(3) audit vault with 0% revenue share\n\nStart your 15-day free trial today.`,
    ctaText: 'View SEBI RA/IA Suite',
    ctaLink: 'https://www.sapcod.com/sebi-ra-ia-automation',
    htmlCode: `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F4FAFB;font-family:Inter,Arial,sans-serif;"><div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid #C5ECF2;padding:28px;"><div style="font-size:11px;font-weight:800;color:#059669;letter-spacing:1px;">FINTECH &amp; COMPLIANCE</div><h2 style="margin:8px 0 12px;color:#0F172A;">SEBI RA/IA Autopilot — 48 Hours Go-Live</h2><p style="font-size:14px;color:#334155;line-height:1.6;">Automate CVL KRA, Digio eSign, WhatsApp/Telegram call broadcasts, and 5-year tamper-proof audit logs with <strong>0% revenue share</strong>.</p><p style="margin-top:18px;"><a href="https://www.sapcod.com/sebi-ra-ia-automation" style="display:inline-block;padding:11px 20px;background:#059669;color:#FFFFFF;text-decoration:none;border-radius:9px;font-weight:700;">Start 15-Day Free Trial →</a></p></div></body></html>`,
  },
  {
    id: 'partner-invite',
    name: '5. Partner & Affiliate Program Invite',
    category: 'Partnership',
    subject: 'Partner With SapCod & Earn Recurring Commissions on Every Referral',
    body: `Hello,\n\nWe are excited to invite you to the official SapCod Partner & Affiliate Program!\n\nRefer founders, SEBI RAs, trading desks, or growing businesses to SapCod and earn transparent commissions on every converted project.\n\nYour Partner Portal includes:\n- Unique referral link & live click/impression/IP/device analytics\n- Ready-made banners, HTML embeds & responsive iframes\n- Fast UPI / Bank / PayPal payouts\n\nRegister in 30 seconds and start earning.`,
    ctaText: 'Join Partner Program',
    ctaLink: 'https://www.sapcod.com/partner-with-us',
    htmlCode: `<!DOCTYPE html><html><body style="margin:0;padding:24px;background:#F4FAFB;font-family:Inter,Arial,sans-serif;"><div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;border:1px solid #C5ECF2;overflow:hidden;"><div style="background:#0F172A;color:#FFFFFF;padding:26px;"><div style="font-size:11px;font-weight:800;color:#45C4D6;">SAPCOD PARTNER PROGRAM</div><h1 style="margin:8px 0 0;font-size:22px;">Earn 15%+ Commission Referring Clients</h1></div><div style="padding:26px;font-size:14px;line-height:1.65;color:#334155;"><p>Get your unique tracking link, real-time click/impression analytics, ready-made banners &amp; iframes, and direct payouts.</p><p style="margin-top:20px;"><a href="https://www.sapcod.com/partner-with-us" style="display:inline-block;padding:12px 22px;background:#0B5D6B;color:#FFFFFF;text-decoration:none;border-radius:10px;font-weight:700;">Become a SapCod Partner →</a></p></div></div></body></html>`,
  },
];

export default function NewsletterCampaignManager({
  subscribers,
  onRefresh,
}: {
  subscribers: Subscriber[];
  onRefresh?: () => void;
}) {
  const [mode, setMode] = useState<'text' | 'html' | 'image'>('text');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(FIVE_EMAIL_TEMPLATES[0].id);
  const [subject, setSubject] = useState(FIVE_EMAIL_TEMPLATES[0].subject);
  const [body, setBody] = useState(FIVE_EMAIL_TEMPLATES[0].body);
  const [htmlCode, setHtmlCode] = useState(FIVE_EMAIL_TEMPLATES[0].htmlCode);
  const [imageData, setImageData] = useState('');
  const [ctaText, setCtaText] = useState(FIVE_EMAIL_TEMPLATES[0].ctaText);
  const [ctaLink, setCtaLink] = useState(FIVE_EMAIL_TEMPLATES[0].ctaLink);
  const [attachment, setAttachment] = useState<{ filename: string; content: string; contentType?: string } | null>(null);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [testEmail, setTestEmail] = useState('sapcod.com@gmail.com');
  const [sending, setSending] = useState(false);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);
  const [notice, setNotice] = useState('');

  const applyTemplate = (tpl: EmailTemplate) => {
    setSelectedTemplateId(tpl.id);
    setSubject(tpl.subject);
    setBody(tpl.body);
    setHtmlCode(tpl.htmlCode);
    setCtaText(tpl.ctaText);
    setCtaLink(tpl.ctaLink);
    setNotice(`Template "${tpl.name}" loaded!`);
  };

  const handleImageUpload = (file?: File) => {
    if (!file) return;
    if (file.size > 1500 * 1024) {
      setNotice('Image size should be under 1.5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImageData(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAttachmentUpload = (file?: File) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setNotice('Attachment must be under 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const base64 = reader.result.split(',')[1] || '';
        setAttachment({
          filename: file.name,
          content: base64,
          contentType: file.type || undefined,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleEmailSelection = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((e) => e !== email) : [...prev, email]
    );
  };

  const handleSendCampaign = async (isTest: boolean) => {
    if (!subject.trim()) {
      setNotice('Please enter an email subject.');
      return;
    }
    setSending(true);
    setNotice('');
    const res = await fetchJsonSafe<{
      success?: boolean;
      message?: string;
      sentCount?: number;
      simulatedCount?: number;
      error?: string;
    }>('/api/newsletter/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        subject,
        body,
        htmlCode,
        imageData,
        ctaText,
        ctaLink,
        attachments: attachment ? [attachment] : [],
        testEmail: isTest ? testEmail : '',
        recipientEmails: isTest ? [] : selectedEmails,
      }),
    });
    setSending(false);
    if (res.ok && res.data?.success) {
      const simNote = res.data.simulatedCount ? ' (SMTP preview mode — set SMTP_PASS in .env for live delivery)' : '';
      setNotice(`${res.data.message || 'Sent!'}${simNote}`);
    } else {
      setNotice(res.data?.error || 'Failed to send email campaign.');
    }
  };

  const handleDeleteSubscriber = async (id: string) => {
    const res = await fetchJsonSafe<{ success?: boolean }>(`/api/newsletter?id=${id}`, { method: 'DELETE' });
    if (res.ok && res.data?.success && onRefresh) {
      onRefresh();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 5 Ready-Made Email Templates */}
      <div className="portal-card" style={{ padding: '20px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={18} color="#0B5D6B" />
              Stay Ahead Email Campaign Studio (5 Ready-Made Templates)
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: 'var(--portal-text-muted)' }}>
              Simple Text, Raw HTML Code, ya Image Flyer format me attachment ke sath sabhi subscribers ko email bhejein.
            </p>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: '999px', background: '#E6F7FA', color: '#0B5D6B', fontSize: '0.76rem', fontWeight: 800 }}>
            {subscribers.length} Subscribers
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '10px' }}>
          {FIVE_EMAIL_TEMPLATES.map((tpl) => {
            const active = selectedTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                style={{
                  textAlign: 'left',
                  padding: '12px',
                  borderRadius: '11px',
                  border: active ? '1.5px solid #0B5D6B' : '1px solid #E2ECEF',
                  background: active ? '#E6F7FA' : '#F8FAFC',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {tpl.category}
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.35 }}>
                  {tpl.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Email Composer */}
      <div className="portal-card" style={{ padding: '22px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'text', label: 'Simple Text', icon: <FileText size={14} /> },
              { id: 'html', label: 'HTML Code Format', icon: <Code2 size={14} /> },
              { id: 'image', label: 'Image / Flyer Mode', icon: <ImageIcon size={14} /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as 'text' | 'html' | 'image')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: mode === m.id ? '1.5px solid #0B5D6B' : '1px solid #CBD5E1',
                  background: mode === m.id ? '#0B5D6B' : '#FFFFFF',
                  color: mode === m.id ? '#FFFFFF' : '#0F172A',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          {mode === 'html' && (
            <button
              type="button"
              onClick={() => setShowHtmlPreview((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 12px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                background: '#F4FAFB',
                color: '#0B5D6B',
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Eye size={14} />
              {showHtmlPreview ? 'Edit HTML' : 'Preview HTML'}
            </button>
          )}
        </div>

        {notice && (
          <div style={{ padding: '10px 14px', borderRadius: '9px', background: '#ECFDF5', color: '#059669', fontSize: '0.82rem', fontWeight: 700 }}>
            {notice}
          </div>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>Email Subject *</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter campaign subject..."
            style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
          />
        </div>

        {mode === 'html' ? (
          showHtmlPreview ? (
            <iframe
              title="HTML Email Preview"
              srcDoc={htmlCode}
              style={{ width: '100%', height: '340px', border: '1px solid #CBD5E1', borderRadius: '10px', background: '#FFFFFF' }}
            />
          ) : (
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>Custom HTML Code</label>
              <textarea
                rows={12}
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '0.8rem' }}
              />
            </div>
          )
        ) : (
          <>
            {(mode === 'image' || imageData) && (
              <div style={{ padding: '12px', borderRadius: '10px', background: '#F4FAFB', border: '1px dashed #45C4D6' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#0B5D6B', cursor: 'pointer' }}>
                    <Upload size={15} />
                    <span>Upload Email Banner / Flyer Image</span>
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageUpload(e.target.files?.[0])} />
                  </label>
                  <input
                    type="text"
                    value={imageData.startsWith('data:') ? '' : imageData}
                    onChange={(e) => setImageData(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    style={{ flex: 1, minWidth: '220px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem' }}
                  />
                  {imageData && (
                    <button type="button" onClick={() => setImageData('')} style={{ background: 'none', border: 'none', color: '#E11D48', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                      Remove Image
                    </button>
                  )}
                </div>
                {imageData && (
                  <img src={imageData} alt="Email Banner" style={{ marginTop: '10px', maxHeight: '160px', borderRadius: '8px', objectFit: 'cover' }} />
                )}
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: '5px' }}>
                {mode === 'image' ? 'Caption / Message Below Image' : 'Simple Text Message *'}
              </label>
              <textarea
                rows={7}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1px solid #CBD5E1', fontSize: '0.85rem', lineHeight: 1.55 }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>CTA Button Text (Optional)</label>
                <input type="text" value={ctaText} onChange={(e) => setCtaText(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, marginBottom: '4px' }}>CTA Button Link</label>
                <input type="text" value={ctaLink} onChange={(e) => setCtaLink(e.target.value)} style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #CBD5E1' }} />
              </div>
            </div>
          </>
        )}

        {/* Attachment + Optional Image quick attach */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', padding: '10px 12px', borderRadius: '10px', background: '#F8FAFC', border: '1px solid #E2ECEF' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: '#0B5D6B', cursor: 'pointer' }}>
            <Paperclip size={15} />
            <span>{attachment ? `Attached: ${attachment.filename}` : 'Attach File (PDF / Image / Doc, max 4MB)'}</span>
            <input type="file" style={{ display: 'none' }} onChange={(e) => handleAttachmentUpload(e.target.files?.[0])} />
          </label>
          {attachment && (
            <button type="button" onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', color: '#E11D48', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
              Remove Attachment
            </button>
          )}
          {mode === 'text' && !imageData && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: '#475569', cursor: 'pointer', marginLeft: 'auto' }}>
              <ImageIcon size={15} />
              <span>+ Add Inline Image</span>
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleImageUpload(e.target.files?.[0])} />
            </label>
          )}
        </div>

        {/* Send Actions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '6px', borderTop: '1px solid #E2ECEF' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Test email address"
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.78rem', minWidth: '210px' }}
            />
            <button
              type="button"
              disabled={sending}
              onClick={() => handleSendCampaign(true)}
              style={{
                padding: '9px 14px',
                borderRadius: '9px',
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#0F172A',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              Send Test Email
            </button>
          </div>

          <button
            type="button"
            disabled={sending || subscribers.length === 0}
            onClick={() => handleSendCampaign(false)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '10px',
              border: 'none',
              background: '#0B5D6B',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer',
            }}
          >
            <Send size={15} />
            {sending
              ? 'Sending Campaign...'
              : selectedEmails.length > 0
              ? `Send to ${selectedEmails.length} Selected Subscribers`
              : `Send to All Subscribers (${subscribers.length})`}
          </button>
        </div>
      </div>

      {/* Subscribers List */}
      <div className="portal-card" style={{ padding: '22px', borderRadius: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Mail size={17} color="#0B5D6B" />
            Stay Ahead Subscribers ({subscribers.length})
          </h3>
          {selectedEmails.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedEmails([])}
              style={{ background: 'none', border: 'none', color: '#0B5D6B', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
            >
              Clear Selection ({selectedEmails.length})
            </button>
          )}
        </div>

        {subscribers.length === 0 ? (
          <p style={{ color: 'var(--portal-text-muted)', fontSize: '0.9rem' }}>No newsletter subscribers yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {subscribers.map((s) => (
              <div
                key={s.id}
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #E2ECEF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={selectedEmails.includes(s.email)}
                    onChange={() => toggleEmailSelection(s.email)}
                  />
                  <div>
                    <strong style={{ color: '#0F172A', fontSize: '0.86rem' }}>{s.email}</strong>
                    <div style={{ fontSize: '0.73rem', color: '#475569' }}>
                      Source: {s.source || 'footer'} • Joined: {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ padding: '2px 9px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, background: '#ECFDF5', color: '#059669' }}>
                    Active
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubscriber(s.id)}
                    title="Remove Subscriber"
                    style={{ background: 'none', border: 'none', color: '#E11D48', cursor: 'pointer', padding: '4px' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
