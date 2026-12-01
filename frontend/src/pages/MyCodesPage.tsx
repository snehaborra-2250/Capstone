import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarcodePreview } from '../components/BarcodePreview';
import { QRPreview } from '../components/QRPreview';
import { CodeItem } from '../types/index';
import { codesApi } from '../utils/api';
import { exportCodeAsset } from '../utils/codeExport';

interface MyCodesPageProps {
  onNavigate: (path: string) => void;
}

type TabKey = 'all' | 'barcodes' | 'qrcodes' | 'active' | 'expired';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'all', label: 'All Codes' },
  { key: 'barcodes', label: 'Barcodes' },
  { key: 'qrcodes', label: 'QR Codes' },
  { key: 'active', label: 'Active Codes' },
  { key: 'expired', label: 'Expired Codes' },
];

export const MyCodesPage: React.FC<MyCodesPageProps> = ({ onNavigate }) => {
  const [codes, setCodes] = useState<CodeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState('all');
  const [sort, setSort] = useState('newest');

  const [viewingCode, setViewingCode] = useState<CodeItem | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<CodeItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await codesApi.list({ sort });
      setCodes(res.codes);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch codes.');
    } finally {
      setLoading(false);
    }
  }, [sort]);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const filteredCodes = useMemo(() => {
    return codes.filter((c) => {
      if (activeTab === 'barcodes' && c.codeCategory !== 'barcode') return false;
      if (activeTab === 'qrcodes' && c.codeCategory !== 'qrcode') return false;
      if (activeTab === 'active' && c.status !== 'Active') return false;
      if (activeTab === 'expired' && c.status !== 'Expired') return false;
      if (formatFilter !== 'all' && c.format !== formatFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          c.title.toLowerCase().includes(q) ||
          c.content.toLowerCase().includes(q) ||
          c.format.toLowerCase().includes(q) ||
          c.publicId.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [codes, activeTab, formatFilter, search]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteCode) return;
    setDeleting(true);
    try {
      await codesApi.remove(confirmDeleteCode.id);
      setCodes((prev) => prev.filter((item) => item.id !== confirmDeleteCode.id));
      if (viewingCode?.id === confirmDeleteCode.id) setViewingCode(null);
      setConfirmDeleteCode(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete code.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyLink = async (code: CodeItem) => {
    const url = `${window.location.origin}/p/${code.publicId}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(code.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleExport = async (code: CodeItem, ext: 'png' | 'svg' | 'pdf') => {
    const encodedValue =
      code.codeCategory === 'qrcode'
        ? `${window.location.origin}/p/${code.publicId}`
        : code.content;
    await exportCodeAsset({ ...code, encodedValue }, ext);
  };

  return (
    <div className="space-y-6">
      {/* Tabs & Controls */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit max-w-full overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeTab === tab.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, payload, or format..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              aria-label="Filter by format"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Formats</option>
              <option value="CODE128">CODE128</option>
              <option value="CODE39">CODE39</option>
              <option value="EAN13">EAN13</option>
              <option value="UPC">UPC</option>
              <option value="ITF">ITF</option>
              <option value="QR">QR Code</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort codes"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="expiring-soon">Expiring Soonest</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Codes Table / Grid */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filteredCodes.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-800">No matching codes found</p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your active tab or search query, or generate a new barcode or QR code.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/barcode-generator')}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                New Barcode
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/qr-generator')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
              >
                New QR Code
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Preview</th>
                  <th className="py-3 px-4">Code Name & Content</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4">Expires</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCodes.map((code) => (
                  <tr key={code.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-5 w-36">
                      <button
                        type="button"
                        onClick={() => setViewingCode(code)}
                        className="block rounded border border-slate-200 bg-white p-1.5 hover:border-blue-400 transition-colors"
                        title="Inspect code"
                      >
                        {code.codeCategory === 'barcode' ? (
                          <div className="w-24 overflow-hidden">
                            <BarcodePreview
                              value={code.content}
                              format={code.format as never}
                              customization={{
                                ...code.customization,
                                width: 1,
                                height: 28,
                                displayValue: false,
                              }}
                              className="!p-1 !border-0"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 flex items-center justify-center overflow-hidden">
                            <QRPreview
                              value={`${window.location.origin}/p/${code.publicId}`}
                              customization={{
                                ...code.customization,
                                size: 48,
                                logoDataUrl: undefined,
                              }}
                              className="!p-0 !border-0"
                            />
                          </div>
                        )}
                      </button>
                    </td>

                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                        {code.title}
                      </p>
                      <p className="text-xs font-mono text-slate-500 truncate max-w-[240px]">
                        {code.content}
                      </p>
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      <span>{code.codeCategory === 'barcode' ? 'Barcode' : 'QR Code'}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-mono font-semibold text-slate-800">{code.format}</span>
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(code.createdAt).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {new Date(code.expiresAt).toLocaleDateString()}
                    </td>

                    <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          code.status === 'Active'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }
                      >
                        {code.status}
                      </span>
                    </td>

                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewingCode(code)}
                          title="View details & export"
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExport(code, 'png')}
                          title="Download PNG"
                          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        {code.status === 'Active' && (
                          <button
                            type="button"
                            onClick={() => handleCopyLink(code)}
                            title="Copy public verification link"
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            {copiedId === code.id ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCode(code)}
                          title="Delete code"
                          className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Code Detail Modal */}
      {viewingCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {viewingCode.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {viewingCode.format} · {viewingCode.status} · Expires{' '}
                  {new Date(viewingCode.expiresAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCode(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewingCode.codeCategory === 'barcode' ? (
              <BarcodePreview
                value={viewingCode.content}
                format={viewingCode.format as never}
                customization={viewingCode.customization}
              />
            ) : (
              <QRPreview
                value={`${window.location.origin}/p/${viewingCode.publicId}`}
                customization={{ ...viewingCode.customization, size: 220 }}
              />
            )}

            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">Encoded Content</p>
              <p className="text-xs font-mono text-slate-600 break-all">{viewingCode.content}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                {(['png', 'svg', 'pdf'] as const).map((ext) => (
                  <button
                    key={ext}
                    type="button"
                    onClick={() => handleExport(viewingCode, ext)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 uppercase"
                  >
                    {ext}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const id = viewingCode.publicId;
                  setViewingCode(null);
                  onNavigate(`/p/${id}`);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Test Public Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-slate-900">Delete Code?</h3>
            <p className="text-sm text-slate-600">
              Deleting <span className="font-semibold text-slate-900">{confirmDeleteCode.title}</span>{' '}
              permanently removes it from your active list and immediately disables its public
              verification link.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteCode(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
