'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { createSupplyChainRecord, deleteSupplyChainRecord, fetchSupplyChain, updateSupplyChainRecord } from '@/lib/api';
import { motion } from 'framer-motion';
import { Plus, RefreshCcw, Star, Truck } from 'lucide-react';

type SupplyChainRow = {
  purchase_id: number;
  product_id: number;
  product_name: string;
  category: string;
  supplier_name: string;
  supplier_type: string;
  city: string;
  state: string;
  reliability_score: number;
  avg_delivery_days: number;
  qty_purchased: number;
  purchase_price: number;
  total_cost: number;
  purchase_date: string;
  current_stock: number;
  stock_status: string;
};

const initialForm = {
  product_id: '',
  product_name: '',
  supplier_name: '',
  supplier_type: '',
  city: '',
  state: '',
  reliability_score: '0',
  avg_delivery_days: '0',
  qty_purchased: '0',
  purchase_price: '0',
  total_cost: '0',
  purchase_date: '',
};

export default function SuppliersPage() {
  const [rows, setRows] = useState<SupplyChainRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadRows = async () => {
    setLoading(true);
    try {
      const data = await fetchSupplyChain();
      setRows(data);
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.message || 'Failed to load supply chain rows.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  const filtered = rows.filter((row) =>
    [row.supplier_name, row.product_name, row.category, row.city, row.state]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (row: SupplyChainRow) => {
    setEditingId(row.purchase_id);
    setForm({
      product_id: String(row.product_id || ''),
      product_name: row.product_name || '',
      supplier_name: row.supplier_name || '',
      supplier_type: row.supplier_type || '',
      city: row.city || '',
      state: row.state || '',
      reliability_score: String(row.reliability_score || 0),
      avg_delivery_days: String(row.avg_delivery_days || 0),
      qty_purchased: String(row.qty_purchased || 0),
      purchase_price: String(row.purchase_price || 0),
      total_cost: String(row.total_cost || 0),
      purchase_date: row.purchase_date ? new Date(row.purchase_date).toISOString().slice(0, 10) : '',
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
        reliability_score: Number(form.reliability_score),
        avg_delivery_days: Number(form.avg_delivery_days),
        qty_purchased: Number(form.qty_purchased),
        purchase_price: Number(form.purchase_price),
        total_cost: Number(form.total_cost),
      };

      if (editingId !== null) {
        await updateSupplyChainRecord(editingId, payload);
        setStatus({ type: 'success', message: `Purchase ${editingId} updated.` });
      } else {
        await createSupplyChainRecord(payload);
        setStatus({ type: 'success', message: 'Supply-chain record created.' });
      }

      closeModal();
      await loadRows();
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.response?.data?.error || error?.message || 'Save failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (purchaseId: number) => {
    const confirmed = window.confirm(`Delete purchase record ${purchaseId}?`);
    if (!confirmed) return;
    try {
      await deleteSupplyChainRecord(purchaseId);
      setStatus({ type: 'success', message: `Purchase ${purchaseId} deleted.` });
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

  return (
    <div className="page-wrapper">
      <div className="page-header">
        <div>
          <h1 className="page-title"><span className="accent">Supply Chain</span> Monitor</h1>
          <p className="page-subtitle">purchase and supplier records with direct DB updates</p>
        </div>
        <div className="toolbar-actions">
          <input
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier, product, location..."
          />
          <button className="btn-ghost" onClick={loadRows}><RefreshCcw size={14} /> Refresh</button>
          <button className="btn-primary" onClick={openCreateModal}><Plus size={14} /> Add Purchase</button>
        </div>
      </div>

      {status && <div className={`status-banner ${status.type}`}>{status.message}</div>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 100 }}>Purchase ID</th>
              <th style={{ minWidth: 160 }}>Product</th>
              <th style={{ minWidth: 120 }}>Category</th>
              <th style={{ minWidth: 160 }}>Supplier</th>
              <th style={{ minWidth: 100 }}>Type</th>
              <th style={{ minWidth: 140 }}>Location</th>
              <th style={{ textAlign: 'center', minWidth: 100 }}>Reliability</th>
              <th style={{ textAlign: 'center', minWidth: 80 }}>Delivery</th>
              <th style={{ textAlign: 'right', minWidth: 80 }}>Qty</th>
              <th style={{ textAlign: 'right', minWidth: 100 }}>Unit Rs.</th>
              <th style={{ textAlign: 'right', minWidth: 120 }}>Total Cost</th>
              <th style={{ minWidth: 110 }}>Date</th>
              <th style={{ textAlign: 'right', minWidth: 80 }}>Stock</th>
              <th style={{ minWidth: 120 }}>Status</th>
              <th style={{ textAlign: 'right', minWidth: 120 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => {
              let badgeCls = 'badge badge-success';
              if (row.stock_status === 'Low Stock') badgeCls = 'badge badge-warning';
              else if (row.stock_status === 'Out of Stock') badgeCls = 'badge badge-danger';
              else if (row.stock_status === 'Overstock') badgeCls = 'badge badge-neutral';
              const fastDelivery = row.avg_delivery_days <= 2;

              return (
                <motion.tr
                  key={row.purchase_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.015, 0.4) }}
                >
                  <td className="td-mono td-muted">{row.purchase_id}</td>
                  <td className="td-primary">{row.product_name}</td>
                  <td style={{ color: '#64748b' }}>{row.category}</td>
                  <td style={{ color: 'var(--accent)', fontWeight: 700 }}>{row.supplier_name}</td>
                  <td style={{ color: '#64748b', fontSize: '0.72rem' }}>{row.supplier_type}</td>
                  <td style={{ color: '#94a3b8', fontSize: '0.75rem' }}>{row.city}, {row.state}</td>
                  <td style={{ textAlign: 'center' }}>
                    <div className="stars" style={{ justifyContent: 'center', display: 'flex', gap: 2 }}>
                      {[...Array(5)].map((_, starIndex) => (
                        <Star
                          key={starIndex}
                          size={11}
                          fill={starIndex < row.reliability_score ? '#f59e0b' : 'transparent'}
                          color={starIndex < row.reliability_score ? '#f59e0b' : '#e2e8f0'}
                        />
                      ))}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={fastDelivery ? 'badge badge-success' : 'badge badge-warning'} style={{ fontSize: '0.65rem' }}>
                      {row.avg_delivery_days}d
                    </span>
                  </td>
                  <td className="td-mono" style={{ textAlign: 'right', color: '#64748b' }}>{row.qty_purchased}</td>
                  <td style={{ textAlign: 'right', color: '#94a3b8' }}>Rs.{row.purchase_price}</td>
                  <td style={{ textAlign: 'right' }}><span style={{ color: '#0f172a', fontWeight: 800 }}>Rs.{row.total_cost?.toLocaleString()}</span></td>
                  <td className="td-muted">{row.purchase_date ? new Date(row.purchase_date).toLocaleDateString('en-IN') : '-'}</td>
                  <td className="td-mono" style={{ textAlign: 'right', color: '#64748b' }}>{row.current_stock}</td>
                  <td><span className={badgeCls}>{row.stock_status}</span></td>
                  <td>
                    <div className="row-actions">
                      <button className="action-btn" onClick={() => openEditModal(row)}>Edit</button>
                      <button className="action-btn danger" onClick={() => handleDelete(row.purchase_id)}>Delete</button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && <div className="empty-state">No records match your search.</div>}
      </div>

      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{editingId !== null ? 'Edit Supply-Chain Record' : 'Create Supply-Chain Record'}</div>
                <div className="modal-subtitle">This writes purchase data and updates supplier metadata in MongoDB.</div>
              </div>
              <button className="action-btn" onClick={closeModal}>Close</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field"><label>Product ID</label><input className="form-input" type="number" min="1" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} required /></div>
                <div className="form-field"><label>Product Name</label><input className="form-input" value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} /></div>
                <div className="form-field"><label>Supplier Name</label><input className="form-input" value={form.supplier_name} onChange={(e) => setForm({ ...form, supplier_name: e.target.value })} required /></div>
                <div className="form-field"><label>Supplier Type</label><input className="form-input" value={form.supplier_type} onChange={(e) => setForm({ ...form, supplier_type: e.target.value })} /></div>
                <div className="form-field"><label>City</label><input className="form-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                <div className="form-field"><label>State</label><input className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
                <div className="form-field"><label>Reliability Score</label><input className="form-input" type="number" min="0" max="5" value={form.reliability_score} onChange={(e) => setForm({ ...form, reliability_score: e.target.value })} /></div>
                <div className="form-field"><label>Avg Delivery Days</label><input className="form-input" type="number" min="0" value={form.avg_delivery_days} onChange={(e) => setForm({ ...form, avg_delivery_days: e.target.value })} /></div>
                <div className="form-field"><label>Qty Purchased</label><input className="form-input" type="number" min="0" value={form.qty_purchased} onChange={(e) => setForm({ ...form, qty_purchased: e.target.value })} required /></div>
                <div className="form-field"><label>Unit Price</label><input className="form-input" type="number" min="0" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} required /></div>
                <div className="form-field"><label>Total Cost</label><input className="form-input" type="number" min="0" value={form.total_cost} onChange={(e) => setForm({ ...form, total_cost: e.target.value })} required /></div>
                <div className="form-field"><label>Purchase Date</label><input className="form-input" type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} /></div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  <Truck size={14} /> {submitting ? 'Saving...' : editingId !== null ? 'Update Purchase' : 'Create Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
