'use client';

import React, { useState, useEffect } from 'react';

interface ServiceItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  badge?: string;
  description: string;
  typicalPriceInr?: number;
  typicalPriceUsd?: number;
  typicalTimeline?: string;
  targetAudience?: string;
  deliverables?: string;
  outreachAngle?: string;
  isActive: boolean;
  order: number;
}

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    slug: '',
    category: 'Core Engineering',
    badge: '',
    description: '',
    typicalPriceInr: 30000,
    typicalPriceUsd: 450,
    typicalTimeline: '2-3 Weeks',
    targetAudience: '',
    deliverables: '',
    outreachAngle: '',
    isActive: true,
  });

  const loadServices = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/acquisition/services');
      const data = await res.json();
      if (data.success) {
        setServices(data.services || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openCreateModal = () => {
    setEditingService(null);
    setForm({
      name: '',
      slug: '',
      category: 'Core Engineering',
      badge: '',
      description: '',
      typicalPriceInr: 30000,
      typicalPriceUsd: 450,
      typicalTimeline: '2-3 Weeks',
      targetAudience: '',
      deliverables: '',
      outreachAngle: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (service: ServiceItem) => {
    setEditingService(service);
    setForm({
      name: service.name,
      slug: service.slug,
      category: service.category,
      badge: service.badge || '',
      description: service.description,
      typicalPriceInr: service.typicalPriceInr || 0,
      typicalPriceUsd: service.typicalPriceUsd || 0,
      typicalTimeline: service.typicalTimeline || '',
      targetAudience: service.targetAudience || '',
      deliverables: service.deliverables || '',
      outreachAngle: service.outreachAngle || '',
      isActive: service.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = '/api/acquisition/services';
      const method = editingService ? 'PATCH' : 'POST';
      const payload = editingService ? { id: editingService.id, ...form } : form;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        loadServices();
      } else {
        alert(data.error || 'Failed to save service');
      }
    } catch (err) {
      alert('Network error saving service');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (service: ServiceItem) => {
    try {
      const res = await fetch('/api/acquisition/services', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: service.id, isActive: !service.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setServices((prev) =>
          prev.map((s) => (s.id === service.id ? { ...s, isActive: !s.isActive } : s))
        );
      }
    } catch (err) {
      alert('Error updating service status');
    }
  };

  const handleDelete = async (service: ServiceItem) => {
    if (!confirm(`Are you sure you want to delete service offering "${service.name}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/acquisition/services?id=${service.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setServices((prev) => prev.filter((s) => s.id !== service.id));
      } else {
        alert(data.error || 'Failed to delete service');
      }
    } catch (err) {
      alert('Error deleting service');
    }
  };

  const categories = ['ALL', ...Array.from(new Set(services.map((s) => s.category)))];

  const filteredServices = services.filter((s) => {
    if (selectedCategory === 'ALL') return true;
    return s.category === selectedCategory;
  });

  return (
    <div className="acq-main">
      <header className="acq-header">
        <div className="acq-header-title">
          <h1>Service Offerings &amp; Core Work Catalog</h1>
          <p>Manage all enterprise modules, delivery scopes, pricing anchors, and outreach angles</p>
        </div>
        <div>
          <button type="button" className="acq-btn-primary" onClick={openCreateModal}>
            <i className="fas fa-plus"></i> + Add New Service
          </button>
        </div>
      </header>

      <div className="acq-content">
        {/* Banner Info */}
        <div
          className="acq-card"
          style={{
            marginBottom: '24px',
            borderLeft: '4px solid #0284c7',
            background: 'rgba(2, 132, 199, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                background: '#0284c7',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
            >
              <i className="fas fa-cubes"></i>
            </div>
            <div>
              <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Enterprise Capabilities &amp; Dynamic Offer Catalog
              </h4>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#94a3b8', lineHeight: 1.5 }}>
                All services defined here are automatically available across your entire Sales Pipeline, Leads Directory, Proposal Builder, and Outreach Workflows. Admins can add, customize, or pause services anytime.
              </p>
            </div>
          </div>
        </div>

        {/* Category Filters */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={selectedCategory === cat ? 'acq-btn-primary' : 'acq-btn-secondary'}
              style={{ fontSize: '0.78rem', padding: '6px 14px' }}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Services Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <i className="fas fa-spinner fa-spin fa-2x"></i>
            <p style={{ marginTop: '10px' }}>Loading service offerings...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#94a3b8' }}>
            <p>No services found in this category.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
            {filteredServices.map((service) => (
              <div
                key={service.id}
                className="acq-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  border: service.isActive ? '1px solid var(--acq-border)' : '1px solid rgba(239, 68, 68, 0.2)',
                  opacity: service.isActive ? 1 : 0.65,
                }}
              >
                <div>
                  {/* Card Head */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                          {service.name}
                        </h3>
                        {service.badge && (
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 800,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              background: 'rgba(56, 189, 248, 0.15)',
                              color: '#38bdf8',
                              border: '1px solid rgba(56, 189, 248, 0.3)',
                              letterSpacing: '0.05em',
                            }}
                          >
                            {service.badge}
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                        {service.category}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => openEditModal(service)}
                        className="acq-btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '0.74rem' }}
                        title="Edit Service"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(service)}
                        className="acq-btn-secondary"
                        style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#f87171' }}
                        title="Delete Service"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <p style={{ fontSize: '0.84rem', color: '#cbd5e1', lineHeight: 1.5, marginBottom: '16px' }}>
                    {service.description}
                  </p>

                  {/* Pricing & Timeline Pill Row */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '10px',
                      background: 'rgba(0,0,0,0.25)',
                      padding: '12px',
                      borderRadius: '8px',
                      marginBottom: '16px',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', display: 'block' }}>
                        Starting Price
                      </span>
                      <strong style={{ fontSize: '0.92rem', color: '#34d399' }}>
                        {service.typicalPriceInr ? `₹${service.typicalPriceInr.toLocaleString()}` : 'Custom'}
                        {service.typicalPriceUsd ? ` / $${service.typicalPriceUsd.toLocaleString()}` : ''}
                      </strong>
                    </div>

                    <div>
                      <span style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', display: 'block' }}>
                        Typical Delivery
                      </span>
                      <strong style={{ fontSize: '0.86rem', color: '#38bdf8' }}>
                        {service.typicalTimeline || 'Flexible Scope'}
                      </strong>
                    </div>
                  </div>

                  {/* Deliverables Checklist */}
                  {service.deliverables && (
                    <div style={{ marginBottom: '14px' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: '6px' }}>
                        Key Deliverables Included:
                      </span>
                      <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                        {service.deliverables.split('\n').filter(Boolean).map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Outreach Hook */}
                  {service.outreachAngle && (
                    <div
                      style={{
                        padding: '10px 12px',
                        borderRadius: '6px',
                        background: 'rgba(56, 189, 248, 0.06)',
                        border: '1px solid rgba(56, 189, 248, 0.2)',
                        fontSize: '0.76rem',
                        color: '#bae6fd',
                        lineHeight: 1.5,
                      }}
                    >
                      <i className="fas fa-bullseye" style={{ marginRight: '6px', color: '#38bdf8' }}></i>
                      <strong>Outreach Hook:</strong> {service.outreachAngle}
                    </div>
                  )}
                </div>

                {/* Card Footer: Active Status Toggle */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--acq-border)',
                  }}
                >
                  <span style={{ fontSize: '0.76rem', color: service.isActive ? '#34d399' : '#f87171', fontWeight: 700 }}>
                    <i className={`fas ${service.isActive ? 'fa-circle-check' : 'fa-circle-pause'}`} style={{ marginRight: '4px' }}></i>
                    {service.isActive ? 'Active Offering' : 'Paused'}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(service)}
                    className="acq-btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                  >
                    {service.isActive ? 'Pause' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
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
              maxWidth: '640px',
              background: '#0e172e',
              border: '1px solid var(--acq-border-hover)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div className="acq-card-header">
              <h3 className="acq-card-title">
                <i className="fas fa-cubes" style={{ color: '#38bdf8' }}></i>
                {editingService ? `Edit Service: ${editingService.name}` : 'Add New Service Offering'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Mobile App MVP (React Native / Flutter)"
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

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Badge / Tech Pill
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="e.g. FLUTTER 3.0"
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
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Category
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Mobile Development, FinTech"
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

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Delivery Timeline
                  </label>
                  <input
                    type="text"
                    value={form.typicalTimeline}
                    onChange={(e) => setForm({ ...form, typicalTimeline: e.target.value })}
                    placeholder="e.g. 2-4 Weeks Launch"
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
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Starting Price (INR)
                  </label>
                  <input
                    type="number"
                    value={form.typicalPriceInr}
                    onChange={(e) => setForm({ ...form, typicalPriceInr: parseFloat(e.target.value) || 0 })}
                    placeholder="50000"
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

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                    Starting Price (USD)
                  </label>
                  <input
                    type="number"
                    value={form.typicalPriceUsd}
                    onChange={(e) => setForm({ ...form, typicalPriceUsd: parseFloat(e.target.value) || 0 })}
                    placeholder="750"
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
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Description / Core Capabilities *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Outline what this service includes and why clients choose SapCod..."
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Key Deliverables (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.deliverables}
                  onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
                  placeholder="Custom Android & iOS application&#10;Backend API integration&#10;Push notifications setup&#10;Store submission support"
                  style={{
                    width: '100%',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid var(--acq-border)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    color: '#fff',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94a3b8', marginBottom: '5px' }}>
                  Sales Outreach Hook / Target Audience
                </label>
                <input
                  type="text"
                  value={form.outreachAngle}
                  onChange={(e) => setForm({ ...form, outreachAngle: e.target.value })}
                  placeholder="e.g. Founders needing cross-platform apps with zero monthly licensing lock-in."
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
                <button type="button" className="acq-btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="acq-btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingService ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

