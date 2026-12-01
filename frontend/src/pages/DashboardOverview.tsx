import {
  ArrowRight,
  Barcode,
  Clock,
  ExternalLink,
  QrCode,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardStatsResponse } from '../types/index';
import { codesApi } from '../utils/api';

interface DashboardOverviewProps {
  onNavigate: (path: string) => void;
}

const CHART_COLORS = ['#2563EB', '#6D28D9', '#0F172A', '#0284C7', '#4F46E5', '#334155'];

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigate }) => {
  const [data, setData] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    codesApi
      .stats()
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-80 rounded-xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const { stats, dailyActivity, formatBreakdown, recentCodes } = data;

  const statItems = [
    { label: 'Total Generated', value: stats.totalCodes, accent: 'text-slate-900' },
    { label: 'Barcodes', value: stats.totalBarcodes, accent: 'text-blue-600' },
    { label: 'QR Codes', value: stats.totalQrCodes, accent: 'text-purple-700' },
    { label: 'Active Links', value: stats.activeCodes, accent: 'text-emerald-700' },
    { label: 'Expired Links', value: stats.expiredCodes, accent: 'text-amber-700' },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Generate Bar */}
      <div className="bg-[#0B1528] text-white rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-white">
            Code Generation Workspace
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Create new barcodes or QR codes with 1, 7, or 30-day server-enforced expiration.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/barcode-generator')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-slate-900 text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Barcode className="w-4 h-4 text-blue-600" />
            Generate Barcode
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/qr-generator')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            Generate QR Code
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statItems.map((item) => (
          <div
            key={item.label}
            className="bg-white rounded-xl border border-slate-200 px-5 py-4"
          >
            <p className="text-xs font-medium text-slate-500">{item.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold tabular-nums ${item.accent}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Analytics Charts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                7-Day Generation Activity
              </h3>
              <p className="text-xs text-slate-500">Barcodes vs. QR codes created per day</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                Barcodes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-purple-700 inline-block" />
                QR Codes
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyActivity} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="barcodes" name="Barcodes" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="qrcodes" name="QR Codes" fill="#6D28D9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col">
          <h3 className="font-display text-base font-semibold text-slate-900">Format Breakdown</h3>
          <p className="text-xs text-slate-500 mb-5">Distribution across symbologies</p>

          {formatBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <p className="text-sm text-slate-500">No codes generated yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('/barcode-generator')}
                className="mt-3 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Create your first code →
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={formatBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="format"
                    width={72}
                    tick={{ fill: '#0F172A', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Count" radius={[0, 4, 4, 0]}>
                    {formatBreakdown.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recently Generated Codes */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recently Generated Codes
            </h3>
            <p className="text-xs text-slate-500">Latest records saved to your account</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/my-codes')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Manage All
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentCodes.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              You haven&apos;t saved any barcodes or QR codes yet.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Use Barcode Studio or QR Code Studio to generate and save your first asset.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/barcode-generator')}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Open Barcode Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/qr-generator')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Open QR Studio
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Title</th>
                  <th className="py-3 px-4">Type & Format</th>
                  <th className="py-3 px-4">Expires</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Public Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentCodes.map((code) => (
                  <tr key={code.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      <div className="truncate max-w-[220px]">{code.title}</div>
                      <div className="text-xs font-mono text-slate-500 truncate max-w-[220px]">
                        {code.content}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      <span>{code.codeCategory === 'barcode' ? 'Barcode' : 'QR Code'}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-mono font-medium text-slate-800">{code.format}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(code.expiresAt).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          code.status === 'Active'
                            ? 'text-emerald-700'
                            : code.status === 'Expired'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {code.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      {code.status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => onNavigate(`/p/${code.publicId}`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          Open
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Disabled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
