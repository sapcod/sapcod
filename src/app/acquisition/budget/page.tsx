'use client';

import React, { useState, useEffect } from 'react';

interface BudgetItem {
  id: string;
  category: string;
  plannedAmount: number;
  actualAmount: number;
  remainingAmount: number;
  purpose: string;
  notes?: string;
  currency: string;
}

export default function BudgetPage() {
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [totalPlanned, setTotalPlanned] = useState(5000);
  const [totalActual, setTotalActual] = useState(0);
  const [remaining, setRemaining] = useState(5000);
  const [spendCap, setSpendCap] = useState(5000);
  const [isExceeded, setIsExceeded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<BudgetItem | null>(null);
  const [formActual, setFormActual] = useState(0);
  const [formNotes, setFormNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBudget = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/budget');
      const data = await res.json();
      if (data.success) {
        setItems(data.items || []);
        setTotalPlanned(data.totalPlanned);
        setTotalActual(data.totalActual);
        setRemaining(data.remaining);
        setSpendCap(data.spendCap || 5000);
        setIsExceeded(data.isExceeded);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBudget();
  }, []);

  const openEditModal = (item: BudgetItem) => {
    setSelectedItem(item);
    setFormActual(item.actualAmount);
    setFormNotes(item.notes || '');
    setEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/acquisition/budget', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          actualAmount: formActual,
          notes: formNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setEditModalOpen(false);
        loadBudget();
      } else {
        alert(data.error || 'Failed to update budget item');
      }
    } catch (err) {
      alert('Error updating budget');
    } finally {
      setSubmitting(false);
    }
  };

  const percentUsed = Math.min(100, Math.round((totalActual / spendCap) * 100));

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Monthly Acquisition Budget &amp; Spend Guard</h1>
          <p>Founder-led ₹0 to ₹5,000 monthly operational cost cap tracker</p>
        </div>
      </header>

      <div className="acq-content">
        {/* Budget Enforcement Alert */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: `4px solid ${isExceeded ? '#ef4444' : percentUsed > 80 ? '#f59e0b' : '#10b981'}`,
            background: isExceeded
              ? 'rgba(239, 68, 68, 0.08)'
              : 'rgba(16, 185, 129, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: isExceeded ? '#ef4444' : '#10b981',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              <i className={isExceeded ? 'fas fa-triangle-exclamation' : 'fas fa-lock'}></i>
            </div>
            <div style={{ flex: 1 }}>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Strict Operational Rule: ₹5,000 Monthly Out-of-Pocket Cap
              </h4>
              <p
                style={{
                  margin: '4px 0 10px',
                  fontSize: '0.82rem',
                  color: '#94a3b8',
                  lineHeight: 1.5,
                }}
              >
                No paid ads, no expensive outreach tools, no upfront agency retainers. Acquisition relies on high-touch direct founder outreach, community participation, and proven code proof.
              </p>

              {/* Progress Meter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    flex: 1,
                    height: '10px',
                    background: 'rgba(255,255,255,0.08)',
                    borderRadius: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${percentUsed}%`,
                      background: isExceeded
                        ? '#ef4444'
                        : percentUsed > 80
                        ? '#f59e0b'
                        : 'linear-gradient(90deg, #0284c7, #10b981)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#fff' }}>
                  {percentUsed}% Spent (₹{totalActual.toLocaleString()} / ₹{spendCap.toLocaleString()})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Metric Cards */}
        <div className="acq-grid-4">
          <div className="acq-card">
            <div className="acq-stat-lbl">Monthly Spend Cap</div>
            <div className="acq-stat-val" style={{ color: '#fff' }}>
              ₹{spendCap.toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-blue">Hard Founder Limit</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Planned Allocation</div>
            <div className="acq-stat-val" style={{ color: '#38bdf8' }}>
              ₹{totalPlanned.toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Across 5 Core Categories</span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Actual Spent</div>
            <div className="acq-stat-val" style={{ color: isExceeded ? '#ef4444' : '#fbbf24' }}>
              ₹{totalActual.toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span className={`acq-badge ${isExceeded ? 'acq-badge-red' : 'acq-badge-amber'}`}>
                {isExceeded ? 'Cap Exceeded!' : `${100 - percentUsed}% Buffer Left`}
              </span>
            </div>
          </div>

          <div className="acq-card">
            <div className="acq-stat-lbl">Remaining Runway</div>
            <div className="acq-stat-val" style={{ color: '#34d399' }}>
              ₹{remaining.toLocaleString()}
            </div>
            <div className="acq-stat-sub">
              <span className="acq-badge acq-badge-green">Available to deploy</span>
            </div>
          </div>
        </div>

        {/* Category Breakdown Table */}
        <div className="acq-card">
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-list-check" style={{ color: '#38bdf8' }}></i> Monthly Budget Allocation
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Current billing month
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
              <i className="fas fa-spinner fa-spin fa-2x"></i>
              <p style={{ marginTop: '10px' }}>Loading budget data...</p>
            </div>
          ) : (
            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Purpose / Scope</th>
                    <th>Planned</th>
                    <th>Actual Spent</th>
                    <th>Remaining</th>
                    <th>Utilization</th>
                    <th>Notes</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => {
                    const catRemain = Math.max(0, it.plannedAmount - it.actualAmount);
                    const catPercent = Math.min(100, Math.round((it.actualAmount / (it.plannedAmount || 1)) * 100));
                    return (
                      <tr key={it.id}>
                        <td style={{ fontWeight: 800, color: '#fff' }}>{it.category}</td>
                        <td style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{it.purpose}</td>
                        <td style={{ fontWeight: 700 }}>₹{it.plannedAmount.toLocaleString()}</td>
                        <td style={{ fontWeight: 700, color: it.actualAmount > it.plannedAmount ? '#f87171' : '#fbbf24' }}>
                          ₹{it.actualAmount.toLocaleString()}
                        </td>
                        <td style={{ fontWeight: 700, color: '#34d399' }}>₹{catRemain.toLocaleString()}</td>
                        <td style={{ width: '120px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <div
                              style={{
                                flex: 1,
                                height: '6px',
                                background: 'rgba(255,255,255,0.1)',
                                borderRadius: '4px',
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${catPercent}%`,
                                  height: '100%',
                                  background: catPercent > 100 ? '#ef4444' : '#38bdf8',
                                }}
                              />
                            </div>
                            <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>{catPercent}%</span>
                          </div>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{it.notes || '-'}</td>
                        <td>
                          <button
                            type="button"
                            className="acq-btn-secondary"
                            style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                            onClick={() => openEditModal(it)}
                          >
                            <i className="fas fa-edit"></i> Edit Spend
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Edit Budget Modal */}
      {editModalOpen && selectedItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 999,
            padding: '20px',
          }}
        >
          <div
            className="acq-card"
            style={{
              width: '100%',
              maxWidth: '480px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-receipt" style={{ color: '#38bdf8' }}></i> Log Expense: {selectedItem.category}
              </h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: '1.2rem',
                  cursor: 'pointer',
                }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleUpdate}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Category Purpose
                </label>
                <div style={{ fontSize: '0.84rem', color: '#cbd5e1', padding: '6px 0' }}>
                  {selectedItem.purpose}
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Actual Amount Spent (INR) *
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={formActual}
                  onChange={(e) => setFormActual(parseFloat(e.target.value) || 0)}
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '1rem',
                    fontWeight: 700,
                  }}
                />
                <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
                  Planned budget: ₹{selectedItem.plannedAmount.toLocaleString()}
                </span>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Expense Notes / Invoices
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="e.g. Purchased 80 Upwork Connects for custom strategy proposal bids"
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className="acq-btn-secondary"
                  onClick={() => setEditModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="acq-btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Updating...' : 'Update Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

