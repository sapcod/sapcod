'use client';

import React, { useState } from 'react';
import {
  TrendUpIcon,
  SecurityShieldIcon,
  RetinaScanIcon,
  WalletIcon,
  DecentralizationIcon,
  BigDataCloudIcon,
} from './AttachedIcons';
import SlaCountdownBadge from './SlaCountdownBadge';

interface TaskItem {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  department: string;
  dueDate?: string;
  project?: { title: string; projectCode: string; progressPct?: number };
  assignedStaff?: { fullName: string; email?: string };
}

interface TaskKanbanBoardProps {
  tasks: TaskItem[];
  onTaskUpdated?: (updatedTask: TaskItem) => void;
  canDelegate?: boolean;
}

const DEPARTMENTS = [
  { id: 'SALES', name: 'Sales & CRM', color: '#0066ff', icon: 'fas fa-hand-holding-usd' },
  { id: 'OPERATIONS', name: 'Operations & SRE', color: '#10b981', icon: 'fas fa-cogs' },
  { id: 'ACCOUNTS', name: 'Accounts & Finance', color: '#f59e0b', icon: 'fas fa-file-invoice-dollar' },
  { id: 'HR', name: 'HR & Personnel', color: '#ec4899', icon: 'fas fa-users-cog' },
  { id: 'DEVELOPER', name: 'Software Dev', color: '#38bdf8', icon: 'fas fa-code' },
  { id: 'AI_TRADING', name: 'Algo & AI Core', color: '#8b5cf6', icon: 'fas fa-brain' },
];

const STATUS_COLUMNS = [
  { id: 'TODO', name: 'Backlog / Todo', color: '#94a3b8' },
  { id: 'IN_PROGRESS', name: 'In Progress', color: '#0066ff' },
  { id: 'SUBMITTED_FOR_REVIEW', name: 'Under QA Review', color: '#f59e0b' },
  { id: 'COMPLETED', name: 'Completed & Delivered', color: '#10b981' },
];

export default function TaskKanbanBoard({ tasks, onTaskUpdated, canDelegate = true }: TaskKanbanBoardProps) {
  const [viewMode, setViewMode] = useState<'department' | 'status'>('department');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>('');

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    setDraggedTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, targetColumnId: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    if (!taskId) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    let payload: Record<string, string> = { taskId };
    if (viewMode === 'department') {
      if (task.department === targetColumnId) return;
      payload.department = targetColumnId;
      setNotice(`Delegating task "${task.title.slice(0, 24)}..." to ${targetColumnId} department...`);
    } else {
      if (task.status === targetColumnId) return;
      payload.status = targetColumnId;
      setNotice(`Moving task "${task.title.slice(0, 24)}..." to ${targetColumnId}...`);
    }

    try {
      const res = await fetch('/api/portal/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success && data.task) {
        if (onTaskUpdated) onTaskUpdated(data.task);
        setNotice(data.message || 'Task updated successfully.');
        setTimeout(() => setNotice(''), 3500);
      }
    } catch {
      setNotice('Failed to update task.');
      setTimeout(() => setNotice(''), 3500);
    } finally {
      setDraggedTaskId(null);
    }
  };

  const columns = viewMode === 'department' ? DEPARTMENTS : STATUS_COLUMNS;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Board Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600 }}>Organize Kanban By:</span>
          <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '3px' }}>
            <button
              type="button"
              onClick={() => setViewMode('department')}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: viewMode === 'department' ? '#0066ff' : 'transparent',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-sitemap" style={{ marginRight: '6px' }}></i> By Department
            </button>
            <button
              type="button"
              onClick={() => setViewMode('status')}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                background: viewMode === 'status' ? '#0066ff' : 'transparent',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <i className="fas fa-tasks" style={{ marginRight: '6px' }}></i> By Workflow Status
            </button>
          </div>
        </div>

        {notice && (
          <div
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#10b981',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span className="live-beacon"></span> {notice}
          </div>
        )}
      </div>

      {/* Columns Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns.length}, minmax(260px, 1fr))`,
          gap: '14px',
          overflowX: 'auto',
          paddingBottom: '12px',
        }}
      >
        {columns.map((col) => {
          const colTasks = tasks.filter((t) =>
            viewMode === 'department' ? t.department === col.id : t.status === col.id
          );

          const isOver = dragOverColumn === col.id;

              return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.id)}
              style={{
                background: isOver ? 'rgba(0, 102, 255, 0.1)' : 'var(--portal-kanban-col-bg, rgba(255, 255, 255, 0.02))',
                border: isOver ? '2px dashed #0066ff' : '1px solid var(--portal-border, rgba(255, 255, 255, 0.07))',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                minHeight: '440px',
                transition: 'all 0.2s ease',
              }}
            >
              {/* Column Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                  paddingBottom: '8px',
                  borderBottom: `2px solid ${col.color}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--portal-text-main, #ffffff)' }}>
                    {col.name}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: '0.7rem',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'var(--portal-badge-bg, rgba(255, 255, 255, 0.08))',
                    color: 'var(--portal-text-secondary, #cbd5e1)',
                    fontWeight: 700,
                  }}
                >
                  {colTasks.length}
                </span>
              </div>

              {/* Task Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                {colTasks.length === 0 ? (
                  <div
                    style={{
                      border: '1px dashed var(--portal-border, rgba(255, 255, 255, 0.1))',
                      borderRadius: '8px',
                      padding: '24px 12px',
                      textAlign: 'center',
                      color: 'var(--portal-text-subtle, #64748b)',
                      fontSize: '0.78rem',
                      margin: 'auto 0',
                    }}
                  >
                    Drag &amp; drop task here to delegate
                  </div>
                ) : (
                  colTasks.map((t) => (
                    <div
                      key={t.id}
                      draggable={canDelegate}
                      onDragStart={(e) => handleDragStart(e, t.id)}
                      style={{
                        background: 'var(--portal-kanban-card-bg, rgba(15, 23, 42, 0.85))',
                        border: '1px solid var(--portal-border, rgba(255, 255, 255, 0.08))',
                        borderRadius: '10px',
                        padding: '12px 14px',
                        cursor: canDelegate ? 'grab' : 'default',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                        transition: 'transform 0.15s ease, border-color 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontFamily: 'var(--font-code, monospace)',
                            color: '#0066ff',
                            fontWeight: 700,
                          }}
                        >
                          {t.project?.projectCode || 'SAP-TASK'}
                        </span>
                        <span
                          style={{
                            fontSize: '0.62rem',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            background:
                              t.priority === 'URGENT'
                                ? 'rgba(239, 68, 68, 0.2)'
                                : t.priority === 'HIGH'
                                ? 'rgba(245, 158, 11, 0.2)'
                                : 'rgba(0, 102, 255, 0.2)',
                            color:
                              t.priority === 'URGENT'
                                ? '#ef4444'
                                : t.priority === 'HIGH'
                                ? '#f59e0b'
                                : '#0284c7',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                          }}
                        >
                          {t.priority}
                        </span>
                      </div>

                      {(t.dueDate || t.title.includes('SLA')) && (
                        <div style={{ marginBottom: '6px' }}>
                          <SlaCountdownBadge dueDate={t.dueDate} title={t.title} />
                        </div>
                      )}

                      <h5 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--portal-text-main, #f1f5f9)', margin: '0 0 6px', lineHeight: 1.35 }}>
                        {t.title}
                      </h5>

                      <p style={{ fontSize: '0.75rem', color: 'var(--portal-text-muted, #94a3b8)', margin: '0 0 10px', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {t.description}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--portal-text-subtle, #64748b)', paddingTop: '6px', borderTop: '1px solid var(--portal-border, rgba(255,255,255,0.05))' }}>
                        <span>
                          <i className="fas fa-user-circle" style={{ marginRight: '4px' }}></i>
                          {t.assignedStaff?.fullName ? t.assignedStaff.fullName.split(' ')[0] : 'Unassigned'}
                        </span>
                        <span>{viewMode === 'department' ? t.status : t.department}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
