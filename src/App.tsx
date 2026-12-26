/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Users, 
  Wrench, 
  Menu, 
  User as UserIcon,
  LogOut,
  Settings,
  Database,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Cloud,
  CloudOff
} from 'lucide-react';
import { Invoice, ServiceItem } from './types';
import { INITIAL_INVOICES, INITIAL_SERVICES } from './data/mockData';
import Dashboard from './components/Dashboard';
import InvoiceForm from './components/InvoiceForm';
import CustomerList from './components/CustomerList';
import ServiceCatalog from './components/ServiceCatalog';
import InvoiceDetail from './components/InvoiceDetail';
import Login from './components/Login';
import VersionUpdatePopup, { openReleaseNotes } from './components/VersionUpdatePopup';
import { APP_VERSION } from './release';
import { 
  getStoredSheetUrl, 
  setStoredSheetUrl,
  syncFetchAll, 
  syncSaveInvoice, 
  syncSendEmail,
  syncDeleteInvoice, 
  syncSaveService, 
  syncDeleteService,
  sanitizeInvoice,
  apiGetMe
} from './services/api';
import { auth } from './services/auth';

import logoEmblem from './assets/logo_emblem.png';
import logoText from './assets/logo_text.png';
import loginBg from './assets/login_bg.png';
import Gear3D from './components/Gear3D';

type NavKey = 'invoices' | 'customers' | 'services';

const NAV_ITEMS: { key: NavKey; label: string; shortLabel: string; icon: typeof FileText }[] = [
  { key: 'invoices', label: 'Invoices Servis', shortLabel: 'Invoice', icon: FileText },
  { key: 'customers', label: 'Pelanggan', shortLabel: 'Pelanggan', icon: Users },
  { key: 'services', label: 'Katalog Servis & Part', shortLabel: 'Katalog', icon: Wrench },
];

export default function App() {
  // User Session State (Neon Auth)
  const [user, setUser] = useState<{ username: string; role: 'administrator' | 'view-only' } | null>(null);

  // Pulihkan sesi login saat aplikasi dibuka / di-reload
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await auth.getSession({ query: {} });
        if (data?.user && mounted) {
          const me = await apiGetMe();
          if (mounted) {
            setUser({
              username: (data.user as any).email || data.user.name || 'Pengguna',
              role: me.role,
            });
          }
        }
      } catch (e) {
        console.warn('Gagal memulihkan sesi:', e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const handleLogout = async () => {
    if (confirm('Apakah Anda yakin ingin keluar dari sistem?')) {
      try { await auth.signOut({}); } catch {}
      setUser(null);
    }
  };

  // Auto-detect and reset old Google Apps Script URL in localStorage
  useEffect(() => {
    const newUrl = 'https://script.google.com/macros/s/AKfycbyqsJT13CfBq4PzoVS0QrNGo0t5R-kb_XpFiNYw6h7gmOKzpDbP5GdHruFYUQIqKMLemg/exec';
    const currentStored = localStorage.getItem('alimotor_sheet_url');
    // If it's an old default or a different URL from the new target, reset it
    if (currentStored && currentStored !== newUrl) {
      localStorage.removeItem('alimotor_sheet_url');
    }
  }, []);

  // Navigation & Screen States
  const [activeTab, setActiveTab] = useState<'invoices' | 'customers' | 'services'>('invoices');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedCustomerName, setSelectedCustomerName] = useState<string | null>(null);
  const [invoiceToEdit, setInvoiceToEdit] = useState<Invoice | null>(null);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);

  // Header sembunyi saat scroll ke bawah, muncul lagi saat scroll ke atas
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > lastY + 4 && y > 10) {
        setIsHeaderVisible(false);
      } else if (y < lastY - 4) {
        setIsHeaderVisible(true);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Database Connection Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [sheetUrl, setSheetUrl] = useState(getStoredSheetUrl());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState('');

  // Invoices & Services State with LocalStorage Persistence
  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('alimotor_invoices_clean');
    const parsed = saved ? JSON.parse(saved) : INITIAL_INVOICES;
    return Array.isArray(parsed) ? parsed.map(sanitizeInvoice) : INITIAL_INVOICES.map(sanitizeInvoice);
  });

  const [services, setServices] = useState<ServiceItem[]>(() => {
    const saved = localStorage.getItem('alimotor_services_clean');
    return saved ? JSON.parse(saved) : INITIAL_SERVICES;
  });

  useEffect(() => {
    localStorage.setItem('alimotor_invoices_clean', JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem('alimotor_services_clean', JSON.stringify(services));
  }, [services]);

  // Ambil data dari Neon begitu user sudah login
  useEffect(() => {
    if (user) {
      handleSyncFetch();
    }
  }, [user]);

  const handleSyncFetch = async (urlToUse?: string) => {
    setIsSyncing(true);
    setSyncStatus('idle');
    const res = await syncFetchAll(urlToUse);
    setIsSyncing(false);

    if (res.success) {
      if (res.invoices && res.invoices.length > 0) {
        setInvoices(res.invoices);
      } else if (invoices.length > 0) {
        // Upload local invoices to newly connected cloud sheet
        invoices.forEach(inv => syncSaveInvoice(inv, false, urlToUse));
      }

      if (res.services && res.services.length > 0) {
        setServices(res.services);
      } else if (services.length > 0) {
        services.forEach(srv => syncSaveService(srv, urlToUse));
      }
      setSyncStatus('success');
      setSyncMessage('Terhubung dengan Google Sheets.');
    } else {
      setSyncStatus('error');
      setSyncMessage(res.message || 'Gagal menyinkronkan data.');
    }
  };

  const handleSaveSettings = () => {
    setStoredSheetUrl(sheetUrl);
    setIsSettingsOpen(false);
    if (sheetUrl.trim()) {
      handleSyncFetch(sheetUrl.trim());
    }
  };

  // Invoice Actions
  const handleSaveInvoice = async (savedInvoice: Invoice, sendEmail: boolean = false) => {
    const exists = invoices.some(inv => inv.id === savedInvoice.id);
    let updatedInvoices: Invoice[];
    if (exists) {
      updatedInvoices = invoices.map(inv => inv.id === savedInvoice.id ? savedInvoice : inv);
    } else {
      updatedInvoices = [savedInvoice, ...invoices];
    }
    setInvoices(updatedInvoices);

    // Close forms & views
    setIsCreatingInvoice(false);
    setInvoiceToEdit(null);
    setSelectedInvoice(savedInvoice);

    // Sync to cloud in background
    if (getStoredSheetUrl()) {
      syncSaveInvoice(savedInvoice, sendEmail);
      if (sendEmail && savedInvoice.customerEmail && savedInvoice.customerEmail.trim() !== '') {
        syncSendEmail(savedInvoice);
      }
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    setInvoices(invoices.filter(inv => inv.id !== id));
    if (selectedInvoice?.id === id) {
      setSelectedInvoice(null);
    }

    // Sync to cloud in background
    if (getStoredSheetUrl()) {
      syncDeleteInvoice(id);
    }
  };

  // Service Actions
  const handleAddService = async (newService: ServiceItem) => {
    setServices([...services, newService]);
    if (getStoredSheetUrl()) {
      syncSaveService(newService);
    }
  };

  const handleUpdateService = async (updated: ServiceItem) => {
    setServices(services.map(s => s.id === updated.id ? updated : s));
    if (getStoredSheetUrl()) {
      syncSaveService(updated);
    }
  };

  const handleDeleteService = async (id: string) => {
    setServices(services.filter(s => s.id !== id));
    if (getStoredSheetUrl()) {
      syncDeleteService(id);
    }
  };

  const gotoTab = (tab: NavKey) => {
    setIsCreatingInvoice(false);
    setInvoiceToEdit(null);
    setSelectedInvoice(null);
    setSelectedCustomerName(null);
    setActiveTab(tab);
    setIsHeaderVisible(true);
  };

  const isNavActive = (key: NavKey) =>
    key === 'invoices'
      ? activeTab === 'invoices' && !isCreatingInvoice && !invoiceToEdit && !selectedInvoice
      : activeTab === key;

  const isConnected = !!getStoredSheetUrl();

  if (!user) {
    return (
      <>
        <Login 
          onLoginSuccess={async (session) => {
            let role: 'administrator' | 'view-only' = session.role;
            try {
              role = (await apiGetMe()).role;
            } catch (e) {
              console.warn('Gagal memuat peran user:', e);
            }
            setUser({ username: session.username, role });
          }}
        />
        <VersionUpdatePopup />
      </>
    );
  }
  return (
    <div className="min-h-screen bg-[#faf9f9] text-slate-800 pb-8 flex flex-col font-sans app-workspace-mode">
      {/* Viewport-locked background container with overflow-hidden to prevent scrollbars */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 print:hidden">
        {/* Background Workshop Image Watermark (Higher Opacity) */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-[0.08]" 
          style={{ backgroundImage: `url(${loginBg})` }}
        ></div>
        
        {/* Ambient glowing color blobs */}
        <div className="absolute top-20 right-0 w-[550px] h-[550px] rounded-full bg-red-500/[0.04] blur-[130px]"></div>
        <div className="absolute bottom-0 left-20 w-[650px] h-[650px] rounded-full bg-slate-500/[0.04] blur-[150px]"></div>

        {/* 3D Gear System (Clockwork assembly rotating behind the content cards) */}
        {/* 1. Large Gear (Bottom Right) */}
        <div className="absolute -bottom-20 -right-20 w-[450px] h-[450px] opacity-[0.15]">
          <Gear3D speed={0.12} size={2.5} color="rgba(220, 38, 38, 0.2)" nodeColor="rgba(220, 38, 38, 0.3)" />
        </div>
        {/* 2. Medium Gear (Middle Left) */}
        <div className="absolute top-[30%] -left-20 w-[350px] h-[350px] opacity-[0.1]">
          <Gear3D speed={-0.18} size={1.8} color="rgba(71, 85, 105, 0.15)" nodeColor="rgba(71, 85, 105, 0.25)" />
        </div>
        {/* 3. Small Gear (Top Right) */}
        <div className="absolute -top-20 right-[20%] w-[280px] h-[280px] opacity-[0.08]">
          <Gear3D speed={0.25} size={1.3} color="rgba(220, 38, 38, 0.12)" nodeColor="rgba(220, 38, 38, 0.18)" />
        </div>
      </div>

      {/* TopAppBar header */}
      <header className={`fixed top-3 left-3 right-3 md:top-4 ${isSidebarOpen ? 'md:left-[18rem]' : 'md:left-[7rem]'} md:right-4 z-40 flex justify-between items-center px-3 md:px-5 h-14 rounded-2xl bg-white/70 backdrop-blur-xl backdrop-saturate-150 border border-white/60 shadow-lg shadow-slate-900/5 transition-all duration-300 ease-in-out ${isHeaderVisible ? 'translate-y-0' : '-translate-y-[calc(100%_+_1.5rem)]'}`}>
        <div className="flex items-center gap-3">
          <div 
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => {
              setIsCreatingInvoice(false);
              setInvoiceToEdit(null);
              setSelectedInvoice(null);
              setSelectedCustomerName(null);
              setActiveTab('invoices');
            }}
          >
            <img 
              src={logoEmblem} 
              alt="ALI MOTOR Emblem" 
              className="h-6 md:h-7 w-auto object-contain"
            />
            <img 
              src={logoText} 
              alt="ALI MOTOR" 
              className="h-4 md:h-5 w-auto object-contain"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end text-right">
            <span className="text-xs font-bold text-slate-800">{user?.username}</span>
            <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
              user?.role === 'administrator' 
                ? 'bg-red-50 text-red-700 border-red-100' 
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {user?.role === 'administrator' ? 'Administrator' : 'View Only'}
            </span>
          </div>
          <button 
            onClick={handleLogout}
            className="text-red-600 hover:text-white hover:bg-red-600 cursor-pointer p-2 rounded-xl transition-all border border-red-100 hover:border-red-600 flex items-center justify-center"
            title="Keluar / Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      {/* Primary body layout */}
      <div className="flex pt-24 flex-1 relative z-10">
        {/* Sidebar Navigation (desktop) — kartu kaca rounded, toggle di dalam sidebar */}
        <aside className={`fixed left-3 top-3 bottom-3 md:left-4 md:top-4 md:bottom-4 hidden md:flex flex-col z-40 rounded-[1.75rem] bg-white/70 backdrop-blur-2xl backdrop-saturate-150 border border-white/60 shadow-xl shadow-slate-900/5 transition-[width] duration-300 ease-in-out ${isSidebarOpen ? 'w-64' : 'w-20'}`}>
          <div className="flex flex-col p-4">
            {/* Toggle sidebar — di dalam sidebar */}
            <div className={`flex items-center px-1 pt-1 pb-3 ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
              {isSidebarOpen && (
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Menu</span>
              )}
              <button
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                title={isSidebarOpen ? 'Ciutkan sidebar' : 'Lebarkan sidebar'}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/80 bg-white/60 text-slate-500 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
              >
                <Menu size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.key);
                return (
                  <button
                    key={item.key}
                    title={item.label}
                    onClick={() => gotoTab(item.key)}
                    className={`w-full flex items-center gap-3 py-3 rounded-2xl font-semibold text-left transition-all duration-200 cursor-pointer ${
                      isSidebarOpen ? 'px-4 justify-start' : 'px-2 justify-center'
                    } ${
                      active
                        ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20 font-bold border-0 hover:scale-[1.01] active:scale-[0.99]'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <Icon size={18} className="shrink-0" />
                    {isSidebarOpen && <span className="text-left leading-snug">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200/50 p-4 text-center mt-auto">
            <button
              type="button"
              onClick={openReleaseNotes}
              title="Lihat catatan pembaruan versi"
              className="mx-auto block rounded-lg px-2 py-1 text-center transition-colors hover:bg-slate-100/70 cursor-pointer"
            >
              {isSidebarOpen ? (
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ALI MOTOR SYSTEM v{APP_VERSION}</span>
              ) : (
                <span className="text-[9px] font-bold text-slate-400">v{APP_VERSION}</span>
              )}
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className={`flex-1 py-6 md:py-8 transition-all duration-300 w-full ${
          isSidebarOpen ? 'md:pl-64' : 'md:pl-20'
        }`}>
          <div className="max-w-7xl mx-auto px-4 md:px-8 w-full">
            {/* Active component manager */}
            {(() => {
              if (isCreatingInvoice) {
                return (
                  <InvoiceForm 
                    services={services}
                    onSave={handleSaveInvoice}
                    onCancel={() => setIsCreatingInvoice(false)}
                  />
                );
              }
              if (invoiceToEdit) {
                return (
                  <InvoiceForm 
                    services={services}
                    invoiceToEdit={invoiceToEdit}
                    onSave={handleSaveInvoice}
                    onCancel={() => setInvoiceToEdit(null)}
                  />
                );
              }
              if (selectedInvoice) {
                return (
                  <InvoiceDetail 
                    invoice={selectedInvoice}
                    onBack={() => setSelectedInvoice(null)}
                    onEdit={() => {
                      setInvoiceToEdit(selectedInvoice);
                      setSelectedInvoice(null);
                    }}
                    userRole={user?.role}
                    backLabel={activeTab === 'customers' && selectedCustomerName ? 'Kembali ke Detail Pelanggan' : 'Kembali ke List'}
                  />
                );
              }

              // Normal Tab layouts
              switch (activeTab) {
                case 'invoices':
                  return (
                    <Dashboard 
                      invoices={invoices}
                      onAddNew={() => setIsCreatingInvoice(true)}
                      onEditInvoice={(inv) => setInvoiceToEdit(inv)}
                      onDeleteInvoice={handleDeleteInvoice}
                      onSelectInvoice={(inv) => setSelectedInvoice(inv)}
                      userRole={user?.role}
                    />
                  );
                case 'customers':
                  return (
                    <CustomerList
                      invoices={invoices}
                      selectedCustomerName={selectedCustomerName}
                      onSelectCustomer={setSelectedCustomerName}
                      onSelectInvoice={(inv) => setSelectedInvoice(inv)}
                    />
                  );
                case 'services':
                  return (
                    <ServiceCatalog 
                      services={services}
                      onAddService={handleAddService}
                      onUpdateService={handleUpdateService}
                      onDeleteService={handleDeleteService}
                      userRole={user?.role}
                    />
                  );
              }
            })()}
            {/* Ruang kosong di bawah konten mobile agar tidak tertutup dock */}
            <div className="h-24 md:hidden print:hidden" aria-hidden="true" />
          </div>
        </main>
      </div>

      {/* Bottom navigation (mobile) — floating glass dock */}
      <nav
        className="glass-dock fixed bottom-3 left-3 right-3 z-40 md:hidden print:hidden flex gap-1 rounded-full border border-white/70 bg-gradient-to-b from-white/55 to-white/35 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_12px_36px_-12px_rgba(15,23,42,0.25)] px-1.5 py-1.5 pb-[calc(0.375rem_+_env(safe-area-inset-bottom))]"
        aria-label="Navigasi utama"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.key);
          return (
            <button
              key={item.key}
              onClick={() => gotoTab(item.key)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[10px] leading-tight font-semibold transition-all duration-200 cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
              }`}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      <VersionUpdatePopup />

      {/* Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Database className="text-red-600" size={22} />
                <h3 className="text-lg font-bold text-slate-800">Hubungkan Google Spreadsheet</h3>
              </div>
              <button 
                onClick={() => setIsSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Google Apps Script Web App URL
                </label>
                <input 
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all font-mono text-slate-700"
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Masukkan Web App URL Google Apps Script Anda (berakhiran /exec) untuk menguji koneksi spreadsheet.
                </p>
              </div>

              {syncStatus !== 'idle' && (
                <div className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
                  syncStatus === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}>
                  {syncStatus === 'success' ? <CheckCircle2 size={16} className="text-emerald-600 shrink-0 mt-0.5" /> : <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />}
                  <span>{syncMessage}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-5 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Simpan & Hubungkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
