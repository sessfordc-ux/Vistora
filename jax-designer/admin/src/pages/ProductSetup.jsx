import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PrintZoneEditor from '../components/PrintZoneEditor.jsx';

const API = '';

const s = {
  back: { color: '#ef6c00', cursor: 'pointer', fontSize: 13, fontWeight: 600, marginBottom: 16, display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none' },
  h1: { fontSize: 20, fontWeight: 700, color: '#1a1a2e', marginBottom: 4 },
  sub: { fontSize: 13, color: '#888', marginBottom: 24 },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 },
  card: { background: '#fff', border: '1.5px solid #e8e8f0', borderRadius: 12, padding: 20 },
  cardTitle: { fontSize: 13, fontWeight: 700, color: '#1a1a2e', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 },
  label: { fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 5, display: 'block' },
  input: {
    width: '100%', padding: '9px 12px', border: '1.5px solid #e0e0ee',
    borderRadius: 8, fontSize: 13, outline: 'none', marginBottom: 12,
  },
  row: { display: 'flex', gap: 10, marginBottom: 12 },
  btn: {
    background: '#ef6c00', color: '#fff', border: 'none', padding: '10px 18px',
    borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer',
  },
  btnGhost: {
    background: '#f0f0f8', color: '#333', border: 'none', padding: '10px 16px',
    borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer',
  },
  btnDanger: {
    background: '#fff0f0', color: '#c0392b', border: 'none', padding: '8px 14px',
    borderRadius: 8, fontWeight: 600, fontSize: 12, cursor: 'pointer',
  },
  colourChip: (hex) => ({
    width: 20, height: 20, borderRadius: '50%', background: hex || '#ccc',
    border: '2px solid #ddd', display: 'inline-block', flexShrink: 0,
  }),
  variantCard: {
    border: '1.5px solid #e8e8f0', borderRadius: 10, padding: 16, marginBottom: 14,
    background: '#fafafa',
  },
  variantHeader: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  variantTitle: { fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 },
  tabRow: { display: 'flex', gap: 6, marginBottom: 14 },
  tab: (active) => ({
    padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
    background: active ? '#ef6c00' : '#f0f0f8', color: active ? '#fff' : '#555', border: 'none',
  }),
  uploadArea: {
    border: '2px dashed #d0d0e8', borderRadius: 8, padding: '20px 16px',
    textAlign: 'center', cursor: 'pointer', color: '#888', fontSize: 13,
    marginBottom: 10, position: 'relative', overflow: 'hidden',
  },
  imgPreview: { maxWidth: '100%', maxHeight: 200, borderRadius: 6, display: 'block', margin: '0 auto 8px' },
  saving: { color: '#888', fontSize: 12, marginLeft: 8 },
  priceGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  sectionLabel: { fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
};

export default function ProductSetup() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [newColour, setNewColour] = useState({ colour_label: '', colour_hex: '#FFD700' });
  const [activeSide, setActiveSide] = useState({});   // { imageId: 'front'|'back' }
  const [pendingZones, setPendingZones] = useState({}); // { `${imageId}-${side}`: zones[] }
  const fileInputs = useRef({});

  useEffect(() => { load(); }, [id]);

  async function load() {
    const res = await fetch(`${API}/api/products/${id}/setup`);
    const json = await res.json();
    setData(json);
  }

  async function updateProductSettings(field, value) {
    await fetch(`${API}/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    });
  }

  async function addColourVariant() {
    if (!newColour.colour_label.trim()) return;
    const res = await fetch(`${API}/api/products/${id}/images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newColour),
    });
    const img = await res.json();
    setData(prev => ({ ...prev, images: [...prev.images, { ...img, zones: [] }] }));
    setNewColour({ colour_label: '', colour_hex: '#FFD700' });
  }

  async function deleteVariant(imageId) {
    if (!confirm('Delete this colour variant and all its zones?')) return;
    await fetch(`${API}/api/products/images/${imageId}`, { method: 'DELETE' });
    setData(prev => ({ ...prev, images: prev.images.filter(i => i.id !== imageId) }));
  }

  async function uploadImage(imageId, side, file) {
    const formData = new FormData();
    formData.append('image', file);
    setSaving(true);
    const res = await fetch(`${API}/api/upload/product-image`, { method: 'POST', body: formData });
    const { url } = await res.json();

    await fetch(`${API}/api/products/images/${imageId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [`${side}_image_url`]: url }),
    });

    setData(prev => ({
      ...prev,
      images: prev.images.map(img =>
        img.id === imageId ? { ...img, [`${side}_image_url`]: url } : img
      ),
    }));
    setSaving(false);
  }

  async function saveZones(imageId, side, zones) {
    await fetch(`${API}/api/products/images/${imageId}/zones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ side, zones }),
    });
  }

  function handleZoneChange(imageId, side, zones) {
    setPendingZones(prev => ({ ...prev, [`${imageId}-${side}`]: zones }));
  }

  async function commitZones(imageId, side) {
    const zones = pendingZones[`${imageId}-${side}`];
    if (!zones) return;
    setSaving(true);
    await saveZones(imageId, side, zones);
    setSaving(false);
  }

  if (!data) return <div style={{ color: '#888', padding: 40 }}>Loading…</div>;
  const { product, images } = data;

  return (
    <div>
      <button style={s.back} onClick={() => navigate('/products')}>← Back to products</button>
      <h1 style={s.h1}>{product.product_name}</h1>
      <p style={s.sub}>Configure product images, print zones and pricing for this product.</p>

      {/* Pricing settings */}
      <div style={{ ...s.card, marginBottom: 20 }}>
        <div style={s.cardTitle}>💰 Pricing &amp; Surcharges</div>
        <div style={s.priceGrid}>
          <div>
            <label style={s.label}>Base price (£)</label>
            <input
              style={s.input}
              type="number"
              step="0.01"
              defaultValue={product.base_price || ''}
              onBlur={e => updateProductSettings('base_price', e.target.value)}
            />
          </div>
          <div>
            <label style={s.label}>Surcharge: both print positions (£)</label>
            <input
              style={s.input}
              type="number"
              step="0.01"
              defaultValue={product.surcharge_both_positions || '1.00'}
              onBlur={e => updateProductSettings('surcharge_both_positions', e.target.value)}
            />
          </div>
          <div>
            <label style={s.label}>Surcharge: DTF print method (£)</label>
            <input
              style={s.input}
              type="number"
              step="0.01"
              defaultValue={product.surcharge_dtf || '1.00'}
              onBlur={e => updateProductSettings('surcharge_dtf', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Add colour variant */}
      <div style={{ ...s.card, marginBottom: 20 }}>
        <div style={s.cardTitle}>🎨 Add Colour Variant</div>
        <div style={s.row}>
          <input
            style={{ ...s.input, flex: 1, marginBottom: 0 }}
            placeholder="Colour name (e.g. Yellow, Orange)"
            value={newColour.colour_label}
            onChange={e => setNewColour(p => ({ ...p, colour_label: e.target.value }))}
          />
          <input
            type="color"
            value={newColour.colour_hex}
            onChange={e => setNewColour(p => ({ ...p, colour_hex: e.target.value }))}
            style={{ width: 44, height: 40, padding: 2, border: '1.5px solid #e0e0ee', borderRadius: 8, cursor: 'pointer' }}
          />
          <button style={s.btn} onClick={addColourVariant}>Add</button>
        </div>
      </div>

      {/* Colour variants */}
      {images.length === 0 && (
        <div style={{ background: '#fff', border: '2px dashed #e0e0ee', borderRadius: 12, padding: 32, textAlign: 'center', color: '#888' }}>
          Add a colour variant above to get started
        </div>
      )}

      {images.map(img => {
        const side = activeSide[img.id] || 'front';
        const imageUrl = side === 'front' ? img.front_image_url : img.back_image_url;
        const zonesForSide = (img.zones || []).filter(z => z.side === side);

        return (
          <div key={img.id} style={s.variantCard}>
            <div style={s.variantHeader}>
              <div style={s.variantTitle}>
                <span style={s.colourChip(img.colour_hex)} />
                {img.colour_label}
              </div>
              <button style={s.btnDanger} onClick={() => deleteVariant(img.id)}>Delete variant</button>
            </div>

            <div style={s.tabRow}>
              {['front', 'back'].map(sd => (
                <button
                  key={sd}
                  style={s.tab(side === sd)}
                  onClick={() => setActiveSide(p => ({ ...p, [img.id]: sd }))}
                >
                  {sd === 'front' ? '👕 Front' : '👕 Back'}
                </button>
              ))}
              {saving && <span style={s.saving}>Saving…</span>}
            </div>

            <div style={s.grid}>
              {/* Image upload */}
              <div>
                <div style={s.sectionLabel}>Product image ({side})</div>
                <div
                  style={s.uploadArea}
                  onClick={() => fileInputs.current[`${img.id}-${side}`]?.click()}
                >
                  {imageUrl
                    ? <img src={imageUrl} alt="" style={s.imgPreview} />
                    : <div>Click to upload {side} image<br /><small>PNG or JPG recommended</small></div>
                  }
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    ref={el => fileInputs.current[`${img.id}-${side}`] = el}
                    onChange={e => e.target.files[0] && uploadImage(img.id, side, e.target.files[0])}
                  />
                </div>
              </div>

              {/* Zone editor */}
              <div>
                <div style={s.sectionLabel}>Print zones ({side})</div>
                {imageUrl ? (
                  <>
                    <PrintZoneEditor
                      imageUrl={imageUrl}
                      side={side}
                      initialZones={zonesForSide}
                      onChange={zones => handleZoneChange(img.id, side, zones)}
                    />
                    <button
                      style={{ ...s.btn, marginTop: 10 }}
                      onClick={() => commitZones(img.id, side)}
                    >
                      Save zones
                    </button>
                  </>
                ) : (
                  <div style={{ color: '#aaa', fontSize: 13, paddingTop: 20 }}>
                    Upload an image first to define print zones
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
