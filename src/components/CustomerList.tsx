/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  User,
  Car,
  Phone,
  Mail,
  MessageSquare,
  FileText,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Invoice, InvoiceStatus } from '../types';
import { buildWaChatUrl, calculateInvoiceTotals } from '../utils/invoiceMessage';

interface CustomerListProps {
  invoices: Invoice[];
  selectedCustomerName?: string | null;
  onSelectCustomer?: (name: string | null) => void;
  onSelectInvoice?: (invoice: Invoice) => void;
}

interface CustomerSummary {
  name: string;
  phone: string;
  email: string;
  vehicles: string[];
  totalInvoices: number;
  totalSpent: number;
  invoices: Invoice[];
}

const formatRp = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`;

function getInitials(name: string): string {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function formatDateLabel(dateStr?: string): string {
  const raw = String(dateStr || '').trim();
  if (!raw) return '-';
  if (raw.includes('T')) {
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
  return raw;
}

function getStatusBadgeClass(status?: InvoiceStatus): string {
  if (status === 'Lunas') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Terlambat') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

function getStatusIcon(status?: InvoiceStatus) {
  if (status === 'Lunas') return <CheckCircle2 size={11} />;
  if (status === 'Terlambat') return <AlertTriangle size={11} />;
  return <Clock size={11} />;
}

export default function CustomerList({
  invoices,
  selectedCustomerName = null,
  onSelectCustomer,
  onSelectInvoice,
}: CustomerListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const customers = useMemo<CustomerSummary[]>(() => {
    const customerMap: Record<string, any> = {};

    invoices.forEach((inv) => {
      const name = inv.customerName || 'Tanpa Nama';
      if (!customerMap[name]) {
        customerMap[name] = {
          name,
          phone: '',
          email: '',
          vehicles: new Set<string>(),
          totalInvoices: 0,
          totalSpent: 0,
          invoices: [] as Invoice[],
        };
      }

      if (!customerMap[name].phone && inv.customerPhone) {
        customerMap[name].phone = inv.customerPhone;
      }
      if (!customerMap[name].email && inv.customerEmail) {
        customerMap[name].email = inv.customerEmail;
      }

      if (inv.vehiclePlate || inv.vehicleModel) {
        customerMap[name].vehicles.add(
          inv.vehiclePlate && inv.vehicleModel
            ? `${inv.vehiclePlate} (${inv.vehicleModel})`
            : inv.vehiclePlate || inv.vehicleModel
        );
      }

      const { totalAkhir } = calculateInvoiceTotals(inv);
      customerMap[name].totalInvoices += 1;
      customerMap[name].totalSpent += totalAkhir;
      customerMap[name].invoices.push(inv);
    });

    return Object.values(customerMap).map((c) => ({
      ...c,
      name: c.name as string,
      vehicles: Array.from(c.vehicles) as string[],
      invoices: (c.invoices as Invoice[]).sort((a, b) =>
        (b.createdAt || b.date || '').localeCompare(a.createdAt || a.date || '')
      ),
    }));
  }, [invoices]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (searchQuery.trim() === '') return true;
      const query = searchQuery.toLowerCase();
      const matchesName = c.name.toLowerCase().includes(query);
      const matchesPhone = c.phone.toLowerCase().includes(query);
      const matchesEmail = c.email.toLowerCase().includes(query);
      const matchesVehicle = c.vehicles.some((v) => v.toLowerCase().includes(query));
      return matchesName || matchesPhone || matchesEmail || matchesVehicle;
    });
  }, [customers, searchQuery]);

  // ── Tampilan Detail Pelanggan ──
  if (selectedCustomerName) {
    const customer = customers.find((c) => c.name === selectedCustomerName);

    if (!customer) {
      return (
        <div className="animate-fade-in">
          <button
            type="button"
            onClick={() => onSelectCustomer?.(null)}
            className="flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer mb-4"
          >
            <ChevronLeft size={16} />
            Kembali ke Daftar Pelanggan
          </button>
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-400">
            <User size={40} className="mx-auto mb-2 opacity-50 text-slate-300" />
            Pelanggan tidak ditemukan.
          </div>
        </div>
      );
    }

    const chatMessage = `Halo ${customer.name}, terima kasih telah mempercayakan perbaikan motor Anda di Ali Motor. Ada yang bisa kami bantu terkait kendaraan Anda?`;

    return (
      <div className="animate-fade-in">
        <button
          type="button"
          onClick={() => onSelectCustomer?.(null)}
          className="flex items-center gap-1 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer mb-4"
        >
          <ChevronLeft size={16} />
          Kembali ke Daftar Pelanggan
        </button>

        {/* Kartu ringkasan pelanggan */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-7 shadow-sm mb-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center font-extrabold text-2xl md:text-3xl border border-red-100 shrink-0">
                {getInitials(customer.name)}
              </div>
              <div className="min-w-0">
                <h2 className="text-xl md:text-2xl font-extrabold text-slate-800 break-words">{customer.name}</h2>
                <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-0.5 rounded-full inline-block mt-1.5 border border-red-100">
                  Pelanggan Ali Motor
                </span>
                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  {customer.phone && (
                    <div className="flex items-center gap-2.5">
                      <Phone size={14} className="text-slate-400 shrink-0" />
                      <span className="font-semibold">{customer.phone}</span>
                    </div>
                  )}
                  {customer.email && (
                    <div className="flex items-center gap-2.5">
                      <Mail size={14} className="text-slate-400 shrink-0" />
                      <span className="font-semibold break-all">{customer.email}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
              <div className="flex gap-3 w-full sm:w-auto">
                <div className="flex-1 sm:flex-none rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left sm:text-right">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Invoice</span>
                  <span className="text-lg font-extrabold text-red-600">{customer.totalInvoices}</span>
                </div>
                <div className="flex-1 sm:flex-none rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-left sm:text-right">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Belanja</span>
                  <span className="text-lg font-extrabold text-slate-800 whitespace-nowrap">{formatRp(customer.totalSpent)}</span>
                </div>
              </div>
              {customer.phone && (
                <button
                  type="button"
                  onClick={() => window.open(buildWaChatUrl(customer.phone, chatMessage), '_blank', 'noopener,noreferrer')}
                  className="px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  <MessageSquare size={14} />
                  Chat WhatsApp
                </button>
              )}
            </div>
          </div>

          {customer.vehicles.length > 0 && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex items-start gap-2.5 text-xs text-slate-600">
                <Car size={15} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-slate-500 block mb-1.5">Motor Terdaftar ({customer.vehicles.length}):</span>
                  <div className="flex flex-wrap gap-1.5">
                    {customer.vehicles.map((v, idx) => (
                      <span
                        key={`${v}-${idx}`}
                        className="bg-slate-100 text-slate-700 rounded-md px-2 py-1 inline-block text-[10px] font-bold uppercase"
                      >
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Daftar invoice pelanggan */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
            <FileText size={17} className="text-red-600" />
            Daftar Invoice
            <span className="text-xs font-bold text-slate-400">({customer.invoices.length})</span>
          </h3>
          <span className="text-[11px] font-semibold text-slate-400 hidden sm:inline">Klik invoice untuk melihat detail</span>
        </div>

        <div className="space-y-3">
          {customer.invoices.map((inv) => {
            const { totalAkhir } = calculateInvoiceTotals(inv);
            const items = Array.isArray(inv.items) ? inv.items : [];
            const descNames = items.map((i) => i.description).filter(Boolean);
            const itemSummary = descNames.slice(0, 2).join(', ');
            const extraCount = descNames.length - 2;

            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => onSelectInvoice?.(inv)}
                className="group w-full text-left bg-white border border-slate-200 rounded-2xl p-4 md:p-5 shadow-sm hover:border-red-300 hover:shadow-md transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
                    <FileText size={19} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-800">{inv.id}</span>
                      <span
                        className={`inline-flex items-center gap-1 text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${getStatusBadgeClass(inv.status)}`}
                      >
                        {getStatusIcon(inv.status)}
                        {inv.status || 'Belum Bayar'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-medium mt-1 truncate">
                      {formatDateLabel(inv.date)}
                      {inv.vehicleModel || inv.vehiclePlate ? (
                        <> • {inv.vehicleModel || '-'} ({inv.vehiclePlate || '-'})</>
                      ) : null}
                    </p>
                    {itemSummary && (
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {itemSummary}
                        {extraCount > 0 ? ` +${extraCount} lainnya` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">Total Tagihan</span>
                    <span className="text-base font-extrabold text-red-600 whitespace-nowrap">{formatRp(totalAkhir)}</span>
                  </div>
                  <span className="flex items-center gap-1 text-xs font-bold text-slate-500 group-hover:text-red-600 transition-colors whitespace-nowrap">
                    Lihat Detail
                    <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── Tampilan Daftar Pelanggan ──
  return (
    <div className="animate-fade-in">
      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="relative w-full md:w-96">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm text-slate-800 shadow-sm"
            placeholder="Cari nama pelanggan, telp atau motor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Grid of Customer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-400 bg-white border border-slate-200 rounded-xl">
            <User size={40} className="mx-auto mb-2 opacity-50 text-slate-300" />
            Tidak ada pelanggan yang ditemukan
          </div>
        ) : (
          filteredCustomers.map((c, i) => (
            <div
              key={`${c.name}-${i}`}
              role="button"
              tabIndex={0}
              aria-label={`Lihat detail pelanggan ${c.name}`}
              onClick={() => onSelectCustomer?.(c.name)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCustomer?.(c.name);
                }
              }}
              className="group bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-red-300 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-red-500/60"
            >
              <div>
                <div className="flex justify-between items-start mb-4 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold text-lg border border-red-100 shrink-0">
                      {getInitials(c.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-800 text-base break-words">{c.name}</h3>
                      <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-0.5 rounded-full inline-block mt-1 border border-red-100">
                        Pelanggan Ali Motor
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-slate-400 block font-semibold">Total Spent</span>
                    <span className="text-sm font-extrabold text-slate-800 whitespace-nowrap">
                      {formatRp(c.totalSpent)}
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5 border-t border-slate-100 pt-4">
                  {c.phone && (
                    <div className="flex items-center gap-2.5 text-xs text-slate-600">
                      <Phone size={14} className="text-slate-400 shrink-0" />
                      <span className="font-medium">{c.phone}</span>
                    </div>
                  )}
                  {c.email && (
                    <div className="flex items-center gap-2.5 text-xs text-slate-600">
                      <Mail size={14} className="text-slate-400 shrink-0" />
                      <span className="font-medium truncate max-w-[200px]">{c.email}</span>
                    </div>
                  )}
                  <div className="flex items-start gap-2.5 text-xs text-slate-600">
                    <Car size={14} className="text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-slate-500 block mb-1">
                        Motor Terdaftar ({c.vehicles.length}):
                      </span>
                      {c.vehicles.map((v, idx) => (
                        <span
                          key={idx}
                          className="bg-slate-100 text-slate-700 rounded-md px-2 py-0.5 inline-block text-[10px] font-bold uppercase mr-1 mb-1"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-5 bg-slate-50/50 -mx-6 -mb-6 p-4 rounded-b-xl">
                <div className="text-xs font-semibold text-slate-500">
                  <span className="text-red-600 font-extrabold text-sm mr-1">{c.totalInvoices}</span> Invoices
                </div>
                <span className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-bold group-hover:border-red-200 group-hover:text-red-600 group-hover:bg-red-50/40 transition-all flex items-center gap-1.5">
                  Lihat Detail
                  <ArrowUpRight size={13} />
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
