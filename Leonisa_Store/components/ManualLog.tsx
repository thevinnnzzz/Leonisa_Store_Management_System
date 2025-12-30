
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Trash2, Save, Loader2, CheckCircle2, AlertCircle, RefreshCw, Search, X, Printer } from 'lucide-react';
import { productAPI, salesAPI } from '../db';
import { Product } from '../types';

interface LogRow {
  id: string;
  productId: number | '';
  searchQuery: string;
  quantity: number;
  sellingPrice: number;
  purchasePrice: number;
}

const ManualLog: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<LogRow[]>([
    { id: crypto.randomUUID(), productId: '', searchQuery: '', quantity: 1, sellingPrice: 0, purchasePrice: 0 }
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);
  const [lastSavedReceipt, setLastSavedReceipt] = useState<{ items: any[], total: number, timestamp: string } | null>(null);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await productAPI.getActive();
      setProducts(data);
    } catch (e) {
      setError("Failed to load products. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const addRow = () => {
    setRows([...rows, { id: crypto.randomUUID(), productId: '', searchQuery: '', quantity: 1, sellingPrice: 0, purchasePrice: 0 }]);
  };

  const removeRow = (id: string) => {
    if (rows.length > 1) {
      setRows(rows.filter(r => r.id !== id));
    }
  };

  const selectProduct = (rowId: string, product: Product) => {
    setRows(prev => prev.map(row => {
      if (row.id === rowId) {
        return {
          ...row,
          productId: product.id,
          searchQuery: product.name,
          sellingPrice: Number(product.selling_price),
          purchasePrice: Number(product.purchase_price)
        };
      }
      return row;
    }));
    setActiveDropdownId(null);
  };

  const updateQuantity = (rowId: string, qty: number) => {
    setRows(prev => prev.map(row =>
      row.id === rowId ? { ...row, quantity: Math.max(0, qty) } : row
    ));
  };

  const updateSearchQuery = (rowId: string, query: string) => {
    setRows(prev => prev.map(row =>
      row.id === rowId ? { ...row, searchQuery: query, productId: row.searchQuery === query ? row.productId : '' } : row
    ));
    setActiveDropdownId(rowId);
  };

  const grandTotal = useMemo(() => {
    return rows.reduce((acc, row) => acc + (row.sellingPrice * row.quantity), 0);
  }, [rows]);

  const handleSave = async () => {
    const validRows = rows.filter(r => r.productId !== '' && r.quantity > 0);
    if (validRows.length === 0) {
      setError("Please select valid products and quantities before saving.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const items = validRows.map(row => ({
        productId: Number(row.productId),
        quantity: row.quantity,
        sellingPrice: row.sellingPrice,
        purchasePrice: row.purchasePrice
      }));

      await salesAPI.create(items);

      // Save receipt data for printing
      const receiptItems = validRows.map(row => {
        const product = products.find(p => p.id === row.productId);
        return {
          name: row.searchQuery,
          category: product?.category || '',
          quantity: row.quantity,
          price: row.sellingPrice,
          total: row.sellingPrice * row.quantity
        };
      });
      setLastSavedReceipt({
        items: receiptItems,
        total: grandTotal,
        timestamp: new Date().toLocaleString()
      });

      setRows([{ id: crypto.randomUUID(), productId: '', searchQuery: '', quantity: 1, sellingPrice: 0, purchasePrice: 0 }]);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (e: any) {
      setError(e.message || "An error occurred while saving the log.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => {
    if (!lastSavedReceipt) {
      setError("No receipt available. Please save a log entry first.");
      return;
    }

    const printWindow = window.open('', '_blank', 'width=400,height=600');
    if (!printWindow) {
      setError("Pop-up blocked. Please allow pop-ups to print receipts.");
      return;
    }

    const receiptHTML = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>Receipt - Leonisa's Store</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            @media print {
              @page {
                size: 102mm auto;
                margin: 0;
              }
              body {
                margin: 0;
                padding: 0;
              }
            }
            
            body {
              font-family: 'Courier New', 'Courier', monospace;
              width: 102mm;
              min-height: 100vh;
              margin: 0 auto;
              padding: 8mm;
              background: white;
              color: #000;
              font-size: 11px;
              line-height: 1.4;
            }
            
            .receipt-container {
              width: 100%;
            }
            
            /* Header */
            .header {
              text-align: center;
              border-bottom: 1px dashed #000;
              padding-bottom: 8px;
              margin-bottom: 10px;
              display: flex;
              flex-direction: column;
              align-items: center;
            }

            .store-logo {
              width: 50mm;
              height: auto;
              margin-bottom: 5px;
            }
            
            .store-name {
              font-size: 16px;
              font-weight: bold;
              letter-spacing: 1px;
              margin-bottom: 3px;
            }
            
            .store-address {
              font-size: 9px;
              margin-bottom: 2px;
            }
            
            .receipt-type {
              font-size: 10px;
              font-weight: bold;
              margin-top: 5px;
              border-top: 1px solid #000;
              border-bottom: 1px solid #000;
              padding: 3px 0;
              letter-spacing: 2px;
            }
            
            /* Timestamp */
            .timestamp-section {
              margin: 8px 0;
              font-size: 9px;
              border-bottom: 1px solid #ccc;
              padding-bottom: 5px;
            }
            
            .timestamp-line {
              display: flex;
              justify-content: space-between;
              margin: 2px 0;
            }
            
            /* Items */
            .items-section {
              margin: 10px 0;
              border-bottom: 1px dashed #000;
              padding-bottom: 8px;
            }
            
            .item {
              margin-bottom: 8px;
            }
            
            .item-name {
              font-weight: bold;
              margin-bottom: 2px;
              word-wrap: break-word;
            }
            
            .item-category {
              font-size: 9px;
              color: #555;
              font-style: italic;
              margin-bottom: 3px;
            }
            
            .item-line {
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              margin-top: 2px;
            }
            
            .item-qty-price {
              flex: 1;
            }
            
            .item-total {
              font-weight: bold;
              text-align: right;
              min-width: 60px;
            }
            
            /* Totals */
            .totals-section {
              margin: 10px 0;
              border-bottom: 2px solid #000;
              padding-bottom: 8px;
            }
            
            .total-line {
              display: flex;
              justify-content: space-between;
              margin: 4px 0;
              font-size: 10px;
            }
            
            .total-line.subtotal {
              border-top: 1px solid #ccc;
              padding-top: 5px;
              margin-top: 5px;
            }
            
            .total-line.grand-total {
              font-size: 14px;
              font-weight: bold;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
              padding: 8px 0;
              margin-top: 8px;
            }
            
            .total-label {
              text-transform: uppercase;
            }
            
            .total-value {
              font-weight: bold;
              text-align: right;
              min-width: 70px;
            }
            
            /* Footer */
            .footer {
              text-align: center;
              margin-top: 15px;
              font-size: 9px;
              line-height: 1.6;
            }
            
            .footer-message {
              margin: 5px 0;
            }
            
            .footer-thank {
              font-weight: bold;
              font-size: 11px;
              margin: 8px 0;
              letter-spacing: 1px;
            }
            
            .footer-line {
              border-top: 1px dashed #000;
              margin: 10px 0;
            }
            
            /* Print-specific */
            @media print {
              .receipt-container {
                page-break-inside: avoid;
              }
            }
          </style>
        </head>
        <body>
          <div class="receipt-container">
            <!-- Header -->
            <div class="header">
              <img src="/logo.png" class="store-logo" alt="Leonisa Logo" />
              <div class="store-name">LEONISA'S STORE</div>
              <div class="store-address">Your Trusted Retail Partner</div>
              <div class="receipt-type">LOG BOOK RECEIPT</div>
            </div>

            <!-- Timestamp -->
            <div class="timestamp-section">
              <div class="timestamp-line">
                <span>DATE/TIME:</span>
                <span>${lastSavedReceipt.timestamp}</span>
              </div>
              <div class="timestamp-line">
                <span>RECEIPT #:</span>
                <span>${Date.now().toString().slice(-8)}</span>
              </div>
            </div>

            <!-- Items -->
            <div class="items-section">
              ${lastSavedReceipt.items.map(item => `
                <div class="item">
                  <div class="item-name">${item.name}</div>
                  ${item.category ? `<div class="item-category">${item.category}</div>` : ''}
                  <div class="item-line">
                    <span class="item-qty-price">${item.quantity} x ₱${item.price.toFixed(2)}</span>
                    <span class="item-total">₱${item.total.toFixed(2)}</span>
                  </div>
                </div>
              `).join('')}
            </div>

            <!-- Totals -->
            <div class="totals-section">
              <div class="total-line">
                <span class="total-label">Total Items:</span>
                <span class="total-value">${lastSavedReceipt.items.reduce((acc, item) => acc + item.quantity, 0)}</span>
              </div>
              <div class="total-line subtotal">
                <span class="total-label">Subtotal:</span>
                <span class="total-value">₱${lastSavedReceipt.total.toFixed(2)}</span>
              </div>
              <div class="total-line grand-total">
                <span class="total-label">GRAND TOTAL:</span>
                <span class="total-value">₱${lastSavedReceipt.total.toFixed(2)}</span>
              </div>
            </div>

            <!-- Footer -->
            <div class="footer">
              <div class="footer-line"></div>
              <div class="footer-thank">THANK YOU!</div>
              <div class="footer-message">Please come again</div>
              <div class="footer-message">For internal reference only</div>
              <div class="footer-line"></div>
              <div class="footer-message" style="margin-top: 10px;">
                Log Book Entry - ${new Date().toLocaleDateString()}
              </div>
            </div>
          </div>

          <script>
            window.onload = function() {
              setTimeout(() => window.print(), 100);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(receiptHTML);
    printWindow.document.close();
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = () => setActiveDropdownId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-96">
      <Loader2 className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white transition-colors">Log Book</h1>
          <p className="text-gray-500 dark:text-gray-400">Fast-entry manual ledger for Leonisa's Store inventory.</p>
        </div>
        <button
          onClick={loadProducts}
          className="p-3 rounded-2xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-all flex items-center space-x-2 shadow-sm"
        >
          <RefreshCw size={18} />
          <span className="text-sm font-bold">Sync Items</span>
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] shadow-sm border border-gray-50 dark:border-gray-700 overflow-visible transition-colors">
        <div className="p-8 border-b border-gray-50 dark:border-gray-700 bg-gray-50/30 dark:bg-gray-900/20 flex items-center justify-between">
          <div className="flex items-center space-x-3 text-indigo-600 dark:text-indigo-400">
            <Plus size={24} />
            <span className="font-black uppercase tracking-widest text-sm">New Entry Session</span>
          </div>
          {showSuccess && (
            <div className="flex items-center text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-4 py-2 rounded-xl animate-in fade-in zoom-in border border-emerald-100 dark:border-emerald-800">
              <CheckCircle2 size={18} className="mr-2" />
              <span className="text-xs font-black uppercase">Log Saved Successfully</span>
            </div>
          )}
        </div>

        <div className="p-8">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-400 dark:text-gray-500 text-[10px] font-black uppercase tracking-widest border-b border-gray-50 dark:border-gray-700">
                <th className="pb-6 pr-4 w-1/2">Product Search</th>
                <th className="pb-6 px-4">Selling Price</th>
                <th className="pb-6 px-4 text-center">Qty</th>
                <th className="pb-6 px-4">Line Total</th>
                <th className="pb-6 pl-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
              {rows.map((row, index) => (
                <tr key={row.id} className="group">
                  <td className="py-6 pr-4 relative">
                    <div className="relative" onClick={(e) => e.stopPropagation()}>
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-600">
                        <Search size={18} />
                      </div>
                      <input
                        type="text"
                        placeholder="Search product name or category..."
                        value={row.searchQuery}
                        onChange={(e) => updateSearchQuery(row.id, e.target.value)}
                        onFocus={() => setActiveDropdownId(row.id)}
                        className={`w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold text-gray-900 dark:text-white transition-all ${row.productId ? 'ring-2 ring-indigo-100 dark:ring-indigo-900/50' : ''
                          }`}
                      />
                      {row.searchQuery && (
                        <button
                          onClick={() => updateSearchQuery(row.id, '')}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 dark:text-gray-600 hover:text-gray-500 dark:hover:text-gray-400"
                        >
                          <X size={16} />
                        </button>
                      )}

                      {activeDropdownId === row.id && row.searchQuery && !row.productId && (
                        <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-50 max-h-64 overflow-y-auto overflow-x-hidden animate-in fade-in slide-in-from-top-2">
                          {products
                            .filter(p =>
                              p.name.toLowerCase().includes(row.searchQuery.toLowerCase()) ||
                              p.category.toLowerCase().includes(row.searchQuery.toLowerCase())
                            )
                            .map(product => (
                              <button
                                key={product.id}
                                onClick={() => selectProduct(row.id, product)}
                                className="w-full text-left p-4 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex items-center justify-between group/item border-b border-gray-50 dark:border-gray-700 last:border-0"
                              >
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white">{product.name}</p>
                                  <p className="text-[10px] font-black text-indigo-400 dark:text-indigo-300 uppercase tracking-widest">{product.category}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-black text-gray-900 dark:text-white">₱{Number(product.selling_price).toFixed(2)}</p>
                                  <span className="text-[10px] text-gray-300 dark:text-gray-500 font-bold">SELECT ITEM</span>
                                </div>
                              </button>
                            ))}
                          {products.filter(p => p.name.toLowerCase().includes(row.searchQuery.toLowerCase()) || p.category.toLowerCase().includes(row.searchQuery.toLowerCase())).length === 0 && (
                            <div className="p-8 text-center text-gray-400 dark:text-gray-600">
                              <p className="text-xs font-bold uppercase tracking-widest">No matching items</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-6 px-4">
                    <div className="font-black text-gray-900 dark:text-gray-200 bg-gray-50/50 dark:bg-gray-900/30 p-4 rounded-2xl border border-transparent transition-colors">
                      ₱{row.sellingPrice.toFixed(2)}
                    </div>
                  </td>
                  <td className="py-6 px-4">
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) => updateQuantity(row.id, parseInt(e.target.value) || 0)}
                      className="w-24 p-4 bg-gray-50 dark:bg-gray-900 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-black text-gray-900 dark:text-white text-center transition-colors"
                    />
                  </td>
                  <td className="py-6 px-4">
                    <div className="font-black text-indigo-600 dark:text-indigo-400 p-4 transition-colors">
                      ₱{(row.sellingPrice * row.quantity).toFixed(2)}
                    </div>
                  </td>
                  <td className="py-6 pl-4 text-right">
                    <button
                      onClick={() => removeRow(row.id)}
                      disabled={rows.length === 1}
                      className="p-3 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all disabled:opacity-0"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-8 flex flex-col md:flex-row gap-6 items-center justify-between pt-8 border-t border-gray-50 dark:border-gray-700">
            <button
              onClick={addRow}
              className="flex items-center space-x-2 px-8 py-4 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-2xl font-black text-sm transition-all shadow-sm"
            >
              <Plus size={18} />
              <span>Add New Item Row</span>
            </button>

            <div className="flex flex-col md:flex-row items-center gap-8 w-full md:w-auto">
              <div className="text-center md:text-right">
                <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-[0.2em] mb-1">Session Grand Total</p>
                <p className="text-4xl font-black text-gray-900 dark:text-white transition-colors">₱{grandTotal.toFixed(2)}</p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  disabled={isSaving || rows.every(r => r.productId === '')}
                  onClick={handleSave}
                  className="w-full md:w-auto flex items-center justify-center space-x-3 px-8 sm:px-12 py-4 sm:py-5 bg-indigo-600 dark:bg-indigo-500 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 dark:shadow-indigo-900/50 hover:bg-indigo-700 dark:hover:bg-indigo-600 active:scale-95 transition-all disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="animate-spin" size={24} /> : (
                    <>
                      <Save size={24} />
                      <span className="text-sm sm:text-base">Save Log Entry</span>
                    </>
                  )}
                </button>

                <button
                  disabled={!lastSavedReceipt}
                  onClick={handlePrint}
                  className="w-full md:w-auto flex items-center justify-center space-x-3 px-8 sm:px-12 py-4 sm:py-5 bg-emerald-600 dark:bg-emerald-500 text-white rounded-2xl font-black shadow-xl shadow-emerald-100 dark:shadow-emerald-900/50 hover:bg-emerald-700 dark:hover:bg-emerald-600 active:scale-95 transition-all disabled:opacity-50 disabled:bg-gray-300 dark:disabled:bg-gray-700"
                  title={!lastSavedReceipt ? "Save a log entry first to print" : "Print last saved receipt"}
                >
                  <Printer size={24} />
                  <span className="text-sm sm:text-base">Print Receipt</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-3 p-6 bg-red-50 dark:bg-red-900/20 border-l-4 border-red-500 rounded-r-2xl text-red-700 dark:text-red-400 animate-in fade-in slide-in-from-top-2 border border-red-100 dark:border-red-900/50">
          <AlertCircle className="shrink-0" size={20} />
          <div>
            <p className="font-black uppercase text-xs tracking-widest mb-1">System Error</p>
            <p className="text-sm font-bold">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManualLog;
