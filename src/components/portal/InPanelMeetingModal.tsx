'use client';

import React from 'react';
import { ExternalLink, Video, X } from 'lucide-react';

interface InPanelMeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  meetingLink: string;
  participantName?: string;
}

export default function InPanelMeetingModal({
  isOpen,
  onClose,
  title,
  meetingLink,
  participantName,
}: InPanelMeetingModalProps) {
  if (!isOpen || !meetingLink) return null;

  const isGoogleMeet = meetingLink.includes('meet.google.com');
  const embedUrl = isGoogleMeet
    ? ''
    : meetingLink.includes('meet.jit.si')
    ? `${meetingLink}${meetingLink.includes('#') ? '&' : '#'}config.prejoinPageEnabled=false${
        participantName ? `&userInfo.displayName="${encodeURIComponent(participantName)}"` : ''
      }`
    : meetingLink;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isGoogleMeet ? '540px' : '1040px',
          height: isGoogleMeet ? 'auto' : '82vh',
          background: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          border: '1px solid rgba(255,255,255,0.14)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(0,0,0,0.45)',
        }}
      >
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Video size={18} color="#45C4D6" />
            <strong style={{ fontSize: '0.95rem' }}>{title || 'SapCod Live Meeting Room'}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <a
              href={meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: '6px 11px',
                borderRadius: '8px',
                border: '1px solid rgba(69,196,214,0.5)',
                color: '#45C4D6',
                fontSize: '0.75rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <ExternalLink size={13} /> Open in New Tab
            </a>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '6px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontWeight: 700,
                fontSize: '0.75rem',
              }}
            >
              <X size={14} /> Close
            </button>
          </div>
        </div>

        {isGoogleMeet ? (
          <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ fontSize: '0.88rem', lineHeight: 1.6, color: '#CBD5E1' }}>
              Google Meet (<code style={{ color: '#45C4D6' }}>meet.google.com</code>) security policy ke karan browser iframe ke andar embed nahi hota hai. Aap neeche button se seedha is meeting me join kar sakte hain:
            </div>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.06)',
                fontSize: '0.8rem',
                wordBreak: 'break-all',
                color: '#E2E8F0',
              }}
            >
              {meetingLink}
            </div>
            <a
              href={meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                alignSelf: 'flex-start',
                padding: '11px 20px',
                borderRadius: '10px',
                background: '#059669',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.88rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Video size={16} /> Join Google Meet Now
            </a>
          </div>
        ) : (
          <iframe
            src={embedUrl}
            title={title || 'SapCod In-Panel Meeting'}
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            style={{ width: '100%', flex: 1, border: 'none', background: '#0B1220' }}
          />
        )}
      </div>
    </div>
  );
}
