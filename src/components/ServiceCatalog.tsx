/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Wrench, 
  Plus, 
  Search, 
  Trash2, 
  Tag, 
  Layers,
  CheckCircle2
} from 'lucide-react';
import { ServiceItem } from '../types';
import { formatRupiah } from './Dashboard';

interface ServiceCatalogProps {
  services: ServiceItem[];
  onAddService: (service: ServiceItem) => void;
  onDeleteService: (id: string) => void;
  userRole?: 'administrator' | 'view-only';
}

export default function ServiceCatalog({ 
  services, 
  onAddService, 
  onDeleteService,
  userRole
}: ServiceCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | 'Jasa' | 'Suku Cadang'>('All');
  const [showAddForm, setShowAddForm] = useState(false);

  // New Service Form State
  const [name, setName] = useState('');
  const [price, setPrice] = useState(0);
  const [category, setCategory] = useState<'Jasa' | 'Suku Cadang'>('Jasa');

  const filteredServices = services.filter(srv => {
    if (activeCategory !== 'All' && srv.category !== activeCategory) return false;
    if (searchQuery.trim() !== '') {
      return srv.name.toLowerCase().includes(searchQuery.toLowerCase());
    }
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) {
      alert('Masukkan nama dan harga layanan yang valid!');
      return;
    }

    const newSrv: ServiceItem = {
      id: `S-${String(Math.floor(10 + Math.random() * 90))}`,
      name,
      price: Number(price),
      category
    };

    onAddService(newSrv);
    setName('');
    setPrice(0);
    setShowAddForm(false);
  };

  return (
    <div className="animate-fade-in max-w-5xl mx-auto pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800">Katalog Servis & Spare Part</h2>
          <p className="text-sm text-slate-500 mt-1">Daftar harga standar pengerjaan dan suku cadang Ali Motor</p>
        </div>

        {userRole !== 'view-only' && (
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 active:scale-95 transition-all flex items-center gap-2 shadow-sm shrink-0 cursor-pointer"
          >
            <Plus size={18} />
            <span>{showAddForm ? 'Batal' : 'Tambah Layanan Baru'}</span>
          </button>
        )}
      </div>

      {/* Add Service Modal / Collapsible Form */}
      {showAddForm && userRole !== 'view-only' && (
        <form onSubmit={handleCreate} className="bg-white border border-red-200 rounded-xl p-6 mb-6 shadow-md max-w-xl animate-fade-in space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers size={18} className="text-red-600" />
            <h3 className="font-bold text-slate-800">Tambah Layanan / Spare Part Baru</h3>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Pengerjaan / Barang</label>
            <input 
              type="text" 
              required
              placeholder="Contoh: Ganti Oli Shell Advance 1L..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Harga Standard (Rp)</label>
              <input 
                type="number" 
                required
                min="0"
                placeholder="65000"
                value={price || ''}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-500 font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Kategori</label>
              <select 
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-500 font-semibold"
              >
                <option value="Jasa">Jasa Servis</option>
                <option value="Suku Cadang">Suku Cadang (Spare Part)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button 
              type="submit"
              className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 cursor-pointer"
            >
              Simpan ke Katalog
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="relative w-full sm:w-80">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari item di katalog..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm text-slate-800 shadow-sm"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          {(['All', 'Jasa', 'Suku Cadang'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeCategory === cat 
                  ? 'bg-red-600 text-white' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat === 'All' ? 'Semua Item' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredServices.map(srv => (
          <div 
            key={srv.id}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-red-200 transition-all flex justify-between items-center group"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                  srv.category === 'Jasa' 
                    ? 'bg-red-50 text-red-700 border border-red-100' 
                    : 'bg-amber-50 text-amber-700 border border-amber-100'
                }`}>
                  {srv.category}
                </span>
                <span className="text-xs text-slate-400 font-mono font-semibold">{srv.id}</span>
              </div>
              <h4 className="font-bold text-slate-800 text-sm group-hover:text-red-600 transition-colors">{srv.name}</h4>
              <p className="font-extrabold text-slate-900 text-base">{formatRupiah(srv.price)}</p>
            </div>

            {userRole !== 'view-only' && (
              <button 
                onClick={() => {
                  if (confirm(`Hapus ${srv.name} dari katalog?`)) {
                    onDeleteService(srv.id);
                  }
                }}
                className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                title="Hapus Layanan"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
