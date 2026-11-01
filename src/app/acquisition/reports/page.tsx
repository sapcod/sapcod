'use client';

import React, { useState, useEffect } from 'react';

export default function ReportsPage() {
  const [sources, setSources] = useState<Record<string, any>>({});
  const [employeeStats, setEmployeeStats] = useState<any[]>([]);
  const [conversions, setConversions] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadReports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/reports');
      const data = await res.json();
      if (data.success) {
        setSources(data.sources || {});
        setEmployeeStats(data.employeeStats || []);
        setConversions(data.conversions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Acquisition Performance &amp; Conversion Analytics</h1>
          <p>Channel attribution, funnel conversion efficiency, and fleet productivity</p>
        </div>
      </header>

      <div className="acq-content">
        {/* Conversion Funnel Card */}
        <div className="acq-card" style={{ marginBottom: '24px' }}>
          <div className="acq-card-header">
            <h3 className="acq-card-title">
              <i className="fas fa-filter-circle-dollar" style={{ color: '#38bdf8' }}></i> 30-Day Conversion Funnel
            </h3>
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Target: 300 Leads &rarr; 100 Contacted &rarr; 10 Qualified &rarr; 2 Won Clients
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px', color: '#94a3b8' }}>
              <i className="fas fa-spinner fa-spin fa-2x"></i>
              <p style={{ marginTop: '10px' }}>Loading funnel data...</p>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '16px',
                  marginBottom: '20px',
                }}
              >
                {/* Stage 1 */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--acq-border)',
                    borderRadius: '10px',
                    padding: '16px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase' }}>1. Total Leads</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#38bdf8', marginTop: '4px' }}>
                    {conversions?.totalLeads || 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>Target: 300 Prospects</div>
                </div>

                {/* Stage 2 */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--acq-border)',
                    borderRadius: '10px',
                    padding: '16px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase' }}>2. Contacted</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#60a5fa', marginTop: '4px' }}>
                    {conversions?.contacted || 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>Target: 100 Contacted</div>
                </div>

                {/* Stage 3 */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--acq-border)',
                    borderRadius: '10px',
                    padding: '16px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8', textTransform: 'uppercase' }}>3. Qualified</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#fbbf24', marginTop: '4px' }}>
                    {conversions?.qualified || 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '4px' }}>Target: 10 Replies</div>
                </div>

                {/* Stage 4 */}
                <div
                  style={{
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: '10px',
                    padding: '16px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '0.74rem', color: '#34d399', textTransform: 'uppercase', fontWeight: 800 }}>4. Closed Won</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#10b981', marginTop: '4px' }}>
                    {conversions?.won || 0}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#34d399', marginTop: '4px' }}>Target: 2 Clients</div>
                </div>
              </div>

              {/* Conversion Efficiency Rates */}
              <div
                style={{
                  display: 'flex',
                  gap: '24px',
                  justifyContent: 'center',
                  padding: '14px',
                  background: 'rgba(0,0,0,0.2)',
                  borderRadius: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: '0.84rem' }}>
                  <span style={{ color: '#94a3b8' }}>Lead &rarr; Qualified Rate:</span>{' '}
                  <strong style={{ color: '#38bdf8' }}>{conversions?.leadToQualifiedRate || 0}%</strong>
                </div>
                <div style={{ fontSize: '0.84rem' }}>
                  <span style={{ color: '#94a3b8' }}>Qualified &rarr; Won Close Rate:</span>{' '}
                  <strong style={{ color: '#fbbf24' }}>{conversions?.qualifiedToWonRate || 0}%</strong>
                </div>
                <div style={{ fontSize: '0.84rem' }}>
                  <span style={{ color: '#94a3b8' }}>Overall Prospect &rarr; Client Rate:</span>{' '}
                  <strong style={{ color: '#34d399' }}>{conversions?.overallWinRate || 0}%</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Channel Attribution & Fleet Productivity 2-Col Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
          {/* Source Breakdown */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-bullseye" style={{ color: '#38bdf8' }}></i> Acquisition Channels
              </h3>
            </div>

            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Channel / Platform</th>
                    <th>Prospects</th>
                    <th>Won Clients</th>
                    <th>Pipeline Quoted</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(sources).map(([sourceName, data]) => (
                    <tr key={sourceName}>
                      <td style={{ fontWeight: 700, color: '#fff' }}>{sourceName}</td>
                      <td>{data.count}</td>
                      <td style={{ fontWeight: 700, color: data.wonCount > 0 ? '#34d399' : '#94a3b8' }}>
                        {data.wonCount}
                      </td>
                      <td style={{ fontWeight: 800, color: '#38bdf8' }}>
                        ₹{data.totalBudget.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {Object.keys(sources).length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                        No lead sources tracked yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Fleet Productivity */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-chart-line" style={{ color: '#10b981' }}></i> Fleet Sales Velocity
              </h3>
            </div>

            <div className="acq-table-wrap">
              <table className="acq-table">
                <thead>
                  <tr>
                    <th>Sales Member</th>
                    <th>Assigned</th>
                    <th>Proposals</th>
                    <th>Won Deals</th>
                    <th>Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeStats.map((emp) => (
                    <tr key={emp.name}>
                      <td style={{ fontWeight: 700, color: '#fff' }}>{emp.name}</td>
                      <td>{emp.assignedLeads}</td>
                      <td style={{ fontWeight: 700, color: '#38bdf8' }}>{emp.proposalsSent}</td>
                      <td style={{ fontWeight: 800, color: '#34d399' }}>{emp.wonDeals}</td>
                      <td style={{ color: '#94a3b8' }}>{emp.totalHours.toFixed(1)}h</td>
                    </tr>
                  ))}
                  {employeeStats.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: '#94a3b8' }}>
                        No fleet members active yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

