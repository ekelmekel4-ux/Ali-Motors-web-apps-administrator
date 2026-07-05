/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type InvoiceStatus = 'Lunas' | 'Belum Bayar' | 'Terlambat';
export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS' | 'Kartu';

export interface InvoiceItem {
  id: string;
  type?: 'Jasa' | 'Spare Part';
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehiclePlate: string;
  vehicleModel: string;
  vehicleKM: number;
  date: string; // ISO String or Format e.g., "12 Okt 2023"
  status: InvoiceStatus;
  items: InvoiceItem[];
  notes: string;
  discount: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  vehicles: {
    plate: string;
    model: string;
  }[];
  totalInvoices: number;
  totalSpent: number;
}

export interface ServiceItem {
  id: string;
  name: string;
  price: number;
  category: 'Jasa' | 'Suku Cadang';
}
