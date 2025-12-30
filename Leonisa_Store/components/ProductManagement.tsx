
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Search, Edit2, Trash2, Filter, Loader2, RefreshCw, CheckSquare, Square, X, ChevronDown, Save, Archive, Upload, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { productAPI } from '../db';
import { Product } from '../types';

const ProductManagement: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Advanced Filters
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterPrice, setFilterPrice] = useState<string>('all');
  const [filterCost, setFilterCost] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkEditModalOpen, setIsBulkEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);

  // Import State
  const [importData, setImportData] = useState<Partial<Product>[]>([]);
  const [importErrors, setImportErrors] = useState<{ row: number; msg: string }[]>([]);
  const [importing, setImporting] = useState(false);
  const [bulkEditData, setBulkEditData] = useState<{
    category?: string;
    selling_price?: number;
    purchase_price?: number;
    status?: 'active' | 'inactive';
  }>({});
  const [enabledBulkFields, setEnabledBulkFields] = useState<Set<string>>(new Set());

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await productAPI.getAll();
      setProducts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // Get unique values for dropdowns
  const categories = useMemo(() => Array.from(new Set(products.map(p => p.category))).sort(), [products]);
  const sellingPrices = useMemo(() => Array.from(new Set(products.map(p => Number(p.selling_price)))).sort((a, b) => (a as number) - (b as number)), [products]);
  const purchaseCosts = useMemo(() => Array.from(new Set(products.map(p => Number(p.purchase_price)))).sort((a, b) => (a as number) - (b as number)), [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCategory = filterCategory === 'all' || p.category === filterCategory;
      const matchPrice = filterPrice === 'all' || Number(p.selling_price) === Number(filterPrice);
      const matchCost = filterCost === 'all' || Number(p.purchase_price) === Number(filterCost);

      return matchSearch && matchCategory && matchPrice && matchCost;
    });
  }, [products, searchTerm, filterCategory, filterPrice, filterCost]);

  // Bulk Selection Handlers
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProducts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProducts.map(p => p.id)));
    }
  };

  const toggleSelect = (id: number) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedIds(newSelected);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const productData = {
      ...editingProduct,
      name: formData.get('name') as string,
      selling_price: parseFloat(formData.get('selling_price') as string),
      purchase_price: parseFloat(formData.get('purchase_price') as string),
      category: formData.get('category') as string,
      status: formData.get('status') as 'active' | 'inactive'
    };

    await productAPI.save(productData);
    await loadProducts();
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleBulkUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.size === 0) return;

    const updates: Partial<Product> = {};
    if (enabledBulkFields.has('category')) updates.category = bulkEditData.category;
    if (enabledBulkFields.has('selling_price')) updates.selling_price = bulkEditData.selling_price;
    if (enabledBulkFields.has('purchase_price')) updates.purchase_price = bulkEditData.purchase_price;
    if (enabledBulkFields.has('status')) updates.status = bulkEditData.status;

    if (Object.keys(updates).length === 0) {
      alert("Please enable and fill at least one field to update.");
      return;
    }

    if (confirm(`Apply updates to ${selectedIds.size} selected items?`)) {
      setLoading(true);
      try {
        await productAPI.bulkUpdate(Array.from(selectedIds), updates);
        await loadProducts();
        setSelectedIds(new Set());
        setIsBulkEditModalOpen(false);
        setEnabledBulkFields(new Set());
        setBulkEditData({});
      } catch (e) {
        console.error(e);
        alert("Bulk update failed.");
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Deactivate ${selectedIds.size} selected items?`)) {
      setLoading(true);
      try {
        await productAPI.bulkUpdate(Array.from(selectedIds), { status: 'inactive' });
        await loadProducts();
        setSelectedIds(new Set());
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Set this product to inactive?')) {
      await productAPI.delete(id);
      await loadProducts();
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setFilterCategory('all');
    setFilterPrice('all');
    setFilterCost('all');
  };

  // Import Logic
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws);

      const normalizedData: Partial<Product>[] = [];
      const errors: { row: number; msg: string }[] = [];

      data.forEach((row: any, index) => {
        const rowNum = index + 2; // Assuming header is row 1
        const item: Partial<Product> = {
          id: row.id ? parseInt(row.id) : undefined,
          name: row.name?.toString() || row.Product?.toString() || row['Product Name']?.toString(),
          selling_price: parseFloat(row.selling_price || row.Price || row['Selling Price']),
          purchase_price: parseFloat(row.purchase_price || row.Cost || row['Purchase Price']),
          category: row.category?.toString() || row.Collection?.toString() || row.Category?.toString() || 'General',
          status: (row.status?.toLowerCase() === 'inactive' || row.Status?.toLowerCase() === 'inactive') ? 'inactive' : 'active'
        };

        if (!item.name) errors.push({ row: rowNum, msg: 'Missing product name' });
        if (isNaN(item.selling_price!)) errors.push({ row: rowNum, msg: 'Invalid or missing selling price' });
        if (isNaN(item.purchase_price!)) errors.push({ row: rowNum, msg: 'Invalid or missing purchase price' });

        if (item.name && !isNaN(item.selling_price!) && !isNaN(item.purchase_price!)) {
          normalizedData.push(item);
        }
      });

      setImportData(normalizedData);
      setImportErrors(errors);
      setIsImportModalOpen(true);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const executeImport = async () => {
    if (importData.length === 0) return;
    setImporting(true);
    try {
      await productAPI.bulkUpsert(importData);
      await loadProducts();
      setIsImportModalOpen(false);
      setImportData([]);
      setImportErrors([]);
    } catch (e) {
      console.error(e);
      alert("Failed to import data. Please check connection.");
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const templateData = [
      {
        id: "",
        name: "Admin Premium Item (Example)",
        selling_price: 1500.00,
        purchase_price: 800.00,
        category: "High Tier",
        status: "active"
      },
      {
        id: "",
        name: "Cashier Fast Moving Item (Example)",
        selling_price: 450.00,
        purchase_price: 200.00,
        category: "General",
        status: "active"
      }
    ];

    const ws = XLSX.utils.json_to_sheet(templateData);

    // Set column widths for better readability
    ws['!cols'] = [
      { wch: 10 }, // id
      { wch: 40 }, // name
      { wch: 15 }, // selling_price
      { wch: 15 }, // purchase_price
      { wch: 20 }, // category
      { wch: 10 }  // status
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory Template");
    XLSX.writeFile(wb, "Inventory_Import_Template.xlsx");
  };

  return (
    <div className="space-y-8 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white transition-colors">Inventory</h1>
          <p className="text-gray-500 dark:text-gray-400">Advanced stock management for Leonisa's Store.</p>
        </div>
        <div className="flex space-x-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".xlsx, .xls, .csv"
            className="hidden"
          />
          <button
            onClick={downloadTemplate}
            className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all shadow-sm flex items-center space-x-2 grayscale hover:grayscale-0"
            title="Download Excel Template"
          >
            <FileText size={20} className="text-emerald-500" />
            <span className="font-bold text-sm hidden lg:inline">Template</span>
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all shadow-sm flex items-center space-x-2"
          >
            <Upload size={20} />
            <span className="font-bold text-sm hidden sm:inline">Import</span>
          </button>
          <button
            onClick={loadProducts}
            className="p-4 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all shadow-sm flex items-center justify-center"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => { setEditingProduct({}); setIsModalOpen(true); }}
            className="bg-indigo-600 dark:bg-indigo-500 text-white px-6 py-3 rounded-2xl flex items-center space-x-2 hover:bg-indigo-700 dark:hover:bg-indigo-600 shadow-lg shadow-indigo-100 dark:shadow-none transition-all font-bold"
          >
            <Plus size={20} />
            <span>New Item</span>
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-sm border border-gray-50 dark:border-gray-700 overflow-hidden transition-colors">
        {/* Search and Toggle Filter */}
        <div className="p-6 border-b border-gray-50 dark:border-gray-700 flex flex-col md:flex-row gap-4 bg-gray-50/30 dark:bg-gray-900/10">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
            <input
              type="text"
              placeholder="Search by name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-[1.25rem] focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white shadow-sm transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center space-x-2 px-6 py-4 rounded-[1.25rem] font-bold transition-all ${showFilters
              ? 'bg-indigo-600 text-white shadow-lg'
              : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border dark:border-gray-700 hover:bg-gray-50'
              }`}
          >
            <Filter size={18} />
            <span>Advanced Filters</span>
          </button>
        </div>

        {/* Advanced Filter Bar */}
        {showFilters && (
          <div className="p-6 bg-gray-50/50 dark:bg-gray-900/20 border-b border-gray-50 dark:border-gray-700 grid grid-cols-1 md:grid-cols-4 gap-4 animate-in slide-in-from-top-2 duration-200">
            <div>
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-2">Category</label>
              <div className="relative">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl appearance-none font-bold text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-2">Selling Price</label>
              <div className="relative">
                <select
                  value={filterPrice}
                  onChange={(e) => setFilterPrice(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl appearance-none font-bold text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">All Prices</option>
                  {sellingPrices.map(p => <option key={p} value={p}>₱{p.toFixed(2)}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-2">Purchase Cost</label>
              <div className="relative">
                <select
                  value={filterCost}
                  onChange={(e) => setFilterCost(e.target.value)}
                  className="w-full pl-4 pr-10 py-3 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl appearance-none font-bold text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">All Costs</option>
                  {purchaseCosts.map(p => <option key={p} value={p}>₱{p.toFixed(2)}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={16} />
              </div>
            </div>
            <div className="flex items-end">
              <button
                onClick={resetFilters}
                className="w-full py-3 bg-white dark:bg-gray-800 border dark:border-gray-700 text-gray-500 dark:text-gray-400 font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all text-sm flex items-center justify-center space-x-2"
              >
                <RefreshCw size={14} />
                <span>Reset All</span>
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-widest border-b border-gray-50 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/20">
                <th className="px-6 py-5 w-12 text-center">
                  <button onClick={toggleSelectAll} className="text-indigo-600 dark:text-indigo-400 hover:scale-110 transition-transform">
                    {selectedIds.size === filteredProducts.length && filteredProducts.length > 0 ? <CheckSquare size={20} /> : <Square size={20} />}
                  </button>
                </th>
                <th className="px-6 py-5">Product Details</th>
                <th className="px-6 py-5">Collection</th>
                <th className="px-6 py-5 text-right">Purchase (Cost)</th>
                <th className="px-6 py-5 text-right">Selling (Retail)</th>
                <th className="px-6 py-5">Status</th>
                <th className="px-6 py-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center">
                    <Loader2 className="animate-spin inline-block text-indigo-600" size={32} />
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-20 text-center text-gray-400 font-medium">No results found matching your filters.</td>
                </tr>
              ) : filteredProducts.map(product => (
                <tr
                  key={product.id}
                  className={`hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors group ${selectedIds.has(product.id) ? 'bg-indigo-50/50 dark:bg-indigo-900/20' : ''}`}
                >
                  <td className="px-6 py-5 text-center">
                    <button
                      onClick={() => toggleSelect(product.id)}
                      className={`${selectedIds.has(product.id) ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-300 dark:text-gray-600 hover:text-indigo-400'} transition-all`}
                    >
                      {selectedIds.has(product.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                    </button>
                  </td>
                  <td className="px-6 py-5">
                    <div className="font-bold text-gray-900 dark:text-white text-sm">{product.name}</div>
                    <div className="text-[9px] font-black text-gray-300 dark:text-gray-500 uppercase mt-0.5 tracking-tighter">REF: {product.id}</div>
                  </td>
                  <td className="px-6 py-5">
                    <span className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 px-3 py-1 rounded-lg text-xs font-bold uppercase">
                      {product.category}
                    </span>
                  </td>
                  <td className="px-6 py-5 font-black text-gray-500 dark:text-gray-400 text-right text-xs">
                    ₱{Number(product.purchase_price).toFixed(2)}
                  </td>
                  <td className="px-6 py-5 font-black text-indigo-600 dark:text-indigo-400 text-right">
                    ₱{Number(product.selling_price).toFixed(2)}
                  </td>
                  <td className="px-6 py-5">
                    <span className={`px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase transition-colors inline-block ${product.status === 'active'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400'
                      }`}>
                      {product.status}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => { setEditingProduct(product); setIsModalOpen(true); }}
                        className="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 bg-white dark:bg-gray-800 shadow-sm border dark:border-gray-700 rounded-xl transition-all"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(product.id)}
                        className="p-2 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 bg-white dark:bg-gray-800 shadow-sm border dark:border-gray-700 rounded-xl transition-all"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 bg-gray-900 dark:bg-indigo-950 text-white px-8 py-4 rounded-[2rem] shadow-2xl flex items-center space-x-8 animate-in slide-in-from-bottom-8 duration-300 border border-indigo-400/20">
          <div className="flex items-center space-x-4 border-r border-white/10 pr-8">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center font-black">
              {selectedIds.size}
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-widest">Items Selected</p>
              <button
                onClick={() => setSelectedIds(new Set())}
                className="text-[10px] font-bold text-indigo-300 hover:text-white transition-colors uppercase tracking-tight"
              >
                Cancel Selection
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => setIsBulkEditModalOpen(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-white text-gray-900 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95"
            >
              <Edit2 size={14} />
              <span>Bulk Edit</span>
            </button>
            <button
              onClick={handleBulkDelete}
              className="flex items-center space-x-2 px-6 py-3 bg-rose-500/20 text-rose-300 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-rose-500 hover:text-white transition-all active:scale-95 border border-rose-500/30"
            >
              <Archive size={14} />
              <span>Archive Selected</span>
            </button>
          </div>
        </div>
      )}

      {/* Standard Edit/New Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 dark:bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200 border border-gray-100 dark:border-gray-700">
            <div className="p-8 border-b border-gray-50 dark:border-gray-700 flex justify-between items-center bg-gray-50/30 dark:bg-gray-900/30">
              <h3 className="text-2xl font-black text-gray-900 dark:text-white">
                {editingProduct?.id ? 'Item Information' : 'New Product'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Display Name</label>
                <input
                  name="name"
                  required
                  defaultValue={editingProduct?.name}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-gray-900 dark:text-white shadow-inner"
                />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Purchase Price (₱)</label>
                  <input
                    name="purchase_price"
                    type="number"
                    step="0.01"
                    required
                    defaultValue={editingProduct?.purchase_price}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-gray-900 dark:text-white shadow-inner"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Selling Price (₱)</label>
                  <input
                    name="selling_price"
                    type="number"
                    step="0.01"
                    required
                    defaultValue={editingProduct?.selling_price}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-gray-900 dark:text-white shadow-inner"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Collection / Category</label>
                <input
                  name="category"
                  required
                  defaultValue={editingProduct?.category}
                  className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-gray-900 dark:text-white shadow-inner"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Status</label>
                <div className="relative">
                  <select
                    name="status"
                    defaultValue={editingProduct?.status || 'active'}
                    className="w-full p-4 bg-gray-50 dark:bg-gray-900 border border-transparent dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-indigo-500 font-black appearance-none text-gray-900 dark:text-white shadow-inner"
                  >
                    <option value="active">Active Listing</option>
                    <option value="inactive">Archived Item</option>
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-5 bg-indigo-600 text-white rounded-[1.5rem] hover:bg-indigo-700 font-black shadow-xl shadow-indigo-100 dark:shadow-none transition-all"
              >
                {editingProduct?.id ? 'Update Item' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Edit Modal */}
      {isBulkEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 dark:bg-black/90 backdrop-blur-md p-4">
          <div className="bg-white dark:bg-gray-800 rounded-[3rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/5">
            <div className="p-10 border-b border-gray-50 dark:border-gray-700 flex justify-between items-center bg-indigo-600 text-white">
              <div>
                <h3 className="text-2xl font-black">Bulk Management</h3>
                <p className="text-white/70 font-bold text-xs uppercase tracking-widest mt-1">Editing {selectedIds.size} Selected Items</p>
              </div>
              <button onClick={() => setIsBulkEditModalOpen(false)} className="bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleBulkUpdate} className="p-10 space-y-8">
              <p className="text-sm text-gray-400 font-medium">Toggle the switch next to each field to include it in the bulk update.</p>

              <div className="space-y-6">
                {/* Bulk Category */}
                <div className="flex items-end space-x-6 bg-gray-50 dark:bg-gray-900/50 p-6 rounded-3xl border border-transparent group hover:border-indigo-100 transition-all">
                  <div className="flex-1">
                    <label className="flex items-center space-x-2 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-3">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          const newEnabled = new Set(enabledBulkFields);
                          if (e.target.checked) newEnabled.add('category');
                          else newEnabled.delete('category');
                          setEnabledBulkFields(newEnabled);
                        }}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Collection / Category</span>
                    </label>
                    <input
                      disabled={!enabledBulkFields.has('category')}
                      placeholder="e.g. Summer Collection"
                      onChange={(e) => setBulkEditData({ ...bulkEditData, category: e.target.value })}
                      className="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold text-gray-900 dark:text-white shadow-sm disabled:opacity-30 disabled:grayscale transition-all"
                    />
                  </div>
                </div>

                {/* Bulk Prices */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-gray-50 dark:bg-gray-900/50 p-6 rounded-3xl border border-transparent group hover:border-indigo-100 transition-all">
                    <label className="flex items-center space-x-2 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-3">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          const newEnabled = new Set(enabledBulkFields);
                          if (e.target.checked) newEnabled.add('purchase_price');
                          else newEnabled.delete('purchase_price');
                          setEnabledBulkFields(newEnabled);
                        }}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Purchase Cost (₱)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!enabledBulkFields.has('purchase_price')}
                      placeholder="0.00"
                      onChange={(e) => setBulkEditData({ ...bulkEditData, purchase_price: parseFloat(e.target.value) })}
                      className="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold text-gray-900 dark:text-white shadow-sm disabled:opacity-30 disabled:grayscale transition-all"
                    />
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-900/50 p-6 rounded-3xl border border-transparent group hover:border-indigo-100 transition-all">
                    <label className="flex items-center space-x-2 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-3">
                      <input
                        type="checkbox"
                        onChange={(e) => {
                          const newEnabled = new Set(enabledBulkFields);
                          if (e.target.checked) newEnabled.add('selling_price');
                          else newEnabled.delete('selling_price');
                          setEnabledBulkFields(newEnabled);
                        }}
                        className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Selling Price (₱)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={!enabledBulkFields.has('selling_price')}
                      placeholder="0.00"
                      onChange={(e) => setBulkEditData({ ...bulkEditData, selling_price: parseFloat(e.target.value) })}
                      className="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold text-gray-900 dark:text-white shadow-sm disabled:opacity-30 disabled:grayscale transition-all"
                    />
                  </div>
                </div>

                {/* Bulk Status */}
                <div className="bg-gray-50 dark:bg-gray-900/50 p-6 rounded-3xl border border-transparent group hover:border-indigo-100 transition-all">
                  <label className="flex items-center space-x-2 text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-3">
                    <input
                      type="checkbox"
                      onChange={(e) => {
                        const newEnabled = new Set(enabledBulkFields);
                        if (e.target.checked) newEnabled.add('status');
                        else newEnabled.delete('status');
                        setEnabledBulkFields(newEnabled);
                      }}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Visibility Status</span>
                  </label>
                  <div className="relative">
                    <select
                      disabled={!enabledBulkFields.has('status')}
                      onChange={(e) => setBulkEditData({ ...bulkEditData, status: e.target.value as 'active' | 'inactive' })}
                      className="w-full p-4 bg-white dark:bg-gray-800 border-none rounded-2xl font-black appearance-none text-gray-900 dark:text-white shadow-sm disabled:opacity-30 disabled:grayscale transition-all"
                    >
                      <option value="active">Set to Active Listing</option>
                      <option value="inactive">Set to Archived Item</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  </div>
                </div>
              </div>

              <div className="flex space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => setIsBulkEditModalOpen(false)}
                  className="flex-1 py-5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-[1.5rem] font-bold hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-5 bg-indigo-600 text-white rounded-[1.5rem] hover:bg-indigo-700 font-black shadow-2xl shadow-indigo-100 dark:shadow-none transition-all flex items-center justify-center space-x-3"
                >
                  <Save size={20} />
                  <span>Apply Bulk Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 dark:bg-black/90 backdrop-blur-md p-4">
          <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/5">
            <div className="p-8 border-b border-gray-50 dark:border-gray-700 flex justify-between items-center bg-indigo-600 text-white">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-white/20 rounded-2xl">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black">Data Import Preview</h3>
                  <p className="text-white/70 text-xs font-bold uppercase tracking-widest">{importData.length} valid items found</p>
                </div>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-all"
                disabled={importing}
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 max-h-[60vh] overflow-y-auto scrollbar-hide">
              {/* Step Directions */}
              <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-4 bg-indigo-50 dark:bg-indigo-900/30 rounded-2xl border border-indigo-100 dark:border-indigo-800/50">
                  <div className="flex items-center space-x-2 text-indigo-600 dark:text-indigo-400 mb-2 font-black text-[10px] uppercase tracking-widest">
                    <CheckSquare size={14} />
                    <span>Step 1</span>
                  </div>
                  <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300">Download the Excel template from the header.</p>
                </div>
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-2xl border border-emerald-100 dark:border-emerald-800/50">
                  <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400 mb-2 font-black text-[10px] uppercase tracking-widest">
                    <Edit2 size={14} />
                    <span>Step 2</span>
                  </div>
                  <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300">Fill your data. Leave ID blank for new items.</p>
                </div>
                <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-2xl border border-amber-100 dark:border-amber-800/50">
                  <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400 mb-2 font-black text-[10px] uppercase tracking-widest">
                    <Upload size={14} />
                    <span>Step 3</span>
                  </div>
                  <p className="text-[11px] font-bold text-gray-600 dark:text-gray-300">Upload and preview here before finalizing.</p>
                </div>
              </div>

              {importErrors.length > 0 && (
                <div className="bg-rose-50 dark:bg-rose-900/20 rounded-2xl p-6 mb-8 border border-rose-100 dark:border-rose-800">
                  <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400 mb-4 font-black text-xs uppercase tracking-widest">
                    <AlertTriangle size={16} />
                    <span>Incomplete Data Detected ({importErrors.length} issues)</span>
                  </div>
                  <div className="space-y-2">
                    {importErrors.slice(0, 5).map((err, i) => (
                      <p key={i} className="text-xs text-rose-500/80 font-bold">
                        Line {err.row}: <span className="text-rose-600 dark:text-rose-300">{err.msg}</span>
                      </p>
                    ))}
                    {importErrors.length > 5 && (
                      <p className="text-xs text-rose-400 italic">...and {importErrors.length - 5} more issues.</p>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Valid Entries To Import</p>
                <div className="grid grid-cols-1 gap-3">
                  {importData.slice(0, 10).map((item, i) => (
                    <div key={i} className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-gray-900 dark:text-white">{item.name}</span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase">{item.category}</span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <span className="block text-[8px] font-black text-gray-400 uppercase">Retail</span>
                          <span className="text-xs font-black text-indigo-600 dark:text-indigo-400">₱{item.selling_price?.toFixed(2)}</span>
                        </div>
                        <CheckCircle2 className="text-emerald-500" size={16} />
                      </div>
                    </div>
                  ))}
                  {importData.length > 10 && (
                    <p className="text-center py-4 text-xs font-bold text-gray-400 animate-pulse uppercase tracking-[0.2em]">+ {importData.length - 10} more items</p>
                  )}
                </div>
              </div>
            </div>

            <div className="p-8 border-t border-gray-50 dark:border-gray-700 bg-gray-50/30 dark:bg-gray-900/30 flex space-x-4 text-center">
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="flex-1 py-4 bg-white dark:bg-gray-800 border dark:border-gray-700 text-gray-500 rounded-2xl font-bold hover:bg-gray-50 transition-all"
                disabled={importing}
              >
                Cancel
              </button>
              <button
                onClick={executeImport}
                disabled={importData.length === 0 || importing}
                className="flex-[2] py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2"
              >
                {importing ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                <span>{importing ? 'Processing Database...' : 'Finalize Import'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductManagement;
