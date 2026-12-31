'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface SeoClient {
  id: number;
  business_name: string;
  website_url: string;
  plan_tier: string;
}

export default function StaffSeoAgentPage() {
  const [clients, setClients] = useState<SeoClient[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [workspace, setWorkspace] = useState<{
    knowledgeBase: { raw_summary_md: string; approved_by_client: number } | null;
    topics: { id: number; topic_title: string; main_keyword: string; status: string }[];
    articles: { id: number; title: string; status: string; revision_count: number }[];
    reports: { id: number; period_label: string; summary_text: string }[];
  } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/seo-agent/clients')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setClients(d.clients || []);
        if (d.clients?.[0]?.id) setSelectedId(d.clients[0].id);
      })
      .catch(() => setError('Staff/Manager authentication required.'));
  }, []);

  async function loadWorkspace(id: number) {
    const res = await fetch(`/api/seo-agent/clients/${id}`);
    if (res.ok) setWorkspace(await res.json());
  }

  useEffect(() => {
    if (selectedId) loadWorkspace(selectedId);
  }, [selectedId]);

  async function runJob(jobType: string, extra: Record<string, unknown> = {}) {
    if (!selectedId) return;
    setBusy(jobType);
    try {
      await fetch(`/api/seo-agent/clients/${selectedId}/jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobType, ...extra }),
      });
      await loadWorkspace(selectedId);
    } finally {
      setBusy(null);
    }
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-white border border-slate-200 rounded-xl">
        <h1 className="text-xl font-bold text-slate-900">Staff SEO + AEO Workspace</h1>
        <p className="mt-2 text-sm text-rose-600">{error}</p>
        <Link href="/portal/login" className="inline-block mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">
          Portal Login
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff: SEO + AEO Content Operations</h1>
          <p className="text-sm text-slate-600">Run KB crawls, topic discovery, article generation, visibility checks, and reports.</p>
        </div>
        <select
          value={selectedId || ''}
          onChange={(e) => setSelectedId(Number(e.target.value))}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.business_name} ({c.plan_tier})
            </option>
          ))}
        </select>
      </div>

      {selectedId && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runJob('scrape_kb')}
            disabled={!!busy}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {busy === 'scrape_kb' ? 'Crawling...' : '1. Build Knowledge Base'}
          </button>
          <button
            onClick={() => runJob('find_topics')}
            disabled={!!busy}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {busy === 'find_topics' ? 'Finding...' : '2. Find Topics'}
          </button>
          <button
            onClick={() => runJob('write_article', { topicId: workspace?.topics?.[0]?.id || null })}
            disabled={!!busy}
            className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {busy === 'write_article' ? 'Writing...' : '3. Generate AEO Article'}
          </button>
          <button
            onClick={() => runJob('visibility_check')}
            disabled={!!busy}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {busy === 'visibility_check' ? 'Checking...' : '4. Run AI Visibility Check'}
          </button>
          <button
            onClick={() => runJob('generate_report')}
            disabled={!!busy}
            className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-semibold disabled:opacity-50"
          >
            {busy === 'generate_report' ? 'Generating...' : '5. Generate PDF/DOCX Report'}
          </button>
        </div>
      )}

      {workspace && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 bg-white border border-slate-200 rounded-xl">
            <h2 className="font-bold text-slate-900 mb-2">Topic Ideas ({workspace.topics.length})</h2>
            <ul className="space-y-2 text-sm">
              {workspace.topics.slice(0, 8).map((t) => (
                <li key={t.id} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-800">{t.topic_title}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{t.status}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 bg-white border border-slate-200 rounded-xl">
            <h2 className="font-bold text-slate-900 mb-2">Articles ({workspace.articles.length})</h2>
            <ul className="space-y-2 text-sm">
              {workspace.articles.map((a) => (
                <li key={a.id} className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-slate-800 font-medium">{a.title}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{a.status}</span>
                    <a
                      href={`/api/seo-agent/clients/${selectedId}/download?type=article&id=${a.id}&format=docx`}
                      className="text-xs text-emerald-700 font-semibold underline"
                    >
                      DOCX
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
