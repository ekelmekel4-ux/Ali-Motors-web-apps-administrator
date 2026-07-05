/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Search, User, Car, Phone, Mail, Award, ArrowUpRight, MessageSquare, ShieldAlert } from 'lucide-react';
import { Invoice } from '../types';

interface CustomerListProps {
  invoices: Invoice[];
}

export default function CustomerList({ invoices }: CustomerListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const customers = useMemo(() => {
    const customerMap: { [name: string]: any } = {};

    invoices.forEach(inv => {
      const name = inv.customerName;
      if (!customerMap[name]) {
        customerMap[name] = {
          name,
          phone: inv.customerPhone,
          email: inv.customerEmail,
          vehicles: new Set<string>(),
          totalInvoices: 0,
          totalSpent: 0
        };
      }

      // Add vehicle
      if (inv.vehiclePlate) {
        customerMap[name].vehicles.add(`${inv.vehiclePlate} (${inv.vehicleModel})`);
      }

      // Calculate totals
      const subtotal = inv.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
      const total = subtotal - inv.discount;

      customerMap[name].totalInvoices += 1;
      customerMap[name].totalSpent += total;
    });

    return Object.values(customerMap).map(c => ({
      ...c,
      vehicles: Array.from(c.vehicles) as string[]
    }));
  }, [invoices]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      if (searchQuery.trim() === '') return true;
      const query = searchQuery.toLowerCase();
      const matchesName = c.name.toLowerCase().includes(query);
      const matchesPhone = c.phone.toLowerCase().includes(query);
      const matchesEmail = c.email.toLowerCase().includes(query);
      const matchesVehicle = c.vehicles.some((v: string) => v.toLowerCase().includes(query));
      return matchesName || matchesPhone || matchesEmail || matchesVehicle;
    });
  }, [customers, searchQuery]);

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
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:border-red-200 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center font-bold text-lg border border-red-100">
                      {c.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-base">{c.name}</h3>
                      <span className="text-[10px] font-bold text-red-600 uppercase tracking-widest bg-red-50 px-2 py-0.5 rounded-full inline-block mt-1 border border-red-100">
                        Pelanggan Ali Motor
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block font-semibold">Total Spent</span>
                    <span className="text-sm font-extrabold text-slate-800">
                      Rp {Math.round(c.totalSpent).toLocaleString('id-ID')}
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
                      <span className="font-bold text-slate-500 block mb-0.5">Motor Terdaftar ({c.vehicles.length}):</span>
                      {c.vehicles.map((v: string, idx: number) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 rounded-md px-2 py-0.5 inline-block text-[10px] font-bold uppercase mr-1 mb-1">
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-6 border-t border-slate-100 mt-6 bg-slate-50/50 -mx-6 -mb-6 p-4 rounded-b-xl">
                <div className="text-xs font-semibold text-slate-500">
                  <span className="text-red-600 font-extrabold text-sm mr-1">{c.totalInvoices}</span> Invoices
                </div>
                <button
                  onClick={() => {
                    const message = `Halo ${c.name}, terima kasih telah mempercayakan perbaikan motor Anda di Ali Motor. Silakan hubungi kami kembali jika ada kendala!`;
                    window.open(`https://wa.me/${c.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:border-emerald-300 hover:text-emerald-600 hover:bg-emerald-50/20 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare size={13} />
                  Kirim Pesan
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
