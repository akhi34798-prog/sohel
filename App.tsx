
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  LayoutDashboard, Package, ShoppingCart, Users, FileText, Settings, 
  LogOut, Menu, X, Plus, Trash2, Edit, Search, Download, AlertTriangle,
  TrendingUp, TrendingDown, RefreshCcw, Sparkles, ChevronRight, ArrowUpRight, ArrowDownRight, UserCircle, Calendar, Image as ImageIcon, Upload
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar 
} from 'recharts';
import { loadState, saveState, resetData } from './services/storageService';
import { generateInventoryInsights } from './services/geminiService';
import { AppState, UserRole, User, Product, Transaction, Supplier, TransactionType } from './types';

// --- Modern UI Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', type = 'button', disabled = false, icon }: any) => {
  const baseStyle = "px-4 py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm active:scale-95";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-indigo-200 hover:shadow-lg border border-transparent",
    secondary: "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 hover:border-slate-300",
    danger: "bg-white text-red-600 hover:bg-red-50 border border-red-100",
    ghost: "bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 shadow-none"
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${baseStyle} ${variants[variant as keyof typeof variants]} ${className}`}>
      {icon && <span className="w-4 h-4">{icon}</span>}
      {children}
    </button>
  );
};

const Card = ({ children, className = '', noPadding = false }: any) => (
  <div className={`bg-white rounded-2xl shadow-sm border border-slate-100 transition-all duration-300 hover:shadow-md ${noPadding ? '' : 'p-6'} ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, type, className = '' }: { children?: React.ReactNode, type: 'success' | 'warning' | 'danger' | 'info' | 'neutral', className?: string }) => {
  const styles = {
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
    warning: 'bg-amber-50 text-amber-700 border border-amber-100',
    danger: 'bg-rose-50 text-rose-700 border border-rose-100',
    info: 'bg-blue-50 text-blue-700 border border-blue-100',
    neutral: 'bg-slate-50 text-slate-600 border border-slate-200'
  };
  return <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold tracking-wide ${styles[type]} ${className}`}>{children}</span>;
};

const StatCard = ({ title, value, subtext, icon, trend, colorClass }: any) => (
  <Card className="relative overflow-hidden group">
    <div className={`absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity ${colorClass}`}>
      {React.cloneElement(icon, { size: 80 })}
    </div>
    <div className="relative z-10">
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${colorClass} bg-opacity-10 text-current`}>
          {React.cloneElement(icon, { size: 20 })}
        </div>
        <h3 className="text-slate-500 font-medium text-sm">{title}</h3>
      </div>
      <div className="flex items-baseline gap-2">
        <h2 className="text-3xl font-bold text-slate-800">{value}</h2>
      </div>
      {subtext && (
        <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
          {trend === 'up' ? <ArrowUpRight size={14} className="text-emerald-500"/> : trend === 'down' ? <ArrowDownRight size={14} className="text-rose-500"/> : null}
          {subtext}
        </p>
      )}
    </div>
  </Card>
);

const Input = ({ label, ...props }: any) => (
  <div className="space-y-1.5">
    {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}
    <input 
      {...props} 
      className={`w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all ${props.disabled ? 'bg-slate-50 text-slate-500' : ''}`}
    />
  </div>
);

const Select = ({ label, children, ...props }: any) => (
  <div className="space-y-1.5">
    {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}
    <div className="relative">
      <select 
        {...props} 
        className="w-full pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 appearance-none transition-all cursor-pointer"
      >
        {children}
      </select>
      <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-500">
        <ChevronRight className="rotate-90 w-4 h-4" />
      </div>
    </div>
  </div>
);

// --- Main App Shell ---

export default function App() {
  const [state, setState] = useState<AppState>(loadState());
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiInsights, setAiInsights] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const handleLogin = (user: User) => {
    setState(prev => ({ ...prev, currentUser: user }));
    setCurrentPage('dashboard');
  };

  const handleLogout = () => {
    setState(prev => ({ ...prev, currentUser: null }));
  };

  const handleReset = () => {
    if (confirm("Are you sure? This will clear all data and reset to demo.")) {
      const newState = resetData();
      setState(newState);
      window.location.reload(); 
    }
  };

  // --- Feature Logic Helpers ---

  const addTransaction = (transaction: Omit<Transaction, 'id' | 'date'>) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: Math.random().toString(36).substr(2, 9),
      date: new Date().toISOString()
    };

    // Update product stock and Purchase Rate if needed
    const updatedProducts = state.products.map(p => {
      if (p.id === transaction.productId) {
        let newStock = p.currentStock;
        let newPurchaseRate = p.purchaseRate;

        if (transaction.type === TransactionType.IN) {
          newStock += transaction.quantity;
          // Update the product's cost price if provided in Stock In
          if (transaction.unitPrice > 0) {
            newPurchaseRate = transaction.unitPrice;
          }
        } else if (transaction.type === TransactionType.RETURN) {
          newStock += transaction.quantity;
        } else if (transaction.type === TransactionType.OUT || transaction.type === TransactionType.DAMAGE) {
          newStock -= transaction.quantity;
        }
        
        return { ...p, currentStock: newStock, purchaseRate: newPurchaseRate };
      }
      return p;
    });

    setState(prev => ({
      ...prev,
      transactions: [newTransaction, ...prev.transactions],
      products: updatedProducts
    }));
  };

  if (!state.currentUser) {
    return <LoginPage users={state.users} onLogin={handleLogin} onReset={handleReset} />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard state={state} onAskAI={async () => {
        setLoadingAI(true);
        const result = await generateInventoryInsights(state.products, state.transactions);
        setAiInsights(result);
        setLoadingAI(false);
      }} aiInsights={aiInsights} loadingAI={loadingAI} />;
      case 'inventory': return <Inventory state={state} setState={setState} />;
      case 'transactions': return <Transactions state={state} onAddTransaction={addTransaction} />;
      case 'reports': return <Reports state={state} />;
      case 'suppliers': return <Suppliers state={state} setState={setState} />;
      case 'users': return <UserManagement state={state} setState={setState} />;
      default: return <Dashboard state={state} onAskAI={() => {}} aiInsights={null} loadingAI={false} />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-300 transform transition-transform duration-300 cubic-bezier(0.4, 0, 0.2, 1) ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 flex flex-col shadow-2xl`}>
        <div className="p-8 flex justify-between items-center">
          <div className="flex items-center gap-3">
             <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 p-2 rounded-lg text-white shadow-lg shadow-indigo-500/30">
               <Package size={24} strokeWidth={2.5} />
             </div>
             <div>
                <h1 className="text-lg font-bold text-white tracking-tight">StockMgr</h1>
                <p className="text-xs text-slate-400 font-medium">Pro Edition</p>
             </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-slate-400 hover:text-white"><X size={20} /></button>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 mb-2 mt-4">Main Menu</div>
          <NavLink icon={<LayoutDashboard size={20} />} label="Dashboard" active={currentPage === 'dashboard'} onClick={() => { setCurrentPage('dashboard'); setIsSidebarOpen(false); }} />
          <NavLink icon={<Package size={20} />} label="Inventory" active={currentPage === 'inventory'} onClick={() => { setCurrentPage('inventory'); setIsSidebarOpen(false); }} />
          <NavLink icon={<ShoppingCart size={20} />} label="Transactions" active={currentPage === 'transactions'} onClick={() => { setCurrentPage('transactions'); setIsSidebarOpen(false); }} />
          
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-4 mb-2 mt-8">Management</div>
          <NavLink icon={<FileText size={20} />} label="Reports" active={currentPage === 'reports'} onClick={() => { setCurrentPage('reports'); setIsSidebarOpen(false); }} />
          <NavLink icon={<Users size={20} />} label="Suppliers" active={currentPage === 'suppliers'} onClick={() => { setCurrentPage('suppliers'); setIsSidebarOpen(false); }} />
          {state.currentUser.role === UserRole.ADMIN && (
            <NavLink icon={<Settings size={20} />} label="Settings & Users" active={currentPage === 'users'} onClick={() => { setCurrentPage('users'); setIsSidebarOpen(false); }} />
          )}
        </nav>

        <div className="p-4 m-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white shadow-md">
              {state.currentUser.username[0].toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-white truncate">{state.currentUser.name}</p>
              <Badge type="neutral">{state.currentUser.role}</Badge>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 py-2 rounded-lg transition-colors text-sm font-medium">
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto h-screen relative">
        <header className="sticky top-0 z-30 px-8 py-5 flex justify-between items-center bg-slate-50/80 backdrop-blur-md border-b border-slate-200/50">
          <div className="flex items-center gap-4">
             <button onClick={() => setIsSidebarOpen(true)} className="md:hidden p-2 rounded-lg hover:bg-slate-200 text-slate-600"><Menu size={20}/></button>
             <h2 className="text-2xl font-bold text-slate-800 capitalize tracking-tight">{currentPage}</h2>
          </div>
          <div className="flex items-center gap-4">
             <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full shadow-sm text-sm text-slate-600">
               <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
               {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
             </div>
          </div>
        </header>
        
        <div className="p-8 max-w-7xl mx-auto pb-24">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

const NavLink = ({ icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${active ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
    <span className={`${active ? 'text-white' : 'text-slate-500 group-hover:text-white'}`}>{icon}</span>
    <span className="font-medium tracking-wide">{label}</span>
    {active && <ChevronRight size={16} className="ml-auto opacity-50" />}
  </button>
);

// --- Pages ---

// 1. Login Page
const LoginPage = ({ users, onLogin, onReset }: { users: User[], onLogin: (u: User) => void, onReset: () => void }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find(u => u.username === username && u.password === password);
    if (user && user.isActive) {
      onLogin(user);
    } else {
      setError('Invalid credentials or account inactive');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-10 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"></div>
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm transform rotate-3">
             <Package size={40} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Welcome Back</h1>
          <p className="text-slate-500">Sign in to manage your inventory</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input label="Username" value={username} onChange={(e: any) => setUsername(e.target.value)} placeholder="admin" />
          <Input type="password" label="Password" value={password} onChange={(e: any) => setPassword(e.target.value)} placeholder="••••••" />
          
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm flex items-center gap-2">
              <AlertTriangle size={16} /> {error}
            </div>
          )}
          
          <Button type="submit" className="w-full py-3 shadow-indigo-200">Sign In</Button>
        </form>
        <div className="mt-8 text-center pt-6 border-t border-slate-100">
           <button onClick={onReset} className="text-xs text-slate-400 hover:text-indigo-600 transition-colors flex items-center justify-center gap-1 mx-auto">
             <RefreshCcw size={12}/> Reset Demo Data
           </button>
        </div>
      </div>
    </div>
  );
};

// 2. Dashboard
const Dashboard = ({ state, onAskAI, aiInsights, loadingAI }: any) => {
  const { products, transactions } = state;
  
  const totalValue = products.reduce((acc: number, p: Product) => acc + (p.currentStock * p.purchaseRate), 0);
  const lowStock = products.filter((p: Product) => p.currentStock < 10);
  
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentSales = transactions.filter((t: Transaction) => t.type === TransactionType.OUT && new Date(t.date) >= thirtyDaysAgo);
  const totalSales = recentSales.reduce((acc: number, t: Transaction) => acc + t.total, 0);

  // Chart Data - Using AreaChart for a modern look
  const chartData = products.slice(0, 10).map((p: Product) => ({
    name: p.name,
    stock: p.currentStock,
    value: p.currentStock * p.purchaseRate
  }));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Stock Value" 
          value={`৳${totalValue.toLocaleString()}`} 
          subtext="Based on purchase rate" 
          icon={<Package />} 
          colorClass="text-indigo-600 bg-indigo-600"
          trend="up"
        />
        <StatCard 
          title="Monthly Sales" 
          value={`৳${totalSales.toLocaleString()}`} 
          subtext="Last 30 days revenue" 
          icon={<TrendingUp />} 
          colorClass="text-emerald-600 bg-emerald-600"
          trend="up"
        />
        <StatCard 
          title="Low Stock Alert" 
          value={lowStock.length} 
          subtext="Items below threshold" 
          icon={<AlertTriangle />} 
          colorClass="text-amber-500 bg-amber-500"
          trend={lowStock.length > 0 ? 'down' : 'neutral'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2">
          <div className="flex justify-between items-center mb-6">
             <h3 className="font-bold text-lg text-slate-800">Inventory Distribution</h3>
             <Badge type="neutral">Top 10 Items</Badge>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorStock" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <YAxis fontSize={12} stroke="#94a3b8" tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ stroke: '#6366f1', strokeWidth: 2 }}
                />
                <Area type="monotone" dataKey="stock" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorStock)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        
        <Card className="bg-gradient-to-br from-indigo-900 to-violet-900 text-white border-none shadow-xl">
          <div className="flex justify-between items-start mb-6">
            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
               <Sparkles size={24} className="text-yellow-300"/> 
            </div>
            <Badge type="neutral" className="bg-white/20 text-white border-transparent">Beta</Badge>
          </div>
          <h3 className="font-bold text-xl mb-2">Gemini AI Analyst</h3>
          <p className="text-indigo-200 text-sm mb-6">Get instant insights about your inventory health and sales trends.</p>
          
          <div className="bg-white/10 rounded-xl p-4 min-h-[160px] text-sm text-indigo-50 leading-relaxed mb-4 backdrop-blur-sm border border-white/5 shadow-inner overflow-y-auto max-h-[200px] scrollbar-thin">
            {loadingAI ? (
               <div className="flex flex-col items-center justify-center h-full gap-2">
                 <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                 <span className="text-xs">Analyzing data...</span>
               </div>
            ) : aiInsights ? (
               aiInsights
            ) : (
               "Click 'Analyze' to generate a strategic report based on your current stock and transaction history."
            )}
          </div>
          
          <Button onClick={onAskAI} disabled={loadingAI} className="w-full bg-white text-indigo-900 hover:bg-indigo-50 border-none shadow-none">
             {loadingAI ? 'Processing...' : 'Analyze Inventory'}
          </Button>
        </Card>
      </div>

      {lowStock.length > 0 && (
        <Card className="border-l-4 border-l-amber-500 overflow-hidden" noPadding>
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
             <h3 className="font-bold text-lg flex items-center gap-2 text-slate-800"><AlertTriangle size={20} className="text-amber-500"/> Low Stock Warnings</h3>
             <Badge type="warning">{lowStock.length} Items</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500">
                <tr><th className="px-6 py-3 font-medium">Product</th><th className="px-6 py-3 font-medium">Current Stock</th><th className="px-6 py-3 font-medium">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowStock.map((p: Product) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-700 flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center overflow-hidden">
                        {p.imageUrl ? <img src={p.imageUrl} alt="" className="w-full h-full object-cover"/> : <Package size={14} className="text-slate-400"/>}
                      </div>
                      {p.name}
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-900">{p.currentStock} {p.unit}</td>
                    <td className="px-6 py-4"><span className="text-rose-600 font-medium flex items-center gap-1 text-xs"><div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> Reorder Soon</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};

// 3. Inventory
const Inventory = ({ state, setState }: any) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>('');

  const isAdmin = state.currentUser.role === UserRole.ADMIN;
  const filtered = state.products.filter((p: Product) => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  // Reset image when modal opens/closes
  useEffect(() => {
    if (editingProduct) {
      setSelectedImage(editingProduct.imageUrl || '');
    } else {
      setSelectedImage('');
    }
  }, [editingProduct, isModalOpen]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    const productData = {
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      rate: 0, // Removed Selling Price from form
      purchaseRate: Number(formData.get('purchaseRate')),
      openingStock: Number(formData.get('openingStock')),
      currentStock: editingProduct ? editingProduct.currentStock : Number(formData.get('openingStock')),
      imageUrl: selectedImage
    };

    if (editingProduct) {
       const updated = state.products.map((p: Product) => p.id === editingProduct.id ? { ...p, ...productData, currentStock: p.currentStock } : p);
       setState((prev: AppState) => ({ ...prev, products: updated }));
    } else {
       const newProduct = { ...productData, id: Math.random().toString(36).substr(2, 9), currentStock: productData.openingStock };
       setState((prev: AppState) => ({ ...prev, products: [newProduct, ...prev.products] }));
    }
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this product?")) {
      setState((prev: AppState) => ({ ...prev, products: prev.products.filter((p: Product) => p.id !== id) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="relative w-full sm:w-96 group">
           <Search className="absolute left-3 top-3 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20}/>
           <input type="text" placeholder="Search products..." className="pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl w-full focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all shadow-sm" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>
        {isAdmin && (
          <Button onClick={() => { setEditingProduct(null); setIsModalOpen(true); }} icon={<Plus size={18}/>}>Add Product</Button>
        )}
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="p-4 pl-6">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Cost Price</th>
                <th className="p-4">Stock</th>
                {isAdmin && <th className="p-4 text-right pr-6">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p: Product) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="p-4 pl-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package size={20} className="text-slate-400" />
                        )}
                      </div>
                      <span className="font-medium text-slate-700">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-slate-500">{p.category}</td>
                  <td className="p-4 text-slate-500">৳{p.purchaseRate}</td>
                  <td className="p-4">
                    <div className={`font-bold ${p.currentStock < 10 ? 'text-rose-600' : 'text-slate-700'}`}>
                      {p.currentStock}
                    </div>
                  </td>
                  {isAdmin && (
                    <td className="p-4 text-right pr-6">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingProduct(p); setIsModalOpen(true); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><Edit size={16} /></button>
                        <button onClick={() => handleDelete(p.id)} className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={16} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg transform transition-all scale-100 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-6 text-slate-800">{editingProduct ? 'Edit Product' : 'New Product'}</h3>
            <form onSubmit={handleSave} className="space-y-5">
              
              {/* Image Upload Section */}
              <div className="flex justify-center mb-4">
                <div className="relative group">
                  <div className="w-24 h-24 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden">
                    {selectedImage ? (
                      <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="text-slate-400" size={32} />
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 bg-indigo-600 text-white p-2 rounded-full shadow-lg cursor-pointer hover:bg-indigo-700 transition-colors transform translate-y-1/4 translate-x-1/4">
                    <Upload size={14} />
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <Input name="name" label="Name" defaultValue={editingProduct?.name} required placeholder="Product Name" />
                <Input name="category" label="Category" defaultValue={editingProduct?.category} required placeholder="Category" />
              </div>
              <div className="grid grid-cols-2 gap-5">
                <Input name="purchaseRate" label="Cost Price" type="number" defaultValue={editingProduct?.purchaseRate} required />
                <Input name="openingStock" label="Opening Stock" type="number" defaultValue={editingProduct?.openingStock} required disabled={!!editingProduct} />
              </div>
              
              <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-slate-100">
                <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit">Save Product</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. Transactions
const Transactions = ({ state, onAddTransaction }: any) => {
  const [type, setType] = useState<TransactionType>(TransactionType.OUT);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [qty, setQty] = useState(1);
  const [supplier, setSupplier] = useState('');
  const [unitPrice, setUnitPrice] = useState(0); 
  
  const product = state.products.find((p: Product) => p.id === selectedProduct);
  const isPurchase = type === TransactionType.IN;

  useEffect(() => {
    if (product && isPurchase) {
       setUnitPrice(product.purchaseRate);
    } else {
       // Reset or set default
       setUnitPrice(0);
    }
  }, [product, isPurchase]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if ((type === TransactionType.OUT || type === TransactionType.DAMAGE) && product.currentStock < qty) {
      alert("Insufficient Stock!");
      return;
    }

    onAddTransaction({
      type,
      productId: product.id,
      productName: product.name,
      quantity: Number(qty),
      unitPrice: isPurchase ? unitPrice : 0, // Only save price for Purchase, else 0 as requested
      total: Number(qty) * (isPurchase ? unitPrice : 0),
      supplierId: isPurchase ? supplier : undefined,
      supplierName: isPurchase ? state.suppliers.find((s: Supplier) => s.id === supplier)?.name : undefined,
      performedBy: state.currentUser.id
    });
    setQty(1);
    setSelectedProduct('');
    setSupplier('');
    setUnitPrice(0);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
      <Card className="xl:col-span-1 h-fit sticky top-28">
        <h3 className="font-bold text-lg mb-6 flex items-center gap-2"><Plus size={20} className="text-indigo-600"/> New Transaction</h3>
        
        {/* Modern Tab Selection */}
        <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
          {[TransactionType.OUT, TransactionType.IN, TransactionType.RETURN, TransactionType.DAMAGE].map(t => {
             const active = type === t;
             let activeClass = '';
             if (active) {
               if (t === 'OUT') activeClass = 'bg-white text-indigo-600 shadow-sm';
               else if (t === 'IN') activeClass = 'bg-white text-emerald-600 shadow-sm';
               else if (t === 'RETURN') activeClass = 'bg-white text-amber-600 shadow-sm';
               else activeClass = 'bg-white text-rose-600 shadow-sm';
             }
             
             return (
              <button 
                key={t} 
                type="button" 
                onClick={() => setType(t)} 
                className={`flex-1 text-xs font-bold py-2.5 rounded-lg transition-all capitalize ${active ? activeClass : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t.toLowerCase()}
              </button>
             );
          })}
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <Select label="Product" value={selectedProduct} onChange={(e: any) => setSelectedProduct(e.target.value)} required>
             <option value="">Select Product...</option>
             {state.products.map((p: Product) => (
               <option key={p.id} value={p.id}>{p.name} (Stock: {p.currentStock})</option>
             ))}
          </Select>
          
          {isPurchase && (
             <Select label="Supplier" value={supplier} onChange={(e: any) => setSupplier(e.target.value)} required>
                <option value="">Select Supplier...</option>
                {state.suppliers.map((s: Supplier) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
             </Select>
          )}

          <div className={`grid ${isPurchase ? 'grid-cols-2' : 'grid-cols-1'} gap-5`}>
             <Input label="Quantity" type="number" min="1" value={qty} onChange={(e: any) => setQty(Number(e.target.value))} required />
             {/* Show Price Input ONLY for Stock In */}
             {isPurchase && (
               <Input 
                  label="Buying Price" 
                  type="number"
                  value={unitPrice} 
                  onChange={(e: any) => setUnitPrice(Number(e.target.value))}
                  required
               />
             )}
          </div>

          <div className="pt-2">
             {isPurchase && (
               <div className="flex justify-between items-center text-sm mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
                 <span className="text-slate-500">Total Cost:</span>
                 <span className="font-bold text-lg text-indigo-600">৳{(Number(qty) * unitPrice).toLocaleString()}</span>
               </div>
             )}
             <Button type="submit" className="w-full">
               {type === 'IN' ? 'Confirm Purchase' : type === 'OUT' ? 'Confirm Sale' : `Confirm ${type}`}
             </Button>
          </div>
        </form>
      </Card>

      <Card className="xl:col-span-2" noPadding>
        <div className="p-6 border-b border-slate-100">
           <h3 className="font-bold text-lg text-slate-800">Recent History</h3>
        </div>
        <div className="overflow-x-auto max-h-[600px]">
           <table className="w-full text-sm text-left">
             <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider sticky top-0 z-10">
               <tr>
                 <th className="p-4 pl-6">Date</th>
                 <th className="p-4">Type</th>
                 <th className="p-4">Product</th>
                 <th className="p-4">Qty</th>
                 <th className="p-4">Total Value</th>
               </tr>
             </thead>
             <tbody className="divide-y divide-slate-100">
               {state.transactions.map((t: Transaction) => (
                 <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                   <td className="p-4 pl-6 text-slate-500">{new Date(t.date).toLocaleDateString()} <span className="text-xs text-slate-400 block">{new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></td>
                   <td className="p-4">
                     <Badge type={t.type === 'IN' || t.type === 'RETURN' ? 'success' : 'danger'}>{t.type}</Badge>
                   </td>
                   <td className="p-4 font-medium text-slate-700">{t.productName}</td>
                   <td className="p-4 text-slate-600">{t.quantity}</td>
                   <td className="p-4 font-bold text-slate-700">৳{t.total}</td>
                 </tr>
               ))}
             </tbody>
           </table>
        </div>
      </Card>
    </div>
  );
};

// 5. Reports
const Reports = ({ state }: any) => {
  const [reportType, setReportType] = useState('daily');
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [selectedProduct, setSelectedProduct] = useState(state.products[0]?.id || '');

  const renderContent = () => {
    switch(reportType) {
      case 'daily': {
        const data = state.transactions.filter((t: Transaction) => t.date.startsWith(filterDate));
        const totalIn = data.filter((t: Transaction) => t.type === 'IN').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalOut = data.filter((t: Transaction) => t.type === 'OUT').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalReturn = data.filter((t: Transaction) => t.type === 'RETURN').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalDamage = data.filter((t: Transaction) => t.type === 'DAMAGE').reduce((a: number, b: Transaction) => a + b.total, 0);
        
        // Count transactions
        const countIn = data.filter((t: Transaction) => t.type === 'IN').length;
        const countOut = data.filter((t: Transaction) => t.type === 'OUT').length;

        return (
          <div className="space-y-8 animate-in fade-in">
             {/* Summary Section */}
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
               {/* Sales Card */}
               <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 text-indigo-600 group-hover:scale-110 transition-transform"><TrendingUp size={60}/></div>
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Sales</p>
                    <h3 className="text-2xl font-bold text-indigo-600">৳{totalOut.toLocaleString()}</h3>
                    <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                      <span className="bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-medium">{countOut}</span> invoices today
                    </p>
                  </div>
               </div>
               
               {/* Purchase Card */}
               <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 text-emerald-600 group-hover:scale-110 transition-transform"><Package size={60}/></div>
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Purchase</p>
                    <h3 className="text-2xl font-bold text-emerald-600">৳{totalIn.toLocaleString()}</h3>
                    <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                      <span className="bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded font-medium">{countIn}</span> orders received
                    </p>
                  </div>
               </div>

               {/* Returns Card */}
               <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 text-amber-600 group-hover:scale-110 transition-transform"><RefreshCcw size={60}/></div>
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Total Returns</p>
                    <h3 className="text-2xl font-bold text-amber-600">৳{totalReturn.toLocaleString()}</h3>
                     <p className="text-xs text-slate-400 mt-2">Value of returned items</p>
                  </div>
               </div>

               {/* Damage Card */}
               <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 text-rose-600 group-hover:scale-110 transition-transform"><AlertTriangle size={60}/></div>
                  <div className="relative z-10">
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-1">Damaged / Lost</p>
                    <h3 className="text-2xl font-bold text-rose-600">৳{totalDamage.toLocaleString()}</h3>
                    <p className="text-xs text-slate-400 mt-2">Inventory write-offs</p>
                  </div>
               </div>
             </div>

             {/* Transaction Table */}
             <Card noPadding className="overflow-hidden border-0 shadow-md">
                <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                   <h3 className="font-bold text-slate-700">Detailed Transactions</h3>
                   <span className="text-xs font-medium text-slate-400 bg-white px-2 py-1 rounded border border-slate-200">{data.length} Records</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-100">
                      <tr>
                         <th className="p-4 pl-6">Time</th>
                         <th className="p-4">Type</th>
                         <th className="p-4">Product</th>
                         <th className="p-4">Quantity</th>
                         <th className="p-4 text-right pr-6">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.length === 0 ? 
                        <tr><td colSpan={5} className="p-10 text-center text-slate-400 italic">No activity recorded for this date.</td></tr> : 
                        data.map((t: Transaction) => (
                          <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4 pl-6 text-slate-500 font-mono text-xs">{new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                            <td className="p-4">
                               <Badge type={t.type === 'IN' ? 'success' : t.type === 'RETURN' ? 'warning' : t.type === 'OUT' ? 'info' : 'danger'} className="uppercase text-[10px] px-2 py-0.5">
                                  {t.type}
                               </Badge>
                            </td>
                            <td className="p-4 font-medium text-slate-700">{t.productName}</td>
                            <td className="p-4 text-slate-600">{t.quantity}</td>
                            <td className="p-4 text-right pr-6 font-semibold text-slate-700">
                              {t.total > 0 ? `৳${t.total.toLocaleString()}` : '-'}
                            </td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </Card>
          </div>
        );
      }
      case 'monthly': {
        const data = state.transactions.filter((t: Transaction) => t.date.startsWith(reportMonth));
        const totalIn = data.filter((t: Transaction) => t.type === 'IN').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalOut = data.filter((t: Transaction) => t.type === 'OUT').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalReturn = data.filter((t: Transaction) => t.type === 'RETURN').reduce((a: number, b: Transaction) => a + b.total, 0);
        const totalDamage = data.filter((t: Transaction) => t.type === 'DAMAGE').reduce((a: number, b: Transaction) => a + b.total, 0);
        
        return (
          <div className="space-y-6 animate-in fade-in">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100">
                   <h3 className="text-emerald-800 font-medium text-xs uppercase tracking-wide mb-2 flex items-center gap-2"><ArrowDownRight size={16}/> Total Purchase (In)</h3>
                   <p className="text-2xl font-bold text-emerald-700">৳{totalIn.toLocaleString()}</p>
                </div>
                <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100">
                   <h3 className="text-indigo-800 font-medium text-xs uppercase tracking-wide mb-2 flex items-center gap-2"><ArrowUpRight size={16}/> Total Sales (Out)</h3>
                   <p className="text-2xl font-bold text-indigo-700">৳{totalOut.toLocaleString()}</p>
                </div>
                <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100">
                   <h3 className="text-amber-800 font-medium text-xs uppercase tracking-wide mb-2 flex items-center gap-2"><RefreshCcw size={16}/> Returns</h3>
                   <p className="text-2xl font-bold text-amber-700">৳{totalReturn.toLocaleString()}</p>
                </div>
                <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100">
                   <h3 className="text-rose-800 font-medium text-xs uppercase tracking-wide mb-2 flex items-center gap-2"><AlertTriangle size={16}/> Damaged</h3>
                   <p className="text-2xl font-bold text-rose-700">৳{totalDamage.toLocaleString()}</p>
                </div>
             </div>

             <div className="border border-slate-200 rounded-xl overflow-hidden mt-6">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 font-bold text-slate-700">Transaction Details</div>
                <div className="max-h-[500px] overflow-y-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-500 font-medium sticky top-0 z-10 shadow-sm">
                      <tr><th className="p-4">Date</th><th className="p-4">Type</th><th className="p-4">Product</th><th className="p-4">Qty</th><th className="p-4">Amount</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-slate-500">No transactions in this month</td></tr> : 
                        data.map((t: Transaction) => (
                          <tr key={t.id}>
                            <td className="p-4 text-slate-500">{new Date(t.date).toLocaleDateString()}</td>
                            <td className="p-4"><Badge type={t.type === 'IN' || t.type === 'RETURN' ? 'success' : 'danger'}>{t.type}</Badge></td>
                            <td className="p-4 font-medium">{t.productName}</td>
                            <td className="p-4">{t.quantity}</td>
                            <td className="p-4 font-bold text-slate-700">৳{t.total}</td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
             </div>
          </div>
        );
      }
      case 'ledger': {
        const product = state.products.find((p: Product) => p.id === selectedProduct);
        if (!product) return null;
        let balance = product.openingStock;
        const history = state.transactions
          .filter((t: Transaction) => t.productId === selectedProduct)
          .sort((a: Transaction, b: Transaction) => new Date(a.date).getTime() - new Date(b.date).getTime());
          
        return (
           <div className="space-y-6 animate-in fade-in">
             <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="w-16 h-16 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden border border-slate-200">
                   {product.imageUrl ? <img src={product.imageUrl} className="w-full h-full object-cover"/> : <span className="text-2xl font-bold text-slate-400">{product.name[0]}</span>}
                </div>
                <div>
                   <h3 className="font-bold text-xl text-slate-800">{product.name}</h3>
                   <p className="text-sm text-slate-500">Stock Ledger History</p>
                </div>
             </div>
             <div className="border border-slate-200 rounded-xl overflow-hidden">
               <table className="w-full text-sm text-left">
                 <thead className="bg-slate-50 text-slate-500 font-medium">
                   <tr><th className="p-4">Date</th><th className="p-4">Type</th><th className="p-4">In</th><th className="p-4">Out</th><th className="p-4">Balance</th></tr>
                 </thead>
                 <tbody className="divide-y divide-slate-100">
                   <tr className="bg-slate-50/50 font-medium text-slate-600">
                     <td className="p-4" colSpan={4}>Opening Balance</td>
                     <td className="p-4">{product.openingStock}</td>
                   </tr>
                   {history.map((t: Transaction) => {
                     const isIn = t.type === 'IN' || t.type === 'RETURN';
                     const qty = t.quantity;
                     balance = isIn ? balance + qty : balance - qty;
                     return (
                       <tr key={t.id}>
                         <td className="p-4 text-slate-500">{new Date(t.date).toLocaleDateString()}</td>
                         <td className="p-4"><Badge type={isIn ? 'success' : 'danger'}>{t.type}</Badge></td>
                         <td className="p-4 text-emerald-600 font-medium">{isIn ? `+${qty}` : '-'}</td>
                         <td className="p-4 text-rose-600 font-medium">{!isIn ? `-${qty}` : '-'}</td>
                         <td className="p-4 font-bold text-slate-800">{balance}</td>
                       </tr>
                     );
                   })}
                 </tbody>
               </table>
             </div>
           </div>
        );
      }
      case 'current': {
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in">
             {state.products.map((p: Product) => (
                <div key={p.id} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow group flex flex-col">
                   <div className="h-40 bg-slate-100 relative overflow-hidden">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <div className="flex items-center justify-center h-full text-slate-300">
                           <ImageIcon size={48} />
                        </div>
                      )}
                      <div className="absolute top-2 right-2">
                         <Badge type="neutral" className="bg-white/90 backdrop-blur shadow-sm">{p.category}</Badge>
                      </div>
                   </div>
                   <div className="p-4 flex-1 flex flex-col">
                      <h3 className="font-bold text-slate-800 mb-1">{p.name}</h3>
                      <div className="flex justify-between items-end mb-4">
                         <div>
                            <p className="text-xs text-slate-400">Current Stock</p>
                            <p className="text-xl font-bold text-slate-700">{p.currentStock} <span className="text-xs font-normal text-slate-400">Units</span></p>
                         </div>
                         <div className="text-right">
                             <p className="text-xs text-slate-400">Value</p>
                             <p className="font-bold text-indigo-600">৳{(p.currentStock * p.purchaseRate).toLocaleString()}</p>
                         </div>
                      </div>
                      
                      {/* Visual Stock Bar */}
                      <div className="mt-auto pt-4 border-t border-slate-50">
                        <div className="flex justify-between text-[10px] text-slate-400 mb-1 uppercase tracking-wider font-semibold">
                           <span>Stock Level</span>
                           <span className={p.currentStock < 10 ? 'text-rose-500' : 'text-emerald-500'}>{p.currentStock < 10 ? 'Low' : 'Good'}</span>
                        </div>
                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                           <div 
                              className={`h-full rounded-full ${p.currentStock < 10 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                              style={{ width: `${Math.min((p.currentStock / 100) * 100, 100)}%` }}
                           ></div>
                        </div>
                      </div>
                   </div>
                </div>
             ))}
          </div>
        );
      }
      default: return null;
    }
  };

  return (
    <Card className="min-h-[80vh]">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6 no-print">
         <div className="bg-slate-100 p-1 rounded-xl flex flex-wrap gap-1">
            {['daily', 'monthly', 'ledger', 'current'].map(t => (
               <button 
                  key={t}
                  onClick={() => setReportType(t)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${reportType === t ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
               >
                 {t === 'daily' ? 'Daily Report' : t === 'monthly' ? 'Monthly Summary' : t === 'ledger' ? 'Product Ledger' : 'Current Stock'}
               </button>
            ))}
         </div>
         <Button onClick={() => window.print()} variant="secondary" icon={<Download size={18}/>}>Download PDF</Button>
      </div>

      <div className="bg-slate-50 p-6 rounded-2xl mb-8 border border-slate-100 flex flex-wrap gap-6 items-end no-print">
         {reportType === 'daily' && (
           <div className="w-full sm:w-auto">
             <Input label="Select Date" type="date" value={filterDate} onChange={(e: any) => setFilterDate(e.target.value)} />
           </div>
         )}
         {reportType === 'monthly' && (
           <div className="w-full sm:w-auto">
             <Input label="Select Month" type="month" value={reportMonth} onChange={(e: any) => setReportMonth(e.target.value)} />
           </div>
         )}
         {reportType === 'ledger' && (
           <div className="w-full sm:w-64">
             <Select label="Select Product" value={selectedProduct} onChange={(e: any) => setSelectedProduct(e.target.value)}>
               {state.products.map((p: Product) => <option key={p.id} value={p.id}>{p.name}</option>)}
             </Select>
           </div>
         )}
         <div className="text-sm text-slate-500 pb-2">
            Viewing records for <span className="font-semibold text-slate-700">{reportType === 'daily' ? filterDate : reportType === 'monthly' ? reportMonth : 'All Time'}</span>
         </div>
      </div>

      {/* Printable Area */}
      <div className="print-area">
        <div className="mb-8 hidden print-only">
           <h1 className="text-3xl font-bold text-slate-900 mb-2">Smart Stock Report</h1>
           <div className="flex justify-between text-slate-500 border-b pb-4">
              <p>Generated: {new Date().toLocaleString()}</p>
              <p className="uppercase font-bold tracking-wider">{reportType} REPORT</p>
           </div>
        </div>
        {renderContent()}
      </div>
    </Card>
  );
};

// 6. Suppliers & 7. Users
const Suppliers = ({ state, setState }: any) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const addSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const newSup = { id: Math.random().toString(36).substr(2, 9), name, phone, address };
    setState((prev: AppState) => ({ ...prev, suppliers: [...prev.suppliers, newSup] }));
    setName(''); setPhone(''); setAddress('');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
       <Card>
         <h3 className="font-bold text-lg mb-6 text-slate-800">Add New Supplier</h3>
         <form onSubmit={addSupplier} className="space-y-5">
           <Input placeholder="Business Name" label="Name" value={name} onChange={(e: any) => setName(e.target.value)} required />
           <Input placeholder="Contact Number" label="Phone" value={phone} onChange={(e: any) => setPhone(e.target.value)} required />
           <Input placeholder="Full Address" label="Address" value={address} onChange={(e: any) => setAddress(e.target.value)} required />
           <Button type="submit" className="w-full">Save Supplier</Button>
         </form>
       </Card>
       <Card noPadding>
         <div className="p-6 border-b border-slate-100">
           <h3 className="font-bold text-lg text-slate-800">Supplier Directory</h3>
         </div>
         <div className="max-h-[500px] overflow-y-auto p-4 space-y-3">
           {state.suppliers.map((s: Supplier) => (
             <div key={s.id} className="p-4 rounded-xl border border-slate-100 bg-slate-50 hover:bg-white hover:shadow-md transition-all group">
               <div className="flex items-center gap-3 mb-2">
                 <div className="bg-indigo-100 text-indigo-600 p-2 rounded-lg"><Users size={18}/></div>
                 <h4 className="font-bold text-slate-800">{s.name}</h4>
               </div>
               <div className="pl-12 space-y-1">
                 <p className="text-sm text-slate-500">{s.phone}</p>
                 <p className="text-sm text-slate-400">{s.address}</p>
               </div>
             </div>
           ))}
         </div>
       </Card>
    </div>
  );
};

const UserManagement = ({ state, setState }: any) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(UserRole.STAFF);

  const addUser = (e: React.FormEvent) => {
    e.preventDefault();
    const newUser = { 
      id: Math.random().toString(36).substr(2, 9), 
      username, password, role, name: username, isActive: true 
    };
    setState((prev: AppState) => ({ ...prev, users: [...prev.users, newUser] }));
    setUsername(''); setPassword('');
  };

  const toggleStatus = (id: string) => {
    if (id === '1') return;
    setState((prev: AppState) => ({
      ...prev,
      users: prev.users.map(u => u.id === id ? { ...u, isActive: !u.isActive } : u)
    }));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <Card>
        <h3 className="font-bold text-lg mb-6 text-slate-800">Create System User</h3>
        <form onSubmit={addUser} className="space-y-5">
          <Input label="Username" placeholder="e.g. staff_01" value={username} onChange={(e: any) => setUsername(e.target.value)} required />
          <Input label="Password" type="password" placeholder="••••••" value={password} onChange={(e: any) => setPassword(e.target.value)} required />
          <Select label="Role" value={role} onChange={(e: any) => setRole(e.target.value as UserRole)}>
            <option value={UserRole.STAFF}>Staff</option>
            <option value={UserRole.ADMIN}>Admin</option>
          </Select>
          <Button type="submit" className="w-full">Create User</Button>
        </form>
      </Card>
      <Card noPadding>
        <div className="p-6 border-b border-slate-100">
           <h3 className="font-bold text-lg text-slate-800">System Users</h3>
        </div>
        <table className="w-full text-sm text-left">
           <thead className="bg-slate-50 text-slate-500 font-medium"><tr><th className="p-4 pl-6">User</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead>
           <tbody className="divide-y divide-slate-100">
             {state.users.map((u: User) => (
               <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                 <td className="p-4 pl-6 flex items-center gap-2 font-medium text-slate-700">
                    <UserCircle size={18} className="text-slate-400"/> {u.username}
                 </td>
                 <td className="p-4"><Badge type="neutral">{u.role}</Badge></td>
                 <td className="p-4"><Badge type={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge></td>
                 <td className="p-4">
                   {u.id !== '1' && (
                     <button onClick={() => toggleStatus(u.id)} className="text-indigo-600 hover:text-indigo-800 text-xs font-semibold uppercase tracking-wide">
                       {u.isActive ? 'Deactivate' : 'Activate'}
                     </button>
                   )}
                 </td>
               </tr>
             ))}
           </tbody>
        </table>
      </Card>
    </div>
  );
};
