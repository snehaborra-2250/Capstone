import JsBarcode from 'jsbarcode';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BarcodeFormat, CodeCustomization, CodeItem } from '../types/index';

export function validateBarcodeClient(
  format: BarcodeFormat,
  content: string
): { valid: boolean; message?: string } {
  const value = content.trim();
  if (!value) return { valid: false, message: 'Enter a value to generate a barcode.' };

  switch (format) {
    case 'CODE128':
      if (value.length > 80) {
        return { valid: false, message: 'CODE128 supports up to 80 characters.' };
      }
      if (!/^[\x20-\x7E]+$/.test(value)) {
        return { valid: false, message: 'CODE128 accepts standard ASCII characters only.' };
      }
      return { valid: true };
    case 'CODE39':
      if (value.length > 40) {
        return { valid: false, message: 'CODE39 supports up to 40 characters.' };
      }
      if (!/^[A-Z0-9\-. $/+%]+$/.test(value)) {
        return {
          valid: false,
          message: 'CODE39 allows uppercase A-Z, 0-9, spaces, and - . $ / + % only.',
        };
      }
      return { valid: true };
    case 'EAN13':
      if (!/^\d{12,13}$/.test(value)) {
        return {
          valid: false,
          message: 'EAN-13 requires 12 digits (auto check digit) or 13 valid digits.',
        };
      }
      if (value.length === 13) {
        let sum = 0;
        for (let i = 0; i < 12; i++) {
          sum += Number(value[i]) * (i % 2 === 0 ? 1 : 3);
        }
        const expected = (10 - (sum % 10)) % 10;
        if (Number(value[12]) !== expected) {
          return {
            valid: false,
            message: `Invalid EAN-13 check digit. Expected final digit ${expected}.`,
          };
        }
      }
      return { valid: true };
    case 'UPC':
      if (!/^\d{11,12}$/.test(value)) {
        return {
          valid: false,
          message: 'UPC-A requires 11 digits (auto check digit) or 12 valid digits.',
        };
      }
      if (value.length === 12) {
        let odd = 0;
        let even = 0;
        for (let i = 0; i < 11; i++) {
          if (i % 2 === 0) odd += Number(value[i]);
          else even += Number(value[i]);
        }
        const expected = (10 - ((odd * 3 + even) % 10)) % 10;
        if (Number(value[11]) !== expected) {
          return {
            valid: false,
            message: `Invalid UPC-A check digit. Expected final digit ${expected}.`,
          };
        }
      }
      return { valid: true };
    case 'ITF':
      if (!/^\d{2,40}$/.test(value) || value.length % 2 !== 0) {
        return {
          valid: false,
          message: 'ITF requires an even number of digits (2 to 40 numeric characters).',
        };
      }
      return { valid: true };
  }
}

function triggerDownload(blobOrUrl: Blob | string, filename: string) {
  const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (typeof blobOrUrl !== 'string') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function safeSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'barcodex-code'
  );
}

export async function renderQrCanvas(
  value: string,
  customization: CodeCustomization = {}
): Promise<HTMLCanvasElement> {
  const size = customization.size || 280;
  const hasLogo = Boolean(customization.logoDataUrl);
  const errorCorrectionLevel = hasLogo
    ? 'H'
    : customization.errorCorrectionLevel || 'M';

  const canvas = document.createElement('canvas');
  await QRCode.toCanvas(canvas, value, {
    width: size,
    margin: 2,
    errorCorrectionLevel,
    color: {
      dark: customization.foregroundColor || '#0F172A',
      light: customization.backgroundColor || '#FFFFFF',
    },
  });

  if (customization.logoDataUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const logoSize = Math.round(size * 0.2);
          const pad = Math.round(logoSize * 0.16);
          const boxSize = logoSize + pad * 2;
          const x = Math.round((size - boxSize) / 2);
          const y = Math.round((size - boxSize) / 2);

          ctx.fillStyle = customization.backgroundColor || '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(x, y, boxSize, boxSize, 8);
          ctx.fill();

          ctx.drawImage(img, x + pad, y + pad, logoSize, logoSize);
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = customization.logoDataUrl!;
    });
  }

  return canvas;
}

export async function exportCodeAsset(
  code: Pick<CodeItem, 'title' | 'codeCategory' | 'format' | 'content' | 'customization'> & {
    encodedValue?: string;
  },
  fileFormat: 'png' | 'svg' | 'pdf'
): Promise<void> {
  const slug = safeSlug(code.title);
  const payload = code.encodedValue || code.content;
  const cust = code.customization || {};

  if (code.codeCategory === 'barcode') {
    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    JsBarcode(svg, payload, {
      format: code.format,
      lineColor: cust.foregroundColor || '#0F172A',
      background: cust.backgroundColor || '#FFFFFF',
      width: cust.width || 2,
      height: cust.height || 90,
      displayValue: cust.displayValue !== false,
      margin: 16,
      font: 'JetBrains Mono, monospace',
      fontSize: 14,
    });

    const serializer = new XMLSerializer();
    const svgMarkup = serializer.serializeToString(svg);

    if (fileFormat === 'svg') {
      triggerDownload(
        new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' }),
        `${slug}-${code.format.toLowerCase()}.svg`
      );
      return;
    }

    const canvas = document.createElement('canvas');
    JsBarcode(canvas, payload, {
      format: code.format,
      lineColor: cust.foregroundColor || '#0F172A',
      background: cust.backgroundColor || '#FFFFFF',
      width: (cust.width || 2) * 2,
      height: (cust.height || 90) * 2,
      displayValue: cust.displayValue !== false,
      margin: 28,
      font: 'JetBrains Mono, monospace',
      fontSize: 24,
    });

    if (fileFormat === 'png') {
      const pngUrl = canvas.toDataURL('image/png');
      triggerDownload(pngUrl, `${slug}-${code.format.toLowerCase()}.png`);
      return;
    }

    // PDF
    const pngUrl = canvas.toDataURL('image/png');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(code.title, 48, 60);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Format: ${code.format}  |  Generated by BarCodeX`, 48, 80);

    const maxW = 490;
    const ratio = canvas.height / canvas.width;
    const drawW = Math.min(maxW, canvas.width * 0.65);
    const drawH = drawW * ratio;
    doc.addImage(pngUrl, 'PNG', 48, 110, drawW, drawH);
    doc.save(`${slug}-${code.format.toLowerCase()}.pdf`);
    return;
  }

  // QR Code Export
  if (fileFormat === 'svg') {
    const svgString = await QRCode.toString(payload, {
      type: 'svg',
      width: cust.size || 280,
      margin: 2,
      errorCorrectionLevel: cust.logoDataUrl ? 'H' : cust.errorCorrectionLevel || 'M',
      color: {
        dark: cust.foregroundColor || '#0F172A',
        light: cust.backgroundColor || '#FFFFFF',
      },
    });
    triggerDownload(
      new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }),
      `${slug}-qr.svg`
    );
    return;
  }

  const canvas = await renderQrCanvas(payload, cust);
  const pngUrl = canvas.toDataURL('image/png');

  if (fileFormat === 'png') {
    triggerDownload(pngUrl, `${slug}-qr.png`);
    return;
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(code.title, 48, 60);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`QR Code  |  Generated by BarCodeX`, 48, 80);
  doc.addImage(pngUrl, 'PNG', 48, 110, 220, 220);
  doc.setTextColor(51, 65, 85);
  doc.setFontSize(10);
  doc.text(`Payload: ${payload.slice(0, 90)}`, 48, 355);
  doc.save(`${slug}-qr.pdf`);
}
