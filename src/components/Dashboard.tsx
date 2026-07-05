/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Calendar, 
  MoreVertical, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  FileText, 
  TrendingUp, 
  Trash2, 
  Eye, 
  FileEdit,
  SlidersHorizontal,
  X,
  Download,
  FileSpreadsheet,
  BarChart3
} from 'lucide-react';
import { Invoice, InvoiceStatus } from '../types';

export function formatRupiah(value: number): string {
  return 'Rp ' + Math.round(value).toLocaleString('id-ID');
}

interface DashboardProps {
  invoices: Invoice[];
  onAddNew: () => void;
  onEditInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onSelectInvoice: (invoice: Invoice) => void;
}

export default function Dashboard({ 
  invoices, 
  onAddNew, 
  onEditInvoice, 
  onDeleteInvoice,
  onSelectInvoice
}: DashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStatusFilter, setActiveStatusFilter] = useState<'All' | InvoiceStatus>('All');
  const [activeDateFilter, setActiveDateFilter] = useState<'Hari Ini' | 'Riwayat' | 'Semua'>('Hari Ini');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  // Dynamic calculations
  const totalUnpaid = useMemo(() => {
    return invoices
      .filter(inv => inv.status === 'Belum Bayar' || inv.status === 'Terlambat')
      .reduce((sum, inv) => {
        const subtotal = inv.items.reduce((s, item) => s + (item.quantity * item.unitPrice), 0);
        const total = subtotal - inv.discount;
        return sum + total;
      }, 0);
  }, [invoices]);

  const yearlyRevenue = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return invoices
      .filter(inv => inv.status === 'Lunas')
      .reduce((sum, inv) => {
        let invYear = -1;
        if (inv.createdAt) {
          const d = new Date(inv.createdAt);
          if (!isNaN(d.getTime())) invYear = d.getFullYear();
        }
        if (invYear === -1 && inv.date) {
          const parts = inv.date.split(' ');
          const yr = parseInt(parts[parts.length - 1], 10);
          if (!isNaN(yr)) invYear = yr;
        }
        if (invYear === currentYear || invYear === -1) {
          const items = inv && Array.isArray(inv.items) ? inv.items : [];
          const subtotal = items.reduce((s, item) => s + ((item.quantity || 1) * (item.unitPrice || 0)), 0);
          return sum + Math.max(0, subtotal - (inv.discount || 0));
        }
        return sum;
      }, 0);
  }, [invoices]);

  // Pendapatan Per Hari (Harian)
  const dailyRevenue = useMemo(() => {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const todayISO = now.toISOString().split('T')[0];

    const todayPaid = invoices.filter(inv => 
      inv.status === 'Lunas' && (
        (inv.date || '').includes(todayStr) || 
        (inv.createdAt && inv.createdAt.startsWith(todayISO))
      )
    );

    const targetInvoices = todayPaid.length > 0 ? todayPaid : invoices.filter(inv => inv.status === 'Lunas');

    return targetInvoices.reduce((sum, inv) => {
      const items = inv && Array.isArray(inv.items) ? inv.items : [];
      const subtotal = items.reduce((s, item) => s + ((item.quantity || 1) * (item.unitPrice || 0)), 0);
      const total = subtotal - (inv.discount || 0);
      return sum + total;
    }, 0);
  }, [invoices]);

  // Calculation for monthly revenue chart & breakdown
  const monthlyData = useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const currentYear = new Date().getFullYear();
    
    const months = monthNames.map((name, index) => ({
      monthIndex: index,
      name: name,
      fullName: `${name} ${currentYear}`,
      revenue: 0,
      count: 0
    }));

    invoices.forEach(inv => {
      if (inv.status !== 'Lunas') return;
      let monthIdx = -1;
      if (inv.createdAt) {
        const d = new Date(inv.createdAt);
        if (!isNaN(d.getTime())) monthIdx = d.getMonth();
      }
      if (monthIdx === -1 && inv.date) {
        const parts = inv.date.split(' ');
        if (parts.length >= 2) {
          const mStr = parts[1];
          monthIdx = monthNames.findIndex(mn => mStr.toLowerCase().startsWith(mn.toLowerCase()));
        }
      }
      if (monthIdx >= 0 && monthIdx < 12) {
        const items = inv && Array.isArray(inv.items) ? inv.items : [];
        const total = items.reduce((s, item) => s + ((item.quantity || 1) * (item.unitPrice || 0)), 0) - (inv.discount || 0);
        months[monthIdx].revenue += Math.max(0, total);
        months[monthIdx].count += 1;
      }
    });

    const maxRevenue = Math.max(...months.map(m => m.revenue), 1);
    return { months, maxRevenue };
  }, [invoices]);

  // Filtered invoices
  const filteredInvoices = useMemo(() => {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    const todayISO = now.toISOString().split('T')[0];

    return invoices.filter(inv => {
      const dateStr = inv && inv.date ? inv.date : '';
      const isToday = dateStr.includes(todayStr) || (inv.createdAt && inv.createdAt.startsWith(todayISO));

      if (activeDateFilter === 'Hari Ini' && !isToday) {
        return false;
      }
      if (activeDateFilter === 'Riwayat' && isToday) {
        return false;
      }
      if (activeStatusFilter !== 'All' && inv.status !== activeStatusFilter) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchesName = inv.customerName.toLowerCase().includes(query);
        const matchesId = inv.id.toLowerCase().includes(query);
        const matchesPlate = inv.vehiclePlate.toLowerCase().includes(query);
        const matchesModel = inv.vehicleModel.toLowerCase().includes(query);
        return matchesName || matchesId || matchesPlate || matchesModel;
      }
      return true;
    });
  }, [invoices, activeDateFilter, activeStatusFilter, searchQuery]);

  const getStatusBadgeClass = (status: InvoiceStatus) => {
    switch (status) {
      case 'Lunas':
        return 'bg-green-100 text-green-800 text-[11px] font-bold uppercase rounded-full tracking-wider inline-flex items-center gap-1.5 px-3 py-1';
      case 'Belum Bayar':
        return 'bg-amber-100 text-amber-800 text-[11px] font-bold uppercase rounded-full tracking-wider inline-flex items-center gap-1.5 px-3 py-1';
      case 'Terlambat':
        return 'bg-rose-100 text-rose-800 text-[11px] font-bold uppercase rounded-full tracking-wider inline-flex items-center gap-1.5 px-3 py-1';
    }
  };

  const getStatusDotClass = (status: InvoiceStatus) => {
    switch (status) {
      case 'Lunas': return 'w-1.5 h-1.5 rounded-full bg-green-600';
      case 'Belum Bayar': return 'w-1.5 h-1.5 rounded-full bg-amber-600';
      case 'Terlambat': return 'w-1.5 h-1.5 rounded-full bg-rose-600';
    }
  };

  const calculateInvoiceTotal = (invoice: Invoice): number => {
    if (!invoice) return 0;
    const items = Array.isArray(invoice.items) ? invoice.items : [];
    const subtotal = items.reduce((sum, item) => sum + ((item.quantity || 1) * (item.unitPrice || 0)), 0);
    return Math.max(0, subtotal - (invoice.discount || 0));
  };

  const getFormattedTime = (createdAt?: string) => {
    if (!createdAt) return '';
    try {
      const d = new Date(createdAt);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    } catch {
      return '';
    }
  };

  // Export Monthly Report Excel Handler
  const handleExportMonthlyExcel = () => {
    const currentYear = new Date().getFullYear();
    const grandTotalMonthly = monthlyData.months.reduce((s, m) => s + m.revenue, 0);
    const totalTxMonthly = monthlyData.months.reduce((s, m) => s + m.count, 0);

    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"/><style>
      table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
      th { background-color: #dc2626; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #b91c1c; text-align: center; }
      td { padding: 8px; border: 1px solid #e2e8f0; text-align: left; }
      .title { font-size: 18px; font-weight: bold; color: #dc2626; text-align: center; padding: 15px; }
      .amount { text-align: right; font-weight: bold; }
      .center { text-align: center; }
      .total-row { background-color: #f8fafc; font-weight: bold; border-top: 2px solid #dc2626; }
    </style></head>
    <body>
      <table>
        <tr><td colspan="4" class="title">REKAPITULASI PENDAPATAN BULANAN ${currentYear} - ALI MOTOR</td></tr>
        <thead>
          <tr>
            <th>NO</th>
            <th>BULAN</th>
            <th>JUMLAH TRANSAKSI LUNAS</th>
            <th>TOTAL PENDAPATAN</th>
          </tr>
        </thead>
        <tbody>`;
    monthlyData.months.forEach((m, idx) => {
      html += `<tr>
        <td class="center">${idx + 1}</td>
        <td class="center" style="font-weight:bold;">${m.fullName}</td>
        <td class="center">${m.count} Transaksi</td>
        <td class="amount">Rp ${Math.round(m.revenue).toLocaleString('id-ID')}</td>
      </tr>`;
    });
    html += `<tr class="total-row">
        <td colspan="2" style="text-align:right; font-weight:bold; padding:10px;">TOTAL KESELURUHAN THN ${currentYear}:</td>
        <td class="center" style="font-weight:bold;">${totalTxMonthly} Transaksi</td>
        <td class="amount" style="color:#dc2626; font-size:14px;">Rp ${Math.round(grandTotalMonthly).toLocaleString('id-ID')}</td>
      </tr></tbody></table></body></html>`;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Bulanan_AliMotor_${currentYear}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Export Yearly Report Excel Handler
  const handleExportYearlyExcel = () => {
    const currentYear = new Date().getFullYear();
    const grandTotalYearly = monthlyData.months.reduce((s, m) => s + m.revenue, 0);
    const totalTxYearly = monthlyData.months.reduce((s, m) => s + m.count, 0);

    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"/><style>
      table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
      th { background-color: #166534; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #15803d; text-align: center; }
      td { padding: 8px; border: 1px solid #e2e8f0; text-align: left; }
      .title { font-size: 18px; font-weight: bold; color: #166534; text-align: center; padding: 15px; }
      .amount { text-align: right; font-weight: bold; }
      .center { text-align: center; }
      .total-row { background-color: #f0fdf4; font-weight: bold; border-top: 2px solid #166534; }
    </style></head>
    <body>
      <table>
        <tr><td colspan="4" class="title">LAPORAN REKAPITULASI PENDAPATAN TAHUNAN ${currentYear} - ALI MOTOR</td></tr>
        <thead>
          <tr>
            <th>NO</th>
            <th>PERIODE BULAN</th>
            <th>TRANSAKSI SELESAI</th>
            <th>TOTAL REKAP PENDAPATAN</th>
          </tr>
        </thead>
        <tbody>`;
    monthlyData.months.forEach((m, idx) => {
      html += `<tr>
        <td class="center">${idx + 1}</td>
        <td class="center" style="font-weight:bold;">${m.fullName}</td>
        <td class="center">${m.count} Transaksi</td>
        <td class="amount">Rp ${Math.round(m.revenue).toLocaleString('id-ID')}</td>
      </tr>`;
    });
    html += `<tr class="total-row">
        <td colspan="2" style="text-align:right; font-weight:bold; padding:10px;">TOTAL REKAP PENDAPATAN TAHUN ${currentYear}:</td>
        <td class="center" style="font-weight:bold;">${totalTxYearly} Transaksi</td>
        <td class="amount" style="color:#166534; font-size:14px;">Rp ${Math.round(grandTotalYearly).toLocaleString('id-ID')}</td>
      </tr></tbody></table></body></html>`;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Tahunan_AliMotor_${currentYear}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Export Excel (.xlsx/.xls formatted table) Handler
  const handleExportExcel = () => {
    const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const exportList = filteredInvoices;
    const grandTotal = exportList.reduce((sum, inv) => sum + calculateInvoiceTotal(inv), 0);
    const lunasTotal = exportList.filter(i => i.status === 'Lunas').reduce((sum, inv) => sum + calculateInvoiceTotal(inv), 0);

    let reportTitle = "LAPORAN TRANSAKSI HARI INI - ALI MOTOR";
    if (activeDateFilter === 'Riwayat') reportTitle = "LAPORAN RIWAYAT TRANSAKSI - ALI MOTOR";
    if (activeDateFilter === 'Semua') reportTitle = "LAPORAN KESELURUHAN TRANSAKSI - ALI MOTOR";

    let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Laporan Ali Motor</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
      <style>
        table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
        th { background-color: #dc2626; color: #ffffff; font-weight: bold; padding: 10px; border: 1px solid #b91c1c; text-align: center; }
        td { padding: 8px; border: 1px solid #e2e8f0; text-align: left; }
        .title { font-size: 18px; font-weight: bold; color: #dc2626; text-align: center; padding: 15px; }
        .meta { font-size: 12px; color: #475569; padding: 5px; text-align: center; font-weight: bold; }
        .total-row { background-color: #f8fafc; font-weight: bold; border-top: 2px solid #dc2626; }
        .amount { text-align: right; font-weight: bold; }
        .center { text-align: center; }
        .badge-lunas { background-color: #dcfce7; color: #166534; font-weight: bold; text-align: center; }
        .badge-belum { background-color: #fef3c7; color: #92400e; font-weight: bold; text-align: center; }
        .badge-terlambat { background-color: #ffe4e6; color: #9f1239; font-weight: bold; text-align: center; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="8" class="title">${reportTitle}</td></tr>
        <tr><td colspan="8" class="meta">Tanggal Cetak: ${dateStr} | Total Invoice: ${exportList.length} Transaksi</td></tr>
        <tr><td colspan="8"></td></tr>
        <thead>
          <tr>
            <th>NO</th>
            <th>INVOICE ID</th>
            <th>NAMA PELANGGAN</th>
            <th>PLAT MOTOR</th>
            <th>MODEL MOTOR</th>
            <th>TANGGAL & WAKTU</th>
            <th>STATUS</th>
            <th>TOTAL BIAYA</th>
          </tr>
        </thead>
        <tbody>`;

    exportList.forEach((inv, idx) => {
      const total = calculateInvoiceTotal(inv);
      const statusClass = inv.status === 'Lunas' ? 'badge-lunas' : (inv.status === 'Belum Bayar' ? 'badge-belum' : 'badge-terlambat');
      const timeStr = getFormattedTime(inv.createdAt);
      const fullDate = timeStr ? `${inv.date} (${timeStr})` : inv.date;
      html += `
          <tr>
            <td class="center">${idx + 1}</td>
            <td class="center" style="font-weight:bold; color:#dc2626;">${inv.id}</td>
            <td>${inv.customerName}</td>
            <td class="center" style="font-weight:bold;">${inv.vehiclePlate}</td>
            <td>${inv.vehicleModel}</td>
            <td class="center">${fullDate}</td>
            <td class="${statusClass}">${inv.status}</td>
            <td class="amount">Rp ${Math.round(total).toLocaleString('id-ID')}</td>
          </tr>`;
    });

    html += `
          <tr class="total-row">
            <td colspan="7" style="text-align:right; font-weight:bold; padding:10px;">TOTAL PENDAPATAN LUNAS:</td>
            <td class="amount" style="color:#166534; font-size:14px;">Rp ${Math.round(lunasTotal).toLocaleString('id-ID')}</td>
          </tr>
          <tr class="total-row">
            <td colspan="7" style="text-align:right; font-weight:bold; padding:10px;">GRAND TOTAL KESELURUHAN:</td>
            <td class="amount" style="color:#dc2626; font-size:14px;">Rp ${Math.round(grandTotal).toLocaleString('id-ID')}</td>
          </tr>
        </tbody>
      </table>
    </body>
    </html>`;

    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Pendapatan_AliMotor_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="animate-fade-in">
      {/* Dashboard Summary Bento Grid */}
      <div id="bento-grid" className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {/* TOTAL UNPAID */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-32 shadow-sm relative overflow-hidden group hover:border-red-300 transition-colors">
          <div>
            <span className="font-semibold text-xs tracking-wider text-slate-500 uppercase block mb-1">TOTAL BELUM BAYAR</span>
            <span className="text-2xl md:text-3xl font-bold text-red-600 block transition-all">
              {formatRupiah(totalUnpaid)}
            </span>
          </div>
          <div className="absolute right-4 bottom-4 text-red-100 group-hover:text-red-200 transition-colors">
            <Clock size={44} strokeWidth={1.5} />
          </div>
        </div>

        {/* YEARLY REVENUE */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-32 shadow-sm relative overflow-hidden group hover:border-emerald-300 transition-colors">
          <div>
            <span className="font-semibold text-xs tracking-wider text-slate-500 uppercase block mb-1">PENDAPATAN TAHUN INI ({new Date().getFullYear()})</span>
            <span className="text-2xl md:text-3xl font-bold text-emerald-600 block transition-all">
              {formatRupiah(yearlyRevenue)}
            </span>
          </div>
          <div className="absolute right-4 bottom-4 text-emerald-100 group-hover:text-emerald-200 transition-colors">
            <Calendar size={44} strokeWidth={1.5} />
          </div>
        </div>

        {/* DAILY REVENUE */}
        <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 flex flex-col justify-between h-32 shadow-sm relative overflow-hidden group hover:border-slate-300 transition-colors">
          <div>
            <span className="font-semibold text-xs tracking-wider text-slate-500 uppercase block mb-1">PENDAPATAN HARI INI</span>
            <span className="text-2xl md:text-3xl font-bold text-slate-800 block">
              {formatRupiah(dailyRevenue)}
            </span>
          </div>
          <div className="absolute right-4 bottom-4 text-slate-200 group-hover:text-slate-300 transition-colors">
            <TrendingUp size={44} strokeWidth={1.5} />
          </div>
        </div>
      </div>

      {/* Monthly Revenue Breakdown & Visual Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 mb-8 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="text-red-600" size={20} />
              <h3 className="font-bold text-base text-slate-800">Grafik & Rekapitulasi Pendapatan Bulanan ({new Date().getFullYear()})</h3>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Rincian performa keuangan servis dan penjualan suku cadang per bulan</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <button
              onClick={handleExportMonthlyExcel}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer shrink-0"
              title="Download Laporan Rekap Bulanan (.xls)"
            >
              <Download size={14} />
              <span>Export Laporan Bulanan</span>
            </button>
            <button
              onClick={handleExportYearlyExcel}
              className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer shrink-0"
              title="Download Laporan Rekap Tahunan (.xls)"
            >
              <Download size={14} />
              <span>Export Laporan Tahunan</span>
            </button>
          </div>
        </div>

        {/* Visual Bar Chart */}
        <div className="overflow-x-auto no-scrollbar pb-4 mb-4 border-b border-slate-100">
          <div className="grid grid-cols-12 gap-2 md:gap-3 items-end min-w-[550px] pt-6 px-1">
            {monthlyData.months.map((m) => {
              const heightPercent = Math.max(8, Math.round((m.revenue / monthlyData.maxRevenue) * 100));
              return (
                <div key={m.monthIndex} className="flex flex-col items-center gap-2 justify-end group">
                  <div className="text-[10px] font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-slate-900 text-white px-1.5 py-0.5 rounded shadow-xs mb-1">
                    Rp {Math.round(m.revenue / 1000).toLocaleString('id-ID')}rb
                  </div>
                  <div className="w-full bg-slate-100 rounded-t-lg overflow-hidden h-28 md:h-32 flex items-end">
                    <div 
                      className={`w-full transition-all duration-500 rounded-t-lg ${
                        m.revenue > 0 ? 'bg-red-600 group-hover:bg-red-700 shadow-xs' : 'bg-slate-200'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600 group-hover:text-red-600 transition-colors shrink-0 mt-1">
                    {m.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Summary Strip */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 font-semibold pt-1">
          <div>
            Total Transaksi Lunas Tahun Ini: <span className="font-extrabold text-slate-800">{monthlyData.months.reduce((s, m) => s + m.count, 0)} Servis</span>
          </div>
          <div>
            Total Pendapatan Terkumpul: <span className="font-black text-red-600 text-sm">{formatRupiah(monthlyData.months.reduce((s, m) => s + m.revenue, 0))}</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Section + Action Buttons */}
      <div className="flex flex-col space-y-4 mb-6">
        {/* Date Filter Tabs Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1 w-full sm:w-auto">
            <button
              onClick={() => setActiveDateFilter('Hari Ini')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDateFilter === 'Hari Ini' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📅 Hari Ini
            </button>
            <button
              onClick={() => setActiveDateFilter('Riwayat')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDateFilter === 'Riwayat' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🗂️ Riwayat (History)
            </button>
            <button
              onClick={() => setActiveDateFilter('Semua')}
              className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeDateFilter === 'Semua' ? 'bg-red-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🌐 Semua Transaksi
            </button>
          </div>

          <span className="text-xs font-bold text-slate-400 px-1">
            Menampilkan: <span className="text-slate-700 font-extrabold">{filteredInvoices.length} Invoice</span>
          </span>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text"
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none transition-all text-sm text-slate-800 shadow-sm"
              placeholder="Cari nama pelanggan, plat nomor atau ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0 w-full md:w-auto">
            <button 
              onClick={handleExportExcel}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold flex items-center gap-2 transition-all shrink-0 shadow-sm cursor-pointer"
              title="Export Laporan Tabel Excel (.xlsx)"
            >
              <FileSpreadsheet size={15} />
              <span>Export Excel</span>
            </button>

            <button 
              onClick={() => setActiveStatusFilter('All')}
              className={`px-3.5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all shrink-0 shadow-sm cursor-pointer ${
                activeStatusFilter === 'All' 
                  ? 'bg-slate-800 text-white font-bold ring-2 ring-slate-200 scale-95' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal size={14} />
              Semua Status
            </button>
            
            <button 
              onClick={() => setActiveStatusFilter('Lunas')}
              className={`px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all shrink-0 shadow-sm cursor-pointer ${
                activeStatusFilter === 'Lunas' 
                  ? 'bg-slate-800 text-white font-bold ring-2 ring-slate-200 scale-95' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Lunas
            </button>

            <button 
              onClick={() => setActiveStatusFilter('Belum Bayar')}
              className={`px-3.5 py-2.5 rounded-full text-xs font-semibold transition-all shrink-0 shadow-sm cursor-pointer ${
                activeStatusFilter === 'Belum Bayar' 
                  ? 'bg-slate-800 text-white font-bold ring-2 ring-slate-200 scale-95' 
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Belum Bayar
            </button>
          </div>
        </div>
      </div>

      {/* Container Tabel + Tombol Tambah di Sebelah Kanan Bagian Bawah */}
      <div className="flex items-end gap-3 md:gap-4">
        {/* Invoice Table (Desktop) / Cards (Mobile) */}
        <div className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {/* Mobile View */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredInvoices.length === 0 ? (
            <div className="p-10 text-center text-slate-400 space-y-3">
              <FileText size={44} className="mx-auto text-slate-300 opacity-60" />
              <p className="text-sm font-semibold text-slate-600">Belum ada data invoice servis</p>
              <button 
                onClick={onAddNew}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus size={16} />
                <span>+ Buat Invoice Pertama</span>
              </button>
            </div>
          ) : (
            filteredInvoices.map((inv) => (
              <div 
                key={inv.id} 
                className="p-4 bg-white active:bg-slate-50 hover:bg-slate-50/50 transition-all relative group cursor-pointer"
                onClick={() => onSelectInvoice(inv)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-[10px] font-bold text-red-600 tracking-wider block mb-0.5">{inv.id}</span>
                    <h3 className="font-bold text-base text-slate-800">{inv.customerName}</h3>
                    <p className="text-xs text-slate-400">{inv.vehiclePlate} • {inv.vehicleModel}</p>
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <span className={getStatusBadgeClass(inv.status)}>
                      {inv.status}
                    </span>
                    <div className="relative">
                      <button 
                        onClick={() => setActiveMenuId(activeMenuId === inv.id ? null : inv.id)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                      >
                        <MoreVertical size={18} />
                      </button>
                      {activeMenuId === inv.id && (
                        <div className="absolute right-0 mt-1 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50">
                          <button 
                            onClick={() => {
                              onSelectInvoice(inv);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Eye size={14} /> Detail
                          </button>
                          <button 
                            onClick={() => {
                              onEditInvoice(inv);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                          >
                            <FileEdit size={14} /> Edit
                          </button>
                          <hr className="border-slate-100" />
                          <button 
                            onClick={() => {
                              if (confirm('Hapus invoice ini?')) {
                                onDeleteInvoice(inv.id);
                              }
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 size={14} /> Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex justify-between items-end mt-4">
                  <div className="text-slate-500">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      <Calendar size={14} className="text-slate-400 shrink-0" />
                      <span>{(() => {
                        const dateStr = String(inv.date || '');
                        if (dateStr.includes('T')) {
                          try {
                            const d = new Date(dateStr);
                            return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                          } catch {
                            return dateStr;
                          }
                        }
                        return dateStr;
                      })()}</span>
                    </div>
                  </div>
                  <span className="font-bold text-lg text-slate-800">
                    {formatRupiah(calculateInvoiceTotal(inv))}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold tracking-wider">INVOICE ID</th>
                <th className="px-6 py-4 text-xs font-bold tracking-wider">PELANGGAN & MOTOR</th>
                <th className="px-6 py-4 text-xs font-bold tracking-wider">TANGGAL</th>
                <th className="px-6 py-4 text-xs font-bold tracking-wider">STATUS</th>
                <th className="px-6 py-4 text-xs font-bold tracking-wider text-right">TOTAL BIAYA</th>
                <th className="px-6 py-4 text-xs font-bold tracking-wider text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <div className="max-w-xs mx-auto space-y-3">
                      <FileText size={48} className="mx-auto text-slate-300 opacity-60" />
                      <p className="text-sm font-semibold text-slate-600">Belum ada invoice servis terdaftar</p>
                      {activeDateFilter !== 'Riwayat' && (
                        <button 
                          onClick={onAddNew}
                          className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                        >
                          <Plus size={16} />
                          <span>+ Buat Invoice Pertama</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr 
                    key={inv.id} 
                    className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                    onClick={() => onSelectInvoice(inv)}
                  >
                    <td className="px-6 py-5 text-sm font-bold text-red-600">{inv.id}</td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center font-bold text-sm shrink-0">
                          {(String(inv.customerName || 'PL')).trim().split(/\s+/).filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-semibold text-sm text-slate-800 block">{inv.customerName || '-'}</span>
                          <span className="text-xs text-slate-400">{inv.vehiclePlate || '-'} • {inv.vehicleModel || '-'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-sm text-slate-600 font-semibold">
                      {(() => {
                        const dateStr = String(inv.date || '');
                        if (dateStr.includes('T')) {
                          try {
                            const d = new Date(dateStr);
                            return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
                          } catch {
                            return dateStr;
                          }
                        }
                        return dateStr;
                      })()}
                    </td>
                    <td className="px-6 py-5">
                      <span className={getStatusBadgeClass(inv.status)}>
                        <span className={getStatusDotClass(inv.status)}></span>
                        {inv.status}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right font-bold text-slate-800 text-sm">
                      {formatRupiah(calculateInvoiceTotal(inv))}
                    </td>
                    <td className="px-6 py-5 text-center" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => onSelectInvoice(inv)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Detail"
                        >
                          <Eye size={16} />
                        </button>
                        <button 
                          onClick={() => onEditInvoice(inv)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <FileEdit size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            if (confirm('Hapus invoice ini?')) {
                              onDeleteInvoice(inv.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tombol Bulat + Buat Invoice di Sebelah Kanan Tabel (Hanya muncul di Hari Ini & Semua) */}
      {activeDateFilter !== 'Riwayat' && (
        <div className="pb-1">
          <button 
            onClick={onAddNew}
            className="w-13 h-13 md:w-14 md:h-14 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-xl hover:scale-110 active:scale-95 transition-all shrink-0 cursor-pointer"
            title="Buat Invoice Baru"
          >
            <Plus size={28} />
          </button>
        </div>
      )}
    </div>
  </div>
  );
}
