import JsBarcode from 'jsbarcode';
import React, { useEffect, useRef, useState } from 'react';
import { BarcodeFormat, CodeCustomization } from '../types/index';
import { validateBarcodeClient } from '../utils/codeExport';

interface BarcodePreviewProps {
  value: string;
  format: BarcodeFormat;
  customization?: CodeCustomization;
  className?: string;
}

export const BarcodePreview: React.FC<BarcodePreviewProps> = ({
  value,
  format,
  customization = {},
  className = '',
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // Always remove the previous drawing first so empty/invalid input never
    // leaves an old barcode visible.
    svg.replaceChildren();
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      setRenderError('Enter a value to generate a barcode.');
      return;
    }

    const check = validateBarcodeClient(format, trimmedValue);
    if (!check.valid) {
      setRenderError(check.message || 'Invalid input for selected barcode format.');
      return;
    }

    try {
      JsBarcode(svg, trimmedValue, {
        format,
        lineColor: customization.foregroundColor || '#0F172A',
        background: customization.backgroundColor || '#FFFFFF',
        width: customization.width || 2,
        height: customization.height || 88,
        displayValue: customization.displayValue !== false,
        margin: 14,
        font: 'JetBrains Mono, monospace',
        fontSize: 13,
        valid: (valid: boolean) => {
          if (!valid) setRenderError(`Value cannot be encoded as ${format}.`);
        },
      });
      setRenderError(null);
    } catch {
      svg.replaceChildren();
      setRenderError(`Value cannot be encoded as ${format}.`);
    }
  }, [
    value,
    format,
    customization.foregroundColor,
    customization.backgroundColor,
    customization.width,
    customization.height,
    customization.displayValue,
  ]);

  return (
    <div
      className={`relative flex items-center justify-center overflow-x-auto rounded-lg border border-slate-200 p-4 ${className}`}
      style={{ backgroundColor: customization.backgroundColor || '#FFFFFF' }}
    >
      <svg
        ref={svgRef}
        className={`max-w-full h-auto ${renderError ? 'hidden' : 'block'}`}
        aria-label={`${format} barcode preview`}
      />
      {renderError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 py-8 text-center">
          <p className="text-sm font-medium text-slate-700">{renderError}</p>
          <p className="mt-1 text-xs text-slate-500">
            Enter a valid value or switch barcode format to render the preview.
          </p>
        </div>
      )}
    </div>
  );
};
