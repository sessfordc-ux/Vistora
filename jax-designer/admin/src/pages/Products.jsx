import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const API = '';

const s = {
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  h1: { fontSize: 22, fontWeight: 700, color: '#1a1a2e' },
  btn: {
    background: '#ef6c00', color: '#fff', border: 'none', padding: '10px 18px',
    borderRadius: 8, fontWeight: 600, fontSize: 14, cursor: 'pointer',
  },
  btnGhost: {
    background: 'transparent', color: '#ef6c00', border: '1.5px solid #ef6c00',
    padding: '8px 14px', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer',
  },
  btnSm: {
    background: '#f0f0f8', color: '#333', border: 'none', padding: '6px 12px',
    borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600,
  },
  btnDanger: {
    background: '#fff0f0', color: '#c0392b', border: 'none', padding: '6px 12px',
    borderRadius: 6, fontSize: 12, cursor: 'pointer', fontWeight: 600,
  },
  searchBox: {
    background: '#fff', border: '1.5px solid #e0e0ee', borderRadius: 10,
    padding: '16px 20px', marginBottom: 24,
  },
  searchRow: { display: 'flex', gap: 10 },
  input: {
    flex: 1, padding: '10px 14px', border: '1.5px solid #e0e0ee', borderRadius: 8,
    fontSize: 14, outline: 'none',
  },
  card: {
    background: '#fff', border: '1.5px solid #e8e8f0', borderRadius: 12,
    padding: '16px 20px', marginBottom: 10, display: 'flex',
    alignItems: 'center', justifyContent: 'space-between',
  },
  productName: { fontWeight: 600, fontSize: 14, color: '#1a1a2e' },
  productMeta: { fontSize: 12, color: '#888', marginTop: 3 },
  actions: { display: 'flex', gap: 8, alignItems: 'center' },
  badge: (enabled) => ({
    background: enabled ? '#e8f5e9' : '#f5f5f5',
    color: enabled ? '#2e7d32' : '#888',
    padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
  }),
  searchResult: {
    background: '#fff', border: '1.5px solid #e8e8f0', borderRadius: 10,
    marginTop: 8, overflow: 'hidden',
  },
  resultItem: {
    padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    borderBottom: '1px solid #f0f0f8', cursor: 'pointer',
  },
  emptyState: {
    background: '#fff', border: '2px dashed #e0e0ee', borderRadius: 12,
    padding: '40px 20px', textAlign: 'center', color: '#888',
  },
  sectionLabel: { fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const searchTimer = useRef(null);
  const navigate = useNavigate();

  useEffect(() => { loadProducts(); }, []);

  async function loadProducts() {
    const res = await fetch(`${API}/api/products`);
    const data = await res.json();
    setProducts(data);
  }

  function handleSearchChange(e) {
    const q = e.target.value;
    setSearchQuery(q);
    clearTimeout(searchTimer.current);
    if (!q.trim()) { setSearchResults([]); return; }
    searchTimer.current = setTimeout(() => doSearch(q), 400);
  }

  async function doSearch(q) {
    setLoading(true);
    const res = await fetch(`${API}/api/products/search?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    setSearchResults(data.data || []);
    setLoading(false);
  }

  async function addProduct(bcProduct) {
    const res = await fetch(`${API}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bc_product_id: bcProduct.id,
        product_name: bcProduct.name,
        base_price: parseFloat(bcProduct.price),
        enabled: true,
      }),
    });
    const p = await res.json();
    setProducts(prev => [p, ...prev.filter(x => x.bc_product_id !== p.bc_product_id)]);
    setSearchQuery('');
    setSearchResults([]);
  }

  async function toggleEnabled(p) {
    const res = await fetch(`${API}/api/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !p.enabled }),
    });
    const updated = await res.json();
    setProducts(prev => prev.map(x => x.id === updated.id ? updated : x));
  }

  async function removeProduct(p) {
    if (!confirm(`Remove "${p.product_name}" from the designer?`)) return;
    await fetch(`${API}/api/products/${p.id}`, { method: 'DELETE' });
    setProducts(prev => prev.filter(x => x.id !== p.id));
  }

  const alreadyAdded = new Set(products.map(p => p.bc_product_id?.toString()));

  return (
    <div>
      <div style={s.header}>
        <h1 style={s.h1}>Products</h1>
      </div>

      <div style={s.searchBox}>
        <div style={s.sectionLabel}>Add a product to the designer</div>
        <div style={s.searchRow}>
          <input
            style={s.input}
            placeholder="Search your BigCommerce products (e.g. Hi-Vis Vest)…"
            value={searchQuery}
            onChange={handleSearchChange}
          />
          {loading && <span style={{ alignSelf: 'center', color: '#888', fontSize: 13 }}>Searching…</span>}
        </div>

        {searchResults.length > 0 && (
          <div style={s.searchResult}>
            {searchResults.map(p => {
              const added = alreadyAdded.has(p.id?.toString());
              return (
                <div key={p.id} style={s.resultItem}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#888' }}>£{parseFloat(p.price).toFixed(2)} · ID {p.id}</div>
                  </div>
                  {added
                    ? <span style={{ fontSize: 12, color: '#888' }}>Already added</span>
                    : <button style={s.btn} onClick={() => addProduct(p)}>+ Add</button>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div style={s.sectionLabel}>Designer-enabled products ({products.length})</div>

      {products.length === 0 ? (
        <div style={s.emptyState}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🏷️</div>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>No products added yet</div>
          <div style={{ fontSize: 13 }}>Search for a product above to add it to the designer</div>
        </div>
      ) : (
        products.map(p => (
          <div key={p.id} style={s.card}>
            <div>
              <div style={s.productName}>{p.product_name}</div>
              <div style={s.productMeta}>
                BC ID {p.bc_product_id}
                {p.base_price ? ` · £${parseFloat(p.base_price).toFixed(2)}` : ''}
              </div>
            </div>
            <div style={s.actions}>
              <span style={s.badge(p.enabled)}>{p.enabled ? 'Active' : 'Disabled'}</span>
              <button style={s.btnSm} onClick={() => navigate(`/products/${p.id}/setup`)}>
                Setup Images & Zones
              </button>
              <button style={s.btnSm} onClick={() => toggleEnabled(p)}>
                {p.enabled ? 'Disable' : 'Enable'}
              </button>
              <button style={s.btnDanger} onClick={() => removeProduct(p)}>Remove</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
