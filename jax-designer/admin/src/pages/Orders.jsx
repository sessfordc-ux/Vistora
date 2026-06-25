import React, { useState, useEffect } from 'react';

const API = '';

const STATUS_COLOURS = {
  pending: '#fff3e0',
  received: '#e3f2fd',
  'in-production': '#f3e5f5',
  complete: '#e8f5e9',
  flagged: '#fce4ec',
};
const STATUS_TEXT = {
  pending: '#e65100',
  received: '#1565c0',
  'in-production': '#6a1b9a',
  complete: '#2e7d32',
  flagged: '#c62828',
};

const s = {
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  h1: { fontSize: 22, fontWeight: 700 },
  filters: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  filterBtn: (active) => ({
    padding: '7px 14px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer',
    background: active ? '#1a1a2e' : '#f0f0f8', color: active ? '#fff' : '#555', border: 'none',
  }),
  table: { width: '100%', borderCollapse: 'collapse' },
  th: { background: '#f5f5fb', padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: 0.5, textTransform: 'uppercase' },
  td: { padding: '12px 14px', borderBottom: '1px solid #f0f0f8', fontSize: 13, verticalAlign: 'middle' },
  badge: (status) => ({
    background: STATUS_COLOURS[status] || '#f5f5f5',
    color: STATUS_TEXT[status] || '#555',
    padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
  }),
  btnSm: {
    background: '#f0f0f8', color: '#333', border: 'none', padding: '5px 10px',
    borderRadius: 6, fontSize: 11, cursor: 'pointer', fontWeight: 600,
  },
  btnOrange: {
    background: '#ef6c00', color: '#fff', border: 'none', padding: '5px 10px',
    borderRadius: 6, fontSize: 11, cursor: 'pointer', fontWeight: 600,
  },
  expandedRow: {
    background: '#fafafa', padding: '16px 20px',
  },
  detailGrid: { display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16 },
  detailCard: { background: '#fff', border: '1px solid #e8e8f0', borderRadius: 8, padding: 12 },
  detailLabel: { fontSize: 10, fontWeight: 700, color: '#aaa', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  detailValue: { fontSize: 13, fontWeight: 600, color: '#1a1a2e' },
  mockupRow: { display: 'flex', gap: 16, marginTop: 16 },
  mockupImg: { maxWidth: 160, maxHeight: 160, borderRadius: 8, border: '1px solid #e8e8f0' },
  logoImg: { maxWidth: 120, maxHeight: 80, borderRadius: 6, border: '1px solid #e8e8f0' },
  notesInput: {
    width: '100%', padding: '8px 12px', border: '1.5px solid #e0e0ee',
    borderRadius: 8, fontSize: 13, resize: 'vertical', minHeight: 60,
  },
  statusSelect: {
    padding: '6px 10px', border: '1.5px solid #e0e0ee', borderRadius: 8,
    fontSize: 12, fontWeight: 600, cursor: 'pointer', marginRight: 8,
  },
};

const STATUSES = ['all', 'pending', 'received', 'in-production', 'complete', 'flagged'];
const PRINT_POSITIONS = { left_chest: 'Left Chest', upper_rear: 'Upper Rear', both: 'Both Positions' };
const PRINT_METHODS = { sublimation: 'Sublimation', dtf: 'DTF Full Colour' };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expanded, setExpanded] = useState(null);
  const [notes, setNotes] = useState({});

  useEffect(() => { load(); }, [statusFilter]);

  async function load() {
    const q = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
    const res = await fetch(`${API}/api/orders${q}`);
    const data = await res.json();
    setOrders(data);
  }

  async function updateOrder(id, fields) {
    const res = await fetch(`${API}/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    });
    const updated = await res.json();
    setOrders(prev => prev.map(o => o.id === updated.id ? updated : o));
  }

  function formatSizes(sizes) {
    if (!sizes) return '—';
    return Object.entries(sizes).filter(([,q]) => q > 0).map(([s,q]) => `${s}×${q}`).join(', ');
  }

  function totalQty(sizes) {
    if (!sizes) return 0;
    return Object.values(sizes).reduce((a, b) => a + Number(b), 0);
  }

  return (
    <div>
      <div style={s.header}>
        <h1 style={s.h1}>Orders</h1>
      </div>

      <div style={s.filters}>
        {STATUSES.map(st => (
          <button key={st} style={s.filterBtn(statusFilter === st)} onClick={() => setStatusFilter(st)}>
            {st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <div style={{ background: '#fff', border: '2px dashed #e0e0ee', borderRadius: 12, padding: 40, textAlign: 'center', color: '#888' }}>
          No orders found
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, border: '1.5px solid #e8e8f0', overflow: 'hidden' }}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>#</th>
                <th style={s.th}>BC Order</th>
                <th style={s.th}>Product</th>
                <th style={s.th}>Colour / Sizes</th>
                <th style={s.th}>Print</th>
                <th style={s.th}>Total</th>
                <th style={s.th}>Status</th>
                <th style={s.th}>Date</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {orders.map(order => (
                <React.Fragment key={order.id}>
                  <tr>
                    <td style={s.td}>{order.id}</td>
                    <td style={s.td}>{order.bc_order_id ? `#${order.bc_order_id}` : '—'}</td>
                    <td style={s.td}>{order.product_name}</td>
                    <td style={s.td}>
                      <div>{order.colour_label}</div>
                      <div style={{ color: '#888', fontSize: 11 }}>{formatSizes(order.sizes)} ({totalQty(order.sizes)} items)</div>
                    </td>
                    <td style={s.td}>
                      <div style={{ fontSize: 11 }}>{PRINT_METHODS[order.print_method] || order.print_method}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>{PRINT_POSITIONS[order.print_position] || order.print_position}</div>
                    </td>
                    <td style={s.td}>£{parseFloat(order.total_price || 0).toFixed(2)}</td>
                    <td style={s.td}><span style={s.badge(order.status)}>{order.status}</span></td>
                    <td style={s.td} style={{ ...s.td, fontSize: 11, color: '#888' }}>
                      {new Date(order.created_at).toLocaleDateString('en-GB')}
                    </td>
                    <td style={s.td}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button style={s.btnSm} onClick={() => setExpanded(expanded === order.id ? null : order.id)}>
                          {expanded === order.id ? 'Close' : 'View'}
                        </button>
                        {order.pdf_url
                          ? <a href={order.pdf_url} target="_blank" style={{ ...s.btnOrange, textDecoration: 'none' }}>PDF</a>
                          : <button style={s.btnSm} onClick={() => window.open(`${API}/api/orders/${order.id}/pdf`, '_blank')}>PDF</button>
                        }
                      </div>
                    </td>
                  </tr>

                  {expanded === order.id && (
                    <tr>
                      <td colSpan={9} style={{ padding: 0 }}>
                        <div style={s.expandedRow}>
                          <div style={s.detailGrid}>
                            <div style={s.detailCard}>
                              <div style={s.detailLabel}>Customer Text</div>
                              <div style={s.detailValue}>{order.customer_text || '—'}</div>
                            </div>
                            <div style={s.detailCard}>
                              <div style={s.detailLabel}>Unit Price</div>
                              <div style={s.detailValue}>£{parseFloat(order.unit_price || 0).toFixed(2)}</div>
                            </div>
                            <div style={s.detailCard}>
                              <div style={s.detailLabel}>Total</div>
                              <div style={s.detailValue}>£{parseFloat(order.total_price || 0).toFixed(2)}</div>
                            </div>
                          </div>

                          {(order.front_canvas_url || order.back_canvas_url || order.logo_url) && (
                            <div style={s.mockupRow}>
                              {order.logo_url && (
                                <div>
                                  <div style={s.detailLabel}>Logo file</div>
                                  <img src={order.logo_url} alt="logo" style={s.logoImg} />
                                </div>
                              )}
                              {order.front_canvas_url && (
                                <div>
                                  <div style={s.detailLabel}>Front mockup</div>
                                  <img src={order.front_canvas_url} alt="front" style={s.mockupImg} />
                                </div>
                              )}
                              {order.back_canvas_url && (
                                <div>
                                  <div style={s.detailLabel}>Back mockup</div>
                                  <img src={order.back_canvas_url} alt="back" style={s.mockupImg} />
                                </div>
                              )}
                            </div>
                          )}

                          <div style={{ marginTop: 16, display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                            <div style={{ flex: 1 }}>
                              <div style={s.detailLabel}>Internal notes</div>
                              <textarea
                                style={s.notesInput}
                                defaultValue={order.notes || ''}
                                onChange={e => setNotes(p => ({ ...p, [order.id]: e.target.value }))}
                              />
                            </div>
                            <div>
                              <div style={s.detailLabel}>Update status</div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <select
                                  style={s.statusSelect}
                                  defaultValue={order.status}
                                  onChange={e => updateOrder(order.id, { status: e.target.value })}
                                >
                                  {STATUSES.filter(s => s !== 'all').map(s => (
                                    <option key={s} value={s}>{s}</option>
                                  ))}
                                </select>
                                <button style={s.btnOrange} onClick={() => updateOrder(order.id, { notes: notes[order.id] })}>
                                  Save notes
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
