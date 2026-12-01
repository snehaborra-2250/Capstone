import React, { useEffect, useRef, useState } from 'react';
import { CodeCustomization } from '../types/index';
import { renderQrCanvas } from '../utils/codeExport';

interface QRPreviewProps {
  value: string;
  customization?: CodeCustomization;
  className?: string;
}

export const QRPreview: React.FC<QRPreviewProps> = ({
  value,
  customization = {},
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const container = containerRef.current;
    const trimmedValue = value.trim();

    // Keep the preview container mounted at all times. Clearing it here means
    // removing the input immediately removes the previous QR code as well.
    if (container) container.replaceChildren();

    if (!trimmedValue) {
      setError('Enter text or a URL to generate a QR code.');
      return () => {
        active = false;
      };
    }

    setError(null);
    renderQrCanvas(trimmedValue, customization)
      .then((canvas) => {
        if (!active || !containerRef.current) return;
        containerRef.current.replaceChildren();
        canvas.className = 'max-w-full h-auto rounded';
        containerRef.current.appendChild(canvas);
      })
      .catch(() => {
        if (!active) return;
        if (containerRef.current) containerRef.current.replaceChildren();
        setError('Unable to encode this payload as a QR code.');
      });

    return () => {
      active = false;
    };
  }, [
    value,
    customization.foregroundColor,
    customization.backgroundColor,
    customization.size,
    customization.errorCorrectionLevel,
    customization.logoDataUrl,
  ]);

  return (
    <div
      className={`relative flex items-center justify-center rounded-lg border border-slate-200 p-5 ${className}`}
      style={{ backgroundColor: customization.backgroundColor || '#FFFFFF' }}
    >
      <div
        ref={containerRef}
        className={`flex items-center justify-center ${error ? 'invisible' : 'visible'}`}
      />
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-700">{error}</p>
        </div>
      )}
    </div>
  );
};
