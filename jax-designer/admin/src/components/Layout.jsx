import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';

const s = {
  shell: { display: 'flex', minHeight: '100vh' },
  sidebar: {
    width: 220, background: '#1a1a2e', display: 'flex', flexDirection: 'column',
    flexShrink: 0, position: 'sticky', top: 0, height: '100vh',
  },
  logo: {
    padding: '24px 20px 20px', borderBottom: '1px solid #2a2a4a',
  },
  logoTop: { color: '#ef6c00', fontWeight: 800, fontSize: 17, letterSpacing: 1 },
  logoSub: { color: '#666', fontSize: 11, marginTop: 2 },
  nav: { flex: 1, padding: '16px 0' },
  link: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '11px 20px',
    color: '#aaa', textDecoration: 'none', fontSize: 14, transition: 'all 0.15s',
    borderLeft: '3px solid transparent',
  },
  activeLink: {
    color: '#fff', background: '#2a2a4a', borderLeft: '3px solid #ef6c00',
  },
  icon: { fontSize: 16, width: 20, textAlign: 'center' },
  main: { flex: 1, display: 'flex', flexDirection: 'column' },
  topbar: {
    background: '#fff', borderBottom: '1px solid #e8e8f0', padding: '14px 28px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  topbarTitle: { fontWeight: 700, fontSize: 15, color: '#1a1a2e' },
  badge: {
    background: '#ef6c00', color: '#fff', fontSize: 10, fontWeight: 700,
    padding: '2px 7px', borderRadius: 10, letterSpacing: 0.5,
  },
  content: { flex: 1, padding: 28 },
};

const navItems = [
  { to: '/products', icon: '🏷️', label: 'Products' },
  { to: '/orders', icon: '📋', label: 'Orders' },
];

export default function Layout() {
  return (
    <div style={s.shell}>
      <aside style={s.sidebar}>
        <div style={s.logo}>
          <div style={s.logoTop}>JAX FIRST AID</div>
          <div style={s.logoSub}>Product Designer Admin</div>
        </div>
        <nav style={s.nav}>
          {navItems.map(({ to, icon, label }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({ ...s.link, ...(isActive ? s.activeLink : {}) })}
            >
              <span style={s.icon}>{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div style={s.main}>
        <div style={s.topbar}>
          <span style={s.topbarTitle}>JAX Designer</span>
          <span style={s.badge}>ADMIN</span>
        </div>
        <div style={s.content}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
