import { AlertCircle, CheckCircle2, Clock, ExternalLink, Loader2, ShieldOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { BarcodePreview } from '../components/BarcodePreview';
import { Logo } from '../components/Logo';
import { QRPreview } from '../components/QRPreview';
import { PublicCodeResponse } from '../types/index';
import { codesApi } from '../utils/api';

interface PublicCodePageProps {
  publicId: string;
  onNavigate: (path: string) => void;
}

function isSafeHref(value: string): boolean {
  if (value.startsWith('/api/media/')) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    );
  } catch {
    return false;
  }
}

export const PublicCodePage: React.FC<PublicCodePageProps> = ({ publicId, onNavigate }) => {
  const [data, setData] = useState<PublicCodeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    codesApi
      .getPublic(publicId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        if (active) {
          setData({ status: 'deleted', message: 'This code is unavailable' });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [publicId]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <button type="button" onClick={() => onNavigate('/')}>
          <Logo variant="dark" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          Visit BarCodeX
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 flex items-center gap-3 text-sm text-slate-600">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            Verifying code status...
          </div>
        ) : data?.status === 'expired' ? (
          <div className="bg-white rounded-xl border border-amber-200 max-w-md w-full p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">This code has expired</h1>
            <p className="text-sm text-slate-600">
              The owner&apos;s scheduled access window has ended. Hosted payloads and image targets
              are no longer accessible through this link.
            </p>
            {data.expiresAt && (
              <p className="text-xs font-mono text-slate-500 pt-1">
                Expired on {new Date(data.expiresAt).toLocaleString()}
              </p>
            )}
          </div>
        ) : data?.status !== 'active' || !data.code ? (
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto">
              <ShieldOff className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              This code is unavailable
            </h1>
            <p className="text-sm text-slate-600">
              This record has been deleted by its owner or does not exist.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Active Verified Code
                </div>
                <h1 className="font-display text-xl font-bold text-slate-900">
                  {data.code.title}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {data.code.format} · Expires {new Date(data.code.expiresAt).toLocaleString()}
                </p>
              </div>
            </div>

            {data.code.codeCategory === 'barcode' ? (
              <BarcodePreview
                value={data.code.content}
                format={data.code.format as never}
                customization={data.code.customization}
              />
            ) : (
              <QRPreview
                value={window.location.href}
                customization={{ ...data.code.customization, size: 220 }}
              />
            )}

            {data.code.inputType === 'image' && data.code.imageUrl && (
              <div className="rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                <img
                  src={data.code.imageUrl}
                  alt={data.code.title}
                  className="max-h-72 w-full object-contain mx-auto"
                />
              </div>
            )}

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-2">
              <p className="text-xs font-semibold text-slate-700">Payload Content</p>
              <p className="text-sm font-mono text-slate-900 break-all whitespace-pre-wrap">
                {data.code.content}
              </p>

              {(data.code.inputType === 'url' ||
                data.code.inputType === 'email' ||
                data.code.inputType === 'phone' ||
                data.code.inputType === 'image') &&
                isSafeHref(data.code.imageUrl || data.code.content) && (
                  <div className="pt-2">
                    <a
                      href={data.code.imageUrl || data.code.content}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
                    >
                      Open Destination
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500">
              <AlertCircle className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
              <p>
                Access to this hosted page and any attached media is strictly governed by the
                creator&apos;s expiration window. Downloaded local image files cannot be remotely
                erased.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
