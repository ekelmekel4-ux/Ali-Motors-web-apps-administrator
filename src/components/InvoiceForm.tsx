/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  User, 
  Car, 
  PlusCircle, 
  Trash2, 
  Save, 
  Send, 
  FileText, 
  Check, 
  ChevronLeft,
  ChevronDown,
  Cog,
  Wrench,
  Search,
  CheckCircle2,
  AlertCircle,
  Mail,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  X,
  Image as ImageIcon
} from 'lucide-react';
import { Invoice, InvoiceItem, InvoiceStatus, PaymentMethod, ServiceItem } from '../types';
import { INITIAL_SERVICES } from '../data/mockData';
import { syncSendEmail } from '../services/api';
import { generateAndShareInvoicePdf } from '../utils/generateInvoicePdf';
import InvoiceImageShareModal from './InvoiceImageShareModal';

interface InvoiceFormProps {
  invoiceToEdit?: Invoice | null;
  services?: ServiceItem[];
  onSave: (invoice: Invoice, sendEmail?: boolean) => void;
  onCancel: () => void;
}

interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

function SelectDropdown({
  value,
  options,
  onChange,
  className = '',
  buttonClassName = 'bg-white',
}: {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 border border-slate-200 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 shadow-xs hover:border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-colors cursor-pointer ${buttonClassName}`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {selected?.icon}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown size={15} className={`text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1.5 w-full min-w-36 bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1">
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors cursor-pointer ${opt.value === value ? 'bg-red-50 text-red-700 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
              >
                {opt.icon}
                <span className="flex-1">{opt.label}</span>
                {opt.value === value && <Check size={15} />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const TYPE_OPTIONS: DropdownOption[] = [
  { value: 'Jasa', label: 'Jasa', icon: <Wrench size={14} className="text-red-500 shrink-0" /> },
  { value: 'Spare Part', label: 'Part', icon: <Cog size={14} className="text-slate-500 shrink-0" /> },
];

interface InvoiceSnapshot {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleKM: number;
  items: { type: string; description: string; quantity: number; unitPrice: number }[];
  notes: string;
  discount: number;
  paymentMethod: string;
  status: string;
}

/** Normalisasi item agar perbandingan perubahan tidak terpengaruh spasi / baris kosong. */
function normalizeItemsForCompare(items: InvoiceItem[] | undefined) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => String(item.description || '').trim() !== '')
    .map((item) => ({
      type: item.type === 'Spare Part' ? 'Spare Part' : 'Jasa',
      description: String(item.description || '').trim(),
      quantity: Number(item.quantity) || 0,
      unitPrice: Number(item.unitPrice) || 0,
    }));
}

export default function InvoiceForm({ invoiceToEdit, services, onSave, onCancel }: InvoiceFormProps) {
  const catalogList = services && services.length > 0 ? services : INITIAL_SERVICES;
  // Customer Info State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  // Vehicle Info State
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleKM, setVehicleKM] = useState(0);

  // Items State
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: '1', description: '', quantity: 1, unitPrice: 0 }
  ]);

  // Summary State
  const [notes, setNotes] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [status, setStatus] = useState<InvoiceStatus>('Belum Bayar');
  const [autoSendEmail, setAutoSendEmail] = useState(true);

  // UI States
  const [showShareModal, setShowShareModal] = useState(false);
  const [showImageShareModal, setShowImageShareModal] = useState(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState<number | null>(null);
  const [lastSavedInvoice, setLastSavedInvoice] = useState<Invoice | null>(null);
  const [shareStatus, setShareStatus] = useState<'generating' | 'uploading' | 'done' | 'error' | null>(null);
  const [shareMessage, setShareMessage] = useState('');

  // Populate data if editing
  useEffect(() => {
    if (invoiceToEdit) {
      setCustomerName(invoiceToEdit.customerName);
      setCustomerPhone(invoiceToEdit.customerPhone);
      setCustomerEmail(invoiceToEdit.customerEmail);
      setVehiclePlate(invoiceToEdit.vehiclePlate);
      setVehicleModel(invoiceToEdit.vehicleModel);
      setVehicleKM(invoiceToEdit.vehicleKM);
      setItems(invoiceToEdit.items.length > 0 ? invoiceToEdit.items : [{ id: '1', description: '', quantity: 1, unitPrice: 0 }]);
      setNotes(invoiceToEdit.notes);
      setDiscount(invoiceToEdit.discount);
      setPaymentMethod(invoiceToEdit.paymentMethod);
      setStatus(invoiceToEdit.status);
    } else {
      // Default clean values for a new invoice
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setVehiclePlate('');
      setVehicleModel('');
      setVehicleKM(0);
      setItems([
        { id: '1', description: '', quantity: 1, unitPrice: 0 }
      ]);
      setNotes('');
      setDiscount(0);
      setPaymentMethod('Tunai');
      setStatus('Belum Bayar');
      setActiveSearchIndex(null);
    }
  }, [invoiceToEdit]);

  // Handlers for Items
  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const handleAddLine = () => {
    setItems([
      ...items,
      { id: String(Date.now() + Math.random()), description: '', quantity: 1, unitPrice: 0 }
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (items.length === 1) {
      setItems([{ id: '1', description: '', quantity: 1, unitPrice: 0 }]);
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const selectServiceTemplate = (index: number, service: ServiceItem) => {
    const updated = [...items];
    updated[index] = {
      ...updated[index],
      type: service.category === 'Jasa' ? 'Jasa' : 'Spare Part',
      description: service.name,
      unitPrice: service.price
    };
    setItems(updated);
    setActiveSearchIndex(null);
  };

  // Snapshot awal invoice yang sedang diedit & snapshot isi form saat ini
  const originalSnapshot = useMemo<InvoiceSnapshot | null>(() => {
    if (!invoiceToEdit) return null;
    return {
      customerName: String(invoiceToEdit.customerName || '').trim(),
      customerPhone: String(invoiceToEdit.customerPhone || '').trim(),
      customerEmail: String(invoiceToEdit.customerEmail || '').trim(),
      vehiclePlate: String(invoiceToEdit.vehiclePlate || '').trim().toUpperCase(),
      vehicleModel: String(invoiceToEdit.vehicleModel || '').trim(),
      vehicleKM: Number(invoiceToEdit.vehicleKM) || 0,
      items: normalizeItemsForCompare(invoiceToEdit.items),
      notes: String(invoiceToEdit.notes || '').trim(),
      discount: Number(invoiceToEdit.discount) || 0,
      paymentMethod: invoiceToEdit.paymentMethod || 'Tunai',
      status: invoiceToEdit.status || 'Belum Bayar',
    };
  }, [invoiceToEdit]);

  const currentSnapshot = useMemo<InvoiceSnapshot>(() => ({
    customerName: customerName.trim(),
    customerPhone: customerPhone.trim(),
    customerEmail: customerEmail.trim(),
    vehiclePlate: vehiclePlate.trim().toUpperCase(),
    vehicleModel: vehicleModel.trim(),
    vehicleKM: Number(vehicleKM) || 0,
    items: normalizeItemsForCompare(items),
    notes: notes.trim(),
    discount: Number(discount) || 0,
    paymentMethod: paymentMethod || 'Tunai',
    status: status || 'Belum Bayar',
  }), [customerName, customerPhone, customerEmail, vehiclePlate, vehicleModel, vehicleKM, items, notes, discount, paymentMethod, status]);

  const hasChanges = useMemo(() => {
    // Mode buat invoice baru: tombol simpan selalu aktif
    if (!originalSnapshot) return true;
    return JSON.stringify(currentSnapshot) !== JSON.stringify(originalSnapshot);
  }, [originalSnapshot, currentSnapshot]);

  const isEditUnchanged = !!invoiceToEdit && !hasChanges;

  // Calculations
  const totalJasa = items.filter(i => (i.type || 'Jasa') === 'Jasa').reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const totalSparePart = items.filter(i => i.type === 'Spare Part').reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const subtotal = totalJasa + totalSparePart;
  const totalAkhir = Math.max(0, subtotal - discount);

  // Submit Handler
  const handleSubmit = (overrideStatus?: InvoiceStatus, triggerModal: boolean = false) => {
    if (isEditUnchanged) return;

    if (!customerName.trim()) {
      alert('Nama Pelanggan harus diisi!');
      return;
    }

    if (autoSendEmail && !customerEmail.trim()) {
      alert('Silakan isi Email Pelanggan terlebih dahulu agar invoice dapat dikirimkan otomatis!');
      return;
    }

    const cleanedItems = items.filter(item => item.description.trim() !== '');
    if (cleanedItems.length === 0) {
      alert('Silakan tambahkan minimal satu jasa atau suku cadang!');
      return;
    }

    const currentLocalTime = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const formattedDate = `${currentLocalTime.getDate()} ${months[currentLocalTime.getMonth()]} ${currentLocalTime.getFullYear()}`;

    const newInvoice: Invoice = {
      id: invoiceToEdit?.id || `INV-ALI-${String(Math.floor(1000 + Math.random() * 9000))}`,
      customerName,
      customerPhone,
      customerEmail,
      vehiclePlate: vehiclePlate.toUpperCase(),
      vehicleModel,
      vehicleKM: Number(vehicleKM),
      date: invoiceToEdit?.date || formattedDate,
      status: overrideStatus || status,
      items: cleanedItems,
      notes,
      discount: Number(discount),
      paymentMethod,
      createdAt: invoiceToEdit?.createdAt || currentLocalTime.toISOString()
    };

    setLastSavedInvoice(newInvoice);
    onSave(newInvoice, autoSendEmail);

    if (triggerModal) {
      setShowShareModal(true);
    }
  };

  return (
    <div className="animate-fade-in pb-12">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <nav className="flex items-center text-xs font-semibold text-slate-400 mb-2 gap-1.5 uppercase tracking-wider">
            <span className="hover:text-slate-600 cursor-pointer" onClick={onCancel}>Invoices</span>
            <span>/</span>
            <span className="text-red-600">{invoiceToEdit ? 'Edit Invoice' : 'Buat Baru'}</span>
          </nav>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800">
            {invoiceToEdit ? `Invoice ${invoiceToEdit.id}` : 'Buat Invoice Ali Motor'}
          </h2>
          {invoiceToEdit && (
            <p className={`mt-1.5 text-xs font-semibold flex items-center gap-1.5 ${hasChanges ? 'text-amber-600' : 'text-slate-400'}`}>
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${hasChanges ? 'bg-amber-500' : 'bg-slate-300'}`} />
              {hasChanges
                ? 'Ada perubahan yang belum disimpan.'
                : 'Belum ada perubahan — tombol simpan dinonaktifkan.'}
            </p>
          )}
        </div>
        
        {/* Actions Headers */}
        <div className="flex flex-wrap gap-2 sm:gap-3 shrink-0">
          {invoiceToEdit && (
            <button
              type="button"
              onClick={() => {
                if (hasChanges && !confirm('Batalkan perubahan pada invoice ini? Perubahan yang belum disimpan akan hilang.')) {
                  return;
                }
                onCancel();
              }}
              className="flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 border border-slate-300 bg-white text-slate-600 font-semibold rounded-xl hover:bg-slate-50 active:scale-95 transition-all text-sm shadow-sm cursor-pointer"
            >
              <X size={16} />
              Batal Edit
            </button>
          )}
          <button 
            type="button"
            onClick={() => handleSubmit(undefined, false)}
            disabled={isEditUnchanged}
            title={isEditUnchanged ? 'Tidak ada perubahan untuk disimpan' : undefined}
            className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 border border-slate-300 text-slate-600 font-semibold rounded-xl transition-all text-sm shadow-sm ${
              isEditUnchanged
                ? 'bg-slate-50 opacity-50 cursor-not-allowed'
                : 'bg-white hover:bg-slate-50 active:scale-95 cursor-pointer'
            }`}
          >
            <Save size={16} />
            Simpan
          </button>
          <button 
            type="button"
            onClick={() => handleSubmit(undefined, true)}
            disabled={isEditUnchanged}
            title={isEditUnchanged ? 'Tidak ada perubahan untuk disimpan' : undefined}
            className={`flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 bg-red-600 text-white font-semibold rounded-xl transition-all text-sm shadow-sm ${
              isEditUnchanged
                ? 'opacity-50 cursor-not-allowed'
                : 'hover:bg-red-700 active:scale-95 cursor-pointer'
            }`}
          >
            <Send size={16} />
            Simpan & Bagikan
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Forms */}
        <div className="lg:col-span-4 space-y-6">
          {/* Data Pelanggan */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <User className="text-red-600" size={20} />
              <h3 className="font-bold text-lg text-slate-800">Data Pemilik Motor</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nama Pelanggan <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800"
                  placeholder="Masukkan nama pelanggan..."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Nomor Telepon / WhatsApp</label>
                <input 
                  type="tel" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800"
                  placeholder="0812..."
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Email (Untuk Pengiriman Invoice Auto)</label>
                <input 
                  type="email" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800"
                  placeholder="pelanggan@mail.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={autoSendEmail}
                    onChange={(e) => setAutoSendEmail(e.target.checked)}
                    className="w-4 h-4 text-red-600 rounded focus:ring-red-500 border-slate-300"
                  />
                  <span>Kirim Invoice ke Email Otomatis saat Disimpan</span>
                </label>
              </div>
            </div>
          </section>

          {/* Detail Kendaraan */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <Car className="text-red-600" size={20} />
              <h3 className="font-bold text-lg text-slate-800">Detail Motor</h3>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Plat Nomor</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800 uppercase"
                    placeholder="B 3456 ALI"
                    value={vehiclePlate}
                    onChange={(e) => setVehiclePlate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Model / Merk Motor</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800"
                    placeholder="NMAX / Yamaha"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Kilometer (KM)</label>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 focus:border-red-500 focus:bg-white focus:ring-1 focus:ring-red-500 outline-none transition-all text-sm text-slate-800"
                  placeholder="15000"
                  value={vehicleKM || ''}
                  onChange={(e) => setVehicleKM(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Status Pembayaran</label>
                <SelectDropdown
                  value={status}
                  options={[
                    { value: 'Belum Bayar', label: 'Belum Bayar' },
                    { value: 'Lunas', label: 'Lunas' },
                    { value: 'Terlambat', label: 'Terlambat' },
                  ]}
                  onChange={(v) => setStatus(v as InvoiceStatus)}
                  buttonClassName="px-4 py-3 bg-slate-50 shadow-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Service list and summary */}
        <div className="lg:col-span-8 space-y-6">
          {/* Daftar Jasa & Suku Cadang */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-sm relative">
            <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-xl gap-2">
              <div className="flex items-center gap-2">
                <Wrench className="text-red-600 shrink-0" size={20} />
                <h3 className="font-bold text-base sm:text-lg text-slate-800">Daftar Servis & Spare Part Motor</h3>
              </div>
              <button
                type="button"
                onClick={handleAddLine}
                className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <PlusCircle size={15} />
                <span>+ Tambah Baris</span>
              </button>
            </div>

            {/* Mobile: kartu per baris item */}
            <div className="md:hidden divide-y divide-slate-100">
              {items.map((item, index) => (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <SelectDropdown
                      value={item.type || 'Jasa'}
                      options={TYPE_OPTIONS}
                      onChange={(v) => handleItemChange(index, 'type', v as 'Jasa' | 'Spare Part')}
                      className="flex-1"
                      buttonClassName="px-3 py-2.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(index)}
                      className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                      title="Hapus baris"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="relative">
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-8 py-2.5 text-sm text-slate-800 placeholder-slate-400 font-semibold focus:bg-white focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                        placeholder="Ketik jasa servis atau spare part..."
                        value={item.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                        onFocus={() => setActiveSearchIndex(index)}
                      />
                      <button
                        type="button"
                        onClick={() => setActiveSearchIndex(activeSearchIndex === index ? null : index)}
                        className="absolute right-2 p-1 text-slate-400 hover:text-red-600 rounded-md shrink-0 cursor-pointer"
                        title="Buka Katalog"
                      >
                        <Search size={14} />
                      </button>
                    </div>
                    {/* Suggestion Dropdown (mobile) */}
                    {activeSearchIndex === index && (() => {
                      const searchKeyword = (item.description || '').toLowerCase().trim();
                      const filteredCatalog = catalogList.filter(srv =>
                        searchKeyword === '' ||
                        srv.name.toLowerCase().includes(searchKeyword) ||
                        (srv.category && srv.category.toLowerCase().includes(searchKeyword))
                      );
                      return (
                        <div className="absolute left-0 mt-2 w-full bg-white border border-slate-200 rounded-xl shadow-2xl z-50 py-1 divide-y divide-slate-100 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                          <div className="p-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 flex justify-between items-center sticky top-0 z-10 border-b border-slate-100">
                            <span>Pilih Katalog Ali Motor ({filteredCatalog.length})</span>
                            <button
                              type="button"
                              onClick={() => setActiveSearchIndex(null)}
                              className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
                            >
                              Tutup
                            </button>
                          </div>
                          {filteredCatalog.length === 0 ? (
                            <div className="p-3 text-xs text-slate-400 text-center font-medium">
                              Tidak ada di katalog (opsi ini akan dicatat sebagai item baru)
                            </div>
                          ) : (
                            filteredCatalog.map(srv => (
                              <button
                                key={srv.id}
                                type="button"
                                className="w-full text-left px-3.5 py-2.5 hover:bg-red-50/60 transition-colors flex justify-between items-center text-xs cursor-pointer group"
                                onClick={() => selectServiceTemplate(index, srv)}
                              >
                                <div>
                                  <span className="font-semibold text-slate-800 group-hover:text-red-700 block mb-0.5">{srv.name}</span>
                                  <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                    srv.category === 'Suku Cadang' ? 'bg-amber-100 text-amber-800' : 'bg-red-50 text-red-700 border border-red-100'
                                  }`}>{srv.category}</span>
                                </div>
                                <span className="font-bold text-red-600 ml-2 shrink-0">Rp {srv.price.toLocaleString('id-ID')}</span>
                              </button>
                            ))
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Jumlah</label>
                      <input
                        type="number"
                        min="1"
                        className="w-full bg-white border border-slate-200 rounded-xl px-2 py-2 text-center text-sm font-semibold text-slate-800 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Harga (Rp)</label>
                      <input
                        type="number"
                        className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-right text-sm font-bold text-slate-800 placeholder-slate-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                        placeholder="0"
                        value={item.unitPrice || ''}
                        onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))}
                      />
                    </div>
                    <div className="flex flex-col justify-end pb-1 text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total</span>
                      <span className="text-sm font-bold text-slate-800">Rp {(item.quantity * item.unitPrice).toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block w-full">
              <table className="w-full text-left border-collapse table-auto">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-semibold text-xs border-b border-slate-100 uppercase tracking-wider">
                    <th className="px-2 py-3.5 w-24 whitespace-nowrap">Jenis</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Deskripsi</th>
                    <th className="px-1.5 py-3.5 w-14 text-center whitespace-nowrap">Jumlah</th>
                    <th className="px-2 py-3.5 w-28 text-right whitespace-nowrap">Harga (Rp)</th>
                    <th className="px-2 py-3.5 w-28 text-right whitespace-nowrap">Total (Rp)</th>
                    <th className="px-1 py-3.5 w-8 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50/20 transition-colors">
                      <td className="px-1.5 py-2.5">
                        <SelectDropdown
                          value={item.type || 'Jasa'}
                          options={TYPE_OPTIONS}
                          onChange={(v) => handleItemChange(index, 'type', v as 'Jasa' | 'Spare Part')}
                          buttonClassName="px-2.5 py-2 text-xs bg-slate-50"
                        />
                      </td>
                      <td className="px-2 py-2.5 relative">
                        <div className="relative flex items-center">
                          <input 
                            type="text" 
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-sm text-slate-800 placeholder-slate-400 font-semibold focus:bg-white focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                            placeholder="Ketik jasa servis atau spare part..."
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                            onFocus={() => setActiveSearchIndex(index)}
                          />
                          <button 
                            type="button" 
                            onClick={() => setActiveSearchIndex(activeSearchIndex === index ? null : index)}
                            className="absolute right-2 p-1 text-slate-400 hover:text-red-600 rounded-md shrink-0 cursor-pointer"
                            title="Buka Katalog"
                          >
                            <Search size={14} />
                          </button>
                        </div>
                        {/* Suggestion Dropdown */}
                        {activeSearchIndex === index && (() => {
                          const searchKeyword = (item.description || '').toLowerCase().trim();
                          const filteredCatalog = catalogList.filter(srv => 
                            searchKeyword === '' || 
                            srv.name.toLowerCase().includes(searchKeyword) || 
                            (srv.category && srv.category.toLowerCase().includes(searchKeyword))
                          );

                          return (
                            <div className="absolute left-0 mt-2 w-full min-w-[340px] bg-white border border-slate-200 rounded-xl shadow-2xl z-50 py-1 divide-y divide-slate-100 max-h-60 overflow-y-auto animate-in fade-in zoom-in-95 duration-100">
                              <div className="p-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 flex justify-between items-center sticky top-0 z-10 border-b border-slate-100">
                                <span>Pilih Katalog Ali Motor ({filteredCatalog.length})</span>
                                <button 
                                  type="button" 
                                  onClick={() => setActiveSearchIndex(null)}
                                  className="text-slate-500 hover:text-slate-800 font-bold cursor-pointer"
                                >
                                  Tutup
                                </button>
                              </div>
                              {filteredCatalog.length === 0 ? (
                                <div className="p-3 text-xs text-slate-400 text-center font-medium">
                                  Tidak ada di katalog (opsi ini akan dicatat sebagai item baru)
                                </div>
                              ) : (
                                filteredCatalog.map(srv => (
                                  <button
                                    key={srv.id}
                                    type="button"
                                    className="w-full text-left px-3.5 py-2.5 hover:bg-red-50/60 transition-colors flex justify-between items-center text-xs cursor-pointer group"
                                    onClick={() => selectServiceTemplate(index, srv)}
                                  >
                                    <div>
                                      <span className="font-semibold text-slate-800 group-hover:text-red-700 block mb-0.5">{srv.name}</span>
                                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                        srv.category === 'Suku Cadang' ? 'bg-amber-100 text-amber-800' : 'bg-red-50 text-red-700 border border-red-100'
                                      }`}>{srv.category}</span>
                                    </div>
                                    <span className="font-bold text-red-600 ml-2 shrink-0">Rp {srv.price.toLocaleString('id-ID')}</span>
                                  </button>
                                ))
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-1.5 py-2.5">
                        <input 
                          type="number" 
                          min="1"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-1.5 py-2 text-center text-sm font-semibold text-slate-800 focus:bg-white focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                        />
                      </td>
                      <td className="px-1.5 py-2.5">
                        <input 
                          type="number" 
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-right text-sm font-bold text-slate-800 placeholder-slate-400 focus:bg-white focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-all shadow-xs"
                          placeholder="0"
                          value={item.unitPrice || ''}
                          onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))}
                        />
                      </td>
                      <td className="px-3 py-2.5 font-bold text-sm text-slate-700 text-right">
                        Rp {(item.quantity * item.unitPrice).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button 
                          type="button"
                          onClick={() => handleRemoveLine(index)}
                          className="text-slate-300 hover:text-rose-600 p-1.5 rounded-full transition-colors hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Calculations and Notes Container */}
            <div className="p-6 md:p-8 bg-slate-50/80 border-t border-slate-100 rounded-b-xl mt-6">
              <div className="flex flex-col md:flex-row gap-8 justify-between">
                <div className="max-w-xs space-y-4 w-full">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Catatan Keluhan / Pengerjaan</label>
                    <textarea 
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 h-24 focus:border-red-500 outline-none text-sm text-slate-800 shadow-sm"
                      placeholder="Catatan kondisi motor atau rekomendasi servis berikutnya..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2 text-slate-400">
                    <CheckCircle2 size={16} className="text-green-500" />
                    <span className="text-xs font-semibold">Garansi Servis Ali Motor 1 Bulan</span>
                  </div>
                </div>

                <div className="w-full md:w-80 space-y-3">
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                    <span>Total Jasa Servis</span>
                    <span className="font-bold text-slate-800">Rp {totalJasa.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                    <span>Total Spare Part</span>
                    <span className="font-bold text-slate-800">Rp {totalSparePart.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200/60 flex justify-between items-center text-sm font-semibold">
                    <span className="text-slate-500">Subtotal Keseluruhan</span>
                    <span className="text-slate-800 font-bold">Rp {subtotal.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm font-semibold">
                    <span className="text-slate-500">Diskon</span>
                    <div className="flex items-center border-b border-slate-200">
                      <span className="text-slate-400 text-xs mr-1">Rp</span>
                      <input 
                        type="number" 
                        className="w-24 text-right bg-transparent border-0 focus:ring-0 p-0 font-bold text-slate-800"
                        value={discount || ''}
                        onChange={(e) => setDiscount(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                    <span className="font-bold text-lg text-red-600">Total Akhir</span>
                    <span className="font-bold text-xl text-red-600">Rp {totalAkhir.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Metode Pembayaran */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h3 className="font-bold text-lg text-slate-800 mb-4">Metode Pembayaran</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { type: 'Tunai', icon: 'Uang' },
                { type: 'Transfer', icon: 'Bank' },
                { type: 'QRIS', icon: 'QR' },
                { type: 'Kartu', icon: 'Card' }
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setPaymentMethod(item.type as PaymentMethod)}
                  className={`flex flex-col items-center justify-center p-4 border-2 rounded-xl transition-all cursor-pointer relative ${
                    paymentMethod === item.type 
                      ? 'border-red-600 bg-red-50/50 text-red-600 font-bold' 
                      : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {paymentMethod === item.type && (
                    <span className="absolute top-2 right-2 bg-red-600 text-white p-0.5 rounded-full">
                      <Check size={10} />
                    </span>
                  )}
                  <span className="text-xs font-semibold tracking-wider uppercase mb-1">{item.type}</span>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Share Dialog Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="text-center">
              <CheckCircle2 size={56} className="text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-800 mb-2">Invoice Ali Motor Tersimpan!</h3>
              <p className="text-sm text-slate-500 mb-6">
                Invoice telah tersimpan. Kirim rincian invoice langsung ke WhatsApp pelanggan.
              </p>
              
              <div className="bg-slate-50 rounded-xl p-4 text-left border border-slate-100 mb-6 space-y-2">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Nama Pelanggan</span>
                  <span className="font-semibold text-slate-700">{customerName}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Motor</span>
                  <span className="font-semibold text-slate-700">{vehiclePlate} ({vehicleModel})</span>
                </div>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Total Tagihan</span>
                  <span className="font-bold text-red-600">Rp {totalAkhir.toLocaleString('id-ID')}</span>
                </div>
              </div>

              {shareStatus && shareStatus !== 'done' && (
                <div className={`mb-4 p-2.5 rounded-xl text-xs font-semibold text-center ${
                  shareStatus === 'error' ? 'bg-rose-50 text-rose-850' : 'bg-amber-50 text-amber-850'
                }`}>
                  {shareMessage || 'Sedang memproses...'}
                </div>
              )}

              <div className="flex flex-wrap gap-3 justify-center">
                <button 
                  type="button"
                  onClick={() => setShowImageShareModal(true)}
                  disabled={!lastSavedInvoice}
                  className="px-5 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  <ImageIcon size={16} />
                  <span>Gambar + Kirim WA</span>
                </button>
                <button 
                  onClick={async () => {
                    if (lastSavedInvoice) {
                      await generateAndShareInvoicePdf(lastSavedInvoice, (status, msg) => {
                        setShareStatus(status);
                        if (msg) setShareMessage(msg);
                        if (status === 'done' || status === 'error') {
                          setTimeout(() => setShareStatus(null), 3000);
                        }
                      });
                    }
                  }}
                  disabled={!lastSavedInvoice || shareStatus === 'generating' || shareStatus === 'uploading'}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                  {shareStatus === 'generating' || shareStatus === 'uploading' ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <MessageSquare size={16} />
                  )}
                  <span>
                    {shareStatus === 'generating'
                      ? 'Membuat PDF...'
                      : shareStatus === 'uploading'
                      ? 'Mengunggah...'
                      : 'PDF + Kirim WA'}
                  </span>
                </button>
                <button 
                  onClick={() => {
                    setShowShareModal(false);
                    onCancel();
                  }}
                  className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <InvoiceImageShareModal
        invoice={showImageShareModal ? lastSavedInvoice : null}
        onClose={() => setShowImageShareModal(false)}
      />
    </div>
  );
}
