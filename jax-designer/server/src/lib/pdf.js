import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import axios from 'axios';

const BRAND_ORANGE = rgb(0.93, 0.42, 0.01);
const BLACK = rgb(0, 0, 0);
const DARK_GREY = rgb(0.2, 0.2, 0.2);
const LIGHT_GREY = rgb(0.95, 0.95, 0.95);
const MID_GREY = rgb(0.6, 0.6, 0.6);

async function fetchImageBytes(url) {
  try {
    const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 10000 });
    return Buffer.from(res.data);
  } catch {
    return null;
  }
}

function drawSectionHeader(page, font, text, y, width) {
  page.drawRectangle({ x: 40, y: y - 4, width: width - 80, height: 22, color: BRAND_ORANGE });
  page.drawText(text, { x: 48, y: y + 2, size: 11, font, color: rgb(1, 1, 1) });
  return y - 30;
}

function drawRow(page, regularFont, boldFont, label, value, y, pageWidth) {
  page.drawText(label, { x: 48, y, size: 9, font: boldFont, color: DARK_GREY });
  page.drawText(value || '—', { x: 220, y, size: 9, font: regularFont, color: BLACK });
  return y - 16;
}

export async function generateOrderPdf(order) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]); // A4
  const { width, height } = page.getSize();

  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await doc.embedFont(StandardFonts.Helvetica);

  let y = height - 40;

  // Header bar
  page.drawRectangle({ x: 0, y: height - 60, width, height: 60, color: BRAND_ORANGE });
  page.drawText('JAX FIRST AID', { x: 40, y: height - 28, size: 18, font: boldFont, color: rgb(1,1,1) });
  page.drawText('PRODUCTION ARTWORK SHEET', { x: 40, y: height - 46, size: 10, font: regularFont, color: rgb(1,1,1) });

  const orderRef = `Order #${order.bc_order_id || 'PENDING'}`;
  const dateStr = new Date(order.created_at).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
  page.drawText(orderRef, { x: width - 180, y: height - 28, size: 11, font: boldFont, color: rgb(1,1,1) });
  page.drawText(dateStr, { x: width - 180, y: height - 46, size: 9, font: regularFont, color: rgb(1,1,1) });

  y = height - 80;

  // ORDER DETAILS
  y = drawSectionHeader(page, boldFont, 'ORDER DETAILS', y, width);
  y = drawRow(page, regularFont, boldFont, 'Product:', order.product_name, y, width);
  y = drawRow(page, regularFont, boldFont, 'Colour:', order.colour_label, y, width);
  y -= 4;

  // Size breakdown
  page.drawText('Size Breakdown:', { x: 48, y, size: 9, font: boldFont, color: DARK_GREY });
  const sizes = order.sizes || {};
  const sizeEntries = Object.entries(sizes).filter(([,qty]) => qty > 0);
  let sx = 220;
  for (const [size, qty] of sizeEntries) {
    const label = `${size}: ${qty}`;
    page.drawText(label, { x: sx, y, size: 9, font: regularFont, color: BLACK });
    sx += 60;
  }
  y -= 16;

  const totalQty = sizeEntries.reduce((acc, [,q]) => acc + Number(q), 0);
  y = drawRow(page, regularFont, boldFont, 'Total Quantity:', String(totalQty), y, width);
  y -= 8;

  // PRINT SPECIFICATION
  y = drawSectionHeader(page, boldFont, 'PRINT SPECIFICATION', y, width);

  const positionLabels = {
    left_chest: 'Left Chest Only (included)',
    upper_rear: 'Upper Rear Only (included)',
    both: 'Upper Rear + Left Chest (+£1 per item)',
  };
  const methodLabels = {
    sublimation: 'Standard Sublimation Print',
    dtf: 'DTF Full Colour Print (+£1 per item)',
  };

  y = drawRow(page, regularFont, boldFont, 'Print Position:', positionLabels[order.print_position] || order.print_position, y, width);
  y = drawRow(page, regularFont, boldFont, 'Print Method:', methodLabels[order.print_method] || order.print_method, y, width);
  y -= 8;

  // PRICING
  y = drawSectionHeader(page, boldFont, 'PRICING', y, width);
  y = drawRow(page, regularFont, boldFont, 'Unit Price:', `£${Number(order.unit_price).toFixed(2)}`, y, width);
  y = drawRow(page, regularFont, boldFont, 'Total (all items):', `£${Number(order.total_price).toFixed(2)}`, y, width);
  y -= 8;

  // ARTWORK
  y = drawSectionHeader(page, boldFont, 'CUSTOMER ARTWORK', y, width);

  if (order.customer_text) {
    page.drawText('Text to print:', { x: 48, y, size: 9, font: boldFont, color: DARK_GREY });
    page.drawRectangle({ x: 220, y: y - 4, width: 300, height: 18, color: LIGHT_GREY });
    page.drawText(order.customer_text, { x: 224, y, size: 9, font: regularFont, color: BLACK });
    y -= 24;
  }

  // Logo
  if (order.logo_url) {
    page.drawText('Customer Logo:', { x: 48, y, size: 9, font: boldFont, color: DARK_GREY });
    y -= 14;
    const logoBytes = await fetchImageBytes(order.logo_url);
    if (logoBytes) {
      try {
        const logoImg = order.logo_url.toLowerCase().endsWith('.png')
          ? await doc.embedPng(logoBytes)
          : await doc.embedJpg(logoBytes);
        const logoDims = logoImg.scaleToFit(160, 80);
        page.drawImage(logoImg, { x: 48, y: y - logoDims.height, width: logoDims.width, height: logoDims.height });
        y -= logoDims.height + 8;
      } catch {
        page.drawText('(Logo file attached to order — see original upload)', { x: 48, y, size: 8, font: regularFont, color: MID_GREY });
        y -= 16;
      }
    }
  } else {
    page.drawText('No logo uploaded — text only order', { x: 48, y, size: 9, font: regularFont, color: MID_GREY });
    y -= 16;
  }

  y -= 8;

  // DESIGN MOCKUPS
  if (order.front_canvas_url || order.back_canvas_url) {
    y = drawSectionHeader(page, boldFont, 'DESIGN MOCKUPS', y, width);
    const mockupY = y - 10;
    const mockupH = Math.min(180, y - 120);

    const captions = [];
    if (order.front_canvas_url) captions.push({ url: order.front_canvas_url, label: 'FRONT', x: 48 });
    if (order.back_canvas_url) captions.push({ url: order.back_canvas_url, label: 'BACK', x: 300 });

    for (const { url, label, x } of captions) {
      const imgBytes = await fetchImageBytes(url);
      if (imgBytes) {
        try {
          const img = await doc.embedPng(imgBytes);
          const dims = img.scaleToFit(220, mockupH);
          page.drawImage(img, { x, y: mockupY - dims.height, width: dims.width, height: dims.height });
          page.drawText(label, { x: x + dims.width / 2 - 14, y: mockupY - dims.height - 12, size: 8, font: boldFont, color: MID_GREY });
        } catch { /* skip broken image */ }
      }
    }

    y = mockupY - mockupH - 24;
  }

  // WARNINGS
  const warnings = [];
  if (order.print_method === 'sublimation') {
    warnings.push('SUBLIMATION PRINT: Colours may appear slightly washed out on hi-vis fabric.');
    warnings.push('Blues and whites can appear greener due to colour clash with the garment.');
  }
  if (warnings.length) {
    y = Math.min(y, 140);
    page.drawRectangle({ x: 40, y: y - (warnings.length * 14) - 8, width: width - 80, height: warnings.length * 14 + 16, color: rgb(1, 0.96, 0.8) });
    page.drawText('PRODUCTION NOTES:', { x: 48, y: y - 4, size: 9, font: boldFont, color: DARK_GREY });
    let wy = y - 18;
    for (const w of warnings) {
      page.drawText(`• ${w}`, { x: 48, y: wy, size: 8, font: regularFont, color: DARK_GREY });
      wy -= 14;
    }
  }

  // Footer
  page.drawLine({ start: { x: 40, y: 30 }, end: { x: width - 40, y: 30 }, thickness: 0.5, color: MID_GREY });
  page.drawText('Generated by JAX Designer — jaxfirstaid.co.uk', { x: 40, y: 16, size: 7, font: regularFont, color: MID_GREY });
  page.drawText(`Printed: ${new Date().toLocaleString('en-GB')}`, { x: width - 180, y: 16, size: 7, font: regularFont, color: MID_GREY });

  const pdfBytes = await doc.save();
  return Buffer.from(pdfBytes);
}
