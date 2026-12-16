'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Table2,
} from 'lucide-react';

interface BlogRichEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export default function BlogRichEditor({ value, onChange }: BlogRichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'visual' | 'html'>('visual');
  const [imgDialog, setImgDialog] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [imgCaption, setImgCaption] = useState('');

  useEffect(() => {
    if (mode === 'visual' && editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, mode]);

  const syncFromEditor = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const exec = (cmd: string, arg?: string) => {
    if (mode !== 'visual') return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    syncFromEditor();
  };

  const insertHtmlAtCursor = (htmlSnippet: string) => {
    if (mode === 'html') {
      onChange(`${value}\n${htmlSnippet}`);
      return;
    }
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, htmlSnippet);
    syncFromEditor();
  };

  const handleLink = () => {
    const url = window.prompt('Enter URL (https://...):', 'https://sapcod.com/');
    if (!url) return;
    exec('createLink', url);
  };

  const handleInsertTable = () => {
    insertHtmlAtCursor(
      `<table><thead><tr><th>Feature</th><th>Traditional</th><th>SapCod</th></tr></thead><tbody><tr><td>Ownership</td><td>Vendor Lock-in</td><td>100% Yours</td></tr></tbody></table><p></p>`
    );
  };

  const handleInsertCode = () => {
    insertHtmlAtCursor(
      `<pre><code>// Example implementation\nconst latency = "&lt; 80ms";</code></pre><p></p>`
    );
  };

  const handleInsertImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgUrl.trim()) return;
    const safeAlt = imgAlt.trim().replace(/"/g, '&quot;') || 'SapCod Engineering Diagram';
    const fig = imgCaption.trim()
      ? `<figure><img src="${imgUrl.trim()}" alt="${safeAlt}" /><figcaption>${imgCaption.trim()}</figcaption></figure><p></p>`
      : `<p><img src="${imgUrl.trim()}" alt="${safeAlt}" /></p><p></p>`;
    insertHtmlAtCursor(fig);
    setImgUrl('');
    setImgAlt('');
    setImgCaption('');
    setImgDialog(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const btnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    padding: '6px 9px',
    borderRadius: '7px',
    border: '1px solid var(--portal-border, #CBD5E1)',
    background: 'var(--portal-card, #FFFFFF)',
    color: 'var(--portal-text, #0F172A)',
    fontSize: '0.76rem',
    fontWeight: 700,
    cursor: 'pointer',
  };

  return (
    <div
      style={{
        border: '1px solid var(--portal-border, #CBD5E1)',
        borderRadius: '14px',
        overflow: 'hidden',
        background: 'var(--portal-card, #FFFFFF)',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '10px 12px',
          background: 'var(--portal-bg, #F4FAFB)',
          borderBottom: '1px solid var(--portal-border, #E2ECEF)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button type="button" onClick={() => exec('formatBlock', '<h2>')} style={btnStyle} title="Heading 2">
            <Heading2 size={14} /> H2
          </button>
          <button type="button" onClick={() => exec('formatBlock', '<h3>')} style={btnStyle} title="Heading 3">
            <Heading3 size={14} /> H3
          </button>
          <button type="button" onClick={() => exec('formatBlock', '<p>')} style={btnStyle} title="Paragraph">
            P
          </button>
          <button type="button" onClick={() => exec('bold')} style={btnStyle} title="Bold">
            <Bold size={14} />
          </button>
          <button type="button" onClick={() => exec('italic')} style={btnStyle} title="Italic">
            <Italic size={14} />
          </button>
          <button type="button" onClick={() => exec('insertUnorderedList')} style={btnStyle} title="Bullet List">
            <List size={14} />
          </button>
          <button type="button" onClick={() => exec('insertOrderedList')} style={btnStyle} title="Numbered List">
            <ListOrdered size={14} />
          </button>
          <button type="button" onClick={() => exec('formatBlock', '<blockquote>')} style={btnStyle} title="Blockquote">
            <Quote size={14} />
          </button>
          <button type="button" onClick={handleLink} style={btnStyle} title="Insert Link">
            <Link2 size={14} />
          </button>
          <button type="button" onClick={handleInsertCode} style={btnStyle} title="Code Block">
            <Code2 size={14} />
          </button>
          <button type="button" onClick={handleInsertTable} style={btnStyle} title="Insert Table">
            <Table2 size={14} />
          </button>
          <button
            type="button"
            onClick={() => setImgDialog((v) => !v)}
            style={{ ...btnStyle, background: '#E6F7FA', color: '#0B5D6B', borderColor: '#45C4D6' }}
            title="Insert Inline Image with Alt Text"
          >
            <ImagePlus size={14} /> Image
          </button>
        </div>

        <div style={{ display: 'flex', gap: '4px', background: 'var(--portal-card, #FFFFFF)', padding: '3px', borderRadius: '8px', border: '1px solid var(--portal-border, #CBD5E1)' }}>
          <button
            type="button"
            onClick={() => setMode('visual')}
            style={{
              padding: '4px 10px',
              borderRadius: '6px',
              border: 'none',
              background: mode === 'visual' ? '#0B5D6B' : 'transparent',
              color: mode === 'visual' ? '#FFFFFF' : 'var(--portal-text-muted, #64748B)',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Visual
          </button>
          <button
            type="button"
            onClick={() => setMode('html')}
            style={{
              padding: '4px 10px',
              borderRadius: '6px',
              border: 'none',
              background: mode === 'html' ? '#0B5D6B' : 'transparent',
              color: mode === 'html' ? '#FFFFFF' : 'var(--portal-text-muted, #64748B)',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            HTML
          </button>
        </div>
      </div>

      {/* Inline Image Insertion Drawer */}
      {imgDialog && (
        <form
          onSubmit={handleInsertImage}
          style={{
            padding: '12px 14px',
            background: '#F4FAFB',
            borderBottom: '1px solid #C5ECF2',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '8px',
            alignItems: 'end',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '3px' }}>
              IMAGE URL OR UPLOAD *
            </label>
            <input
              type="text"
              value={imgUrl}
              onChange={(e) => setImgUrl(e.target.value)}
              placeholder="https://... or /assets/..."
              style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '3px' }}>
              UPLOAD FILE (OPTIONAL)
            </label>
            <input type="file" accept="image/*" onChange={handleFileUpload} style={{ fontSize: '0.75rem', width: '100%' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '3px' }}>
              SEO ALT TEXT *
            </label>
            <input
              type="text"
              value={imgAlt}
              onChange={(e) => setImgAlt(e.target.value)}
              placeholder="Descriptive keyword alt text"
              style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#0B5D6B', marginBottom: '3px' }}>
              CAPTION (OPTIONAL)
            </label>
            <input
              type="text"
              value={imgCaption}
              onChange={(e) => setImgCaption(e.target.value)}
              placeholder="Image caption"
              style={{ width: '100%', padding: '7px 9px', borderRadius: '7px', border: '1px solid #CBD5E1', fontSize: '0.8rem', boxSizing: 'border-box' }}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="submit" style={{ padding: '8px 14px', borderRadius: '7px', border: 'none', background: '#0B5D6B', color: '#FFFFFF', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
              Insert
            </button>
            <button type="button" onClick={() => setImgDialog(false)} style={{ padding: '8px 10px', borderRadius: '7px', border: '1px solid #CBD5E1', background: '#FFFFFF', fontSize: '0.78rem', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Editor Surface */}
      {mode === 'visual' ? (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromEditor}
          onBlur={syncFromEditor}
          className="blog-prose"
          style={{
            minHeight: '420px',
            padding: '20px 22px',
            outline: 'none',
            lineHeight: 1.75,
            fontSize: '0.98rem',
            color: 'var(--portal-text, #0F172A)',
          }}
        />
      ) : (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={18}
          style={{
            width: '100%',
            padding: '16px',
            border: 'none',
            outline: 'none',
            fontFamily: 'monospace',
            fontSize: '0.84rem',
            lineHeight: 1.6,
            background: 'var(--portal-card, #FFFFFF)',
            color: 'var(--portal-text, #0F172A)',
            boxSizing: 'border-box',
            resize: 'vertical',
          }}
        />
      )}
    </div>
  );
}
