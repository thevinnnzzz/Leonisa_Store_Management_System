import React, { useState, useEffect, useMemo } from 'react';
import { DollarSign, Save, Loader2, CheckCircle2, AlertCircle, History, TrendingUp, TrendingDown, Info, Sun, Moon } from 'lucide-react';
import { cashAPI, salesAPI } from '../db';
import { Denominations, CashLog } from '../types';

const DENOMINATIONS_CONFIG = [
    { label: '₱1,000', key: 'p1000', value: 1000 },
    { label: '₱500', key: 'p500', value: 500 },
    { label: '₱200', key: 'p200', value: 200 },
    { label: '₱100', key: 'p100', value: 100 },
    { label: '₱50', key: 'p50', value: 50 },
    { label: '₱20', key: 'p20', value: 20 },
    { label: '₱10', key: 'p10', value: 10 },
    { label: '₱5', key: 'p5', value: 5 },
    { label: '₱1', key: 'p1', value: 1 },
    { label: '₱0.25', key: 'cents', value: 0.25 },
];

const INITIAL_DENOMS: Denominations = {
    p1000: 0, p500: 0, p200: 0, p100: 0, p50: 0, p20: 0, p10: 0, p5: 0, p1: 0, cents: 0
};

const CashManagement: React.FC = () => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showSuccess, setShowSuccess] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'morning' | 'closing'>('morning');

    const [fundsDenoms, setFundsDenoms] = useState<Denominations>(INITIAL_DENOMS);
    const [cohDenoms, setCohDenoms] = useState<Denominations>(INITIAL_DENOMS);
    const [ros, setRos] = useState<number>(0);
    const [history, setHistory] = useState<CashLog[]>([]);

    const totalFunds = useMemo(() => {
        return DENOMINATIONS_CONFIG.reduce((acc, denom) => acc + (fundsDenoms[denom.key as keyof Denominations] * denom.value), 0);
    }, [fundsDenoms]);

    const totalCOH = useMemo(() => {
        return DENOMINATIONS_CONFIG.reduce((acc, denom) => acc + (cohDenoms[denom.key as keyof Denominations] * denom.value), 0);
    }, [cohDenoms]);

    const netCOH = totalCOH - totalFunds;
    const variance = netCOH - ros;

    useEffect(() => {
        const init = async () => {
            try {
                const [todayLog, allSales, historyLogs] = await Promise.all([
                    cashAPI.getToday(),
                    salesAPI.getAll(),
                    cashAPI.getHistory()
                ]);

                if (todayLog) {
                    setFundsDenoms(todayLog.funds_denominations || INITIAL_DENOMS);
                    setCohDenoms(todayLog.coh_denominations || INITIAL_DENOMS);
                }

                const today = new Date().toISOString().split('T')[0];
                const todaySalesTotal = allSales
                    .filter((s: any) => s.created_at.startsWith(today))
                    .reduce((acc: number, s: any) => acc + Number(s.total_amount), 0);

                setRos(todaySalesTotal);
                setHistory(historyLogs);
            } catch (e) {
                console.error(e);
                setError("Failed to load cash data");
            } finally {
                setLoading(false);
            }
        };
        init();
    }, []);

    const handleDenomChange = (type: 'funds' | 'coh', key: keyof Denominations, val: string) => {
        const num = parseInt(val) || 0;
        if (type === 'funds') setFundsDenoms(prev => ({ ...prev, [key]: num }));
        else setCohDenoms(prev => ({ ...prev, [key]: num }));
    };

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        try {
            const log: Partial<CashLog> = {
                date: new Date().toISOString().split('T')[0],
                funds_denominations: fundsDenoms,
                funds_total: totalFunds,
                coh_denominations: cohDenoms,
                coh_total: totalCOH,
                net_coh: netCOH,
                total_ros: ros,
                variance: variance
            };
            await cashAPI.save(log);
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);

            const updatedHistory = await cashAPI.getHistory();
            setHistory(updatedHistory);
        } catch (e) {
            setError("Failed to save cash log");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center h-96">
            <Loader2 className="animate-spin text-indigo-600" size={32} />
        </div>
    );

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Cash Management</h1>
                    <p className="text-gray-500 dark:text-gray-400">Funds investment & COH reconciliation system.</p>
                </div>
                <div className="flex items-center space-x-3">
                    {showSuccess && (
                        <div className="flex items-center text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-2 rounded-xl animate-in zoom-in border border-emerald-100 dark:border-emerald-800">
                            <CheckCircle2 size={18} className="mr-2" />
                            <span className="text-xs font-black uppercase tracking-widest">Reconciliation Saved</span>
                        </div>
                    )}
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center space-x-2 px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 dark:shadow-none hover:bg-indigo-700 transition-all disabled:opacity-50"
                    >
                        {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                        <span>Save Performance</span>
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex p-1.5 bg-gray-100 dark:bg-gray-800 rounded-2xl w-full max-w-md">
                <button
                    onClick={() => setActiveTab('morning')}
                    className={`flex-1 flex items-center justify-center space-x-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'morning'
                            ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                        }`}
                >
                    <Sun size={14} />
                    <span>Opening Funds</span>
                </button>
                <button
                    onClick={() => setActiveTab('closing')}
                    className={`flex-1 flex items-center justify-center space-x-2 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'closing'
                            ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                        }`}
                >
                    <Moon size={14} />
                    <span>Closing COH</span>
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Input Panel */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-8 shadow-sm border border-gray-50 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center space-x-3">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg">
                                    <DollarSign className="text-indigo-600 dark:text-indigo-400" size={20} />
                                </div>
                                <h2 className="text-lg font-black text-gray-900 dark:text-white uppercase tracking-widest">
                                    {activeTab === 'morning' ? 'Opening Denominations' : 'Closing Denominations'}
                                </h2>
                            </div>
                            <div className="text-right">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter block">Current Step Total</span>
                                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                                    ₱{(activeTab === 'morning' ? totalFunds : totalCOH).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                            {DENOMINATIONS_CONFIG.map((denom) => {
                                const currentVal = activeTab === 'morning'
                                    ? fundsDenoms[denom.key as keyof Denominations]
                                    : cohDenoms[denom.key as keyof Denominations];

                                return (
                                    <div key={denom.key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900/50 rounded-2xl border border-transparent hover:border-indigo-100 dark:hover:border-indigo-900 transition-all group">
                                        <div className="flex flex-col">
                                            <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest">{denom.label}</span>
                                            <span className="text-base font-black text-gray-900 dark:text-white">
                                                ₱{(currentVal * denom.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <span className="text-gray-300 dark:text-gray-700 font-bold text-xs">×</span>
                                            <input
                                                type="number"
                                                min="0"
                                                value={currentVal || ''}
                                                onChange={(e) => handleDenomChange(activeTab === 'morning' ? 'funds' : 'coh', denom.key as keyof Denominations, e.target.value)}
                                                placeholder="0"
                                                className="w-16 sm:w-20 p-2.5 bg-white dark:bg-gray-800 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 font-black text-center text-gray-900 dark:text-white shadow-sm"
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <p className="mt-8 text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-wider flex items-center bg-gray-50 dark:bg-gray-900/30 p-4 rounded-xl">
                            <Info size={14} className="mr-2 text-indigo-500 shrink-0" />
                            {activeTab === 'morning'
                                ? "Count all cash in the case before opening to establish starting 'Funds'."
                                : "Count total physical cash in the case at closing to compute 'Cash On Hand' (COH)."}
                        </p>
                    </div>
                </div>

                {/* Totals & Analysis Panel */}
                <div className="space-y-6">
                    <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white shadow-xl shadow-indigo-100 dark:shadow-none bg-gradient-to-br from-indigo-600 to-indigo-800">
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] opacity-70 mb-8 border-b border-white/10 pb-4">Daily Reconciliation</h3>

                        <div className="space-y-6">
                            <div className="flex justify-between items-center group cursor-help">
                                <span className="text-xs font-bold uppercase tracking-widest opacity-70 flex items-center">
                                    Total Funds <Info size={10} className="ml-1 opacity-50" />
                                </span>
                                <span className="font-black text-lg">₱{totalFunds.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between items-center group cursor-help">
                                <span className="text-xs font-bold uppercase tracking-widest opacity-70 flex items-center">
                                    Total COH <Info size={10} className="ml-1 opacity-50" />
                                </span>
                                <span className="font-black text-lg">₱{totalCOH.toLocaleString()}</span>
                            </div>

                            <div className="py-6 my-6 border-y border-white/10">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="text-xs font-black uppercase tracking-[0.15em]">Net COH</span>
                                    <span className="text-2xl font-black">₱{netCOH.toLocaleString()}</span>
                                </div>
                                <p className="text-[10px] font-bold opacity-50 uppercase tracking-tighter">(Total COH - Funds)</p>
                            </div>

                            <div className="flex justify-between items-center opacity-70">
                                <span className="text-xs font-bold uppercase tracking-widest">ROS (Digital Sales)</span>
                                <span className="font-black">₱{ros.toLocaleString()}</span>
                            </div>

                            <div className="pt-6 border-t border-white/10">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="text-xs font-black uppercase tracking-[0.2em]">Variance</span>
                                    <span className={`text-3xl font-black ${variance >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                        {variance >= 0 ? '+' : ''}₱{variance.toLocaleString()}
                                    </span>
                                </div>

                                <div className={`p-4 rounded-3xl flex items-center justify-center space-x-3 font-black uppercase tracking-widest text-xs ${variance >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                                    }`}>
                                    {variance > 0 ? (
                                        <>
                                            <TrendingUp size={16} />
                                            <span>CASH OVER</span>
                                        </>
                                    ) : variance < 0 ? (
                                        <>
                                            <TrendingDown size={16} />
                                            <span>CASH SHORT</span>
                                        </>
                                    ) : (
                                        <span>CASH BALANCED</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* History Sidebar */}
                    <div className="bg-white dark:bg-gray-800 rounded-[2.5rem] p-8 shadow-sm border border-gray-50 dark:border-gray-700">
                        <div className="flex items-center space-x-3 mb-6">
                            <History className="text-gray-400" size={18} />
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Audit History</h3>
                        </div>

                        <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 scrollbar-hide">
                            {history.map((log) => (
                                <div key={log.id} className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-transparent hover:border-indigo-50 dark:hover:border-indigo-900 group transition-all">
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs font-black text-gray-900 dark:text-white uppercase tracking-tighter">
                                            {new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                        </span>
                                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-md ${log.variance > 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                                                log.variance < 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                                            }`}>
                                            {log.variance > 0 ? 'Over' : log.variance < 0 ? 'Short' : 'Balanced'}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-[9px] font-bold text-gray-400 uppercase">
                                        <div className="flex flex-col">
                                            <span className="opacity-50">Net COH</span>
                                            <span className="text-gray-700 dark:text-gray-300">₱{log.net_coh.toLocaleString()}</span>
                                        </div>
                                        <div className="flex flex-col text-right">
                                            <span className="opacity-50">Variance</span>
                                            <span className={log.variance >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                                                ₱{log.variance.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {history.length === 0 && (
                                <p className="text-center py-8 text-gray-400 text-xs font-bold uppercase tracking-widest opacity-50 italic">No history logs</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {error && (
                <div className="flex items-center space-x-3 p-6 bg-rose-50 text-rose-700 border-l-4 border-rose-500 rounded-r-2xl animate-in shake">
                    <AlertCircle size={20} />
                    <span className="font-bold text-sm">{error}</span>
                </div>
            )}
        </div>
    );
};

export default CashManagement;
