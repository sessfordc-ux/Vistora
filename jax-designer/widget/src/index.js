// JAX Designer Storefront Widget
// Injected via BigCommerce Script Manager on enabled product pages

import { fabric } from 'fabric';

const API_BASE = window.JAX_DESIGNER_API || 'https://your-app.railway.app';
const STORE_HASH = window.JAX_STORE_HASH || '';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];

const PRINT_POSITIONS = [
  { key: 'left_chest', label: 'Left Chest Only', description: 'Logo/text on left chest', surcharge: 0 },
  { key: 'upper_rear', label: 'Upper Rear Only', description: 'Logo/text on upper back', surcharge: 0 },
  { key: 'both', label: 'Both Positions', description: 'Left chest + upper rear', surcharge: 1 },
];

const PRINT_METHODS = [
  {
    key: 'sublimation',
    label: 'Standard Sublimation',
    surcharge: 0,
    info: 'Colours may appear slightly washed out on hi-vis fabric. Blues and whites can look more green due to colour clash with the garment.',
    warn: true,
  },
  {
    key: 'dtf',
    label: 'DTF Full Colour',
    surcharge: 1,
    info: 'Full colour, vivid finish. Best for logos with blue, white or dark colours. Recommended for most logos.',
    warn: false,
  },
];

const css = `
#jax-modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.6);
  z-index: 99999; display: flex; align-items: center; justify-content: center;
  padding: 16px; box-sizing: border-box;
}
#jax-modal {
  background: #fff; border-radius: 16px; width: 100%; max-width: 960px;
  max-height: 92vh; display: flex; flex-direction: column; overflow: hidden;
  box-shadow: 0 24px 64px rgba(0,0,0,0.3);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
#jax-modal * { box-sizing: border-box; }
#jax-modal-header {
  background: #1a1a2e; color: #fff; padding: 16px 24px;
  display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;
}
#jax-modal-header h2 { margin: 0; font-size: 17px; font-weight: 700; }
#jax-modal-header .step-indicator { font-size: 12px; color: #aaa; }
#jax-close {
  background: none; border: none; color: #fff; font-size: 22px;
  cursor: pointer; padding: 0 4px; line-height: 1;
}
#jax-steps {
  display: flex; background: #f5f6fa; border-bottom: 1px solid #e8e8f0;
  flex-shrink: 0; overflow-x: auto;
}
.jax-step-tab {
  flex: 1; min-width: 80px; padding: 12px 8px; text-align: center;
  font-size: 11px; font-weight: 700; color: #aaa; cursor: pointer;
  border-bottom: 3px solid transparent; white-space: nowrap;
  transition: all 0.2s; letter-spacing: 0.3px; text-transform: uppercase;
}
.jax-step-tab.active { color: #ef6c00; border-bottom-color: #ef6c00; background: #fff; }
.jax-step-tab.done { color: #2e7d32; }
#jax-modal-body { flex: 1; overflow-y: auto; display: flex; }
#jax-canvas-pane {
  width: 420px; flex-shrink: 0; background: #f5f6fa;
  border-right: 1px solid #e8e8f0; display: flex; flex-direction: column;
  align-items: center; padding: 20px;
}
#jax-canvas-controls {
  display: flex; gap: 8px; margin-bottom: 12px; width: 100%;
}
.jax-side-btn {
  flex: 1; padding: 8px; border-radius: 8px; border: 2px solid #e0e0ee;
  background: #fff; font-size: 12px; font-weight: 700; cursor: pointer;
  transition: all 0.15s; color: #555;
}
.jax-side-btn.active { border-color: #ef6c00; color: #ef6c00; background: #fff5ee; }
#jax-canvas-wrap { position: relative; }
#jax-canvas-wrap canvas { border-radius: 8px; box-shadow: 0 4px 16px rgba(0,0,0,0.1); }
#jax-zone-hint {
  font-size: 11px; color: #888; text-align: center; margin-top: 8px; min-height: 16px;
}
#jax-config-pane {
  flex: 1; padding: 20px 24px; overflow-y: auto;
}
.jax-step-content { display: none; }
.jax-step-content.active { display: block; }
.jax-step-title { font-size: 15px; font-weight: 700; color: #1a1a2e; margin-bottom: 4px; }
.jax-step-sub { font-size: 12px; color: #888; margin-bottom: 18px; }
.jax-colour-grid { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 14px; }
.jax-colour-btn {
  display: flex; align-items: center; gap: 8px; padding: 8px 14px;
  border: 2px solid #e0e0ee; border-radius: 10px; background: #fff;
  cursor: pointer; font-size: 13px; font-weight: 600; transition: all 0.15s;
}
.jax-colour-btn.selected { border-color: #ef6c00; background: #fff5ee; }
.jax-colour-dot { width: 18px; height: 18px; border-radius: 50%; border: 1px solid rgba(0,0,0,0.15); }
.jax-size-grid {
  display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; margin-bottom: 14px;
}
.jax-size-row {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
}
.jax-size-label { font-size: 11px; font-weight: 700; color: #555; }
.jax-size-input {
  width: 100%; text-align: center; padding: 6px; border: 1.5px solid #e0e0ee;
  border-radius: 8px; font-size: 14px; font-weight: 700;
}
.jax-section-label {
  font-size: 10px; font-weight: 700; color: #aaa; text-transform: uppercase;
  letter-spacing: 0.8px; margin-bottom: 8px; margin-top: 16px;
}
.jax-upload-area {
  border: 2px dashed #d0d0e8; border-radius: 10px; padding: 24px 16px;
  text-align: center; cursor: pointer; color: #888; font-size: 13px;
  margin-bottom: 12px; transition: border-color 0.15s; position: relative;
}
.jax-upload-area:hover { border-color: #ef6c00; }
.jax-upload-area img { max-height: 80px; margin-bottom: 8px; display: block; margin: 0 auto 8px; }
.jax-upload-area .warn { color: #e65100; font-size: 11px; margin-top: 6px; }
.jax-text-row { display: flex; gap: 8px; margin-bottom: 12px; align-items: flex-end; }
.jax-text-input {
  flex: 1; padding: 10px 12px; border: 1.5px solid #e0e0ee;
  border-radius: 8px; font-size: 14px;
}
.jax-btn-sm {
  padding: 9px 14px; border-radius: 8px; border: none; font-size: 12px;
  font-weight: 700; cursor: pointer; background: #1a1a2e; color: #fff;
}
.jax-btn-sm.secondary { background: #f0f0f8; color: #555; }
.jax-option-card {
  border: 2px solid #e0e0ee; border-radius: 12px; padding: 14px 16px;
  margin-bottom: 10px; cursor: pointer; transition: all 0.15s;
  display: flex; align-items: flex-start; gap: 12px;
}
.jax-option-card:hover { border-color: #bbb; }
.jax-option-card.selected { border-color: #ef6c00; background: #fff5ee; }
.jax-option-radio {
  width: 18px; height: 18px; border-radius: 50%; border: 2px solid #ccc;
  flex-shrink: 0; margin-top: 2px; display: flex; align-items: center; justify-content: center;
}
.jax-option-card.selected .jax-option-radio { border-color: #ef6c00; background: #ef6c00; }
.jax-option-card.selected .jax-option-radio::after {
  content: ''; width: 7px; height: 7px; border-radius: 50%; background: #fff;
}
.jax-option-title { font-weight: 700; font-size: 14px; color: #1a1a2e; }
.jax-option-sub { font-size: 12px; color: #777; margin-top: 2px; }
.jax-option-price { font-size: 12px; font-weight: 700; color: #ef6c00; margin-top: 3px; }
.jax-info-box {
  background: #fff8e1; border-left: 3px solid #f59e0b; border-radius: 6px;
  padding: 10px 14px; margin-top: 8px; font-size: 12px; color: #555; line-height: 1.5;
}
.jax-info-box.warn { background: #fff3e0; border-color: #ef6c00; }
#jax-price-summary {
  background: #f5f6fa; border-top: 1px solid #e8e8f0;
  padding: 14px 24px; display: flex; align-items: center; justify-content: space-between;
  flex-shrink: 0;
}
#jax-price-breakdown { font-size: 12px; color: #888; }
#jax-price-total { font-size: 18px; font-weight: 800; color: #1a1a2e; }
#jax-modal-footer {
  background: #fff; border-top: 1px solid #e8e8f0;
  padding: 14px 24px; display: flex; gap: 10px; justify-content: flex-end; flex-shrink: 0;
}
.jax-btn-back {
  padding: 11px 20px; border-radius: 10px; border: 2px solid #e0e0ee;
  background: #fff; font-size: 14px; font-weight: 700; cursor: pointer; color: #555;
}
.jax-btn-next {
  padding: 11px 24px; border-radius: 10px; border: none;
  background: #ef6c00; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer;
}
.jax-btn-next:disabled { background: #ccc; cursor: not-allowed; }
.jax-btn-atc {
  padding: 11px 28px; border-radius: 10px; border: none;
  background: #2e7d32; color: #fff; font-size: 14px; font-weight: 700; cursor: pointer;
}
.jax-review-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; }
.jax-review-item { background: #f9f9fc; border-radius: 8px; padding: 12px; }
.jax-review-label { font-size: 10px; font-weight: 700; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
.jax-review-value { font-size: 13px; font-weight: 600; color: #1a1a2e; }
@media (max-width: 700px) {
  #jax-modal-body { flex-direction: column; }
  #jax-canvas-pane { width: 100%; border-right: none; border-bottom: 1px solid #e8e8f0; }
  .jax-review-grid { grid-template-columns: 1fr; }
}
`;

class JaxDesigner {
  constructor(config) {
    this.config = config; // { product, images } from API
    this.state = {
      step: 0,
      colour: null,       // selected product_image row
      sizes: {},          // { S: 2, M: 1, ... }
      side: 'front',
      logoUrl: null,
      logoWarnings: [],
      customerText: '',
      textAdded: false,
      printPosition: null,
      printMethod: null,
    };
    this.canvases = { front: null, back: null };
    this.fabricObjects = { logo: { front: null, back: null }, text: { front: null, back: null } };
    this.injectStyles();
    this.render();
  }

  injectStyles() {
    if (document.getElementById('jax-styles')) return;
    const style = document.createElement('style');
    style.id = 'jax-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  get product() { return this.config.product; }
  get images() { return this.config.images; }

  get unitPrice() {
    let price = parseFloat(this.product.base_price || 0);
    if (this.state.printPosition === 'both') price += parseFloat(this.product.surcharge_both_positions || 1);
    if (this.state.printMethod === 'dtf') price += parseFloat(this.product.surcharge_dtf || 1);
    return price;
  }

  get totalQty() {
    return Object.values(this.state.sizes).reduce((a, b) => a + (parseInt(b) || 0), 0);
  }

  get totalPrice() { return this.unitPrice * this.totalQty; }

  render() {
    const overlay = document.createElement('div');
    overlay.id = 'jax-modal-overlay';
    overlay.innerHTML = this.modalHtml();
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    overlay.querySelector('#jax-close').addEventListener('click', () => this.destroy());
    overlay.addEventListener('click', e => { if (e.target === overlay) this.destroy(); });

    this.bindStepTabs();
    this.bindStep(0);
    this.initCanvases();
  }

  modalHtml() {
    const steps = ['Colour & Sizes', 'Logo & Text', 'Position', 'Print Method', 'Review'];
    return `
      <div id="jax-modal">
        <div id="jax-modal-header">
          <h2>🎨 Design Your ${this.product.product_name}</h2>
          <div style="display:flex;align-items:center;gap:16px">
            <span class="step-indicator">Step <span id="jax-step-num">1</span> of ${steps.length}</span>
            <button id="jax-close">✕</button>
          </div>
        </div>

        <div id="jax-steps">
          ${steps.map((s, i) => `<div class="jax-step-tab${i === 0 ? ' active' : ''}" data-step="${i}">${i + 1}. ${s}</div>`).join('')}
        </div>

        <div id="jax-modal-body">
          <div id="jax-canvas-pane">
            <div id="jax-canvas-controls">
              <button class="jax-side-btn active" data-side="front">👕 Front</button>
              <button class="jax-side-btn" data-side="back">👕 Back</button>
            </div>
            <div id="jax-canvas-wrap">
              <canvas id="jax-canvas-front"></canvas>
              <canvas id="jax-canvas-back" style="display:none"></canvas>
            </div>
            <div id="jax-zone-hint"></div>
          </div>

          <div id="jax-config-pane">
            ${this.step0Html()}
            ${this.step1Html()}
            ${this.step2Html()}
            ${this.step3Html()}
            ${this.step4Html()}
          </div>
        </div>

        <div id="jax-price-summary">
          <div id="jax-price-breakdown">Select options to see pricing</div>
          <div id="jax-price-total"></div>
        </div>

        <div id="jax-modal-footer">
          <button class="jax-btn-back" id="jax-btn-back" style="display:none">← Back</button>
          <button class="jax-btn-next" id="jax-btn-next">Next →</button>
          <button class="jax-btn-atc" id="jax-btn-atc" style="display:none">✓ Add to Cart</button>
        </div>
      </div>`;
  }

  step0Html() {
    const colourOptions = this.images.map(img => `
      <button class="jax-colour-btn" data-image-id="${img.id}" data-colour="${img.colour_label}">
        <span class="jax-colour-dot" style="background:${img.colour_hex || '#ccc'}"></span>
        ${img.colour_label}
      </button>
    `).join('');

    const sizeInputs = SIZES.map(sz => `
      <div class="jax-size-row">
        <div class="jax-size-label">${sz}</div>
        <input class="jax-size-input" type="number" min="0" value="0" data-size="${sz}" />
      </div>
    `).join('');

    return `
      <div class="jax-step-content active" data-step="0">
        <div class="jax-step-title">Step 1: Choose Colour & Sizes</div>
        <div class="jax-step-sub">Select the garment colour and enter how many of each size you need.</div>

        <div class="jax-section-label">Colour</div>
        <div class="jax-colour-grid">${colourOptions}</div>

        <div class="jax-section-label">Sizes — enter quantity needed</div>
        <div class="jax-size-grid">${sizeInputs}</div>
      </div>`;
  }

  step1Html() {
    return `
      <div class="jax-step-content" data-step="1">
        <div class="jax-step-title">Step 2: Add Your Logo or Text</div>
        <div class="jax-step-sub">Upload your company logo and/or add a line of text. Drag to reposition on the canvas.</div>

        <div class="jax-section-label">Company Logo</div>
        <div class="jax-upload-area" id="jax-logo-drop">
          <div id="jax-logo-preview-wrap">
            <div>📎 Click to upload your logo</div>
            <div style="font-size:11px;margin-top:4px;color:#aaa">PNG, JPG or SVG • Max 10MB</div>
          </div>
          <input type="file" id="jax-logo-input" accept="image/png,image/jpeg,image/svg+xml" style="display:none" />
        </div>
        <div id="jax-logo-warnings"></div>

        <div class="jax-section-label" style="margin-top:18px">Text to print</div>
        <div class="jax-text-row">
          <input class="jax-text-input" id="jax-text-input" placeholder="e.g. JAX FIRST AID — 07700 000000" maxlength="60" />
          <button class="jax-btn-sm" id="jax-add-text">Add</button>
          <button class="jax-btn-sm secondary" id="jax-remove-text" style="display:none">Remove</button>
        </div>
        <div style="font-size:11px;color:#aaa">Text will appear in white on the garment. Keep it short and clear.</div>
      </div>`;
  }

  step2Html() {
    const options = PRINT_POSITIONS.map(p => `
      <div class="jax-option-card" data-position="${p.key}">
        <div class="jax-option-radio"></div>
        <div>
          <div class="jax-option-title">${p.label}</div>
          <div class="jax-option-sub">${p.description}</div>
          ${p.surcharge > 0 ? `<div class="jax-option-price">+£${p.surcharge.toFixed(2)} per item</div>` : '<div class="jax-option-price" style="color:#2e7d32">Included</div>'}
        </div>
      </div>`).join('');

    return `
      <div class="jax-step-content" data-step="2">
        <div class="jax-step-title">Step 3: Print Position</div>
        <div class="jax-step-sub">Where would you like your logo/text printed?</div>
        ${options}
      </div>`;
  }

  step3Html() {
    const options = PRINT_METHODS.map(m => `
      <div class="jax-option-card" data-method="${m.key}">
        <div class="jax-option-radio"></div>
        <div>
          <div class="jax-option-title">${m.label}</div>
          ${m.surcharge > 0 ? `<div class="jax-option-price">+£${m.surcharge.toFixed(2)} per item</div>` : '<div class="jax-option-price" style="color:#2e7d32">Included</div>'}
          <div class="jax-info-box${m.warn ? ' warn' : ''}" style="margin-top:8px">ℹ️ ${m.info}</div>
        </div>
      </div>`).join('');

    return `
      <div class="jax-step-content" data-step="3">
        <div class="jax-step-title">Step 4: Print Method</div>
        <div class="jax-step-sub">Choose how your design is printed onto the garment.</div>
        ${options}
      </div>`;
  }

  step4Html() {
    return `
      <div class="jax-step-content" data-step="4">
        <div class="jax-step-title">Step 5: Review Your Design</div>
        <div class="jax-step-sub">Check everything looks right before adding to cart.</div>
        <div class="jax-review-grid" id="jax-review-grid"></div>
        <div id="jax-review-warnings"></div>
      </div>`;
  }

  bindStepTabs() {
    document.querySelectorAll('.jax-step-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const targetStep = parseInt(tab.dataset.step);
        if (targetStep < this.state.step) this.goToStep(targetStep);
      });
    });

    document.getElementById('jax-btn-next').addEventListener('click', () => this.nextStep());
    document.getElementById('jax-btn-back').addEventListener('click', () => this.goToStep(this.state.step - 1));
    document.getElementById('jax-btn-atc').addEventListener('click', () => this.addToCart());

    document.querySelectorAll('.jax-side-btn').forEach(btn => {
      btn.addEventListener('click', () => this.switchSide(btn.dataset.side));
    });
  }

  bindStep(step) {
    if (step === 0) this.bindStep0();
    if (step === 1) this.bindStep1();
    if (step === 2) this.bindStep2();
    if (step === 3) this.bindStep3();
    if (step === 4) this.buildReview();
  }

  bindStep0() {
    document.querySelectorAll('.jax-colour-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.jax-colour-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        const imageId = parseInt(btn.dataset.imageId);
        this.state.colour = this.images.find(i => i.id === imageId);
        this.loadProductImages();
        this.updatePriceSummary();
      });
    });

    document.querySelectorAll('.jax-size-input').forEach(input => {
      input.addEventListener('input', () => {
        this.state.sizes[input.dataset.size] = parseInt(input.value) || 0;
        this.updatePriceSummary();
      });
    });
  }

  bindStep1() {
    const dropArea = document.getElementById('jax-logo-drop');
    const fileInput = document.getElementById('jax-logo-input');

    dropArea.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', e => {
      if (e.target.files[0]) this.uploadLogo(e.target.files[0]);
    });

    dropArea.addEventListener('dragover', e => { e.preventDefault(); dropArea.style.borderColor = '#ef6c00'; });
    dropArea.addEventListener('dragleave', () => { dropArea.style.borderColor = ''; });
    dropArea.addEventListener('drop', e => {
      e.preventDefault();
      dropArea.style.borderColor = '';
      if (e.dataTransfer.files[0]) this.uploadLogo(e.dataTransfer.files[0]);
    });

    document.getElementById('jax-add-text').addEventListener('click', () => this.addTextToCanvas());
    document.getElementById('jax-remove-text').addEventListener('click', () => this.removeText());
  }

  bindStep2() {
    document.querySelectorAll('[data-position]').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('[data-position]').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.state.printPosition = card.dataset.position;
        this.updatePriceSummary();
        this.showZoneHint();
      });
    });
  }

  bindStep3() {
    document.querySelectorAll('[data-method]').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('[data-method]').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        this.state.printMethod = card.dataset.method;
        this.updatePriceSummary();
      });
    });
  }

  initCanvases() {
    ['front', 'back'].forEach(side => {
      const canvasEl = document.getElementById(`jax-canvas-${side}`);
      const fc = new fabric.Canvas(canvasEl, { width: 380, height: 380, selection: true });
      this.canvases[side] = fc;
    });
  }

  loadProductImages() {
    const colour = this.state.colour;
    if (!colour) return;

    ['front', 'back'].forEach(side => {
      const url = side === 'front' ? colour.front_image_url : colour.back_image_url;
      const fc = this.canvases[side];
      if (!url || !fc) return;

      fabric.Image.fromURL(url, (img) => {
        const scale = Math.min(380 / img.width, 380 / img.height);
        img.scale(scale);
        img.set({ left: (380 - img.width * scale) / 2, top: (380 - img.height * scale) / 2, selectable: false, evented: false });
        fc.clear();
        fc.setBackgroundImage(img, fc.renderAll.bind(fc));

        // Re-add logo/text if present
        if (this.fabricObjects.logo[side]) fc.add(this.fabricObjects.logo[side]);
        if (this.fabricObjects.text[side]) fc.add(this.fabricObjects.text[side]);
        fc.renderAll();
      }, { crossOrigin: 'anonymous' });
    });
  }

  async uploadLogo(file) {
    const dropArea = document.getElementById('jax-logo-drop');
    dropArea.innerHTML = '<div>Uploading…</div>';

    const formData = new FormData();
    formData.append('logo', file);

    const res = await fetch(`${API_BASE}/api/upload/logo`, { method: 'POST', body: formData });
    const { url, warnings } = await res.json();

    this.state.logoUrl = url;
    this.state.logoWarnings = warnings || [];

    // Show preview
    const previewWrap = document.getElementById('jax-logo-preview-wrap') || dropArea;
    dropArea.innerHTML = `
      <div id="jax-logo-preview-wrap">
        <img src="${url}" style="max-height:70px;display:block;margin:0 auto 6px" />
        <div style="font-size:11px;color:#2e7d32;font-weight:600">✓ Logo uploaded — click to replace</div>
      </div>
      <input type="file" id="jax-logo-input" accept="image/png,image/jpeg,image/svg+xml" style="display:none" />`;

    dropArea.querySelector('#jax-logo-input').addEventListener('change', e => {
      if (e.target.files[0]) this.uploadLogo(e.target.files[0]);
    });

    if (warnings?.length) {
      document.getElementById('jax-logo-warnings').innerHTML =
        warnings.map(w => `<div class="jax-info-box warn" style="margin-top:6px">⚠️ ${w}</div>`).join('');
    }

    // Add to both canvases
    fabric.Image.fromURL(url, (img) => {
      ['front', 'back'].forEach(side => {
        const fc = this.canvases[side];
        if (this.fabricObjects.logo[side]) fc.remove(this.fabricObjects.logo[side]);
        const clone = fabric.util.object.clone(img);
        clone.scaleToWidth(120);
        clone.set({ left: 130, top: 130, cornerColor: '#ef6c00' });
        this.fabricObjects.logo[side] = clone;
        fc.add(clone);
        fc.setActiveObject(clone);
        fc.renderAll();
      });
    }, { crossOrigin: 'anonymous' });
  }

  addTextToCanvas() {
    const input = document.getElementById('jax-text-input');
    const text = input.value.trim();
    if (!text) return;
    this.state.customerText = text;

    ['front', 'back'].forEach(side => {
      const fc = this.canvases[side];
      if (this.fabricObjects.text[side]) fc.remove(this.fabricObjects.text[side]);

      const t = new fabric.Text(text, {
        left: 80, top: 260, fontSize: 18, fontFamily: 'Arial',
        fontWeight: 'bold', fill: '#ffffff',
        stroke: '#000000', strokeWidth: 0.5,
        cornerColor: '#ef6c00',
      });
      this.fabricObjects.text[side] = t;
      fc.add(t);
      fc.setActiveObject(t);
      fc.renderAll();
    });

    this.state.textAdded = true;
    document.getElementById('jax-remove-text').style.display = '';
    input.value = '';
  }

  removeText() {
    ['front', 'back'].forEach(side => {
      const fc = this.canvases[side];
      if (this.fabricObjects.text[side]) {
        fc.remove(this.fabricObjects.text[side]);
        this.fabricObjects.text[side] = null;
        fc.renderAll();
      }
    });
    this.state.customerText = '';
    this.state.textAdded = false;
    document.getElementById('jax-remove-text').style.display = 'none';
  }

  switchSide(side) {
    this.state.side = side;
    document.querySelectorAll('.jax-side-btn').forEach(b => b.classList.toggle('active', b.dataset.side === side));
    document.getElementById('jax-canvas-front').parentElement.style.display = side === 'front' ? '' : '';

    ['front', 'back'].forEach(s => {
      document.getElementById(`jax-canvas-${s}`).style.display = s === side ? '' : 'none';
    });
    this.showZoneHint();
  }

  showZoneHint() {
    const hint = document.getElementById('jax-zone-hint');
    if (!this.state.colour) { hint.textContent = ''; return; }
    const zones = (this.state.colour.zones || []).filter(z => z.side === this.state.side);
    if (!zones.length) { hint.textContent = 'Drag your logo/text to position'; return; }
    const names = zones.map(z => z.zone_name).join(' & ');
    hint.textContent = `Print zone: ${names}`;
  }

  updatePriceSummary() {
    const breakdown = document.getElementById('jax-price-breakdown');
    const total = document.getElementById('jax-price-total');

    if (!this.state.printPosition || !this.state.printMethod || this.totalQty === 0) {
      breakdown.textContent = 'Complete all steps to see pricing';
      total.textContent = '';
      return;
    }

    const lines = [`£${this.product.base_price} base`];
    if (this.state.printPosition === 'both') lines.push(`+£${this.product.surcharge_both_positions} both positions`);
    if (this.state.printMethod === 'dtf') lines.push(`+£${this.product.surcharge_dtf} DTF`);
    lines.push(`× ${this.totalQty} items`);

    breakdown.textContent = lines.join(' ');
    total.textContent = `£${this.totalPrice.toFixed(2)}`;
  }

  buildReview() {
    const sizeStr = Object.entries(this.state.sizes)
      .filter(([, q]) => q > 0).map(([s, q]) => `${s}: ${q}`).join(', ');

    const posLabel = PRINT_POSITIONS.find(p => p.key === this.state.printPosition)?.label || '—';
    const methodLabel = PRINT_METHODS.find(m => m.key === this.state.printMethod)?.label || '—';

    document.getElementById('jax-review-grid').innerHTML = [
      ['Product', this.product.product_name],
      ['Colour', this.state.colour?.colour_label || '—'],
      ['Sizes', sizeStr || '—'],
      ['Total Quantity', this.totalQty],
      ['Print Position', posLabel],
      ['Print Method', methodLabel],
      ['Logo', this.state.logoUrl ? '✓ Uploaded' : 'None'],
      ['Text', this.state.customerText || 'None'],
      ['Unit Price', `£${this.unitPrice.toFixed(2)}`],
      ['Total Price', `£${this.totalPrice.toFixed(2)}`],
    ].map(([label, value]) => `
      <div class="jax-review-item">
        <div class="jax-review-label">${label}</div>
        <div class="jax-review-value">${value}</div>
      </div>
    `).join('');

    const warnings = [];
    if (this.state.printMethod === 'sublimation') {
      warnings.push('⚠️ You\'ve selected Sublimation Print. Colours may appear slightly washed out on hi-vis fabric. Blues and whites can look greener due to colour clash.');
    }
    if (!this.state.logoUrl && !this.state.customerText) {
      warnings.push('ℹ️ You haven\'t added a logo or text. Your item will be printed plain.');
    }

    document.getElementById('jax-review-warnings').innerHTML =
      warnings.map(w => `<div class="jax-info-box warn" style="margin-bottom:8px">${w}</div>`).join('');
  }

  nextStep() {
    const errors = this.validateStep(this.state.step);
    if (errors.length) { alert(errors[0]); return; }
    this.goToStep(this.state.step + 1);
  }

  validateStep(step) {
    if (step === 0) {
      if (!this.state.colour) return ['Please select a colour.'];
      if (this.totalQty === 0) return ['Please enter at least 1 item quantity.'];
    }
    if (step === 2 && !this.state.printPosition) return ['Please choose a print position.'];
    if (step === 3 && !this.state.printMethod) return ['Please choose a print method.'];
    return [];
  }

  goToStep(step) {
    const totalSteps = 5;
    this.state.step = step;

    document.querySelectorAll('.jax-step-content').forEach((el, i) => {
      el.classList.toggle('active', i === step);
    });
    document.querySelectorAll('.jax-step-tab').forEach((tab, i) => {
      tab.classList.toggle('active', i === step);
      tab.classList.toggle('done', i < step);
    });

    document.getElementById('jax-step-num').textContent = step + 1;
    document.getElementById('jax-btn-back').style.display = step > 0 ? '' : 'none';
    document.getElementById('jax-btn-next').style.display = step < totalSteps - 1 ? '' : 'none';
    document.getElementById('jax-btn-atc').style.display = step === totalSteps - 1 ? '' : 'none';

    this.bindStep(step);
    this.updatePriceSummary();
  }

  async exportCanvas(side) {
    const fc = this.canvases[side];
    const dataUrl = fc.toDataURL({ format: 'png', multiplier: 1.5 });
    const blob = await (await fetch(dataUrl)).blob();
    const formData = new FormData();
    formData.append('canvas', blob, `canvas-${side}.png`);
    const res = await fetch(`${API_BASE}/api/upload/canvas`, { method: 'POST', body: formData });
    return (await res.json()).url;
  }

  async addToCart() {
    const btn = document.getElementById('jax-btn-atc');
    btn.textContent = 'Processing…';
    btn.disabled = true;

    try {
      const [frontUrl, backUrl] = await Promise.all([
        this.exportCanvas('front'),
        this.exportCanvas('back'),
      ]);

      const orderRes = await fetch(`${API_BASE}/api/orders/design`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_hash: STORE_HASH,
          bc_product_id: window.JAX_PRODUCT_ID,
          product_name: this.product.product_name,
          colour_label: this.state.colour?.colour_label,
          sizes: this.state.sizes,
          print_position: this.state.printPosition,
          print_method: this.state.printMethod,
          customer_text: this.state.customerText,
          logo_url: this.state.logoUrl,
          front_canvas_url: frontUrl,
          back_canvas_url: backUrl,
          unit_price: this.unitPrice,
          total_price: this.totalPrice,
        }),
      });

      const { orderId } = await orderRes.json();

      // Build BC cart line items — one per size
      const lineItems = Object.entries(this.state.sizes)
        .filter(([, q]) => q > 0)
        .map(([size, qty]) => ({
          quantity: parseInt(qty),
          product_id: parseInt(window.JAX_PRODUCT_ID),
          option_selections: [], // populate with BC option IDs for colour/size
        }));

      // Add to BC cart via Storefront Cart API
      const cartRes = await fetch('/api/storefront/carts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ line_items: lineItems }),
      });

      this.destroy();

      // Redirect to cart
      window.location.href = '/cart.php';
    } catch (err) {
      console.error(err);
      btn.textContent = '✓ Add to Cart';
      btn.disabled = false;
      alert('Something went wrong. Please try again.');
    }
  }

  destroy() {
    document.getElementById('jax-modal-overlay')?.remove();
    document.body.style.overflow = '';
    Object.values(this.canvases).forEach(fc => fc?.dispose());
  }
}

// Boot: called by the Stencil theme snippet
window.JaxDesigner = {
  init(productId) {
    const storeHash = STORE_HASH;
    if (!storeHash || !productId) return;

    fetch(`${API_BASE}/api/public/product/${storeHash}/${productId}`)
      .then(r => r.json())
      .then(config => {
        if (config.error) return; // product not in designer
        new JaxDesigner(config);
      })
      .catch(console.error);
  },
};
