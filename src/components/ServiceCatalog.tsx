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
  Layers,
  Pencil,
  ChevronDown,
  Check,
  Cog,
  X
} from 'lucide-react';
import { ServiceItem } from '../types';
import { formatRupiah } from './Dashboard';

interface ServiceCatalogProps {
  services: ServiceItem[];
  onAddService: (service: ServiceItem) => void;
  onUpdateService: (service: ServiceItem) => void;
  onDeleteService: (id: string) => void;
  userRole?: 'administrator' | 'view-only';
}

const CATEGORY_OPTIONS = [
  { value: 'Jasa', label: 'Jasa Servis', icon: <Wrench size={14} className="text-red-500 shrink-0" /> },
  { value: 'Suku Cadang', label: 'Suku Cadang (Spare Part)', icon: <Cog size={14} className="text-slate-500 shrink-0" /> },
] as const;

function CategoryDropdown({
  value,
  onChange,
}: {
  value: 'Jasa' | 'Suku Cadang';
  onChange: (v: 'Jasa' | 'Suku Cadang') => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = CATEGORY_OPTIONS.find((o) => o.value === value) ?? CATEGORY_OPTIONS[0];
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white shadow-xs hover:border-slate-300 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 min-w-0">
          {selected.icon}
          <span className="truncate">{selected.label}</span>
        </span>
        <ChevronDown size={15} className={`text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg z-50 py-1">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm text-left transition-colors cursor-pointer ${opt.value === value ? 'bg-red-50 text-red-700 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}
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

export default function ServiceCatalog({ 
  services, 
  onAddService, 
  onUpdateService,
  onDeleteService,
  userRole
}: ServiceCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | 'Jasa' | 'Suku Cadang'>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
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

  const resetForm = () => {
    setName('');
    setPrice(0);
    setCategory('Jasa');
    setEditingId(null);
    setShowAddForm(false);
  };

  const startEdit = (srv: ServiceItem) => {
    setEditingId(srv.id);
    setName(srv.name);
    setPrice(srv.price);
    setCategory(srv.category);
    setShowAddForm(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || price <= 0) {
      alert('Masukkan nama dan harga layanan yang valid!');
      return;
    }

    if (editingId) {
      onUpdateService({
        id: editingId,
        name: name.trim(),
        price: Number(price),
        category,
      });
    } else {
      const newSrv: ServiceItem = {
        id: `S-${String(Math.floor(10 + Math.random() * 90))}`,
        name: name.trim(),
        price: Number(price),
        category,
      };
      onAddService(newSrv);
    }

    resetForm();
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
            onClick={() => (showAddForm ? resetForm() : setShowAddForm(true))}
            className="px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 active:scale-95 transition-all flex items-center gap-2 shadow-sm shrink-0 cursor-pointer"
          >
            {showAddForm ? <X size={18} /> : <Plus size={18} />}
            <span>{showAddForm ? 'Batal' : 'Tambah Layanan Baru'}</span>
          </button>
        )}
      </div>

      {/* Add / Edit Service Form */}
      {showAddForm && userRole !== 'view-only' && (
        <form onSubmit={handleCreate} className="bg-white border border-red-200 rounded-xl p-6 mb-6 shadow-md max-w-xl animate-fade-in space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers size={18} className="text-red-600" />
            <h3 className="font-bold text-slate-800">{editingId ? 'Edit Layanan / Spare Part' : 'Tambah Layanan / Spare Part Baru'}</h3>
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
              <CategoryDropdown value={category} onChange={setCategory} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
            )}
            <button 
              type="submit"
              className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 cursor-pointer"
            >
              {editingId ? 'Simpan Perubahan' : 'Simpan ke Katalog'}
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
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => startEdit(srv)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                  title="Edit Layanan"
                >
                  <Pencil size={17} />
                </button>
                <button 
                  onClick={() => {
                    if (confirm(`Hapus ${srv.name} dari katalog?`)) {
                      if (editingId === srv.id) resetForm();
                      onDeleteService(srv.id);
                    }
                  }}
                  className="p-2 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  title="Hapus Layanan"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
