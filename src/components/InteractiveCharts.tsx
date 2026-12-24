/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { Download, BarChart3, TrendingUp, PieChart as PieChartIcon } from 'lucide-react';
import { Invoice } from '../types';
import { formatRupiah } from './Dashboard';

interface MonthlyDataItem {
  monthIndex: number;
  name: string;
  fullName: string;
  revenue: number;
  count: number;
}

interface InteractiveChartsProps {
  monthlyData: {
    months: MonthlyDataItem[];
    maxRevenue: number;
  };
  invoices: Invoice[];
  onExportMonthlyExcel: () => void;
  onExportYearlyExcel: () => void;
}

type ChartType = 'bar' | 'area' | 'pie';

// Custom Tooltip Component for Bar & Area Chart
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as MonthlyDataItem;
    return (
      <div className="bg-slate-900/95 text-white p-3.5 rounded-2xl shadow-xl border border-slate-700/60 backdrop-blur-md text-xs space-y-1.5 animate-fade-in z-50 min-w-[170px]">
        <p className="font-extrabold text-slate-300 text-[11px] uppercase tracking-wider border-b border-slate-800 pb-1">
          {data.fullName}
        </p>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-slate-400 font-medium">Total Pendapatan:</span>
          <span className="font-black text-red-400 text-sm">{formatRupiah(data.revenue)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-slate-400 font-medium">Transaksi Lunas:</span>
          <span className="font-bold text-slate-200 bg-slate-800 px-2 py-0.5 rounded-full text-[10px]">
            {data.count} Transaksi
          </span>
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Pie Chart
const CustomPieTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    return (
      <div className="bg-slate-900/95 text-white p-3 rounded-2xl shadow-xl border border-slate-700/60 backdrop-blur-md text-xs space-y-1 z-50">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: data.color }} />
          <span className="font-extrabold">{data.name}</span>
        </div>
        <p className="text-slate-300 font-semibold pl-4">
          {data.value} Invoice ({((data.value / data.total) * 100).toFixed(1)}%)
        </p>
      </div>
    );
  }
  return null;
};

export default function InteractiveCharts({
  monthlyData,
  invoices,
  onExportMonthlyExcel,
  onExportYearlyExcel
}: InteractiveChartsProps) {
  const [activeChart, setActiveChart] = useState<ChartType>('bar');
  const currentYear = new Date().getFullYear();

  // Status Distribution for Pie Chart
  const statusCounts = React.useMemo(() => {
    let lunas = 0;
    let belumBayar = 0;
    let terlambat = 0;

    invoices.forEach(inv => {
      if (inv.status === 'Lunas') lunas++;
      else if (inv.status === 'Belum Bayar') belumBayar++;
      else if (inv.status === 'Terlambat') terlambat++;
    });

    const total = invoices.length || 1;
    return [
      { name: 'Lunas', value: lunas, color: '#10b981', total },
      { name: 'Belum Bayar', value: belumBayar, color: '#f59e0b', total },
      { name: 'Terlambat', value: terlambat, color: '#ef4444', total },
    ].filter(item => item.value > 0);
  }, [invoices]);

  const totalRevenueAllMonths = React.useMemo(() => {
    return monthlyData.months.reduce((sum, m) => sum + m.revenue, 0);
  }, [monthlyData]);

  const totalTxAllMonths = React.useMemo(() => {
    return monthlyData.months.reduce((sum, m) => sum + m.count, 0);
  }, [monthlyData]);

  return (
    <div className="bg-white border border-slate-200/70 rounded-3xl p-5 md:p-6 mb-8 shadow-xs relative overflow-hidden group">
      {/* Background Ambient Light Glows */}
      <div className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-red-500/[0.025] blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-64 h-64 rounded-full bg-emerald-500/[0.025] blur-3xl pointer-events-none" />

      {/* Header Section with Navigation & Export Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200/60 relative z-10">
        <div>
          <div className="flex items-start gap-2.5">
            <div className="p-2 bg-red-50 text-red-650 rounded-xl shrink-0">
              <BarChart3 size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-800 tracking-tight flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Grafik & Analytics Keuangan</span>
                <span className="text-[10px] font-extrabold bg-red-50 text-red-600 border border-red-100 px-2 py-0.5 rounded-full">{currentYear}</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                Visualisasi interaktif performa pendapatan dan riwayat invoice servis
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
          {/* Chart Type Selector Tabs */}
          <div className="flex items-center w-full sm:w-auto bg-slate-100/80 p-1 rounded-2xl border border-slate-200/60 shadow-inner">
            <button
              onClick={() => setActiveChart('bar')}
              className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                activeChart === 'bar'
                  ? 'bg-white text-red-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 size={14} />
              <span className="sm:hidden">Batang</span><span className="hidden sm:inline">Diagram Batang</span>
            </button>

            <button
              onClick={() => setActiveChart('area')}
              className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                activeChart === 'area'
                  ? 'bg-white text-red-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <TrendingUp size={14} />
              <span className="sm:hidden">Tren</span><span className="hidden sm:inline">Tren Pertumbuhan</span>
            </button>

            <button
              onClick={() => setActiveChart('pie')}
              className={`flex-1 sm:flex-none justify-center px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                activeChart === 'pie'
                  ? 'bg-white text-red-600 shadow-xs border border-slate-200/80'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <PieChartIcon size={14} />
              <span className="sm:hidden">Status</span><span className="hidden sm:inline">Status Invoice</span>
            </button>
          </div>

          {/* Export Action Buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onExportMonthlyExcel}
              className="flex-1 sm:flex-none justify-center px-3 sm:px-3.5 py-1.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              title="Download Laporan Rekap Bulanan (.xls)"
            >
              <Download size={13} className="text-slate-500" />
              <span>Export Bulanan</span>
            </button>

            <button
              onClick={onExportYearlyExcel}
              className="flex-1 sm:flex-none justify-center px-3 sm:px-3.5 py-1.5 bg-red-50 border border-red-150 hover:bg-red-100/70 text-red-700 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              title="Download Laporan Rekap Tahunan (.xls)"
            >
              <Download size={13} className="text-red-600" />
              <span>Export Tahunan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Visualization Box */}
      <div className="w-full h-72 md:h-80 relative z-10 pt-2 pb-2">
        {activeChart === 'bar' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData.months}
              margin={{ top: 20, right: 10, left: -15, bottom: 5 }}
            >
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#dc2626" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity={0.65} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={{ stroke: '#e2e8f0' }} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(val) => val >= 1_000_000 ? `${(val/1_000_000).toFixed(1)}M` : val > 0 ? `${val/1000}k` : '0'}
                tick={{ fill: '#94a3b8', fontSize: 10 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="revenue" 
                fill="url(#barGradient)" 
                radius={[6, 6, 0, 0]} 
                maxBarSize={38}
                animationDuration={800}
              />
            </BarChart>
          </ResponsiveContainer>
        )}

        {activeChart === 'area' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={monthlyData.months}
              margin={{ top: 20, right: 10, left: -15, bottom: 5 }}
            >
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                tickLine={false} 
                axisLine={{ stroke: '#e2e8f0' }} 
                tick={{ fill: '#64748b', fontSize: 11, fontWeight: 600 }}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tickFormatter={(val) => val >= 1_000_000 ? `${(val/1_000_000).toFixed(1)}M` : val > 0 ? `${val/1000}k` : '0'}
                tick={{ fill: '#94a3b8', fontSize: 10 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#dc2626" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#areaGradient)" 
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {activeChart === 'pie' && (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusCounts}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={95}
                paddingAngle={4}
                dataKey="value"
                animationDuration={800}
              >
                {statusCounts.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                ))}
              </Pie>
              <Tooltip content={<CustomPieTooltip />} />
              <Legend 
                verticalAlign="bottom" 
                height={36} 
                formatter={(value) => <span className="text-xs font-bold text-slate-700">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Summary Footer */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500 font-semibold pt-3 border-t border-slate-100 relative z-10">
        <div>
          Total Transaksi Lunas Tahun Ini: <span className="font-extrabold text-slate-800">{totalTxAllMonths} Servis</span>
        </div>
        <div>
          Total Akumulasi Pendapatan: <span className="font-black text-red-600 text-sm">{formatRupiah(totalRevenueAllMonths)}</span>
        </div>
      </div>
    </div>
  );
}
