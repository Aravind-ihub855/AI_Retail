'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, BarChart3, Truck, Zap, Store
} from 'lucide-react';

const nav = [
  { label: 'Dashboard',      href: '/',           icon: LayoutDashboard },
  { label: 'Product Intel',  href: '/products',   icon: Package },
  { label: 'Performance',    href: '/analytics',  icon: BarChart3 },
  { label: 'Supply Chain',   href: '/suppliers',  icon: Truck },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Store size={20} color="#fff" />
        </div>
        <span className="sidebar-title">AI<span>Retail</span></span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <p style={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94a3b8', padding: '8px 16px 4px', marginBottom: 4 }}>
          Executive Suite
        </p>
        {nav.map(item => {
          const active = pathname === item.href;
          return (
            <Link key={item.href} href={item.href} className={`nav-item${active ? ' active' : ''}`}>
              <item.icon className="nav-icon" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer badge */}
      <div className="sidebar-footer">
        <div className="ai-badge">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{ padding: 4, background: 'rgba(79,70,229,0.1)', borderRadius: 6, display: 'flex' }}>
              <Zap size={10} color="var(--accent)" />
            </div>
            <span style={{ fontSize: '0.62rem', fontWeight: 800, color: 'var(--accent)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Core Intelligence
            </span>
          </div>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', lineHeight: 1.5, fontWeight: 500 }}>
            Live analytics & strategy pipeline active
          </p>
        </div>
      </div>
    </aside>
  );
}
