'use client';

import React, { useState, useEffect } from 'react';
import { PortfolioProject } from '@/lib/portfolio-data';
import { getInitialDemoStateForProject } from '@/lib/demo-runtime/interactive-demo-fixtures';
import '@/styles/interactive-demos.css';

interface InteractiveAppRendererProps {
  project: PortfolioProject;
  onSimulateOutboxUpdate?: () => void;
}

export default function InteractiveAppRenderer({ project, onSimulateOutboxUpdate }: InteractiveAppRendererProps) {
  const [appState, setAppState] = useState<any>(() => getInitialDemoStateForProject(project.slug));
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Load existing state from session
  useEffect(() => {
    let mounted = true;
    async function loadState() {
      try {
        const res = await fetch(`/api/demo/interactive?slug=${project.slug}`);
        if (res.ok) {
          const data = await res.json();
          if (mounted && data.appState) {
            setAppState(data.appState);
          }
        }
      } catch {
        // Fallback to local fixtures
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadState();
    return () => { mounted = false; };
  }, [project.slug]);

  const dispatchAction = async (action: string, payload: Record<string, unknown> = {}) => {
    setActionPending(true);
    setFeedbackMsg(null);
    try {
      const res = await fetch('/api/demo/interactive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectSlug: project.slug,
          action,
          payload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.appState) {
          setAppState(data.appState);
        }
        setFeedbackMsg(`Action "${action}" processed in sandboxed memory.`);
        if (onSimulateOutboxUpdate) {
          onSimulateOutboxUpdate();
        }
      }
    } catch {
      setFeedbackMsg('Simulated action error.');
    } finally {
      setActionPending(false);
    }
  };

  if (loading) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Initializing application workspace...</div>;
  }

  // 1. OmniCore ERP
  if (project.slug === 'omni-core-erp') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div className="demo-badge-info" style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Inventory Valuation</span></div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#34d399' }}>${appState.totalValuationUsd?.toLocaleString()}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Active POs</span></div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#38bdf8' }}>{appState.purchaseOrders?.length || 0}</div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Warehouse Inventory Tracking</h3>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead>
                <tr><th>SKU</th><th>Item Name</th><th>Units in Stock</th><th>Unit Cost</th><th>Status</th></tr>
              </thead>
              <tbody>
                {appState.inventory?.map((inv: any) => (
                  <tr key={inv.id}>
                    <td><code>{inv.sku}</code></td>
                    <td>{inv.name}</td>
                    <td><strong style={{ color: inv.stock <= inv.reorderLevel ? '#f87171' : '#f8fafc' }}>{inv.stock}</strong></td>
                    <td>${inv.unitCost}</td>
                    <td>
                      <span className={`adm-badge ${inv.stock <= inv.reorderLevel ? 'adm-badge-revoked' : 'adm-badge-active'}`}>
                        {inv.stock <= inv.reorderLevel ? 'REORDER REQUIRED' : 'NOMINAL'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Purchase Order Requisitions</h3>
            <button
              onClick={() => dispatchAction('CREATE_PO', { supplier: 'Apex Photonics Ltd', qty: 35 })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Generate &amp; Dispatch PO
            </button>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>PO ID</th><th>Supplier</th><th>Units</th><th>Total Cost</th><th>Status</th></tr></thead>
              <tbody>
                {appState.purchaseOrders?.map((po: any) => (
                  <tr key={po.id}>
                    <td><code>{po.id}</code></td>
                    <td>{po.supplier}</td>
                    <td>{po.itemsCount}</td>
                    <td>${po.totalCost?.toLocaleString()}</td>
                    <td><span className="adm-badge adm-badge-active">{po.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 2. PulsePeople HRMS
  if (project.slug === 'pulse-people-hrms') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Headcount</span></div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc' }}>{appState.employees?.length || 0} Employees</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Monthly Payroll</span></div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#38bdf8' }}>${appState.monthlyPayrollUsd?.toLocaleString()}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Payroll Status</span></div>
            <div style={{ fontSize: 18, fontWeight: 700, color: appState.payrollStatus === 'PROCESSED' ? '#34d399' : '#fbbf24' }}>
              {appState.payrollStatus}
            </div>
            {appState.payrollStatus !== 'PROCESSED' && (
              <button
                onClick={() => dispatchAction('EXECUTE_PAYROLL')}
                disabled={actionPending}
                className="idemo-btn idemo-btn-success"
                style={{ marginTop: 8 }}
              >
                Disburse Payroll Run
              </button>
            )}
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header"><h3 className="idemo-title">Leave Approvals &amp; Time-Off</h3></div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Request ID</th><th>Employee</th><th>Type</th><th>Duration</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {appState.leaveRequests?.map((lr: any) => (
                  <tr key={lr.id}>
                    <td><code>{lr.id}</code></td>
                    <td>{lr.employeeName}</td>
                    <td>{lr.type}</td>
                    <td>{lr.days} Day(s)</td>
                    <td><span className={`adm-badge ${lr.status === 'APPROVED' ? 'adm-badge-active' : 'adm-badge-paused'}`}>{lr.status}</span></td>
                    <td>
                      {lr.status === 'PENDING' ? (
                        <button
                          onClick={() => dispatchAction('APPROVE_LEAVE', { requestId: lr.id })}
                          disabled={actionPending}
                          className="idemo-btn idemo-btn-success"
                        >
                          Approve
                        </button>
                      ) : (
                        <span style={{ color: '#64748b', fontSize: 12 }}>Resolved</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 3. TaskFlow Sprint OS
  if (project.slug === 'taskflow-sprint-os') {
    const columns = [
      { id: 'todo', label: 'To Do' },
      { id: 'in_progress', label: 'In Progress' },
      { id: 'review', label: 'In Review' },
      { id: 'done', label: 'Completed' },
    ];
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0f172a', padding: '14px 20px', borderRadius: 8 }}>
          <div>
            <h3 style={{ margin: 0, color: '#f8fafc', fontSize: 16 }}>{appState.sprintName}</h3>
            <span style={{ color: '#94a3b8', fontSize: 13 }}>{appState.daysRemaining} days remaining in cycle</span>
          </div>
          <button
            onClick={() => dispatchAction('CREATE_TASK', { title: 'Implement WebSocket heartbeat retry backoff', points: 5 })}
            disabled={actionPending}
            className="idemo-btn idemo-btn-primary"
          >
            + New User Story
          </button>
        </div>

        <div className="idemo-kanban-grid">
          {columns.map((col) => (
            <div key={col.id} className="idemo-kanban-col">
              <div className="idemo-kanban-header">
                <span>{col.label}</span>
                <span>{appState.tasks?.filter((t: any) => t.column === col.id).length}</span>
              </div>
              {appState.tasks?.filter((t: any) => t.column === col.id).map((task: any) => (
                <div key={task.id} className="idemo-task-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <code style={{ fontSize: 11, color: '#38bdf8' }}>{task.id}</code>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>{task.points} pts</span>
                  </div>
                  <div style={{ fontWeight: 600, marginBottom: 8 }}>{task.title}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: '#cbd5e1' }}>👤 {task.assignee}</span>
                    {col.id !== 'done' && (
                      <button
                        onClick={() => {
                          const nextCol = col.id === 'todo' ? 'in_progress' : col.id === 'in_progress' ? 'review' : 'done';
                          dispatchAction('MOVE_TASK', { taskId: task.id, newColumn: nextCol });
                        }}
                        className="idemo-btn idemo-btn-primary"
                        style={{ padding: '2px 8px', fontSize: 11 }}
                      >
                        Advance →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. Lumina Pine Suite
  if (project.slug === 'lumina-pine-suite') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Asset &amp; Timeframe</span></div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc' }}>{appState.activeSymbol} ({appState.timeframe})</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">SuperTrend Regimes</span></div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#34d399' }}>🟢 {appState.currentIndicators?.supertrend}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">EMA 20 / 50 Convergence</span></div>
            <div style={{ fontSize: 16, fontFamily: 'monospace', color: '#cbd5e1' }}>
              EMA20: ${appState.currentIndicators?.ema20} | EMA50: ${appState.currentIndicators?.ema50}
            </div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Algorithmic Confluence Signals</h3>
            <button
              onClick={() => dispatchAction('TRIGGER_ALERT', { signalType: 'STRONG_BUY', price: 93450 })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              Trigger Signal Webhook
            </button>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Time</th><th>Signal Type</th><th>Trigger Price</th><th>RSI (14)</th><th>Notes</th></tr></thead>
              <tbody>
                {appState.signals?.map((s: any) => (
                  <tr key={s.id}>
                    <td><code>{s.timestamp}</code></td>
                    <td><span className="adm-badge adm-badge-active">{s.type}</span></td>
                    <td><strong>${s.price?.toLocaleString()}</strong></td>
                    <td>{s.rsi}</td>
                    <td style={{ color: '#94a3b8' }}>{s.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 5. TradeCraft Analytics
  if (project.slug === 'tradecraft-analytics-journal') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Win Rate</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#34d399' }}>{appState.metrics?.winRatePct}%</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Profit Factor</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#38bdf8' }}>{appState.metrics?.profitFactor}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Realized Net PnL</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: appState.metrics?.totalClosedPnL >= 0 ? '#34d399' : '#f87171' }}>
              +${appState.metrics?.totalClosedPnL?.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Quantitative Trade Journal</h3>
            <button
              onClick={() => dispatchAction('LOG_TRADE', { symbol: 'MSFT', direction: 'LONG', pnlUsd: 1120, returnPct: 3.8, riskReward: '1:3.0' })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Log Execution
            </button>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Trade ID</th><th>Symbol</th><th>Side</th><th>PnL (USD)</th><th>Return %</th><th>R:R</th><th>Status</th></tr></thead>
              <tbody>
                {appState.trades?.map((t: any) => (
                  <tr key={t.id}>
                    <td><code>{t.id}</code></td>
                    <td><strong>{t.symbol}</strong></td>
                    <td><span className="adm-badge adm-badge-active">{t.direction}</span></td>
                    <td style={{ color: t.pnlUsd >= 0 ? '#34d399' : '#f87171', fontWeight: 600 }}>
                      {t.pnlUsd >= 0 ? `+$${t.pnlUsd}` : `-$${Math.abs(t.pnlUsd)}`}
                    </td>
                    <td>{t.returnPct}%</td>
                    <td>{t.riskReward}</td>
                    <td>{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 6. MatrixCompute Cluster
  if (project.slug === 'backtest-matrix-cluster') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Cluster Nodes</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#38bdf8' }}>{appState.activeNodes} Cores Online</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Combinations Tested</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#f8fafc' }}>{appState.totalCombinationsTested?.toLocaleString()}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Top Sharpe Ratio</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#34d399' }}>{appState.topSharpeRatio}</div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Parameter Optimization Matrix</h3>
            <button
              onClick={() => dispatchAction('RUN_OPTIMIZATION')}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              🚀 Run Multi-Core Sweep (+3,600 Iterations)
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginTop: 10 }}>
            <div style={{ background: '#1e293b', padding: 14, borderRadius: 6 }}>
              <div style={{ color: '#94a3b8', fontSize: 12 }}>Optimal Fast EMA</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc' }}>{appState.bestParameters?.fastEma} periods</div>
            </div>
            <div style={{ background: '#1e293b', padding: 14, borderRadius: 6 }}>
              <div style={{ color: '#94a3b8', fontSize: 12 }}>Optimal Slow EMA</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc' }}>{appState.bestParameters?.slowEma} periods</div>
            </div>
            <div style={{ background: '#1e293b', padding: 14, borderRadius: 6 }}>
              <div style={{ color: '#94a3b8', fontSize: 12 }}>ATR Trailing Multiplier</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc' }}>{appState.bestParameters?.atrMultiplier}x</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 7. HyperStore Headless E-Commerce
  if (project.slug === 'hyperstore-headless-ecom') {
    const subtotal = appState.cart?.reduce((acc: number, item: any) => acc + (item.price * item.qty), 0) || 0;
    const discount = appState.discountCodeApplied ? Math.round(subtotal * 0.15) : 0;
    const total = subtotal - discount;

    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Shopping Cart Checkout</h3>
            {appState.orderPlaced && <span className="adm-badge adm-badge-active">PAID ({appState.orderNumber})</span>}
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Item</th><th>Unit Price</th><th>Quantity</th><th>Total</th></tr></thead>
              <tbody>
                {appState.cart?.map((i: any) => (
                  <tr key={i.id}>
                    <td><strong>{i.name}</strong></td>
                    <td>${i.price}</td>
                    <td>{i.qty}</td>
                    <td>${i.price * i.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <div>
              {!appState.discountCodeApplied ? (
                <button
                  onClick={() => dispatchAction('APPLY_DISCOUNT', { code: 'SAPCOD15' })}
                  disabled={actionPending}
                  className="idemo-btn idemo-btn-primary"
                >
                  Apply 15% VIP Coupon
                </button>
              ) : (
                <span style={{ color: '#34d399', fontSize: 13 }}>✓ VIP Promo Code Applied: 15% Off</span>
              )}
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>Subtotal: ${subtotal}</div>
              {discount > 0 && <div style={{ fontSize: 13, color: '#34d399' }}>Discount: -${discount}</div>}
              <div style={{ fontSize: 20, fontWeight: 700, color: '#f8fafc', marginTop: 4 }}>Total: ${total}</div>
              {!appState.orderPlaced ? (
                <button
                  onClick={() => dispatchAction('CHECKOUT')}
                  disabled={actionPending}
                  className="idemo-btn idemo-btn-success"
                  style={{ marginTop: 10 }}
                >
                  💳 Air-Gapped Stripe Checkout
                </button>
              ) : (
                <div style={{ color: '#34d399', fontSize: 13, marginTop: 8 }}>Order completed! Webhook dispatched.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 8. ScheduleLux Booking
  if (project.slug === 'schedulux-booking-system') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-card">
          <div className="idemo-card-header"><h3 className="idemo-title">Executive Appointment Booking</h3></div>
          <p style={{ color: '#94a3b8', fontSize: 13 }}>Selected Service: <strong>{appState.selectedService}</strong></p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '16px 0' }}>
            {appState.availableSlots?.map((slot: string) => (
              <button
                key={slot}
                onClick={() => dispatchAction('BOOK_SLOT', { time: slot })}
                disabled={actionPending}
                className="idemo-btn idemo-btn-primary"
              >
                📅 Book {slot}
              </button>
            ))}
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header"><h3 className="idemo-title">Confirmed Schedule</h3></div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Booking ID</th><th>Client</th><th>Service</th><th>Time</th><th>Status</th></tr></thead>
              <tbody>
                {appState.bookedAppointments?.map((b: any) => (
                  <tr key={b.id}>
                    <td><code>{b.id}</code></td>
                    <td>{b.clientName}</td>
                    <td>{b.service}</td>
                    <td>{b.time}</td>
                    <td><span className="adm-badge adm-badge-active">{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 9. VaultPortal B2B
  if (project.slug === 'vaultportal-client-collab') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Encrypted B2B Client Document Vault</h3>
            <button
              onClick={() => dispatchAction('UPLOAD_FILE', { title: 'Q4 SOC 2 Evidence Matrix.pdf', category: 'Compliance', sizeKb: 1420 })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Upload Encrypted File
            </button>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Document Title</th><th>Category</th><th>Size</th><th>Uploaded</th><th>Security Tier</th></tr></thead>
              <tbody>
                {appState.documents?.map((d: any) => (
                  <tr key={d.id}>
                    <td>📄 <strong>{d.title}</strong></td>
                    <td>{d.category}</td>
                    <td>{d.sizeKb} KB</td>
                    <td>{d.uploadedAt}</td>
                    <td><span className="adm-badge adm-badge-active">{d.securityTier}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 10. EnterprisePrime Corporate Hub
  if (project.slug === 'enterpriseprime-corp-hub') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Company Announcements</h3>
            <button
              onClick={() => dispatchAction('POST_ANNOUNCEMENT', { text: 'New Cloud Security Policy effective immediately across all repos' })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Broadcast Notice
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {appState.announcements?.map((a: any) => (
              <div key={a.id} style={{ background: '#1e293b', padding: '12px 16px', borderRadius: 6, display: 'flex', justifyContent: 'space-between' }}>
                <span>📢 {a.text}</span>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{a.date}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header"><h3 className="idemo-title">Internal Knowledge Articles</h3></div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Article</th><th>Author</th><th>Tag</th><th>Views</th></tr></thead>
              <tbody>
                {appState.articles?.map((art: any) => (
                  <tr key={art.id}>
                    <td>📚 <strong>{art.title}</strong></td>
                    <td>{art.author}</td>
                    <td><span className="adm-badge adm-badge-active">{art.tag}</span></td>
                    <td>{art.views} views</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // 11. FieldForce Service Mobile (Mobile Frame)
  if (project.slug === 'fieldforce-service-app') {
    return (
      <div className="idemo-mobile-shell-wrap">
        <div className="idemo-mobile-frame">
          <div className="idemo-mobile-notch" />
          <div className="idemo-mobile-screen">
            <div className="idemo-mobile-header">
              <span>FieldForce Dispatch</span>
              <span className="adm-badge adm-badge-active">GPS ACTIVE</span>
            </div>
            {feedbackMsg && <div style={{ fontSize: 11, color: '#38bdf8' }}>✓ {feedbackMsg}</div>}
            <div style={{ fontSize: 13, color: '#94a3b8' }}>Active Assigned Work Orders:</div>
            {appState.dispatches?.map((job: any) => (
              <div key={job.id} style={{ background: '#1e293b', padding: 12, borderRadius: 8, fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <code style={{ color: '#38bdf8' }}>{job.id}</code>
                  <span className={`adm-badge ${job.status === 'COMPLETED' ? 'adm-badge-active' : 'adm-badge-paused'}`}>{job.status}</span>
                </div>
                <div style={{ fontWeight: 600, color: '#ffffff' }}>{job.clientName}</div>
                <div style={{ color: '#94a3b8', margin: '4px 0' }}>📍 {job.address}</div>
                <div style={{ color: '#cbd5e1' }}>Issue: {job.issue}</div>
                {job.status !== 'COMPLETED' && (
                  <button
                    onClick={() => dispatchAction('COMPLETE_DISPATCH', { jobId: job.id })}
                    disabled={actionPending}
                    className="idemo-btn idemo-btn-success"
                    style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}
                  >
                    Complete &amp; Sign
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 12. ZenithFit Mobile (Mobile Frame)
  if (project.slug === 'zenith-wellness-mobile') {
    return (
      <div className="idemo-mobile-shell-wrap">
        <div className="idemo-mobile-frame">
          <div className="idemo-mobile-notch" />
          <div className="idemo-mobile-screen">
            <div className="idemo-mobile-header">
              <span>ZenithFit Daily Tracker</span>
              <span style={{ fontSize: 11, color: '#34d399' }}>Synced</span>
            </div>
            {feedbackMsg && <div style={{ fontSize: 11, color: '#38bdf8' }}>✓ {feedbackMsg}</div>}
            <div style={{ background: '#1e293b', padding: 12, borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: '#94a3b8' }}>Calories Burned</span>
                <strong>{appState.dailyCalories} / {appState.calorieTarget} kcal</strong>
              </div>
              <div className="adm-progress-bar-bg">
                <div className="adm-progress-bar-fill" style={{ width: `${Math.min((appState.dailyCalories / appState.calorieTarget) * 100, 100)}%`, background: '#3b82f6' }} />
              </div>
            </div>

            <div style={{ background: '#1e293b', padding: 12, borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>Hydration</div>
                <strong style={{ fontSize: 15, color: '#38bdf8' }}>💧 {appState.waterGlasses} Glasses</strong>
              </div>
              <button
                onClick={() => dispatchAction('LOG_WATER')}
                disabled={actionPending}
                className="idemo-btn idemo-btn-primary"
              >
                + Drink
              </button>
            </div>

            <div style={{ fontSize: 13, color: '#94a3b8' }}>Workout Log:</div>
            {appState.completedExercises?.map((ex: any, idx: number) => (
              <div key={idx} style={{ background: '#1e293b', padding: 10, borderRadius: 6, fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span>🏋️ {ex.name}</span>
                <span style={{ color: '#34d399' }}>{ex.sets} sets × {ex.reps}</span>
              </div>
            ))}
            <button
              onClick={() => dispatchAction('LOG_EXERCISE', { name: 'Dumbbell Hammer Curls' })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-secondary"
              style={{ justifyContent: 'center' }}
            >
              + Log Additional Set
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 13. DistribuX Wholesale Mobile (Mobile Frame)
  if (project.slug === 'distribux-mobile-ordering') {
    return (
      <div className="idemo-mobile-shell-wrap">
        <div className="idemo-mobile-frame">
          <div className="idemo-mobile-notch" />
          <div className="idemo-mobile-screen">
            <div className="idemo-mobile-header">
              <span>DistribuX B2B Reorder</span>
              <span className={`adm-badge ${appState.orderStatus === 'SUBMITTED' ? 'adm-badge-active' : 'adm-badge-paused'}`}>{appState.orderStatus}</span>
            </div>
            {feedbackMsg && <div style={{ fontSize: 11, color: '#38bdf8' }}>✓ {feedbackMsg}</div>}
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Order Requisition Summary:</div>
            {appState.activeOrderItems?.map((item: any, idx: number) => (
              <div key={idx} style={{ background: '#1e293b', padding: 10, borderRadius: 6, fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{item.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', marginTop: 4 }}>
                  <span>Qty: {item.qty}</span>
                  <span style={{ color: '#34d399' }}>${item.lineTotal}</span>
                </div>
              </div>
            ))}
            {appState.orderStatus !== 'SUBMITTED' ? (
              <button
                onClick={() => dispatchAction('SUBMIT_ORDER')}
                disabled={actionPending}
                className="idemo-btn idemo-btn-primary"
                style={{ justifyContent: 'center', marginTop: 10 }}
              >
                Submit Reorder PO
              </button>
            ) : (
              <div style={{ textAlign: 'center', color: '#34d399', fontSize: 12, marginTop: 10 }}>
                ✓ PO Transmitted via EDI &amp; Email
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 14. DocuLex AI Intelligence
  if (project.slug === 'doculex-ai-intelligence') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-card">
          <div className="idemo-card-header">
            <div>
              <h3 className="idemo-title">AI Contract Analysis &amp; Redline Engine</h3>
              <span style={{ color: '#94a3b8', fontSize: 13 }}>Contract: {appState.analyzedContractName}</span>
            </div>
            <button
              onClick={() => dispatchAction('RUN_REDLINE')}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Analyze Liability Clauses
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
            {appState.findings?.map((f: any) => (
              <div key={f.id} style={{ background: '#1e293b', padding: 14, borderRadius: 8, borderLeft: f.severity === 'HIGH' ? '4px solid #ef4444' : '4px solid #f59e0b' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>{f.clause}</strong>
                  <span className={`adm-badge ${f.severity === 'HIGH' ? 'adm-badge-revoked' : 'adm-badge-paused'}`}>{f.severity} RISK</span>
                </div>
                <p style={{ color: '#f87171', margin: '4px 0', fontSize: 13 }}>Issue: {f.issue}</p>
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399', padding: '8px 12px', borderRadius: 6, fontSize: 12, marginTop: 6 }}>
                  <strong>AI Redline Recommendation:</strong> {f.redlineSuggestion}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 15. Voxen Conversational AI
  if (project.slug === 'voxen-conversational-ai') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Voice Agent Status</span></div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#34d399' }}>🟢 {appState.receptionistStatus}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Today's Inbound Calls</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#38bdf8' }}>{appState.todayCallsHandled} Calls</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Live Call Sentiment</span></div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#34d399' }}>{appState.activeCall?.sentiment} (98% confidence)</div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Live Conversation Audio &amp; Transcript</h3>
            <button
              onClick={() => dispatchAction('SIMULATE_CALL')}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              Simulate Inbound Voice Interaction
            </button>
          </div>

          <div className="idemo-waveform" style={{ margin: '14px 0' }}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className="idemo-wave-bar" style={{ animationDelay: `${(i % 5) * 0.2}s` }} />
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {appState.activeCall?.transcript?.map((msg: any, idx: number) => (
              <div
                key={idx}
                style={{
                  background: msg.speaker === 'Voxen AI' ? 'rgba(56, 189, 248, 0.08)' : '#1e293b',
                  border: msg.speaker === 'Voxen AI' ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid rgba(255,255,255,0.06)',
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 600, color: msg.speaker === 'Voxen AI' ? '#38bdf8' : '#94a3b8', marginBottom: 2 }}>
                  {msg.speaker}
                </div>
                <div style={{ color: '#f8fafc' }}>{msg.text}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 16. OmniSync Lead Pipeline
  if (project.slug === 'omnisync-autonomous-pipeline') {
    return (
      <div className="idemo-container">
        {feedbackMsg && <div style={{ color: '#38bdf8', padding: '8px 12px', background: 'rgba(56, 189, 248, 0.1)', borderRadius: 6 }}>✓ {feedbackMsg}</div>}
        <div className="idemo-grid-kpis">
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Pipeline Status</span></div>
            <div style={{ fontSize: 20, fontWeight: 700, color: '#34d399' }}>⚡ {appState.pipelineStatus}</div>
          </div>
          <div className="idemo-card">
            <div className="idemo-card-header"><span className="idemo-title">Leads Enriched</span></div>
            <div style={{ fontSize: 26, fontWeight: 700, color: '#38bdf8' }}>{appState.leadsProcessed?.toLocaleString()}</div>
          </div>
        </div>

        <div className="idemo-card">
          <div className="idemo-card-header">
            <h3 className="idemo-title">Multi-Agent Lead Enrichment Queue</h3>
            <button
              onClick={() => dispatchAction('ENRICH_DOMAIN', { domain: 'neuraledge.tech' })}
              disabled={actionPending}
              className="idemo-btn idemo-btn-primary"
            >
              + Enrich Target Domain
            </button>
          </div>
          <div className="idemo-table-wrap">
            <table className="idemo-table">
              <thead><tr><th>Domain</th><th>Company Name</th><th>Enrichment Score</th><th>Tech Stack</th><th>Decision Maker</th><th>Status</th></tr></thead>
              <tbody>
                {appState.leadsQueue?.map((lead: any) => (
                  <tr key={lead.id}>
                    <td><code>{lead.domain}</code></td>
                    <td><strong>{lead.companyName}</strong></td>
                    <td><strong style={{ color: '#34d399' }}>{lead.enrichmentScore}/100</strong></td>
                    <td>{lead.techStack}</td>
                    <td>{lead.decisionMaker}</td>
                    <td><span className="adm-badge adm-badge-active">{lead.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
