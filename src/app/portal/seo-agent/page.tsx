'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function ClientPortalSeoAgentPage() {
  const [clientId, setClientId] = useState<number | null>(null);
  const [data, setData] = useState<{
    client: { business_name: string; plan_tier: string; billing_cycle: string };
    knowledgeBase: { raw_summary_md: string; approved_by_client: number } | null;
    articles: { id: number; title: string; status: string; revision_count: number; max_revisions: number }[];
    visibilityChecks: { id: number; client_mentioned: number; client_cited: number; check_date: string }[];
    reports: { id: number; period_label: string; summary_text: string }[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadClient() {
    try {
      const cRes = await fetch('/api/seo-agent/clients');
      if (!cRes.ok) {
        setError('Please sign in to your Client Portal to view your SEO + AEO workspace.');
        return;
      }
      const cData = await cRes.json();
      const first = cData.clients?.[0];
      if (!first) {
        setError('No active SEO + AEO retainer found for your account.');
        return;
      }
      setClientId(first.id);
      const wRes = await fetch(`/api/seo-agent/clients/${first.id}`);
      if (wRes.ok) setData(await wRes.json());
    } catch {
      setError('Failed to load SEO + AEO portal.');
    }
  }

  useEffect(() => {
    loadClient();
  }, []);

  async function handleArticleAction(articleId: number, action: 'approve' | 'request_changes') {
    if (!clientId) return;
    const res = await fetch(`/api/seo-agent/clients/${clientId}/articles/${articleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || 'Action failed');
    }
    await loadClient();
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-white border border-slate-200 rounded-xl">
        <h1 className="text-xl font-bold text-slate-900">Client SEO + AEO Portal</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link href="/portal/login" className="inline-block mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-slate-600">Loading your SEO + AEO Portal...</div>;
  }

  const totalChecks = data.visibilityChecks.length;
  const mentionedCount = data.visibilityChecks.filter((v) => v.client_mentioned === 1).length;
  const mentionPct = totalChecks > 0 ? Math.round((mentionedCount / totalChecks) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          {data.client.business_name} — SEO + AI Search Portal
        </h1>
        <p className="text-sm text-slate-600">
          Plan: <strong className="uppercase">{data.client.plan_tier}</strong> · Billing: {data.client.billing_cycle.replace('_', ' ')}
        </p>
      </div>

      {/* Visibility Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">Articles Delivered</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{data.articles.length}</div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">AI Mention Rate</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{mentionPct}%</div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">Monthly Reports</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{data.reports.length}</div>
        </div>
      </div>

      {/* Articles */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Your Articles (1 Consolidated Revision Round Included)</h2>
        {data.articles.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="font-semibold text-slate-900">{a.title}</div>
              <div className="text-xs text-slate-500">
                Status: {a.status} · Revisions used: {a.revision_count}/{a.max_revisions}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`/api/seo-agent/clients/${clientId}/download?type=article&id=${a.id}&format=docx`}
                className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-semibold border border-slate-200"
              >
                Download DOCX
              </a>
              <a
                href={`/api/seo-agent/clients/${clientId}/download?type=article&id=${a.id}&format=txt`}
                className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-semibold border border-slate-200"
              >
                Download TXT
              </a>
              {a.status !== 'approved' && a.status !== 'published' && (
                <>
                  <button
                    onClick={() => handleArticleAction(a.id, 'approve')}
                    className="px-3 py-1.5 bg-emerald-700 text-white rounded text-xs font-semibold"
                  >
                    Approve Draft
                  </button>
                  {a.revision_count < a.max_revisions && (
                    <button
                      onClick={() => handleArticleAction(a.id, 'request_changes')}
                      className="px-3 py-1.5 bg-amber-100 text-amber-900 rounded text-xs font-semibold border border-amber-300"
                    >
                      Request 1 Revision
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Reports */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Monthly Progress Reports</h2>
        {data.reports.map((r) => (
          <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="font-semibold text-slate-900">{r.period_label}</div>
              <div className="text-xs text-slate-600 max-w-2xl">{r.summary_text}</div>
            </div>
            <div className="flex gap-2">
              <a
                href={`/api/seo-agent/clients/${clientId}/download?type=report&id=${r.id}&format=pdf`}
                className="px-3 py-1.5 bg-slate-900 text-white rounded text-xs font-semibold"
              >
                Download PDF
              </a>
              <a
                href={`/api/seo-agent/clients/${clientId}/download?type=report&id=${r.id}&format=docx`}
                className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded text-xs font-semibold border border-slate-200"
              >
                Download DOCX
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
