import React, { useRef, useState, useEffect, useCallback } from 'react';

const ZONE_PRESETS = [
  { label: 'Left Chest', key: 'left_chest', color: 'rgba(239,108,0,0.35)', border: '#ef6c00' },
  { label: 'Upper Rear', key: 'upper_rear', color: 'rgba(33,150,243,0.35)', border: '#2196f3' },
];

const s = {
  wrap: { position: 'relative', display: 'inline-block', userSelect: 'none' },
  canvas: { display: 'block', borderRadius: 8, cursor: 'crosshair' },
  zone: (z, selected) => ({
    position: 'absolute',
    left: z.x, top: z.y, width: z.width, height: z.height,
    background: z.color,
    border: `2px ${selected ? 'solid' : 'dashed'} ${z.border}`,
    borderRadius: 4,
    cursor: 'move',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }),
  zoneLabel: {
    background: 'rgba(0,0,0,0.55)', color: '#fff', fontSize: 11, fontWeight: 700,
    padding: '2px 8px', borderRadius: 4, pointerEvents: 'none', letterSpacing: 0.5,
  },
  handle: {
    position: 'absolute', right: -5, bottom: -5, width: 12, height: 12,
    background: '#fff', border: '2px solid #333', borderRadius: 2, cursor: 'nwse-resize',
  },
  toolbar: { display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' },
  zoneBtn: (color, border) => ({
    background: color, border: `2px solid ${border}`, color: '#fff',
    padding: '6px 14px', borderRadius: 8, cursor: 'pointer', fontWeight: 700,
    fontSize: 12, display: 'flex', alignItems: 'center', gap: 6,
  }),
  deleteBtn: {
    background: '#fff0f0', border: '1.5px solid #e74c3c', color: '#c0392b',
    padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600,
  },
  hint: { fontSize: 11, color: '#888', marginTop: 8 },
};

export default function PrintZoneEditor({ imageUrl, side, initialZones = [], onChange }) {
  const containerRef = useRef(null);
  const imgRef = useRef(null);
  const [zones, setZones] = useState(initialZones.map((z, i) => ({
    ...z, id: z.id || `z${i}`,
    ...findPreset(z.zone_key),
  })));
  const [selected, setSelected] = useState(null);
  const [drag, setDrag] = useState(null); // { type: 'move'|'resize', zoneId, startX, startY, origZone }
  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });

  function findPreset(key) {
    return ZONE_PRESETS.find(p => p.key === key) || ZONE_PRESETS[0];
  }

  useEffect(() => {
    if (imgRef.current?.complete) handleImgLoad();
  }, [imageUrl]);

  function handleImgLoad() {
    if (!imgRef.current) return;
    setImgSize({ w: imgRef.current.offsetWidth, h: imgRef.current.offsetHeight });
  }

  function addZone(preset) {
    const existing = zones.find(z => z.key === preset.key);
    if (existing) { setSelected(existing.id); return; }
    const newZone = {
      id: `z${Date.now()}`,
      zone_name: preset.label,
      zone_key: preset.key,
      x: 80, y: 80, width: 180, height: 120,
      color: preset.color, border: preset.border,
    };
    const updated = [...zones, newZone];
    setZones(updated);
    setSelected(newZone.id);
    emitChange(updated);
  }

  function deleteZone(id) {
    const updated = zones.filter(z => z.id !== id);
    setZones(updated);
    setSelected(null);
    emitChange(updated);
  }

  function emitChange(z) {
    onChange?.(z.map(({ id, zone_name, zone_key, x, y, width, height }) =>
      ({ zone_name, zone_key, x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) })
    ));
  }

  const onMouseDown = useCallback((e, zoneId, type) => {
    e.stopPropagation();
    e.preventDefault();
    setSelected(zoneId);
    const zone = zones.find(z => z.id === zoneId);
    setDrag({ type, zoneId, startX: e.clientX, startY: e.clientY, origZone: { ...zone } });
  }, [zones]);

  const onMouseMove = useCallback((e) => {
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setZones(prev => prev.map(z => {
      if (z.id !== drag.zoneId) return z;
      if (drag.type === 'move') {
        return { ...z, x: Math.max(0, drag.origZone.x + dx), y: Math.max(0, drag.origZone.y + dy) };
      } else {
        return { ...z, width: Math.max(40, drag.origZone.width + dx), height: Math.max(30, drag.origZone.height + dy) };
      }
    }));
  }, [drag]);

  const onMouseUp = useCallback(() => {
    if (drag) { emitChange(zones); setDrag(null); }
  }, [drag, zones]);

  return (
    <div>
      <div style={s.toolbar}>
        {ZONE_PRESETS.map(preset => (
          <button
            key={preset.key}
            style={s.zoneBtn(preset.color, preset.border)}
            onClick={() => addZone(preset)}
          >
            + {preset.label}
          </button>
        ))}
        {selected && (
          <button style={s.deleteBtn} onClick={() => deleteZone(selected)}>
            Delete selected zone
          </button>
        )}
      </div>

      <div
        ref={containerRef}
        style={s.wrap}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
      >
        <img
          ref={imgRef}
          src={imageUrl}
          alt={`Product ${side}`}
          style={{ ...s.canvas, maxWidth: 500, maxHeight: 500 }}
          onLoad={handleImgLoad}
          draggable={false}
        />

        {zones.map(z => (
          <div
            key={z.id}
            style={s.zone(z, selected === z.id)}
            onMouseDown={(e) => onMouseDown(e, z.id, 'move')}
          >
            <span style={s.zoneLabel}>{z.zone_name}</span>
            <div
              style={s.handle}
              onMouseDown={(e) => onMouseDown(e, z.id, 'resize')}
            />
          </div>
        ))}
      </div>

      <p style={s.hint}>
        Click a zone button to add it, then drag to position. Drag the corner handle to resize.
        {zones.length > 0 && ` ${zones.length} zone(s) defined.`}
      </p>
    </div>
  );
}
