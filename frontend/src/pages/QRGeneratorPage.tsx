import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { QRPreview } from '../components/QRPreview';
import { CodeItem, ExpiryDays, QRInputType } from '../types/index';
import { codesApi } from '../utils/api';
import { exportCodeAsset } from '../utils/codeExport';

interface QRGeneratorPageProps {
  onNavigate: (path: string) => void;
}

const INPUT_TYPES: Array<{ id: QRInputType; label: string }> = [
  { id: 'url', label: 'Website URL' },
  { id: 'text', label: 'Plain Text' },
  { id: 'image', label: 'Image Upload' },
  { id: 'email', label: 'Email' },
  { id: 'phone', label: 'Phone' },
  { id: 'contact', label: 'Contact Card' },
];

export const QRGeneratorPage: React.FC<QRGeneratorPageProps> = ({ onNavigate }) => {
  const [title, setTitle] = useState('Product Landing QR');
  const [inputType, setInputType] = useState<QRInputType>('url');

  // Input-specific state
  const [textOrUrl, setTextOrUrl] = useState('https://barcodex.app');
  const [emailAddr, setEmailAddr] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [phoneNum, setPhoneNum] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Customization
  const [foregroundColor, setForegroundColor] = useState('#0B1528');
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [size, setSize] = useState(260);
  const [logoDataUrl, setLogoDataUrl] = useState<string>('');
  const [expiresInDays, setExpiresInDays] = useState<ExpiryDays>(7);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState<'png' | 'svg' | 'pdf' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedCode, setSavedCode] = useState<CodeItem | null>(null);
  const [copied, setCopied] = useState(false);

  const computedPayload = useMemo(() => {
    switch (inputType) {
      case 'url':
      case 'text':
        return textOrUrl.trim();
      case 'image':
        if (!uploadedImageUrl) return '';
        return uploadedImageUrl.startsWith('http')
          ? uploadedImageUrl
          : `${window.location.origin}${uploadedImageUrl}`;
      case 'email': {
        const addr = emailAddr.trim();
        if (!addr) return '';
        return emailSubject.trim()
          ? `mailto:${addr}?subject=${encodeURIComponent(emailSubject.trim())}`
          : `mailto:${addr}`;
      }
      case 'phone':
        return phoneNum.trim() ? `tel:${phoneNum.trim()}` : '';
      case 'contact': {
        if (!contactName.trim() && !contactPhone.trim() && !contactEmail.trim()) return '';
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${contactName.trim()}`,
          contactOrg.trim() ? `ORG:${contactOrg.trim()}` : '',
          contactPhone.trim() ? `TEL:${contactPhone.trim()}` : '',
          contactEmail.trim() ? `EMAIL:${contactEmail.trim()}` : '',
          'END:VCARD',
        ]
          .filter(Boolean)
          .join('\n');
      }
    }
  }, [
    inputType,
    textOrUrl,
    uploadedImageUrl,
    emailAddr,
    emailSubject,
    phoneNum,
    contactName,
    contactOrg,
    contactPhone,
    contactEmail,
  ]);

  const customization = useMemo(
    () => ({
      foregroundColor,
      backgroundColor,
      size,
      errorCorrectionLevel: (logoDataUrl ? 'H' : 'M') as 'H' | 'M',
      logoDataUrl: logoDataUrl || undefined,
    }),
    [foregroundColor, backgroundColor, size, logoDataUrl]
  );

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Unsupported image format. Please choose a PNG, JPG, or WEBP file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }

    setUploadingImage(true);
    try {
      const res = await codesApi.uploadImage(file);
      setUploadedImageUrl(res.imageUrl);
      setSavedCode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCenterLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Center logo must be PNG, JPG, or WEBP.');
      return;
    }
    if (file.size > 150 * 1024) {
      setError('Center logo must be under 150 KB to maintain fast rendering.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const validateBeforeAction = (): string | null => {
    if (!title.trim()) return 'Please enter a QR code title.';
    if (!computedPayload) return 'Please complete the required payload fields.';
    if (inputType === 'url') {
      try {
        const u = new URL(computedPayload);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') {
          return 'URL must start with http:// or https://';
        }
      } catch {
        return 'Please enter a valid website URL (e.g., https://example.com).';
      }
    }
    if (inputType === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddr.trim())) {
      return 'Please enter a valid email address.';
    }
    if (inputType === 'phone' && !/^[+\d\s().-]{6,24}$/.test(phoneNum.trim())) {
      return 'Please enter a valid phone number.';
    }
    if (inputType === 'image' && !uploadedImageUrl) {
      return 'Please upload an image first.';
    }
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const errMsg = validateBeforeAction();
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setSaving(true);
    try {
      const res = await codesApi.create({
        title: title.trim(),
        codeCategory: 'qrcode',
        inputType,
        format: 'QR',
        content: computedPayload,
        imageUrl: inputType === 'image' ? uploadedImageUrl : '',
        expiresInDays,
        customization,
      });
      setSavedCode(res.code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save QR code.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (fileFormat: 'png' | 'svg' | 'pdf') => {
    const errMsg = validateBeforeAction();
    if (errMsg) {
      setError(errMsg);
      return;
    }
    setExporting(fileFormat);
    try {
      const targetPayload = savedCode
        ? `${window.location.origin}/p/${savedCode.publicId}`
        : computedPayload;
      await exportCodeAsset(
        {
          title: title.trim() || 'BarCodeX QR',
          codeCategory: 'qrcode',
          format: 'QR',
          content: targetPayload,
          customization,
        },
        fileFormat
      );
    } catch {
      setError('Unable to export QR code file.');
    } finally {
      setExporting(null);
    }
  };

  const publicUrl = savedCode
    ? `${window.location.origin}/p/${savedCode.publicId}`
    : '';

  const previewPayload = savedCode ? publicUrl : computedPayload;

  const copyPublicUrl = async () => {
    if (!publicUrl) return;
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Left Configuration Studio */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-6"
      >
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            QR Code Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Encode text, URLs, uploaded images, or contact records with optional center branding.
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

        <div>
          <label htmlFor="qr-title" className="block text-xs font-semibold text-slate-700 mb-1.5">
            QR Code Title
          </label>
          <input
            id="qr-title"
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSavedCode(null);
            }}
            placeholder="e.g., Event Check-in Pass"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        {/* Input Type Segmented Grid */}
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">Content Type</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {INPUT_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setInputType(t.id);
                  setSavedCode(null);
                  setError(null);
                }}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                  inputType === t.id
                    ? 'border-purple-600 bg-purple-50 text-purple-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Payload Inputs */}
        {inputType === 'url' && (
          <div>
            <label htmlFor="qr-url" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Website URL
            </label>
            <input
              id="qr-url"
              type="url"
              required
              value={textOrUrl}
              onChange={(e) => {
                setTextOrUrl(e.target.value);
                setSavedCode(null);
              }}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}

        {inputType === 'text' && (
          <div>
            <label htmlFor="qr-text" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Plain Text Payload
            </label>
            <textarea
              id="qr-text"
              rows={3}
              required
              maxLength={2048}
              value={textOrUrl}
              onChange={(e) => {
                setTextOrUrl(e.target.value);
                setSavedCode(null);
              }}
              placeholder="Enter instructions, serial metadata, or message..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}

        {inputType === 'image' && (
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-slate-700">
              Upload Image (PNG, JPG, WEBP · Max 5 MB)
            </span>
            <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-6 text-center cursor-pointer hover:bg-slate-100/80 transition-colors">
              {uploadingImage ? (
                <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
              ) : (
                <Upload className="w-6 h-6 text-slate-400" />
              )}
              <span className="mt-2 text-xs font-semibold text-slate-700">
                {uploadingImage ? 'Uploading image securely...' : 'Click to choose an image'}
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500">
                Hosted securely; disabled automatically when expired or deleted
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>

            {uploadedImageUrl && (
              <div className="flex items-center gap-4 rounded-lg border border-slate-200 bg-white p-3">
                <img
                  src={uploadedImageUrl}
                  alt="Uploaded QR target preview"
                  className="w-16 h-16 rounded-md object-cover border border-slate-200 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900">Image ready</p>
                  <p className="text-xs font-mono text-slate-500 truncate">{uploadedImageUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setUploadedImageUrl('');
                    setSavedCode(null);
                  }}
                  className="p-2 text-slate-400 hover:text-red-600"
                  aria-label="Remove uploaded image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {inputType === 'email' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="qr-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Recipient Email
              </label>
              <input
                id="qr-email"
                type="email"
                required
                value={emailAddr}
                onChange={(e) => {
                  setEmailAddr(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="support@company.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="qr-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject (Optional)
              </label>
              <input
                id="qr-subject"
                type="text"
                value={emailSubject}
                onChange={(e) => {
                  setEmailSubject(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="Product Inquiry"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {inputType === 'phone' && (
          <div>
            <label htmlFor="qr-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phone Number
            </label>
            <input
              id="qr-phone"
              type="tel"
              required
              value={phoneNum}
              onChange={(e) => {
                setPhoneNum(e.target.value);
                setSavedCode(null);
              }}
              placeholder="+1 555 234 5678"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}

        {inputType === 'contact' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vc-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                id="vc-name"
                type="text"
                required
                value={contactName}
                onChange={(e) => {
                  setContactName(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="Jordan Taylor"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="vc-org" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Organization
              </label>
              <input
                id="vc-org"
                type="text"
                value={contactOrg}
                onChange={(e) => {
                  setContactOrg(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="Northstar Logistics"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="vc-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Phone
              </label>
              <input
                id="vc-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => {
                  setContactPhone(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="+1 555 0199"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="vc-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email
              </label>
              <input
                id="vc-email"
                type="email"
                value={contactEmail}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  setSavedCode(null);
                }}
                placeholder="jordan@northstar.io"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Styling & Center Logo */}
        <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="qr-fg" className="block text-xs font-semibold text-slate-700 mb-1.5">
              QR Foreground Color
            </label>
            <div className="flex items-center gap-2.5">
              <input
                id="qr-fg"
                type="color"
                value={foregroundColor}
                onChange={(e) => setForegroundColor(e.target.value)}
                className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
              />
              <span className="text-xs font-mono text-slate-600">{foregroundColor}</span>
            </div>
          </div>

          <div>
            <label htmlFor="qr-bg" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Background Color
            </label>
            <div className="flex items-center gap-2.5">
              <input
                id="qr-bg"
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
              />
              <span className="text-xs font-mono text-slate-600">{backgroundColor}</span>
            </div>
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <label htmlFor="qr-size">QR Output Size</label>
              <span className="font-mono tabular-nums text-slate-500">
                {size} × {size} px
              </span>
            </div>
            <input
              id="qr-size"
              type="range"
              min={160}
              max={400}
              step={20}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-full accent-purple-700"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Center Logo Overlay (Optional)
              </span>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setLogoDataUrl('')}
                  className="text-xs text-red-600 hover:text-red-700 font-medium"
                >
                  Remove logo
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
                <ImageIcon className="w-3.5 h-3.5 text-purple-700" />
                {logoDataUrl ? 'Replace Center Logo' : 'Add Center Logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleCenterLogoSelect}
                  className="sr-only"
                />
              </label>
              <span className="text-xs text-slate-500">
                {logoDataUrl
                  ? 'Error correction locked to High (30%) for safe scanning.'
                  : 'Capped at 20% center area with automatic Level H error correction.'}
              </span>
            </div>
          </div>
        </div>

        {/* Expiry Selector */}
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
                    ? 'border-purple-700 bg-purple-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {days === 1 ? '1 Day' : `${days} Days`}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving || !computedPayload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save QR Code
          </button>
        </div>
      </form>

      {/* Right Preview & Export */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">Live Preview</h3>
              <p className="text-xs text-slate-500">
                {title || 'Untitled'} · {savedCode ? 'Managed Expiring Link' : inputType.toUpperCase()}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              ECC {logoDataUrl ? 'H' : 'M'} · {expiresInDays}d
            </span>
          </div>

          <QRPreview
            value={previewPayload}
            customization={{ ...customization, size: Math.min(260, size) }}
            className="min-h-[280px]"
          />

          <div className="mt-5 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-700 mb-2.5">Download Asset</p>
            <div className="grid grid-cols-3 gap-2.5">
              {(['png', 'svg', 'pdf'] as const).map((ext) => (
                <button
                  key={ext}
                  type="button"
                  disabled={!computedPayload || exporting !== null}
                  onClick={() => handleDownload(ext)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors uppercase"
                >
                  <Download className="w-3.5 h-3.5 text-purple-700" />
                  {exporting === ext ? '...' : ext}
                </button>
              ))}
            </div>
            {logoDataUrl && (
              <p className="mt-2 text-[11px] text-slate-500">
                PNG and PDF include the embedded center logo; SVG exports clean vector QR modules.
              </p>
            )}
          </div>
        </div>

        {savedCode && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-emerald-900">Saved to your account</p>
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
              The downloaded QR code routes through this expiring verification link so expired or
              deleted codes are automatically blocked on scan.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
