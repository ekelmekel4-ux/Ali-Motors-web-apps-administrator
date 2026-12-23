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
import { 
  getStoredSheetUrl, 
  setStoredSheetUrl,
  syncFetchAll, 
  syncSaveInvoice, 
  syncSendEmail,
  syncDeleteInvoice, 
  syncSaveService, 
  syncDeleteService,
  sanitizeInvoice
} from './services/api';

import logoEmblem from './assets/logo_emblem.png';
import logoText from './assets/logo_text.png';
import loginBg from './assets/login_bg.png';
import Gear3D from './components/Gear3D';

export default function App() {
  // User Session State
  const [user, setUser] = useState<{ username: string; role: 'administrator' | 'view-only' } | null>(() => {
    const saved = localStorage.getItem('alimotor_user');
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogout = () => {
    if (confirm('Apakah Anda yakin ingin keluar dari sistem?')) {
      localStorage.removeItem('alimotor_user');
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
  const [invoiceToEdit, setInvoiceToEdit] = useState<Invoice | null>(null);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 768);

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

  // Fetch from cloud if configured
  useEffect(() => {
    const currentUrl = getStoredSheetUrl();
    if (currentUrl) {
      handleSyncFetch(currentUrl);
    }
  }, []);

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

  const handleDeleteService = async (id: string) => {
    setServices(services.filter(s => s.id !== id));
    if (getStoredSheetUrl()) {
      syncDeleteService(id);
    }
  };

  const isConnected = !!getStoredSheetUrl();

  if (!user) {
    return (
      <Login 
        onLoginSuccess={(session) => {
          localStorage.setItem('alimotor_user', JSON.stringify(session));
          setUser(session);
        }}
      />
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
      <header className="fixed top-0 w-full z-40 flex justify-between items-center px-4 md:px-8 h-16 bg-white border-b border-red-100 shadow-sm">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="text-red-600 hover:text-red-800 p-1.5 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
            title="Toggle Menu"
          >
            <Menu size={22} />
          </button>
          <div 
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => {
              setIsCreatingInvoice(false);
              setInvoiceToEdit(null);
              setSelectedInvoice(null);
              setActiveTab('invoices');
            }}
          >
            <img 
              src={logoEmblem} 
              alt="ALI MOTOR Emblem" 
              className="h-7 w-auto object-contain"
            />
            <img 
              src={logoText} 
              alt="ALI MOTOR" 
              className="h-5 w-auto object-contain"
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
      <div className="flex pt-16 flex-1 relative z-10">
        {/* Backdrop for Mobile Sidebar Drawer */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-slate-900/40 z-30 backdrop-blur-xs md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          ></div>
        )}

        {/* Sidebar Navigation */}
        <aside className={`fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-white/85 backdrop-blur-md border-r border-slate-200/60 flex flex-col p-4 justify-between z-40 transition-all duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0 shadow-xl md:shadow-none' : '-translate-x-full'
        }`}>
          <div className="space-y-2">
            <button 
              onClick={() => {
                setIsCreatingInvoice(false);
                setInvoiceToEdit(null);
                setSelectedInvoice(null);
                setActiveTab('invoices');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === 'invoices' && !isCreatingInvoice && !invoiceToEdit && !selectedInvoice
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20 font-bold border-0 hover:scale-[1.01] active:scale-[0.99]' 
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <FileText size={18} />
              Invoices Servis
            </button>
            
            <button 
              onClick={() => {
                setIsCreatingInvoice(false);
                setInvoiceToEdit(null);
                setSelectedInvoice(null);
                setActiveTab('customers');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === 'customers' 
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20 font-bold border-0 hover:scale-[1.01] active:scale-[0.99]' 
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Users size={18} />
              Pelanggan
            </button>

            <button 
              onClick={() => {
                setIsCreatingInvoice(false);
                setInvoiceToEdit(null);
                setSelectedInvoice(null);
                setActiveTab('services');
                if (window.innerWidth < 768) setIsSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 cursor-pointer ${
                activeTab === 'services' 
                  ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-600/20 font-bold border-0 hover:scale-[1.01] active:scale-[0.99]' 
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Wrench size={18} />
              Katalog Servis & Part
            </button>
          </div>

          <div className="border-t border-slate-200/50 pt-4 text-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ALI MOTOR SYSTEM v1.0</p>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className={`flex-1 py-6 md:py-8 transition-all duration-300 w-full ${
          isSidebarOpen ? 'md:pl-64' : 'md:pl-0'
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
                  return <CustomerList invoices={invoices} />;
                case 'services':
                  return (
                    <ServiceCatalog 
                      services={services}
                      onAddService={handleAddService}
                      onDeleteService={handleDeleteService}
                      userRole={user?.role}
                    />
                  );
              }
            })()}
          </div>
        </main>
      </div>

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
