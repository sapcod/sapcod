'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import '@/styles/acquisition.css';
import { fetchJsonSafe } from '@/lib/fetch-safe';

export default function AcquisitionFollowUpsPage() {
  const [data, setData] = useState<any>({ overdue: [], today: [], upcoming: [], completed: [] });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchFollowUps = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchJsonSafe<{ success?: boolean; overdue?: any[]; today?: any[]; upcoming?: any[]; completed?: any[]; error?: string }>('/api/acquisition/follow-ups');
      if (res.ok && res.data?.success) {
        setData(res.data);
      } else {
        setErrorMessage(res.error || 'Could not load follow-up schedules.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const handleMarkDone = async (id: string) => {
    const res = await fetchJsonSafe<{ success?: boolean; error?: string }>('/api/acquisition/follow-ups', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: 'COMPLETED', logActivity: true }),
    });
    if (!res.ok) {
      setErrorMessage(res.error || 'Could not update follow-up status.');
      return;
    }
    fetchFollowUps();
  };

  const renderItem = (item: any, isOverdue = false) => (
    <div
      key={item.id}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '14px 18px',
        background: isOverdue ? 'rgba(239, 68, 68, 0.05)' : 'rgba(255, 255, 255, 0.02)',
        border: isOverdue ? '1px solid rgba(239, 68, 68, 0.25)' : '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: '10px',
        marginBottom: '10px',
        flexWrap: 'wrap',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <button
          type="button"
          onClick={() => handleMarkDone(item.id)}
          title="Mark Completed"
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            border: item.status === 'COMPLETED' ? 'none' : '2px solid #64748b',
            background: item.status === 'COMPLETED' ? '#10b981' : 'transparent',
            cursor: 'pointer',
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            fontSize: '0.7rem',
          }}
        >
          {item.status === 'COMPLETED' && <i className="fas fa-check"></i>}
        </button>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Link
              href={`/acquisition/leads/${item.leadId}`}
              style={{ fontWeight: 800, fontSize: '0.92rem', color: '#f8fafc', textDecoration: 'none' }}
            >
              {item.lead?.name} ({item.lead?.leadCustomId})
            </Link>
            <span className="acq-badge acq-badge-blue">{item.lead?.serviceInterest}</span>
          </div>
          <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '3px' }}>
            {item.notes || 'Routine follow-up call & message check.'}
          </div>
          {item.lead?.phone && (
            <div style={{ fontSize: '0.74rem', color: '#38bdf8', marginTop: '4px' }}>
              <i className="fas fa-phone" style={{ marginRight: '4px' }}></i> {item.lead.phone}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: isOverdue ? '#f87171' : '#fbbf24' }}>
            {new Date(item.scheduledDate).toLocaleDateString()}
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>Assigned: {item.user?.fullName || 'Self'}</div>
        </div>
        {item.status !== 'COMPLETED' && (
          <button
            type="button"
            onClick={() => handleMarkDone(item.id)}
            className="acq-btn-secondary"
            style={{ fontSize: '0.76rem', padding: '6px 12px' }}
          >
            Mark Done
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Follow-ups &amp; Action Reminders</h2>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '4px 0 0' }}>
            Every active prospect must have a scheduled next step. Do not let opportunities go cold.
          </p>
        </div>
        <button type="button" onClick={fetchFollowUps} className="acq-btn-secondary">
          <i className="fas fa-rotate"></i> Refresh
        </button>
      </div>

      {errorMessage && (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#fca5a5',
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '16px',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          <i className="fas fa-triangle-exclamation" style={{ marginRight: '8px' }}></i>
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#38bdf8' }}>
          <i className="fas fa-spinner fa-spin fa-2x"></i>
          <p style={{ marginTop: '12px', fontSize: '0.86rem', color: '#94a3b8' }}>Checking follow-up schedules...</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Overdue Section */}
          {data.overdue?.length > 0 && (
            <div className="acq-card" style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }}>
              <div className="acq-card-header">
                <h3 className="acq-card-title" style={{ color: '#f87171' }}>
                  <i className="fas fa-triangle-exclamation"></i>
                  Overdue Follow-ups ({data.overdue.length})
                </h3>
                <span className="acq-badge acq-badge-red">Immediate Attention Required</span>
              </div>
              {data.overdue.map((i: any) => renderItem(i, true))}
            </div>
          )}

          {/* Today Section */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title" style={{ color: '#fbbf24' }}>
                <i className="fas fa-calendar-day"></i>
                Today&apos;s Follow-ups ({data.today?.length || 0})
              </h3>
              <span className="acq-badge acq-badge-amber">High Priority</span>
            </div>
            {(!data.today || data.today.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b', fontSize: '0.84rem' }}>
                No follow-ups due today. Great job keeping the pipeline clear!
              </div>
            ) : (
              data.today.map((i: any) => renderItem(i))
            )}
          </div>

          {/* Upcoming Section */}
          <div className="acq-card">
            <div className="acq-card-header">
              <h3 className="acq-card-title" style={{ color: '#38bdf8' }}>
                <i className="fas fa-calendar-week"></i>
                Upcoming Follow-ups ({data.upcoming?.length || 0})
              </h3>
              <span className="acq-badge acq-badge-blue">Next 14 Days</span>
            </div>
            {(!data.upcoming || data.upcoming.length === 0) ? (
              <div style={{ textAlign: 'center', padding: '24px 0', color: '#64748b', fontSize: '0.84rem' }}>
                No upcoming follow-ups scheduled. Schedule one from any lead profile.
              </div>
            ) : (
              data.upcoming.map((i: any) => renderItem(i))
            )}
          </div>

          {/* Completed History */}
          {data.completed?.length > 0 && (
            <div className="acq-card">
              <div className="acq-card-header">
                <h3 className="acq-card-title" style={{ color: '#34d399' }}>
                  <i className="fas fa-circle-check"></i>
                  Completed Follow-ups Archive ({data.completed.length})
                </h3>
              </div>
              {data.completed.map((i: any) => renderItem(i))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

