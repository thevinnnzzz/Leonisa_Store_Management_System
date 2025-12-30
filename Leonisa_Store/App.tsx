import React, { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ShoppingCart, Package, LogOut, User as UserIcon, Loader2, AlertCircle, BookOpen, History, Moon, Sun, DollarSign } from 'lucide-react';
import Dashboard from './components/Dashboard';
import ProductManagement from './components/ProductManagement';
import ManualLog from './components/ManualLog';
import SalesLog from './components/SalesLog';
import CashManagement from './components/CashManagement';
import { User, UserRole } from './types';
import { supabase } from './supabase';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';

const NavItem = ({ to, icon: Icon, label }: { to: string, icon: any, label: string }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link
      to={to}
      className={`flex items-center space-x-3 p-3 rounded-xl transition-all ${isActive
        ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-lg shadow-indigo-200 dark:shadow-none'
        : 'text-gray-500 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-gray-700 hover:text-indigo-600 dark:hover:text-indigo-300'
        }`}
    >
      <Icon size={20} />
      <span className="font-semibold">{label}</span>
    </Link>
  );
};

const AppContent: React.FC<{ user: User; handleLogout: () => void; loading: boolean; authError: string | null; handleLogin: (e: React.FormEvent<HTMLFormElement>) => void }> = ({ user, handleLogout, loading, authError, handleLogin }) => {
  const { theme, toggleTheme } = useTheme();

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-700 transition-colors">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 dark:bg-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-100 dark:shadow-none">
              <ShoppingCart className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Leonisa's Store</h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">Management Access Portal</p>
          </div>

          {authError && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 text-red-700 dark:text-red-400 text-sm flex items-start space-x-3 rounded-r-lg">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Email Address</label>
              <input
                name="email"
                type="email"
                required
                placeholder="admin@leonisa.com"
                className="block w-full rounded-xl border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Password</label>
              <input
                name="password"
                type="password"
                required
                placeholder="••••••••"
                className="block w-full rounded-xl border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 dark:text-white shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl shadow-md text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 font-bold transition-all disabled:opacity-70 flex items-center justify-center"
            >
              {loading ? <Loader2 className="animate-spin mr-2" size={20} /> : 'Enter Management Console'}
            </button>
          </form>

          <div className="mt-6 flex justify-center">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? (
                <Sun size={18} className="text-amber-500" />
              ) : (
                <Moon size={18} className="text-gray-600" />
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 dark:bg-gray-900 flex overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 flex flex-col shadow-sm transition-colors shrink-0">
        <div className="p-6 border-b border-gray-50 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img src="/logo.png" alt="Leonisa Store" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-lg font-black text-gray-900 dark:text-white leading-tight">Leonisa's</h1>
                <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Store Management</p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? (
                <Sun size={18} className="text-amber-500" />
              ) : (
                <Moon size={18} className="text-gray-600 dark:text-gray-400" />
              )}
            </button>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          <NavItem to="/" icon={LayoutDashboard} label="Insights" />
          <NavItem to="/logbook" icon={BookOpen} label="Log Book" />
          <NavItem to="/cash" icon={DollarSign} label="Cash Desk" />
          <NavItem to="/sales-log" icon={History} label="Sales Log" />
          <NavItem to="/products" icon={Package} label="Inventory" />
        </nav>

        <div className="p-6 mt-auto border-t border-gray-50 dark:border-gray-700">
          <div className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-2xl mb-4">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <UserIcon size={20} />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{user.username}</p>
              <span className="text-[10px] font-bold text-indigo-500 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/50 px-1.5 py-0.5 rounded uppercase">
                {user.role}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-3 w-full p-3 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all group"
          >
            <LogOut size={20} className="group-hover:translate-x-1 transition-transform" />
            <span className="font-bold text-sm">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-7xl mx-auto">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/products" element={<ProductManagement />} />
            <Route path="/logbook" element={<ManualLog />} />
            <Route path="/cash" element={<CashManagement />} />
            <Route path="/sales-log" element={<SalesLog />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchProfile = async (authUser: any): Promise<User> => {
    const metadata = authUser.user_metadata || {};
    const fallbackUser: User = {
      id: authUser.id,
      username: metadata.username || authUser.email || 'User',
      role: (metadata.role as UserRole) || UserRole.CASHIER,
      createdAt: authUser.created_at || new Date().toISOString()
    };

    try {
      const profilePromise = supabase.from('profiles').select('*').eq('id', authUser.id).single();
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Profile fetch timeout')), 3000));
      const { data, error } = await Promise.race([profilePromise, timeoutPromise]) as any;

      if (error) return fallbackUser;
      return {
        id: data.id,
        username: data.username || metadata.username || authUser.email,
        role: (data.role as UserRole) || (metadata.role as UserRole) || UserRole.CASHIER,
        createdAt: data.created_at
      };
    } catch (error) {
      return fallbackUser;
    }
  };

  useEffect(() => {
    let mounted = true;
    const timeoutId = setTimeout(() => { if (mounted) setLoading(false); }, 5000);
    const initAuth = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (session?.user && mounted) {
          const profile = await fetchProfile(session.user);
          setUser(profile);
        }
      } catch (error) {
        console.error("Auth init error:", error);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    initAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const profile = await fetchProfile(session.user);
        if (mounted) setUser(profile);
      } else {
        setUser(null);
      }
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; clearTimeout(timeoutId); subscription.unsubscribe(); };
  }, []);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthError(error.message === 'Invalid login credentials' ? "Email or password incorrect." : error.message);
    } catch (err: any) {
      setAuthError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col items-center justify-center transition-colors">
        <Loader2 className="animate-spin text-indigo-600 dark:text-indigo-400 mb-4" size={40} />
        <p className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">Leonisa's Cloud Syncing...</p>
      </div>
    );
  }

  return (
    <ThemeProvider>
      <AppContent
        user={user!}
        handleLogout={handleLogout}
        loading={loading}
        authError={authError}
        handleLogin={handleLogin}
      />
    </ThemeProvider>
  );
};

export default App;