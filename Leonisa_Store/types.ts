
export enum UserRole {
  ADMIN = 'ADMIN',
  CASHIER = 'CASHIER'
}

export interface User {
  id: string; // UUID from Auth
  username: string;
  role: UserRole;
  createdAt: string;
}

export interface Product {
  id: number;
  name: string;
  selling_price: number;
  purchase_price: number;
  category: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number;
  product_name?: string; // Helper for UI
  quantity: number;
  price_at_sale: number;
  purchase_price_at_sale: number;
  line_total: number;
  products?: Partial<Product>; // For joined queries
}

export interface Sale {
  id: number;
  total_amount: number;
  created_at: string;
  created_by: string;
  sale_items?: SaleItem[];
}

export interface DashboardStats {
  todaySales: number;
  monthSales: number;
  activeProducts: number;
  totalOrders: number;
}

// Analytics Types
export interface TopProduct {
  productId: number;
  productName: string;
  category: string;
  quantitySold: number;
  totalRevenue: number;
  totalProfit: number;
  percentOfTotal: number;
}

export interface SalesTrend {
  period: string; // date string for display
  revenue: number;
  profit: number;
  transactions: number;
  avgOrderValue: number;
}

export interface CategoryStats {
  category: string;
  revenue: number;
  profit: number;
  quantity: number;
  percentOfTotal: number;
  productCount: number;
}

export interface AnalyticsFilters {
  startDate: string;
  endDate: string;
  periodType: 'daily' | 'monthly' | 'yearly';
  topLimit: 5 | 10 | 20;
}

export interface TransactionMetrics {
  totalTransactions: number;
  avgOrderValue: number;
  totalQuantitySold: number;
  totalProfit: number;
  periodTransactions: { period: string; count: number; revenue: number; profit: number }[];
}

export interface Denominations {
  p1000: number;
  p500: number;
  p200: number;
  p100: number;
  p50: number;
  p20: number;
  p10: number;
  p5: number;
  p1: number;
  cents: number;
}

export interface CashLog {
  id?: number;
  date: string;
  funds_denominations: Denominations;
  funds_total: number;
  coh_denominations: Denominations;
  coh_total: number;
  net_coh: number;
  total_ros: number;
  variance: number;
  created_at?: string;
  created_by?: string;
}
