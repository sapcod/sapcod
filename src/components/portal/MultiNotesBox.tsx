'use client';

import React, { useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import type { NoteEntry } from '@/lib/note-utils';

interface MultiNotesBoxProps {
  title?: string;
  notes: NoteEntry[];
  onAddNote: (text: string) => Promise<void> | void;
  onDeleteNote?: (noteId: string) => Promise<void> | void;
  placeholder?: string;
  busy?: boolean;
}

export default function MultiNotesBox({
  title = 'Notes & Updates',
  notes,
  onAddNote,
  onDeleteNote,
  placeholder = 'Write a clear update or discussion note...',
  busy = false,
}: MultiNotesBoxProps) {
  const [draft, setDraft] = useState('');

  const handleAdd = async () => {
    const clean = draft.trim();
    if (!clean || busy) return;
    await onAddNote(clean);
    setDraft('');
  };

  return (
    <div
      style={{
        display: 'grid',
        gap: '10px',
        padding: '12px',
        borderRadius: '12px',
        background: 'var(--portal-bg, #F8FAFC)',
        border: '1px solid var(--portal-border, #E2E8F0)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#0B5D6B', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <FileText size={12} /> {title} ({notes.length})
        </span>
      </div>

      {/* Add New Note Input */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          style={{
            flex: '1 1 240px',
            padding: '8px 11px',
            borderRadius: '9px',
            border: '1px solid var(--portal-border, #CBD5E1)',
            fontSize: '0.82rem',
            boxSizing: 'border-box',
          }}
        />
        <button
          type="button"
          disabled={busy || !draft.trim()}
          onClick={handleAdd}
          style={{
            padding: '8px 14px',
            borderRadius: '9px',
            border: 'none',
            background: !draft.trim() ? '#94A3B8' : '#0B5D6B',
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.78rem',
            cursor: !draft.trim() || busy ? 'not-allowed' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <Plus size={14} /> {busy ? 'Adding...' : 'Add Note'}
        </button>
      </div>

      {/* Existing Notes List */}
      {notes.length > 0 && (
        <div style={{ display: 'grid', gap: '6px', maxHeight: '210px', overflowY: 'auto' }}>
          {notes.map((n, idx) => (
            <div
              key={n.id}
              style={{
                padding: '8px 11px',
                borderRadius: '9px',
                background: 'var(--portal-card, #FFFFFF)',
                border: '1px solid var(--portal-border, #E2E8F0)',
                borderLeft: idx === 0 ? '3px solid #0B5D6B' : '3px solid #CBD5E1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '8px',
              }}
            >
              <div style={{ display: 'grid', gap: '2px', minWidth: 0 }}>
                <div style={{ fontSize: '0.81rem', color: 'var(--portal-text)', lineHeight: 1.45, wordBreak: 'break-word' }}>
                  {n.text}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--portal-text-muted)' }}>
                  {n.by} • {new Date(n.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}
                </div>
              </div>
              {onDeleteNote && (
                <button
                  type="button"
                  onClick={() => onDeleteNote(n.id)}
                  title="Remove note"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    padding: '2px',
                    display: 'inline-flex',
                    flexShrink: 0,
                  }}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
