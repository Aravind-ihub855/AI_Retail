'use client';

import React, { FormEvent, useEffect, useState } from 'react';
import { createProductRecord, deleteProductRecord, fetchProductIntelligence, updateProductRecord } from '@/lib/api';
import { motion } from 'framer-motion';
import { Package, Plus, RefreshCcw } from 'lucide-react';

type ProductRow = {
  product_id: number;
  product_name: string;
  category: string;
  sub_category: string;
  brand: string;
  unit_type: string;
  unit_size: string;
  base_price: number;
  discount_pct: number;
  final_price: number;
  pricing_reason: string;
  current_stock: number;
  reorder_level: number;
  max_capacity: number;
  stock_status: string;
};

const initialForm = {
  product_name: '',
  category: '',
  sub_category: '',
  brand: '',
  unit_type: '',
  unit_size: '',
  base_price: '0',
  discount_pct: '0',
  final_price: '0',
  pricing_reason: '',
  current_stock: '0',
  reorder_level: '0',
  max_capacity: '0',
  stock_status: 'Normal',
};

export default function ProductsPage() {
  const [rows, setRows] = useState<ProductRow[]>([]);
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
      const data = await fetchProductIntelligence();
      setRows(data);
    } catch (error: any) {
      setStatus({ type: 'error', message: error?.message || 'Failed to load products.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, []);

  const filtered = rows.filter((row) =>
    [row.product_name, row.category, row.brand, row.sub_category]
      .join(' ')
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setIsModalOpen(true);
  };

  const openEditModal = (row: ProductRow) => {
    setEditingId(row.product_id);
    setForm({
      product_name: row.product_name || '',
      category: row.category || '',
      sub_category: row.sub_category || '',
      brand: row.brand || '',
      unit_type: row.unit_type || '',
      unit_size: row.unit_size || '',
      base_price: String(row.base_price ?? 0),
      discount_pct: String(row.discount_pct ?? 0),
      final_price: String(row.final_price ?? 0),
      pricing_reason: row.pricing_reason || '',
      current_stock: String(row.current_stock ?? 0),
      reorder_level: String(row.reorder_level ?? 0),
      max_capacity: String(row.max_capacity ?? 0),
      stock_status: row.stock_status || 'Normal',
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
        base_price: Number(form.base_price),
        discount_pct: Number(form.discount_pct),
        final_price: Number(form.final_price),
        current_stock: Number(form.current_stock),
        reorder_level: Number(form.reorder_level),
        max_capacity: Number(form.max_capacity),
      };

      if (editingId !== null) {
        await updateProductRecord(editingId, payload);
        setStatus({ type: 'success', message: `Product ${editingId} updated.` });
      } else {
        await createProductRecord(payload);
        setStatus({ type: 'success', message: 'Product created.' });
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
    const confirmed = window.confirm(`Delete product ${productId}? This also removes pricing, inventory, sales, and purchase records for that product.`);
    if (!confirmed) return;
    try {
      await deleteProductRecord(productId);
      setStatus({ type: 'success', message: `Product ${productId} deleted.` });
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
          <h1 className="page-title"><span className="accent">Product</span> Intelligence</h1>
          <p className="page-subtitle">master_data, pricing, inventory with full CRUD</p>
        </div>
        <div className="toolbar-actions">
          <input
            className="search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search product, brand, category..."
          />
          <button className="btn-ghost" onClick={loadRows}><RefreshCcw size={14} /> Refresh</button>
          <button className="btn-primary" onClick={openCreateModal}><Plus size={14} /> Add Product</button>
        </div>
      </div>

      {status && <div className={`status-banner ${status.type}`}>{status.message}</div>}

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Product</th>
              <th>Category / Sub</th>
              <th>Brand</th>
              <th style={{ textAlign: 'right' }}>Base Price</th>
              <th style={{ textAlign: 'right' }}>Discount</th>
              <th style={{ textAlign: 'right' }}>Final Price</th>
              <th>Pricing Reason</th>
              <th style={{ textAlign: 'right' }}>Stock</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => {
              const stockPct = row.max_capacity > 0 ? Math.min((row.current_stock / row.max_capacity) * 100, 100) : 0;
              let badgeCls = 'badge badge-success';
              if (row.stock_status === 'Low Stock') badgeCls = 'badge badge-warning';
              else if (row.stock_status === 'Out of Stock') badgeCls = 'badge badge-danger';
              else if (row.stock_status === 'Overstock') badgeCls = 'badge badge-neutral';

              return (
                <motion.tr
                  key={row.product_id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.015, 0.4) }}
                >
                  <td className="td-mono td-muted">{row.product_id}</td>
                  <td className="td-primary">{row.product_name}</td>
                  <td>
                    <span style={{ color: '#64748b' }}>{row.category}</span>
                    <span style={{ color: '#cbd5e1' }}> / {row.sub_category}</span>
                  </td>
                  <td>{row.brand}</td>
                  <td style={{ textAlign: 'right' }}>Rs.{row.base_price}</td>
                  <td style={{ textAlign: 'right' }}><span style={{ color: 'var(--emerald)', fontWeight: 700 }}>{row.discount_pct}%</span></td>
                  <td style={{ textAlign: 'right' }}><span className="td-primary" style={{ fontWeight: 800 }}>Rs.{row.final_price}</span></td>
                  <td style={{ color: '#64748b', fontSize: '0.75rem' }}>{row.pricing_reason}</td>
                  <td>
                    <div className="stock-bar-wrap" style={{ 
                      width: 100, height: 6, background: '#f1f5f9', borderRadius: 10, overflow: 'hidden', display: 'flex' 
                    }}>
                      <div
                        style={{ 
                          width: `${stockPct}%`, 
                          background: row.current_stock <= row.reorder_level ? 'var(--rose)' : 'var(--accent)',
                          borderRadius: 10
                        }}
                      />
                    </div>
                  </td>
                  <td><span className={badgeCls}>{row.stock_status}</span></td>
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
        {filtered.length === 0 && <div className="empty-state">No products match your search.</div>}
      </div>

      {isModalOpen && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{editingId !== null ? 'Edit Product Record' : 'Create Product Record'}</div>
                <div className="modal-subtitle">This writes directly to `master_data`, `pricing`, and `inventory`.</div>
              </div>
              <button className="action-btn" onClick={closeModal}>Close</button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-field"><label>Product Name</label><input className="form-input" value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} required /></div>
                <div className="form-field"><label>Brand</label><input className="form-input" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} required /></div>
                <div className="form-field"><label>Category</label><input className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required /></div>
                <div className="form-field"><label>Sub Category</label><input className="form-input" value={form.sub_category} onChange={(e) => setForm({ ...form, sub_category: e.target.value })} required /></div>
                <div className="form-field"><label>Unit Type</label><input className="form-input" value={form.unit_type} onChange={(e) => setForm({ ...form, unit_type: e.target.value })} /></div>
                <div className="form-field"><label>Unit Size</label><input className="form-input" value={form.unit_size} onChange={(e) => setForm({ ...form, unit_size: e.target.value })} /></div>
                <div className="form-field"><label>Base Price</label><input className="form-input" type="number" min="0" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} required /></div>
                <div className="form-field"><label>Discount %</label><input className="form-input" type="number" min="0" value={form.discount_pct} onChange={(e) => setForm({ ...form, discount_pct: e.target.value })} required /></div>
                <div className="form-field"><label>Final Price</label><input className="form-input" type="number" min="0" value={form.final_price} onChange={(e) => setForm({ ...form, final_price: e.target.value })} required /></div>
                <div className="form-field"><label>Pricing Reason</label><input className="form-input" value={form.pricing_reason} onChange={(e) => setForm({ ...form, pricing_reason: e.target.value })} /></div>
                <div className="form-field"><label>Current Stock</label><input className="form-input" type="number" min="0" value={form.current_stock} onChange={(e) => setForm({ ...form, current_stock: e.target.value })} required /></div>
                <div className="form-field"><label>Reorder Level</label><input className="form-input" type="number" min="0" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} required /></div>
                <div className="form-field"><label>Max Capacity</label><input className="form-input" type="number" min="0" value={form.max_capacity} onChange={(e) => setForm({ ...form, max_capacity: e.target.value })} required /></div>
                <div className="form-field">
                  <label>Stock Status</label>
                  <select className="form-select" value={form.stock_status} onChange={(e) => setForm({ ...form, stock_status: e.target.value })}>
                    <option value="Normal">Normal</option>
                    <option value="Low Stock">Low Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                    <option value="Overstock">Overstock</option>
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-ghost" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  <Package size={14} /> {submitting ? 'Saving...' : editingId !== null ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
