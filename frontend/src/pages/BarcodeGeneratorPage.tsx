import { Check, Copy, Download, ExternalLink, Loader2, Save } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { BarcodePreview } from '../components/BarcodePreview';
import {
  BarcodeFormat,
  BarcodeInputType,
  CodeItem,
  ExpiryDays,
} from '../types/index';
import { codesApi } from '../utils/api';
import { exportCodeAsset, validateBarcodeClient } from '../utils/codeExport';

interface BarcodeGeneratorPageProps {
  onNavigate: (path: string) => void;
}

const FORMAT_INFO: Array<{
  format: BarcodeFormat;
  label: string;
  rule: string;
  sample: string;
}> = [
  {
    format: 'CODE128',
    label: 'CODE128',
    rule: 'ASCII text & digits (1–80 chars)',
    sample: 'BCX-SKU-2026',
  },
  {
    format: 'CODE39',
    label: 'CODE39',
    rule: 'Uppercase A–Z, 0–9, - . $ / + %',
    sample: 'INV-4092-A',
  },
  {
    format: 'EAN13',
    label: 'EAN-13',
    rule: '12 or 13 numeric digits',
    sample: '5901234123457',
  },
  {
    format: 'UPC',
    label: 'UPC-A',
    rule: '11 or 12 numeric digits',
    sample: '036000291452',
  },
  {
    format: 'ITF',
    label: 'ITF',
    rule: 'Even count of numeric digits (2–40)',
    sample: '1234567890',
  },
];

export const BarcodeGeneratorPage: React.FC<BarcodeGeneratorPageProps> = ({ onNavigate }) => {
  const [title, setTitle] = useState('Warehouse SKU Label');
  const [inputType, setInputType] = useState<BarcodeInputType>('text');
  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [content, setContent] = useState('BCX-SKU-2026');
  const [foregroundColor, setForegroundColor] = useState('#0F172A');
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [width, setWidth] = useState(2);
  const [height, setHeight] = useState(90);
  const [displayValue, setDisplayValue] = useState(true);
  const [expiresInDays, setExpiresInDays] = useState<ExpiryDays>(7);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'svg' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedCode, setSavedCode] = useState<CodeItem | null>(null);
  const [copied, setCopied] = useState(false);

  const validation = useMemo(
    () => validateBarcodeClient(format, content),
    [format, content]
  );

  const customization = useMemo(
    () => ({
      foregroundColor,
      backgroundColor,
      width,
      height,
      displayValue,
    }),
    [foregroundColor, backgroundColor, width, height, displayValue]
  );

  const handleFormatChange = (nextFormat: BarcodeFormat) => {
    setFormat(nextFormat);
    setSavedCode(null);
    setError(null);
    const meta = FORMAT_INFO.find((f) => f.format === nextFormat);
    if (meta && !validateBarcodeClient(nextFormat, content).valid) {
      setContent(meta.sample);
    }
    if (nextFormat === 'EAN13' || nextFormat === 'UPC') {
      setInputType('product');
    } else if (nextFormat === 'ITF') {
      setInputType('numeric');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a barcode title.');
      return;
    }
    if (!validation.valid) {
      setError(validation.message || 'Invalid barcode value.');
      return;
    }

    setSaving(true);
    try {
      const res = await codesApi.create({
        title: title.trim(),
        codeCategory: 'barcode',
        inputType,
        format,
        content: content.trim(),
        expiresInDays,
        customization,
      });
      setSavedCode(res.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save barcode.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (fileFormat: 'png' | 'svg' | 'pdf') => {
    if (!validation.valid) {
      setError(validation.message || 'Fix input validation errors before downloading.');
      return;
    }
    setExporting(fileFormat);
    try {
      await exportCodeAsset(
        {
          title: title.trim() || 'BarCodeX Barcode',
          codeCategory: 'barcode',
          format,
          content: content.trim(),
          customization,
        },
        fileFormat
      );
    } catch {
      setError('Unable to export barcode file.');
    } finally {
      setExporting(null);
    }
  };

  const publicUrl = savedCode
    ? `${window.location.origin}/p/${savedCode.publicId}`
    : '';

  const copyPublicUrl = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Configuration Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-6"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Barcode Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a symbology, enter validated data, customize appearance, and set link expiry.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bc-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Barcode Title
            </label>
            <input
              id="bc-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setSavedCode(null);
              }}
              placeholder="e.g., Retail Unit EAN"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="bc-input-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Input Category
            </label>
            <select
              id="bc-input-type"
              value={inputType}
              onChange={(e) => setInputType(e.target.value as BarcodeInputType)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="text">Alphanumeric Text</option>
              <option value="numeric">Numeric Value</option>
              <option value="product">Product Identifier (GTIN/SKU)</option>
            </select>
          </div>
        </div>

        {/* Symbology Selector */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Barcode Format
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {FORMAT_INFO.map((item) => {
              const selected = format === item.format;
              return (
                <button
                  key={item.format}
                  type="button"
                  onClick={() => handleFormatChange(item.format)}
                  className={`px-3 py-2 rounded-lg border text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Rule: {FORMAT_INFO.find((f) => f.format === format)?.rule}
          </p>
        </div>

        {/* Value Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="bc-content" className="text-xs font-semibold text-slate-700">
              Barcode Value
            </label>
            <button
              type="button"
              onClick={() => {
                const sample = FORMAT_INFO.find((f) => f.format === format)?.sample || '';
                setContent(sample);
                setSavedCode(null);
              }}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Insert valid sample
            </button>
          </div>
          <input
            id="bc-content"
            type="text"
            required
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              setSavedCode(null);
            }}
            className={`w-full rounded-lg border px-3 py-2.5 text-sm font-mono focus:outline-none ${
              validation.valid
                ? 'border-slate-300 focus:border-blue-600'
                : 'border-amber-400 bg-amber-50/40 focus:border-amber-600'
            }`}
          />
          {!validation.valid && (
            <p className="mt-1.5 text-xs font-medium text-amber-700">{validation.message}</p>
          )}
        </div>

        {/* Customization */}
        <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bc-fg" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bar Color
            </label>
            <div className="flex items-center gap-2.5">
              <input
                id="bc-fg"
                type="color"
                value={foregroundColor}
                onChange={(e) => setForegroundColor(e.target.value)}
                className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
              />
              <span className="text-xs font-mono text-slate-600">{foregroundColor}</span>
            </div>
          </div>

          <div>
            <label htmlFor="bc-bg" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Background Color
            </label>
            <div className="flex items-center gap-2.5">
              <input
                id="bc-bg"
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
              />
              <span className="text-xs font-mono text-slate-600">{backgroundColor}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <label htmlFor="bc-width">Bar Width</label>
              <span className="font-mono tabular-nums text-slate-500">{width}px</span>
            </div>
            <input
              id="bc-width"
              type="range"
              min={1}
              max={4}
              step={0.5}
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <label htmlFor="bc-height">Bar Height</label>
              <span className="font-mono tabular-nums text-slate-500">{height}px</span>
            </div>
            <input
              id="bc-height"
              type="range"
              min={45}
              max={160}
              step={5}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={displayValue}
              onChange={(e) => setDisplayValue(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            Display human-readable text below bars
          </label>
        </div>

        {/* Expiry Period */}
        <div className="pt-4 border-t border-slate-100">
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Public Link Expiration Period
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {([1, 7, 30] as ExpiryDays[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setExpiresInDays(days)}
                className={`py-2.5 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  expiresInDays === days
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {days === 1 ? '1 Day' : `${days} Days`}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <button
            type="submit"
            disabled={saving || !validation.valid}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Barcode
          </button>
        </div>
      </form>

      {/* Live Preview & Export Panel */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">Live Preview</h3>
              <p className="text-xs text-slate-500">
                {title || 'Untitled'} · {format}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              {expiresInDays}d retention
            </span>
          </div>

          <BarcodePreview
            value={content}
            format={format}
            customization={customization}
            className="min-h-[168px]"
          />

          <div className="mt-5 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700 mb-2.5">Download Asset</p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['png', 'svg', 'pdf'] as const).map((ext) => (
                <button
                  key={ext}
                  type="button"
                  disabled={!validation.valid || exporting !== null}
                  onClick={() => handleDownload(ext)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors uppercase"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  {exporting === ext ? '...' : ext}
                </button>
              ))}
            </div>
          </div>
        </div>

        {savedCode && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-emerald-900">
                Saved to your account
              </p>
              <span className="text-xs font-mono text-emerald-700">
                Expires {new Date(savedCode.expiresAt).toLocaleDateString()}
              </span>
            </div>
            <p className="text-xs text-emerald-800 break-all font-mono bg-white/80 rounded-lg p-2.5 border border-emerald-200">
              {publicUrl}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={copyPublicUrl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`/p/${savedCode.publicId}`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Public Page
              </button>
            </div>
            <p className="text-[11px] text-emerald-800/90 leading-relaxed">
              Note: Expiry disables this hosted verification link on the server; previously
              downloaded PNG/SVG/PDF files remain local copies.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
