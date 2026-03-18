'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { createPerformanceRecord, deletePerformanceRecord, fetchPerformanceAnalytics, updatePerformanceRecord } from '@/lib/api';
import { motion } from 'framer-motion';
import { BarChart3, Plus, RefreshCcw, TrendingDown, TrendingUp } from 'lucide-react';

type AnalyticsRow = {
  product_id: number;
  product_name: string;
  category: string;
  total_qty_sold: number;
  total_revenue: number;
  last_sale_date: string;
  total_purchased: number;
  total_cost: number;
  last_purchase_date: string;
  profit_estimate: number;
};

const initialForm = {
  product_id: '',
  total_qty_sold: '0',
  total_revenue: '0',
  last_sale_date: '',
  total_purchased: '0',
  total_cost: '0',
  last_purchase_date: '',
  sales_channel: 'In-Store',
  supplier_name: '',
};

export default function AnalyticsPage() {
  const [rows, setRows] = useState<AnalyticsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadRows = async () => {
    setLoading(true);
    try {
      const data = await fetchPerformanceAnalytics();
      setRows(data);
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.message || 'Failed to load analytics.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  const totalRevenue = rows.reduce((sum, row) => sum + (row.total_revenue || 0), 0);
  const totalProfit = rows.reduce((sum, row) => sum + (row.profit_estimate || 0), 0);
  const totalCost = rows.reduce((sum, row) => sum + (row.total_cost || 0), 0);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (row: AnalyticsRow) => {
    setEditingId(row.product_id);
    setForm({
      product_id: String(row.product_id),
      total_qty_sold: String(row.total_qty_sold || 0),
      total_revenue: String(row.total_revenue || 0),
      last_sale_date: row.last_sale_date ? new Date(row.last_sale_date).toISOString().slice(0, 10) : '',
      total_purchased: String(row.total_purchased || 0),
      total_cost: String(row.total_cost || 0),
      last_purchase_date: row.last_purchase_date ? new Date(row.last_purchase_date).toISOString().slice(0, 10) : '',
      sales_channel: 'In-Store',
      supplier_name: '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const payload = {
        ...form,
        product_id: Number(form.product_id),
        total_qty_sold: Number(form.total_qty_sold),
        total_revenue: Number(form.total_revenue),
        total_purchased: Number(form.total_purchased),
        total_cost: Number(form.total_cost),
      };

      if (editingId !== null) {
        await updatePerformanceRecord(editingId, payload);
        setStatus({ type: 'success', message: `Performance record for product ${editingId} updated.` });
      } else {
        await createPerformanceRecord(payload);
        setStatus({ type: 'success', message: 'Performance record created.' });
      }

      closeModal();
      await loadRows();
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.response?.data?.error || error?.message || 'Save failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (productId: number) => {
    const confirmed = window.confirm(`Delete all sales and purchase records for product ${productId}?`);
    if (!confirmed) return;
    try {
      await deletePerformanceRecord(productId);
      setStatus({ type: 'success', message: `Performance data for product ${productId} deleted.` });
      await loadRows();
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.response?.data?.error || error?.message || 'Delete failed.' });
    }
  };

  if (loading) {
    return (
      <div className="spinner-wrap">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
          <RefreshCcw size={36} color="#6366f1" />
        </motion.div>
      </div>
    );
  }

  const summary = [
    { label: 'Total Revenue', value: `Rs.${totalRevenue.toLocaleString()}`, color: 'var(--emerald)', border: 'rgba(5,150,105,0.1)', bg: 'rgba(5,150,105,0.03)' },
    { label: 'Total Cost', value: `Rs.${totalCost.toLocaleString()}`, color: 'var(--rose)', border: 'rgba(220,38,38,0.1)', bg: 'rgba(220,38,38,0.03)' },
    { label: 'Net Profit', value: `Rs.${totalProfit.toLocaleString()}`, color: 'var(--accent)', border: 'rgba(79,70,229,0.1)', bg: 'rgba(79,70,229,0.03)' },
  ];

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1 className="page-title"><span className="accent">Performance</span> Analytics</h1>
          <p className="page-subtitle">Daily sales and purchase aggregates</p>
        </div>
        <div className="toolbar-actions">
          <button className="btn-ghost" onClick={loadRows}><RefreshCcw size={14} /> Refresh</button>
          <button className="btn-primary" onClick={openCreateModal}><Plus size={14} /> Add Performance</button>
        </div>
      </div>

      {status && <div className={`status-banner ${status.type}`}>{status.message}</div>}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 32 }}>
        {summary.map((item, index) => (
          <motion.div
            key={item.label}
            className="stat-card"
            style={{ background: item.bg, borderColor: item.border }}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
          >
            <p style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: item.color, marginBottom: 8 }}>{item.label}</p>
            <p style={{ fontSize: '1.7rem', fontWeight: 900, letterSpacing: '-0.04em', color: '#0f172a' }}>{item.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Product</th>
              <th>Category</th>
              <th style={{ textAlign: 'right' }}>Qty Sold</th>
              <th style={{ textAlign: 'right' }}>Revenue</th>
              <th>Last Sale</th>
              <th style={{ textAlign: 'right' }}>Qty Purchased</th>
              <th style={{ textAlign: 'right' }}>Purchase Cost</th>
              <th>Last Purchase</th>
              <th style={{ textAlign: 'right' }}>Profit Est.</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const isProfit = (row.profit_estimate || 0) >= 0;
              return (
                <motion.tr
                  key={row.product_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.015, 0.4) }}
                >
                  <td className="td-mono td-muted">{row.product_id}</td>
                  <td className="td-primary">{row.product_name}</td>
                  <td style={{ color: '#4b5e80' }}>{row.category}</td>
                  <td className="td-mono" style={{ textAlign: 'right', color: '#e2e8f0' }}>{row.total_qty_sold}</td>
                  <td style={{ textAlign: 'right' }}><span style={{ color: '#10b981', fontWeight: 700 }}>Rs.{row.total_revenue?.toLocaleString()}</span></td>
                  <td className="td-muted">{row.last_sale_date ? new Date(row.last_sale_date).toLocaleDateString('en-IN') : '-'}</td>
                  <td className="td-mono" style={{ textAlign: 'right', color: '#e2e8f0' }}>{row.total_purchased}</td>
                  <td style={{ textAlign: 'right' }}><span style={{ color: '#f43f5e', fontWeight: 700 }}>Rs.{row.total_cost?.toLocaleString()}</span></td>
                  <td className="td-muted">{row.last_purchase_date ? new Date(row.last_purchase_date).toLocaleDateString('en-IN') : '-'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, color: isProfit ? '#818cf8' : '#f43f5e' }}>
                      {isProfit ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      Rs.{row.profit_estimate?.toLocaleString()}
                    </span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="action-btn" onClick={() => openEditModal(row)}>Edit</button>
                      <button className="action-btn danger" onClick={() => handleDelete(row.product_id)}>Delete</button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty-state">No analytics data found.</div>}
      </div>

      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{editingId !== null ? 'Edit Performance Record' : 'Create Performance Record'}</div>
                <div className="modal-subtitle">This writes into the `sales` and `purchase` collections for a product.</div>
              </div>
              <button className="action-btn" onClick={closeModal}>Close</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field"><label>Product ID</label><input className="form-input" type="number" min="1" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} required disabled={editingId !== null} /></div>
                <div className="form-field"><label>Sales Channel</label><input className="form-input" value={form.sales_channel} onChange={(e) => setForm({ ...form, sales_channel: e.target.value })} /></div>
                <div className="form-field"><label>Qty Sold</label><input className="form-input" type="number" min="0" value={form.total_qty_sold} onChange={(e) => setForm({ ...form, total_qty_sold: e.target.value })} required /></div>
                <div className="form-field"><label>Total Revenue</label><input className="form-input" type="number" min="0" value={form.total_revenue} onChange={(e) => setForm({ ...form, total_revenue: e.target.value })} required /></div>
                <div className="form-field"><label>Last Sale Date</label><input className="form-input" type="date" value={form.last_sale_date} onChange={(e) => setForm({ ...form, last_sale_date: e.target.value })} /></div>
                <div className="form-field"><label>Supplier Name</label><input className="form-input" value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} placeholder="Used for purchase linkage" /></div>
                <div className="form-field"><label>Qty Purchased</label><input className="form-input" type="number" min="0" value={form.total_purchased} onChange={(e) => setForm({ ...form, total_purchased: e.target.value })} required /></div>
                <div className="form-field"><label>Total Cost</label><input className="form-input" type="number" min="0" value={form.total_cost} onChange={(e) => setForm({ ...form, total_cost: e.target.value })} required /></div>
                <div className="form-field"><label>Last Purchase Date</label><input className="form-input" type="date" value={form.last_purchase_date} onChange={(e) => setForm({ ...form, last_purchase_date: e.target.value })} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  <BarChart3 size={14} /> {submitting ? 'Saving...' : editingId !== null ? 'Update Performance' : 'Create Performance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
