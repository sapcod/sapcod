'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface SeoClient {
  id: number;
  organization_id: string;
  business_name: string;
  website_url: string;
  plan_tier: string;
  billing_cycle: string;
  base_monthly_price_inr: number;
  applied_discount_pct: number;
  assigned_staff_id: string | null;
  status: string;
}

interface PlanRow {
  slug: string;
  name: string;
  base_monthly_inr: number;
  setup_fee_inr: number;
  discount_3m_pct: number;
  discount_6m_pct: number;
  discount_12m_pct: number;
}

interface JobRow {
  id: number;
  business_name: string;
  job_type: string;
  status: string;
  progress_message: string;
  created_at: string;
}

export default function AdminSeoAgentPage() {
  const [clients, setClients] = useState<SeoClient[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [newClient, setNewClient] = useState({
    businessName: '',
    websiteUrl: '',
    organizationId: '',
    industry: '',
    planTier: 'starter',
    billingCycle: '12_months',
    assignedStaffId: '',
  });
  const [creating, setCreating] = useState(false);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [cRes, aRes] = await Promise.all([
        fetch('/api/seo-agent/clients'),
        fetch('/api/seo-agent/admin/plans'),
      ]);
      if (!cRes.ok || !aRes.ok) {
        setError('Admin/Manager authentication required. Please sign in to the portal.');
        setLoading(false);
        return;
      }
      const cData = await cRes.json();
      const aData = await aRes.json();
      setClients(cData.clients || []);
      setPlans(aData.plans || []);
      setJobs(aData.jobs || []);
    } catch {
      setError('Failed to load Admin SEO Agent dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateClient(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/seo-agent/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newClient),
      });
      if (res.ok) {
        setNewClient({
          businessName: '',
          websiteUrl: '',
          organizationId: '',
          industry: '',
          planTier: 'starter',
          billingCycle: '12_months',
          assignedStaffId: '',
        });
        await loadAll();
      }
    } finally {
      setCreating(false);
    }
  }

  const totalMrr = clients.reduce((sum, c) => {
    const eff = Number(c.base_monthly_price_inr) * (1 - Number(c.applied_discount_pct) / 100);
    return sum + eff;
  }, 0);

  if (loading) {
    return <div className="p-8 text-slate-600">Loading Admin SEO + AEO Console...</div>;
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto my-12 p-6 bg-white border border-slate-200 rounded-xl">
        <h1 className="text-xl font-bold text-slate-900">Admin SEO + AEO Console</h1>
        <p className="mt-2 text-sm text-rose-600">{error}</p>
        <Link href="/portal/login" className="inline-block mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">
          Go to Portal Login
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin: SEO + AI Search (AEO/GEO) Agent</h1>
          <p className="text-sm text-slate-600">Manage multi-tenant clients, term discounts, quotas, and job logs.</p>
        </div>
        <div className="flex gap-3">
          <Link href="/staff/seo-agent" className="px-4 py-2 bg-slate-100 text-slate-800 rounded-lg text-sm font-semibold border border-slate-200">
            Staff Workspace
          </Link>
          <Link href="/seo-ai-content" className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-semibold">
            Public Pricing Page
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">Active SEO Clients</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{clients.length}</div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">Effective Monthly MRR</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">₹{Math.round(totalMrr).toLocaleString('en-IN')}</div>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="text-xs font-semibold uppercase text-slate-500">Recent AI Jobs</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{jobs.length}</div>
        </div>
      </div>

      {/* Create Client */}
      <form onSubmit={handleCreateClient} className="p-6 bg-white border border-slate-200 rounded-xl space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Onboard New SEO + AEO Client</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="Business Name"
            value={newClient.businessName}
            onChange={(e) => setNewClient({ ...newClient, businessName: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            required
            placeholder="Website URL (https://...)"
            value={newClient.websiteUrl}
            onChange={(e) => setNewClient({ ...newClient, websiteUrl: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            required
            placeholder="Client User ID or Email (org_id)"
            value={newClient.organizationId}
            onChange={(e) => setNewClient({ ...newClient, organizationId: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            placeholder="Industry"
            value={newClient.industry}
            onChange={(e) => setNewClient({ ...newClient, industry: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <select
            value={newClient.planTier}
            onChange={(e) => setNewClient({ ...newClient, planTier: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="starter">Starter (₹11,999/mo)</option>
            <option value="growth">Growth (₹21,999/mo)</option>
            <option value="authority">Authority (₹34,999/mo)</option>
          </select>
          <select
            value={newClient.billingCycle}
            onChange={(e) => setNewClient({ ...newClient, billingCycle: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="1_month">1 Month (0% off)</option>
            <option value="3_months">3 Months (10% off)</option>
            <option value="6_months">6 Months (20% off)</option>
            <option value="12_months">12 Months (40% off)</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
        >
          {creating ? 'Creating...' : 'Create SEO Client'}
        </button>
      </form>

      {/* Plans Table */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-900 mb-3">Term-Based Pricing Plans</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2">Plan</th>
              <th className="py-2">Base Monthly</th>
              <th className="py-2">Setup Fee</th>
              <th className="py-2">3m / 6m / 12m Discounts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {plans.map((p) => (
              <tr key={p.slug}>
                <td className="py-2.5 font-semibold text-slate-900">{p.name}</td>
                <td className="py-2.5">₹{Number(p.base_monthly_inr).toLocaleString('en-IN')}</td>
                <td className="py-2.5">₹{Number(p.setup_fee_inr).toLocaleString('en-IN')}</td>
                <td className="py-2.5">
                  {p.discount_3m_pct}% / {p.discount_6m_pct}% / {p.discount_12m_pct}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Clients & Jobs */}
      <div className="p-6 bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <h2 className="text-lg font-bold text-slate-900 mb-3">Recent Background Jobs (`seo_jobs`)</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2">Client</th>
              <th className="py-2">Job</th>
              <th className="py-2">Status</th>
              <th className="py-2">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.map((j) => (
              <tr key={j.id}>
                <td className="py-2 font-medium text-slate-900">{j.business_name}</td>
                <td className="py-2 font-mono text-xs">{j.job_type}</td>
                <td className="py-2">
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">
                    {j.status}
                  </span>
                </td>
                <td className="py-2 text-slate-600">{j.progress_message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
