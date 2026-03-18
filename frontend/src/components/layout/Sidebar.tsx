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
        <p style={{ fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#1e3a5f', padding: '8px 14px 4px', marginBottom: 4 }}>
          Main Menu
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Zap size={12} color="#818cf8" />
            <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#818cf8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              AI Engine Active
            </span>
          </div>
          <p style={{ fontSize: '0.68rem', color: '#374151', lineHeight: 1.5 }}>
            Monitoring demand & inventory patterns 24/7
          </p>
        </div>
      </div>
    </aside>
  );
}
