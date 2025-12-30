
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  TrendingUp, Package, ShoppingBag, DollarSign, Loader2, Calendar,
  Download, ChevronDown, Award, Filter, BarChart3, PieChartIcon,
  Activity, ArrowUpRight, ArrowDownRight, TrendingDown
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { Sale, Product, TopProduct, SalesTrend, CategoryStats, TransactionMetrics, CashLog } from '../types';
import { salesAPI, productAPI, analyticsAPI, cashAPI } from '../db';

// Color palette for charts
const CHART_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

// Custom Y-Axis Tick Component with text wrapping
const CustomYAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const text = payload.value || '';
  const maxWidth = 110; // Max width before wrapping
  const fontSize = 9;
  const lineHeight = 12;

  // Simple word wrapping logic
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  words.forEach((word: string) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length * (fontSize * 0.6) > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  });
  if (currentLine) lines.push(currentLine);

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={-(lines.length - 1) * lineHeight / 2}
        textAnchor="end"
        fill={isDark ? '#9ca3af' : '#6b7280'}
        fontSize={fontSize}
        fontWeight="500"
      >
        {lines.map((line, index) => (
          <tspan key={index} x={-5} dy={index === 0 ? 0 : lineHeight}>
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
};

// Custom Pie Chart Label with wrapping
const renderCustomPieLabel = (props: any) => {
  const { cx, cy, midAngle, outerRadius, category, percentOfTotal, theme } = props;
  const isDark = theme === 'dark';
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 25;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const textAnchor = x > cx ? 'start' : 'end';

  const fontSize = percentOfTotal > 10 ? 11 : 10;
  const categoryText = category.length > 15 ? category.substring(0, 15) + '...' : category;

  return (
    <g>
      <text
        x={x}
        y={y - 6}
        fill={isDark ? '#e5e7eb' : '#374151'}
        textAnchor={textAnchor}
        fontSize={fontSize}
        fontWeight="600"
      >
        {categoryText}
      </text>
      <text
        x={x}
        y={y + 6}
        fill={isDark ? '#9ca3af' : '#6b7280'}
        textAnchor={textAnchor}
        fontSize={9}
        fontWeight="500"
      >
        {`(${percentOfTotal.toFixed(1)}%)`}
      </text>
    </g>
  );
};


const Dashboard: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cashLogs, setCashLogs] = useState<CashLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Chart theme colors
  const chartTheme = useMemo(() => ({
    grid: isDark ? '#374151' : '#f3f4f6',
    text: isDark ? '#9ca3af' : '#6b7280',
    tooltip: {
      bg: isDark ? '#1f2937' : '#ffffff',
      text: isDark ? '#f3f4f6' : '#111827',
      border: isDark ? '#374151' : 'none'
    }
  }), [isDark]);

  // Filter states
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [periodType, setPeriodType] = useState<'daily' | 'monthly' | 'yearly'>('daily');
  const [topLimit, setTopLimit] = useState<5 | 10 | 20>(10);
  const [activeSection, setActiveSection] = useState<string>('overview');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [salesData, productsData, cashData] = await Promise.all([
          salesAPI.getAll(),
          productAPI.getAll(),
          cashAPI.getHistory()
        ]);
        setSales(salesData);
        setProducts(productsData);
        setCashLogs(cashData);
      } catch (error) {
        console.error("Dashboard error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Quick date presets
  const setDatePreset = (preset: 'today' | 'week' | 'month' | 'year' | 'all') => {
    const today = new Date();
    let start = new Date();

    switch (preset) {
      case 'today':
        start = today;
        break;
      case 'week':
        start.setDate(today.getDate() - 7);
        break;
      case 'month':
        start.setMonth(today.getMonth() - 1);
        break;
      case 'year':
        start.setFullYear(today.getFullYear() - 1);
        break;
      case 'all':
        start = new Date('2020-01-01');
        break;
    }

    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(today.toISOString().split('T')[0]);
  };

  // Analytics data
  const topProducts: TopProduct[] = useMemo(() => {
    if (!sales.length || !products.length) return [];
    return analyticsAPI.getTopProducts(sales, products, topLimit, startDate, endDate);
  }, [sales, products, topLimit, startDate, endDate]);

  const salesTrends: SalesTrend[] = useMemo(() => {
    if (!sales.length || !products.length) return [];
    return analyticsAPI.getSalesTrends(sales, products, periodType, startDate, endDate);
  }, [sales, products, periodType, startDate, endDate]);

  const categoryStats: CategoryStats[] = useMemo(() => {
    if (!sales.length || !products.length) return [];
    return analyticsAPI.getCategoryStats(sales, products, startDate, endDate);
  }, [sales, products, startDate, endDate]);

  const transactionMetrics: TransactionMetrics = useMemo(() => {
    if (!sales.length || !products.length) return { totalTransactions: 0, avgOrderValue: 0, totalQuantitySold: 0, totalProfit: 0, periodTransactions: [] };
    return analyticsAPI.getTransactionMetrics(sales, products, periodType, startDate, endDate);
  }, [sales, products, periodType, startDate, endDate]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const filteredSales = sales.filter(s =>
      s.created_at >= startDate && s.created_at <= endDate + 'T23:59:59'
    );

    const totalRevenue = filteredSales.reduce((acc, s) => acc + Number(s.total_amount), 0);
    const totalOrders = filteredSales.length;
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Previous period for comparison
    const periodLength = new Date(endDate).getTime() - new Date(startDate).getTime();
    const prevStart = new Date(new Date(startDate).getTime() - periodLength).toISOString().split('T')[0];
    const prevEnd = new Date(new Date(startDate).getTime() - 1).toISOString().split('T')[0];

    const prevSales = sales.filter(s =>
      s.created_at >= prevStart && s.created_at <= prevEnd + 'T23:59:59'
    );
    const prevRevenue = prevSales.reduce((acc, s) => acc + Number(s.total_amount), 0);

    const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0;

    // Calculate total profit (TNL)
    let totalProfit = 0;
    filteredSales.forEach(sale => {
      sale.sale_items?.forEach((item: any) => {
        const product = products.find(p => p.id === item.product_id);
        const purchasePrice = item.purchase_price_at_sale || product?.purchase_price || 0;
        totalProfit += Number(item.line_total) - (purchasePrice * item.quantity);
      });
    });

    // Calculate cumulative variance (Over/Short)
    const totalVariance = cashLogs
      .filter(log => log.date >= startDate && log.date <= endDate)
      .reduce((acc, log) => acc + (Number(log.variance) || 0), 0);

    return {
      totalRevenue,
      totalOrders,
      avgOrderValue,
      revenueGrowth,
      totalProfit,
      totalVariance,
      activeProducts: products.filter(p => p.status === 'active').length,
      topProduct: topProducts[0]?.productName || 'N/A'
    };
  }, [sales, products, cashLogs, startDate, endDate, topProducts]);

  // CSV Export
  const exportToCSV = useCallback(() => {
    const headers = ['Product', 'Category', 'Units Sold', 'Revenue', 'Profit (TNL)', '% of Total'];
    const rows = topProducts.map(p => [
      p.productName,
      p.category,
      p.quantitySold,
      p.totalRevenue.toFixed(2),
      p.totalProfit.toFixed(2),
      p.percentOfTotal.toFixed(1) + '%'
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `insights_tnl_${startDate}_to_${endDate}.csv`;
    a.click();
  }, [topProducts, startDate, endDate]);

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white transition-colors">Business Insights</h1>
          <p className="text-gray-500 dark:text-gray-400">Comprehensive analytics and performance metrics</p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center space-x-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
        >
          <Download size={18} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Filter Controls */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center space-x-2">
            <Filter size={18} className="text-gray-400 dark:text-gray-500 shrink-0" />
            <span className="text-sm font-bold text-gray-500 dark:text-gray-400 whitespace-nowrap">Filters:</span>
          </div>

          {/* Date Range */}
          <div className="flex flex-wrap items-center gap-2">
            <Calendar size={16} className="text-gray-400 dark:text-gray-500 shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border-none rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 w-auto transition-colors"
            />
            <span className="text-gray-400 dark:text-gray-600 text-sm">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border-none rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 w-auto transition-colors"
            />
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1 sm:gap-2">
            {['today', 'week', 'month', 'year', 'all'].map(preset => (
              <button
                key={preset}
                onClick={() => setDatePreset(preset as any)}
                className="px-2 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-xl transition-all whitespace-nowrap"
              >
                {preset}
              </button>
            ))}
          </div>

          {/* Period Type */}
          <div className="relative w-full sm:w-auto sm:ml-auto">
            <select
              value={periodType}
              onChange={(e) => setPeriodType(e.target.value as any)}
              className="appearance-none w-full px-4 py-2 pr-10 bg-gray-50 dark:bg-gray-700 border-none rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500 cursor-pointer transition-colors"
            >
              <option value="daily">Daily View</option>
              <option value="monthly">Monthly View</option>
              <option value="yearly">Yearly View</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500 pointer-events-none" size={16} />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          label="Total Revenue"
          value={`₱${summaryStats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="bg-indigo-600"
          trend={summaryStats.revenueGrowth}
        />
        <StatCard
          label="Total Net Profit (TNL)"
          value={`₱${summaryStats.totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          icon={TrendingUp}
          color="bg-emerald-500"
        />
        <StatCard
          label="Profit Margin"
          value={`${summaryStats.totalRevenue > 0 ? ((summaryStats.totalProfit / summaryStats.totalRevenue) * 100).toFixed(1) : 0}%`}
          icon={Activity}
          color="bg-blue-500"
        />
        <StatCard
          label="Cash Variance (Net)"
          value={`${summaryStats.totalVariance >= 0 ? '+' : ''}₱${summaryStats.totalVariance.toLocaleString()}`}
          icon={summaryStats.totalVariance >= 0 ? TrendingUp : TrendingDown}
          color={summaryStats.totalVariance >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}
        />
        <StatCard
          label="Top Product"
          value={summaryStats.topProduct}
          icon={Award}
          color="bg-amber-500"
          isText={true}
        />
      </div>

      {/* Sales Trends Chart */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 sm:mb-8">
          <h3 className="text-base sm:text-lg font-bold flex items-center text-gray-900 dark:text-white">
            <Activity size={18} className="mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
            Performance Trends (TNL Analysis)
          </h3>
          <div className="flex flex-wrap gap-2 sm:gap-3 text-xs font-bold text-gray-400 dark:text-gray-500">
            <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-indigo-600 mr-2 shrink-0"></span>Revenue</span>
            <span className="flex items-center"><span className="w-3 h-3 rounded-full bg-emerald-500 mr-2 shrink-0"></span>Net Profit (TNL)</span>
          </div>
        </div>
        <div className="h-[250px] sm:h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={salesTrends}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
              <XAxis
                dataKey="period"
                stroke={chartTheme.text}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => periodType === 'daily' ? val.slice(5) : val}
              />
              <YAxis
                yAxisId="left"
                stroke={chartTheme.text}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `₱${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke={chartTheme.text}
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: '16px',
                  border: isDark ? '1px solid #374151' : 'none',
                  boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                  backgroundColor: chartTheme.tooltip.bg,
                  color: chartTheme.tooltip.text
                }}
                itemStyle={{ color: chartTheme.tooltip.text }}
                formatter={(value: any, name: string) => [
                  `₱${Number(value).toLocaleString()}`,
                  name === 'revenue' ? 'Revenue' : 'Net Profit (TNL)'
                ]}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                stroke="#4f46e5"
                strokeWidth={3}
                dot={{ fill: '#4f46e5', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="profit"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Top Products Chart */}
        <div className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 sm:mb-6">
            <h3 className="text-base sm:text-lg font-bold flex items-center text-gray-900 dark:text-white">
              <BarChart3 size={18} className="mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="truncate">Top Products by TNL (Profit)</span>
            </h3>
            <select
              value={topLimit}
              onChange={(e) => setTopLimit(Number(e.target.value) as 5 | 10 | 20)}
              className="appearance-none px-3 py-1.5 bg-gray-50 dark:bg-gray-700 border-none rounded-lg text-xs font-bold text-gray-600 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500 transition-colors"
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
            </select>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={chartTheme.grid} />
                <XAxis
                  type="number"
                  stroke={chartTheme.text}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₱${val >= 1000 ? (val / 1000).toFixed(0) + 'k' : val}`}
                />
                <YAxis
                  type="category"
                  dataKey="productName"
                  stroke={chartTheme.text}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  width={120}
                  tick={<CustomYAxisTick />}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: isDark ? '1px solid #374151' : 'none',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    backgroundColor: chartTheme.tooltip.bg,
                    color: chartTheme.tooltip.text
                  }}
                  itemStyle={{ color: chartTheme.tooltip.text }}
                  formatter={(value: any) => [`₱${Number(value).toLocaleString()}`, 'Net Profit']}
                />
                <Bar dataKey="totalProfit" radius={[0, 8, 8, 0]}>
                  {topProducts.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution Pie */}
        <div className="bg-white dark:bg-gray-800 p-4 sm:p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
          <h3 className="text-base sm:text-lg font-bold flex items-center mb-4 sm:mb-6 text-gray-900 dark:text-white">
            <PieChartIcon size={18} className="mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
            Revenue by Category
          </h3>
          <div className="h-[250px] sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryStats as any}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="profit"
                  nameKey="category"
                  label={(props) => renderCustomPieLabel({ ...props, theme })}
                  labelLine={{ stroke: isDark ? '#4b5563' : '#d1d5db', strokeWidth: 1 }}
                >
                  {categoryStats.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: isDark ? '1px solid #374151' : 'none',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    backgroundColor: chartTheme.tooltip.bg,
                    color: chartTheme.tooltip.text
                  }}
                  itemStyle={{ color: chartTheme.tooltip.text }}
                  formatter={(value: any) => [`₱${Number(value).toLocaleString()}`, 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Products Table */}
      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="p-4 sm:p-8 border-b border-gray-50 dark:border-gray-700">
          <h3 className="text-base sm:text-lg font-bold flex items-center text-gray-900 dark:text-white">
            <Award size={18} className="mr-2 text-indigo-600 dark:text-indigo-400 shrink-0" />
            Product Rankings
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead>
              <tr className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-widest border-b border-gray-50 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/20">
                <th className="px-3 sm:px-8 py-4 sm:py-5">Rank</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5">Product</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5">Category</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-right">Units Sold</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-right">Revenue</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-right">Net Profit (TNL)</th>
                <th className="px-3 sm:px-8 py-4 sm:py-5 text-right">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {topProducts.map((product, index) => (
                <tr key={product.productId} className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-all">
                  <td className="px-3 sm:px-8 py-4 sm:py-5">
                    <span className={`inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg font-black text-xs sm:text-sm ${index === 0 ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' :
                      index === 1 ? 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400' :
                        index === 2 ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400' :
                          'bg-gray-50 dark:bg-gray-900 text-gray-400 dark:text-gray-500'
                      }`}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 font-bold text-gray-900 dark:text-gray-100 text-xs sm:text-sm max-w-[150px] sm:max-w-none">
                    <div className="break-words" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                      {product.productName}
                    </div>
                  </td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5">
                    <span className="px-2 sm:px-3 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[10px] sm:text-xs font-bold rounded-lg inline-block max-w-[100px] sm:max-w-none truncate">
                      {product.category}
                    </span>
                  </td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-right font-bold text-gray-700 dark:text-gray-300 text-xs sm:text-sm whitespace-nowrap">{product.quantitySold.toLocaleString()}</td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-right font-medium text-gray-500 dark:text-gray-400 text-xs sm:text-sm whitespace-nowrap">₱{product.totalRevenue.toLocaleString()}</td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-right font-black text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm whitespace-nowrap">₱{product.totalProfit.toLocaleString()}</td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-right">
                    <span className="text-xs sm:text-sm font-bold text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {product.totalRevenue > 0 ? ((product.totalProfit / product.totalRevenue) * 100).toFixed(1) : 0}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Insights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 p-6 sm:p-8 rounded-3xl text-white overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp size={24} className="opacity-80 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70 text-right">Total Net Profit</span>
          </div>
          <p className="text-2xl sm:text-4xl font-black break-words">₱{transactionMetrics.totalProfit.toLocaleString()}</p>
          <p className="text-xs sm:text-sm opacity-70 mt-2">TNL Analysis</p>
        </div>
        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 p-6 sm:p-8 rounded-3xl text-white overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <DollarSign size={24} className="opacity-80 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70 text-right">Avg Profit / Order</span>
          </div>
          <p className="text-2xl sm:text-4xl font-black break-words">₱{transactionMetrics.totalTransactions > 0 ? (transactionMetrics.totalProfit / transactionMetrics.totalTransactions).toFixed(2) : '0.00'}</p>
          <p className="text-xs sm:text-sm opacity-70 mt-2">Efficiency metric</p>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-6 sm:p-8 rounded-3xl text-white overflow-hidden sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <Package size={24} className="opacity-80 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-70 text-right">Units Sold</span>
          </div>
          <p className="text-2xl sm:text-4xl font-black break-words">{transactionMetrics.totalQuantitySold.toLocaleString()}</p>
          <p className="text-xs sm:text-sm opacity-70 mt-2">Total quantity</p>
        </div>
      </div>

      {/* Transaction Volume Chart */}
      <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
        <h3 className="text-lg font-bold flex items-center mb-8 text-gray-900 dark:text-white">
          <BarChart3 size={18} className="mr-2 text-indigo-600 dark:text-indigo-400" />
          Transaction Volume Over Time
        </h3>
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={transactionMetrics.periodTransactions}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
              <XAxis
                dataKey="period"
                stroke={chartTheme.text}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => periodType === 'daily' ? val.slice(5) : val}
              />
              <YAxis stroke={chartTheme.text} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: '16px',
                  border: isDark ? '1px solid #374151' : 'none',
                  boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                  backgroundColor: chartTheme.tooltip.bg,
                  color: chartTheme.tooltip.text
                }}
                itemStyle={{ color: chartTheme.tooltip.text }}
                formatter={(value: any, name: string) => [
                  `₱${Number(value).toLocaleString()}`,
                  name === 'profit' ? 'Net Profit (TNL)' : 'Revenue'
                ]}
              />
              <Bar dataKey="profit" fill="#10b981" radius={[8, 8, 0, 0]} barSize={24} name="profit" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

// Enhanced Stat Card with trend indicator and responsive text handling
const StatCard = ({ label, value, icon: Icon, color, trend, isText }: any) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 group hover:border-indigo-200 dark:hover:border-indigo-500 transition-all overflow-hidden">
    <div className="flex items-center justify-between gap-3">
      <div className={`${color} p-3 rounded-2xl text-white shadow-lg shadow-gray-100 dark:shadow-none shrink-0`}>
        <Icon size={22} />
      </div>
      <div className="text-right flex-1 min-w-0">
        <p className="text-sm text-gray-400 dark:text-gray-500 font-bold uppercase tracking-tight truncate">{label}</p>
        <p
          className={`font-black text-gray-900 dark:text-white mt-1 break-words transition-colors ${isText
            ? 'text-sm sm:text-base lg:text-lg leading-tight'
            : 'text-xl sm:text-2xl'
            }`}
          style={{
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
            hyphens: 'auto'
          }}
        >
          {value}
        </p>
        {trend !== undefined && (
          <div className={`flex items-center justify-end mt-1 text-xs font-bold ${trend >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            <span>{Math.abs(trend).toFixed(1)}% vs prev</span>
          </div>
        )}
      </div>
    </div>
  </div>
);

export default Dashboard;
