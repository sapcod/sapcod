'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import '@/styles/acquisition.css';

interface LeadItem {
  id: string;
  leadCustomId: string;
  name: string;
  companyOrChannel?: string;
  serviceInterest: string;
  status: string;
  estimatedBudget?: number;
  assignedUser?: { id: string; fullName: string };
  nextFollowUp?: string;
}

interface ColumnData {
  stage: string;
  label: string;
  color: string;
  count: number;
  totalValue: number;
  leads: LeadItem[];
}

export default function AcquisitionPipelinePage() {
  const [columns, setColumns] = useState<Record<string, ColumnData>>({});
  const [stages, setStages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [pipelineTotal, setPipelineTotal] = useState(0);

  const fetchPipeline = () => {
    setLoading(true);
    fetch('/api/acquisition/pipeline')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setColumns(data.columns);
          setStages(data.stages);
          setPipelineTotal(data.totalValue || 0);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPipeline();
  }, []);

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    e.dataTransfer.setData('text/plain', leadId);
    setDraggedLeadId(leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggedLeadId;
    if (!leadId) return;

    // Optimistically update UI
    setColumns((prev) => {
      let movedLead: LeadItem | null = null;
      const next = { ...prev };

      // Remove from old column
      Object.keys(next).forEach((k) => {
        const found = next[k].leads.find((l) => l.id === leadId);
        if (found) {
          movedLead = { ...found, status: targetStage };
          next[k] = {
            ...next[k],
            leads: next[k].leads.filter((l) => l.id !== leadId),
            count: next[k].count - 1,
            totalValue: next[k].totalValue - (found.estimatedBudget || 0),
          };
        }
      });

      // Add to target column
      const leadToMove = movedLead as LeadItem | null;
      if (leadToMove && next[targetStage]) {
        next[targetStage] = {
          ...next[targetStage],
          leads: [leadToMove, ...next[targetStage].leads],
          count: next[targetStage].count + 1,
          totalValue: next[targetStage].totalValue + (leadToMove.estimatedBudget || 0),
        };
      }

      return next;
    });

    setDraggedLeadId(null);

    // Call server API to persist
    try {
      await fetch('/api/acquisition/pipeline', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          newStage: targetStage,
          note: `Dragged to ${targetStage} via Kanban`,
        }),
      });
    } catch {
      fetchPipeline();
    }
  };

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Sales Pipeline (11 Stages)</h2>
          <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: '4px 0 0' }}>
            Drag-and-drop prospects across stages. Stage changes automatically record in audit logs and activity history.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '6px 14px', borderRadius: '8px' }}>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', textTransform: 'uppercase' }}>Pipeline Total: </span>
            <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#34d399' }}>₹{pipelineTotal.toLocaleString('en-IN')}</span>
          </div>
          <button type="button" onClick={fetchPipeline} className="acq-btn-secondary">
            <i className="fas fa-rotate"></i> Refresh
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#38bdf8' }}>
          <i className="fas fa-spinner fa-spin fa-2x"></i>
          <p style={{ marginTop: '12px', fontSize: '0.86rem', color: '#94a3b8' }}>Rendering Kanban Board...</p>
        </div>
      ) : (
        /* Horizontal scrolling Kanban Board */
        <div
          style={{
            display: 'flex',
            gap: '14px',
            overflowX: 'auto',
            paddingBottom: '24px',
            minHeight: '75vh',
          }}
        >
          {stages.map((st) => {
            const col = columns[st.id] || { stage: st.id, label: st.label, color: st.color, count: 0, totalValue: 0, leads: [] };
            return (
              <div
                key={st.id}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, st.id)}
                style={{
                  width: '270px',
                  minWidth: '270px',
                  background: 'rgba(14, 23, 46, 0.65)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: 'calc(100vh - 210px)',
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'rgba(255,255,255,0.02)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: st.color }}></div>
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#f8fafc' }}>{st.label}</span>
                  </div>
                  <span
                    style={{
                      background: 'rgba(255,255,255,0.06)',
                      color: '#cbd5e1',
                      padding: '2px 8px',
                      borderRadius: '10px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {col.count}
                  </span>
                </div>

                {/* Sub-total value */}
                {col.totalValue > 0 && (
                  <div style={{ padding: '6px 14px', fontSize: '0.72rem', color: '#34d399', fontWeight: 700, background: 'rgba(16, 185, 129, 0.05)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    ₹{col.totalValue.toLocaleString('en-IN')}
                  </div>
                )}

                {/* Lead Cards List */}
                <div
                  style={{
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    overflowY: 'auto',
                    flex: 1,
                  }}
                >
                  {col.leads.length === 0 ? (
                    <div
                      style={{
                        padding: '28px 12px',
                        textAlign: 'center',
                        color: '#475569',
                        fontSize: '0.76rem',
                        border: '1px dashed rgba(255,255,255,0.06)',
                        borderRadius: '8px',
                      }}
                    >
                      Drop cards here
                    </div>
                  ) : (
                    col.leads.map((lead) => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead.id)}
                        style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '8px',
                          padding: '12px',
                          cursor: 'grab',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)',
                          transition: 'transform 0.15s ease, border-color 0.15s ease',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontFamily: 'monospace', fontWeight: 700 }}>
                            {lead.leadCustomId}
                          </span>
                          {lead.estimatedBudget && (
                            <span style={{ fontSize: '0.76rem', color: '#34d399', fontWeight: 800 }}>
                              ₹{lead.estimatedBudget.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/acquisition/leads/${lead.id}`}
                          style={{
                            display: 'block',
                            fontSize: '0.86rem',
                            fontWeight: 700,
                            color: '#fff',
                            textDecoration: 'none',
                            marginBottom: '4px',
                          }}
                        >
                          {lead.name}
                        </Link>

                        <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginBottom: '6px' }}>
                          {lead.companyOrChannel || 'Individual Prospect'}
                        </div>

                        <div style={{ fontSize: '0.72rem', color: '#38bdf8', background: 'rgba(2, 132, 199, 0.1)', padding: '3px 6px', borderRadius: '4px', display: 'inline-block' }}>
                          {lead.serviceInterest}
                        </div>

                        {lead.assignedUser && (
                          <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <i className="fas fa-user" style={{ fontSize: '0.65rem' }}></i>
                            <span>{lead.assignedUser.fullName}</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
