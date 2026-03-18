'use client';

import React, { useEffect, useState } from 'react';
import { fetchDashboard, triggerWebhook, WebhookAction } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import MarkdownRenderer from '@/components/MarkdownRenderer';
import {
  Zap, RefreshCcw, Loader2, X, ChevronDown, ChevronUp, 
  BarChart3, FileText, Package, Layout
} from 'lucide-react';

// ─── Action definitions ─────────────────────────────────────────────────────
const ACTIONS: {
  key: WebhookAction;
  emoji: string;
  title: string;
  desc: string;
  color: string;
  icon: any;
}[] = [
    {
      key: 'sales_analysis',
      emoji: '📊',
      title: 'Sales Analysis',
      desc: 'Deep-dive into revenue trends and product profitability.',
      color: '#4f46e5',
      icon: BarChart3
    },
    {
      key: 'inventory_optimization',
      emoji: '📦',
      title: 'Inventory Optimization',
      desc: 'Restock suggestions and stock-level health checks.',
      color: '#059669',
      icon: Package
    },
  ];

// ─── Helper to recursively find common report keys in n8n nested objects
function findReportContent(obj: any): string | null {
  if (!obj || typeof obj !== 'object') return null;
  const keys = ['response', 'output', 'message', 'text', 'result', 'report', 'markdown'];
  for (const key of keys) {
    if (typeof obj[key] === 'string' && obj[key].trim().length > 10) return obj[key];
  }
  if (obj.json) return findReportContent(obj.json);
  if (obj['$inputItem']) return findReportContent(obj['$inputItem']);
  if (Array.isArray(obj)) return findReportContent(obj[0]);
  if (obj.items) return findReportContent(obj.items);
  for (const key in obj) {
    if (typeof obj[key] === 'object') {
      const found = findReportContent(obj[key]);
      if (found) return found;
    }
  }
  return null;
}

// Transform structured inventory data into markdown table
function formatInventoryResult(result: any): string | null {
  const items = result?.items || (Array.isArray(result) ? result : null);
  if (!items || !items[0]) return null;
  
  const first = items[0].json || items[0];
  // More robust check: does this look like an inventory item?
  const isInventory = (
    'product_name' in first && 
    ('current_stock' in first || 'reorder_level' in first || 'suggested_reorder' in first)
  );
  if (!isInventory) return null;

  let md = "## 📦 Inventory Optimization Report\n";
  md += "*AI-driven analysis of stock levels and reorder suggestions*\n\n";
  md += "| Product | Category | Stock | Level | Status | Reorder |\n";
  md += "|:------- |:------- |:----- |:----- |:------ |:------- |\n";
  
  items.forEach((item: any) => {
    const d = item.json || item;
    const stock = d.current_stock ?? 0;
    const level = d.reorder_level ?? 0;
    const status = d.status || (stock <= level ? 'Restock Required' : 'Normal');
    const statusIcon = status === 'Restock Required' ? '🔴' : status === 'Overstock' ? '🔵' : '🟢';
    const reorder = d.suggested_reorder > 0 ? `**${d.suggested_reorder}**` : '-';
    
    md += `| **${d.product_name}** | ${d.category || '-'} | ${stock} | ${level} | ${statusIcon} ${status} | ${reorder} |\n`;
  });
  
  return md;
}

// ─── Main Dashboard Page ────────────────────────────────────────────────────
export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeAction, setActiveAction] = useState<WebhookAction | null>(null);
  const [mainReport, setMainReport] = useState<{ action: WebhookAction; markdown: string } | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetchDashboard());
    } catch {
      setError('Cannot reach backend. Ensure the server is running on port 5000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleTrigger = async (action: WebhookAction) => {
    setActiveAction(action);
    try {
      const result = await triggerWebhook(action, { source: 'AIRetail Dashboard' });
      let markdown = '';
      if (typeof result === 'string' && result.trim()) {
        markdown = result;
      } else {
        const formatted = formatInventoryResult(result);
        if (formatted) {
          markdown = formatted;
        } else {
          const extracted = findReportContent(result);
          if (extracted) {
            markdown = extracted;
          } else if (result && typeof result === 'object') {
            if (result.message && (result.message.includes('triggered') || result.message.includes('204'))) {
              markdown = `### ℹ️ Webhook Status\n${result.message}\n\n*Note: No markdown report was found.*`;
            } else {
              markdown = '```json\n' + JSON.stringify(result, null, 2) + '\n```';
            }
          } else {
            markdown = String(result) || 'No response data.';
          }
        }
      }
      setMainReport({ action, markdown });
    } catch (e: any) {
      setMainReport({ action, markdown: `## ❌ Webhook Error\n\n${e?.message || 'Check connection.'}` });
    } finally {
      setActiveAction(null);
    }
  };

  if (loading) return (
    <div className="spinner-wrap">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
        <RefreshCcw size={32} color="var(--accent)" />
      </motion.div>
    </div>
  );

  return (
    <div className="page-wrapper" style={{ maxWidth: 1200, margin: '0 auto' }}>
      <header className="page-header">
        <div>
          <h1 className="page-title"><span className="accent">AI</span> Strategy Hub</h1>
          <p className="page-subtitle">Trigger intelligent insights and optimization workflows</p>
        </div>
        <button className="btn-ghost" onClick={load}><RefreshCcw size={14} /> Sync Status</button>
      </header>

      {error && <div className="status-banner error">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginBottom: 48 }}>
        {ACTIONS.map((action) => {
          const isRunning = activeAction === action.key;
          return (
            <motion.div
              key={action.key}
              whileHover={{ y: -4 }}
              className="action-card"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ 
                  width: 56, height: 56, 
                  background: `${action.color}08`, 
                  borderRadius: 16, 
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 20,
                  border: `1px solid ${action.color}15`
                }}>
                  <action.icon size={24} color={action.color} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 8, color: '#0f172a' }}>{action.title}</h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.6, marginBottom: 24 }}>{action.desc}</p>
              </div>

              <button
                className="btn-primary"
                onClick={() => handleTrigger(action.key)}
                disabled={!!activeAction}
                style={{ background: action.color, width: '100%', justifyContent: 'center' }}
              >
                {isRunning ? (
                  <><Loader2 size={16} className="animate-spin" /> Processing...</>
                ) : (
                  <><Zap size={16} /> Generate Strategy</>
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {mainReport ? (
          <motion.div
            key={mainReport.action}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="table-card"
            style={{ padding: 0, overflow: 'hidden' }}
          >
            <div style={{ 
              padding: '24px 32px', 
              background: '#f8fafc', 
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: '#fff', padding: 8, borderRadius: 10, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <FileText size={20} color="var(--accent)" />
                </div>
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Strategy Report: {ACTIONS.find(a => a.key === mainReport.action)?.title}</h2>
                  <p style={{ fontSize: '0.75rem', color: '#64748b' }}>Delivered by AI Engine • {new Date().toLocaleTimeString()}</p>
                </div>
              </div>
              <button className="action-btn" onClick={() => setMainReport(null)}><X size={14} /> Clear</button>
            </div>
            <div style={{ padding: '40px' }}>
              <MarkdownRenderer content={mainReport.markdown} />
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ 
              padding: '80px 40px', 
              textAlign: 'center', 
              border: '2px dashed #e2e8f0', 
              borderRadius: 24,
              color: '#94a3b8'
            }}
          >
            <Layout size={48} style={{ marginBottom: 16, opacity: 0.5 }} />
            <p style={{ fontWeight: 600 }}>No active strategy report</p>
            <p style={{ fontSize: '0.85rem', marginTop: 4 }}>Select an action above to trigger AI generation</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
