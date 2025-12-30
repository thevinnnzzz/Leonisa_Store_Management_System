
import { supabase } from './supabase';
import { Product, Sale, SaleItem, CashLog } from './types';

// Products API
export const productAPI = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data as Product[];
  },

  getActive: async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'active')
      .order('name', { ascending: true });
    if (error) throw error;
    return data as Product[];
  },

  save: async (product: Partial<Product>) => {
    if (product.id) {
      const { error } = await supabase
        .from('products')
        .update({
          name: product.name,
          selling_price: product.selling_price,
          purchase_price: product.purchase_price,
          category: product.category,
          status: product.status,
          updated_at: new Date().toISOString()
        })
        .eq('id', product.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('products')
        .insert([{
          name: product.name,
          selling_price: product.selling_price,
          purchase_price: product.purchase_price,
          category: product.category,
          status: product.status || 'active'
        }]);
      if (error) throw error;
    }
  },

  delete: async (id: number) => {
    const { error } = await supabase
      .from('products')
      .update({ status: 'inactive' })
      .eq('id', id);
    if (error) throw error;
  },

  bulkUpdate: async (ids: number[], updates: Partial<Product>) => {
    const { error } = await supabase
      .from('products')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .in('id', ids);
    if (error) throw error;
  },

  bulkUpsert: async (products: Partial<Product>[]) => {
    const { data, error } = await supabase
      .from('products')
      .upsert(products.map(p => ({
        ...p,
        updated_at: new Date().toISOString()
      })), { onConflict: 'id' });

    if (error) throw error;
    return data;
  }
};

// Sales API
export const salesAPI = {
  getAll: async () => {
    const { data, error } = await supabase
      .from('sales')
      .select(`
        *,
        sale_items (
          *,
          products (name)
        )
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  create: async (items: { productId: number; quantity: number; sellingPrice: number; purchasePrice: number }[]) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("No authenticated user");

    const totalAmount = items.reduce((acc, item) => acc + (item.sellingPrice * item.quantity), 0);

    // 1. Create the Sale record
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert([{
        total_amount: totalAmount,
        created_by: user.id
      }])
      .select()
      .single();

    if (saleError) throw saleError;

    // 2. Create the Sale Items
    const saleItemsData = items.map(item => ({
      sale_id: sale.id,
      product_id: item.productId,
      quantity: item.quantity,
      price_at_sale: item.sellingPrice,
      purchase_price_at_sale: item.purchasePrice,
      line_total: item.sellingPrice * item.quantity
    }));

    const { error: itemsError } = await supabase
      .from('sale_items')
      .insert(saleItemsData);

    if (itemsError) throw itemsError;

    return sale;
  }
};

// Analytics API
export const analyticsAPI = {
  getTopProducts: (sales: any[], products: any[], limit: number = 10, startDate?: string, endDate?: string) => {
    // Filter sales by date range
    let filteredSales = sales;
    if (startDate) {
      filteredSales = filteredSales.filter(s => s.created_at >= startDate);
    }
    if (endDate) {
      filteredSales = filteredSales.filter(s => s.created_at <= endDate + 'T23:59:59');
    }

    // Aggregate by product
    const productMap = new Map<number, { quantity: number; revenue: number; profit: number }>();
    let totalRevenue = 0;

    filteredSales.forEach(sale => {
      sale.sale_items?.forEach((item: any) => {
        const existing = productMap.get(item.product_id) || { quantity: 0, revenue: 0, profit: 0 };
        existing.quantity += item.quantity;
        existing.revenue += Number(item.line_total);

        // Use purchase_price_at_sale if available, otherwise fallback to current product purchase price
        const product = products.find(p => p.id === item.product_id);
        const purchasePrice = item.purchase_price_at_sale || product?.purchase_price || 0;
        const profit = Number(item.line_total) - (purchasePrice * item.quantity);
        existing.profit += profit;

        productMap.set(item.product_id, existing);
        totalRevenue += Number(item.line_total);
      });
    });

    // Build result with product info
    const result = Array.from(productMap.entries()).map(([productId, data]) => {
      const product = products.find(p => p.id === productId);
      return {
        productId,
        productName: product?.name || 'Unknown',
        category: product?.category || 'Uncategorized',
        quantitySold: data.quantity,
        totalRevenue: data.revenue,
        totalProfit: data.profit,
        percentOfTotal: totalRevenue > 0 ? (data.revenue / totalRevenue) * 100 : 0
      };
    });

    // Sort by revenue and limit
    return result.sort((a, b) => b.totalRevenue - a.totalRevenue).slice(0, limit);
  },

  getSalesTrends: (sales: any[], products: any[], periodType: 'daily' | 'monthly' | 'yearly', startDate?: string, endDate?: string) => {
    let filteredSales = sales;
    if (startDate) {
      filteredSales = filteredSales.filter(s => s.created_at >= startDate);
    }
    if (endDate) {
      filteredSales = filteredSales.filter(s => s.created_at <= endDate + 'T23:59:59');
    }

    const periodMap = new Map<string, { revenue: number; profit: number; transactions: number }>();

    filteredSales.forEach(sale => {
      let period: string;
      const date = new Date(sale.created_at);

      if (periodType === 'daily') {
        period = sale.created_at.split('T')[0];
      } else if (periodType === 'monthly') {
        period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else {
        period = date.getFullYear().toString();
      }

      const existing = periodMap.get(period) || { revenue: 0, profit: 0, transactions: 0 };
      existing.revenue += Number(sale.total_amount);
      existing.transactions += 1;

      // Calculate profit for this sale
      let saleProfit = 0;
      sale.sale_items?.forEach((item: any) => {
        const product = products.find(p => p.id === item.product_id);
        const purchasePrice = item.purchase_price_at_sale || product?.purchase_price || 0;
        saleProfit += Number(item.line_total) - (purchasePrice * item.quantity);
      });
      existing.profit += saleProfit;

      periodMap.set(period, existing);
    });

    return Array.from(periodMap.entries())
      .map(([period, data]) => ({
        period,
        revenue: data.revenue,
        profit: data.profit,
        transactions: data.transactions,
        avgOrderValue: data.transactions > 0 ? data.revenue / data.transactions : 0
      }))
      .sort((a, b) => a.period.localeCompare(b.period));
  },

  getCategoryStats: (sales: any[], products: any[], startDate?: string, endDate?: string) => {
    let filteredSales = sales;
    if (startDate) {
      filteredSales = filteredSales.filter(s => s.created_at >= startDate);
    }
    if (endDate) {
      filteredSales = filteredSales.filter(s => s.created_at <= endDate + 'T23:59:59');
    }

    const categoryMap = new Map<string, { revenue: number; profit: number; quantity: number; products: Set<number> }>();
    let totalRevenue = 0;

    filteredSales.forEach(sale => {
      sale.sale_items?.forEach((item: any) => {
        const product = products.find(p => p.id === item.product_id);
        const category = product?.category || 'Uncategorized';
        const purchasePrice = item.purchase_price_at_sale || product?.purchase_price || 0;
        const profit = Number(item.line_total) - (purchasePrice * item.quantity);

        const existing = categoryMap.get(category) || { revenue: 0, profit: 0, quantity: 0, products: new Set() };
        existing.revenue += Number(item.line_total);
        existing.profit += profit;
        existing.quantity += item.quantity;
        existing.products.add(item.product_id);
        categoryMap.set(category, existing);
        totalRevenue += Number(item.line_total);
      });
    });

    return Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        revenue: data.revenue,
        profit: data.profit,
        quantity: data.quantity,
        percentOfTotal: totalRevenue > 0 ? (data.revenue / totalRevenue) * 100 : 0,
        productCount: data.products.size
      }))
      .sort((a, b) => b.revenue - a.revenue);
  },

  getTransactionMetrics: (sales: any[], products: any[], periodType: 'daily' | 'monthly' | 'yearly', startDate?: string, endDate?: string) => {
    let filteredSales = sales;
    if (startDate) {
      filteredSales = filteredSales.filter(s => s.created_at >= startDate);
    }
    if (endDate) {
      filteredSales = filteredSales.filter(s => s.created_at <= endDate + 'T23:59:59');
    }

    const totalRevenue = filteredSales.reduce((acc, s) => acc + Number(s.total_amount), 0);
    const totalQuantity = filteredSales.reduce((acc, sale) =>
      acc + (sale.sale_items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0), 0);

    let totalProfit = 0;
    const periodMap = new Map<string, { count: number; revenue: number; profit: number }>();

    filteredSales.forEach(sale => {
      let saleProfit = 0;
      sale.sale_items?.forEach((item: any) => {
        const product = products.find(p => p.id === item.product_id);
        const purchasePrice = item.purchase_price_at_sale || product?.purchase_price || 0;
        saleProfit += Number(item.line_total) - (purchasePrice * item.quantity);
      });
      totalProfit += saleProfit;

      let period: string;
      const date = new Date(sale.created_at);

      if (periodType === 'daily') {
        period = sale.created_at.split('T')[0];
      } else if (periodType === 'monthly') {
        period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else {
        period = date.getFullYear().toString();
      }

      const existing = periodMap.get(period) || { count: 0, revenue: 0, profit: 0 };
      existing.count += 1;
      existing.revenue += Number(sale.total_amount);
      existing.profit += saleProfit;
      periodMap.set(period, existing);
    });

    return {
      totalTransactions: filteredSales.length,
      avgOrderValue: filteredSales.length > 0 ? totalRevenue / filteredSales.length : 0,
      totalQuantitySold: totalQuantity,
      totalProfit: totalProfit,
      periodTransactions: Array.from(periodMap.entries())
        .map(([period, data]) => ({ period, ...data }))
        .sort((a, b) => a.period.localeCompare(b.period))
    };
  }
};

// Cash API
export const cashAPI = {
  getToday: async () => {
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('cash_logs')
      .select('*')
      .eq('date', today)
      .single();
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  save: async (log: Partial<CashLog>) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("No authenticated user");

    const { data, error } = await supabase
      .from('cash_logs')
      .upsert({
        ...log,
        created_by: user.id
      }, { onConflict: 'date' })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  getHistory: async () => {
    const { data, error } = await supabase
      .from('cash_logs')
      .select('*')
      .order('date', { ascending: false });
    if (error) throw error;
    return data;
  }
};
