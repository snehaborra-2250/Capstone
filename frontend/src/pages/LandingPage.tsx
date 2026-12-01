import {
  ArrowRight,
  Barcode,
  Clock,
  Download,
  Image as ImageIcon,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { BarcodePreview } from '../components/BarcodePreview';
import { Logo } from '../components/Logo';
import { QRPreview } from '../components/QRPreview';
import { useAuth } from '../context/AuthContext';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [previewMode, setPreviewMode] = useState<'barcode' | 'qrcode'>('barcode');
  const [sampleText, setSampleText] = useState('BCX-2026-8841');

  const handlePrimaryAction = () => {
    onNavigate(user ? '/dashboard' : '/register');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="whitespace-nowrap shrink-0"
          >
            <Logo variant="dark" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#generators"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Generators
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/register')}
                  className="px-4 py-2 rounded-lg bg-[#0B1528] text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="bg-[#0B1528] text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
            <div className="grid lg:grid-cols-12 gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="lg:col-span-7 flex flex-col justify-center"
              >
                <p className="text-xs font-medium tracking-wide text-blue-300 mb-4">
                  Barcode & QR Management Platform · Time-Limited Public Access
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
                  Generate, customize, and govern expiring barcodes and QR codes.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                  Create industry-standard CODE128, EAN-13, UPC, CODE39, and ITF barcodes alongside
                  branded QR codes for links, contacts, and hosted images—each protected with
                  server-enforced 1, 7, or 30-day expiration rules.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    {user ? 'Go to Workspace' : 'Create Free Account'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(user ? '/barcode-generator' : '/login')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-700 bg-slate-900/60 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {user ? 'Open Barcode Studio' : 'Sign In to Dashboard'}
                  </button>
                </div>

                <div className="mt-10 pt-8 border-t border-slate-800/90 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slate-400">
                  <span>5 Barcode Symbologies</span>
                  <span aria-hidden="true">·</span>
                  <span>PNG, SVG & PDF Exports</span>
                  <span aria-hidden="true">·</span>
                  <span>Server-Verified Link Expiry</span>
                </div>
              </motion.div>

              {/* Interactive Live Studio Preview */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.08 }}
                className="lg:col-span-5 flex flex-col justify-between bg-white text-slate-900 rounded-xl border border-slate-200 p-6 shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Interactive Preview</p>
                      <p className="text-xs text-slate-500">Test live rendering before signing up</p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewMode('barcode');
                          if (sampleText.startsWith('http')) setSampleText('BCX-2026-8841');
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          previewMode === 'barcode'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Barcode
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewMode('qrcode');
                          if (!sampleText.startsWith('http')) {
                            setSampleText('https://barcodex.app/verify');
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          previewMode === 'qrcode'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        QR Code
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label
                      htmlFor="hero-sample-input"
                      className="block text-xs font-medium text-slate-600 mb-1.5"
                    >
                      {previewMode === 'barcode' ? 'CODE128 Payload' : 'Destination URL or Text'}
                    </label>
                    <input
                      id="hero-sample-input"
                      type="text"
                      value={sampleText}
                      onChange={(e) => setSampleText(e.target.value)}
                      maxLength={80}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="mt-5">
                    {previewMode === 'barcode' ? (
                      <BarcodePreview
                        value={sampleText || 'BCX-2026-8841'}
                        format="CODE128"
                        customization={{
                          foregroundColor: '#0B1528',
                          backgroundColor: '#FFFFFF',
                          width: 2,
                          height: 82,
                          displayValue: true,
                        }}
                      />
                    ) : (
                      <QRPreview
                        value={sampleText || 'https://barcodex.app/verify'}
                        customization={{
                          foregroundColor: '#0B1528',
                          backgroundColor: '#FFFFFF',
                          size: 190,
                          errorCorrectionLevel: 'M',
                        }}
                      />
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4 text-xs text-slate-500">
                  <span>1, 7, or 30-day expiry window</span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        user
                          ? previewMode === 'barcode'
                            ? '/barcode-generator'
                            : '/qr-generator'
                          : '/register'
                      )
                    }
                    className="font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
                  >
                    Open full studio →
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Generator Studios Showcase */}
        <section id="generators" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
              Two dedicated studios built for inventory and digital distribution.
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Switch seamlessly between linear product barcodes and rich QR codes without sacrificing
              format validation or visual control.
            </p>
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Barcode className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                  Barcode Generator Studio
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Encode text, SKUs, and retail identifiers in CODE128, CODE39, EAN-13, UPC-A, and
                  ITF. Real-time check-digit validation prevents invalid label prints before export.
                </p>
                <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                  <span>Custom bar width & height</span>
                  <span>·</span>
                  <span>Foreground & background colors</span>
                  <span>·</span>
                  <span>Toggle human-readable text</span>
                </div>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/barcode-generator' : '/register')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  Launch Barcode Generator
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                  QR Code Generator Studio
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Generate QR codes from URLs, plain text, email, phone numbers, vCard contacts, and
                  hosted images. Embed a center logo safely with automatic high error correction.
                </p>
                <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
                  <span>Cloudinary image hosting</span>
                  <span>·</span>
                  <span>Safe center logo overlay</span>
                  <span>·</span>
                  <span>Custom pixel dimensions</span>
                </div>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onNavigate(user ? '/qr-generator' : '/register')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-purple-700 hover:text-purple-800"
                >
                  Launch QR Code Generator
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="capabilities" className="bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Built for lifecycle governance, not just one-off exports.
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every saved barcode and QR code is tied to your private account with server-side
                timestamps, instant deletion revocation, and multi-format downloads.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-7">
                <div className="flex items-center gap-3 text-slate-900">
                  <Clock className="w-5 h-5 text-blue-600" />
                  <h3 className="font-display text-lg font-semibold">
                    01. Backend-Enforced Expiration (1, 7, or 30 Days)
                  </h3>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Every public verification link checks expiration timestamps on the server on every
                  request. Expired links return an explicit expiration notice and block access to
                  hosted payloads and images, while deleted records immediately return unavailable.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-7">
                <div className="flex items-center gap-3 text-slate-900">
                  <Download className="w-5 h-5 text-purple-700" />
                  <h3 className="font-display text-lg font-semibold">02. PNG, SVG & PDF</h3>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Download crisp vector SVGs for print workflows, high-resolution PNGs for digital
                  screens, or formatted PDF sheets ready for packaging.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-7">
                <div className="flex items-center gap-3 text-slate-900">
                  <ImageIcon className="w-5 h-5 text-blue-600" />
                  <h3 className="font-display text-lg font-semibold">03. Hosted Image QR</h3>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Upload PNG, JPG, or WEBP files securely to generate shareable QR links that stop
                  exposing the image once expired or deleted.
                </p>
              </div>

              <div className="md:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-7">
                <div className="flex items-center gap-3 text-slate-900">
                  <ShieldCheck className="w-5 h-5 text-purple-700" />
                  <h3 className="font-display text-lg font-semibold">
                    04. Private Workspace & Analytics Dashboard
                  </h3>
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Your records remain strictly scoped to your authenticated account. Track active
                  versus expired codes, inspect 7-day generation activity charts, and search or
                  filter your archive in milliseconds.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
            <div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                How BarCodeX works
              </h2>
              <p className="mt-2 text-base text-slate-600">
                From payload validation to managed public access in three straightforward steps.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="px-5 py-2.5 rounded-lg bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap self-start md:self-auto"
            >
              {user ? 'Open Dashboard' : 'Start Generating'}
            </button>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-8">
            <div>
              <p className="font-mono text-xs font-semibold text-blue-600">01</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                Choose studio & validate payload
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Pick a barcode symbology or QR input type. Built-in checks verify digit lengths,
                check digits, URLs, and uploaded images before saving.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-purple-700">02</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                Customize styling & expiry window
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Set foreground/background colors, dimensions, optional center logos, and select a
                1-day, 7-day, or 30-day retention period.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-blue-600">03</p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                Export assets & share public link
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Download PNG, SVG, or PDF files and share the generated verification link from your
                My Codes workspace with one-click revocation anytime.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#0B1528] text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo variant="light" />
            <p className="mt-2 text-xs text-slate-400">
              Smart Barcode & QR Code Generator and Management System
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="hover:text-white transition-colors"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/register')}
              className="hover:text-white transition-colors"
            >
              Sign Up
            </button>
            <span className="text-slate-600">|</span>
            <span>© {new Date().getFullYear()} BarCodeX</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
