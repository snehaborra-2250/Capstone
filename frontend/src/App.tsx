import { Loader2 } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from './components/DashboardLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AccountPage } from './pages/AccountPage';
import { AuthPage } from './pages/AuthPage';
import { BarcodeGeneratorPage } from './pages/BarcodeGeneratorPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { LandingPage } from './pages/LandingPage';
import { MyCodesPage } from './pages/MyCodesPage';
import { PublicCodePage } from './pages/PublicCodePage';
import { QRGeneratorPage } from './pages/QRGeneratorPage';

function AppRouter() {
  const { user, loading } = useAuth();
  const [path, setPath] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, '', nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Public verification route works without authentication
  if (path.startsWith('/p/')) {
    const publicId = path.slice(3).split('/')[0];
    return <PublicCodePage publicId={publicId} onNavigate={navigate} />;
  }

  if (path === '/') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm gap-2.5">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        Loading BarCodeX...
      </div>
    );
  }

  if (path === '/login') {
    if (user) {
      return (
        <DashboardLayout
          currentPath="/dashboard"
          onNavigate={navigate}
          title="Dashboard Overview"
          subtitle="Analytics, recent activity, and quick generation shortcuts"
        >
          <DashboardOverview onNavigate={navigate} />
        </DashboardLayout>
      );
    }
    return <AuthPage mode="login" onNavigate={navigate} />;
  }

  if (path === '/register') {
    if (user) {
      return (
        <DashboardLayout
          currentPath="/dashboard"
          onNavigate={navigate}
          title="Dashboard Overview"
          subtitle="Analytics, recent activity, and quick generation shortcuts"
        >
          <DashboardOverview onNavigate={navigate} />
        </DashboardLayout>
      );
    }
    return <AuthPage mode="register" onNavigate={navigate} />;
  }

  // Protected dashboard routes
  if (!user) {
    return <AuthPage mode="login" onNavigate={navigate} />;
  }

  if (path === '/barcode-generator') {
    return (
      <DashboardLayout
        currentPath="/barcode-generator"
        onNavigate={navigate}
        title="Barcode Generator Studio"
        subtitle="Generate CODE128, CODE39, EAN-13, UPC-A, and ITF barcodes"
      >
        <BarcodeGeneratorPage onNavigate={navigate} />
      </DashboardLayout>
    );
  }

  if (path === '/qr-generator') {
    return (
      <DashboardLayout
        currentPath="/qr-generator"
        onNavigate={navigate}
        title="QR Code Generator Studio"
        subtitle="Generate QR codes from URLs, text, contacts, and uploaded images"
      >
        <QRGeneratorPage onNavigate={navigate} />
      </DashboardLayout>
    );
  }

  if (path === '/my-codes') {
    return (
      <DashboardLayout
        currentPath="/my-codes"
        onNavigate={navigate}
        title="My Codes"
        subtitle="Search, filter, export, and manage active or expired codes"
      >
        <MyCodesPage onNavigate={navigate} />
      </DashboardLayout>
    );
  }

  if (path === '/account') {
    return (
      <DashboardLayout
        currentPath="/account"
        onNavigate={navigate}
        title="Account Settings"
        subtitle="Manage your profile, password, and saved records"
      >
        <AccountPage onNavigate={navigate} />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      currentPath="/dashboard"
      onNavigate={navigate}
      title="Dashboard Overview"
      subtitle="Analytics, recent activity, and quick generation shortcuts"
    >
      <DashboardOverview onNavigate={navigate} />
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
