
import { AppState, UserRole, User, Product, Transaction, Supplier, TransactionType } from "../types";

const STORAGE_KEY = 'smart_stock_app_v1';

const DEMO_USERS: User[] = [
  { id: '1', username: 'admin', password: '123', role: UserRole.ADMIN, name: 'Super Admin', isActive: true },
  { id: '2', username: 'staff', password: '123', role: UserRole.STAFF, name: 'Sales Staff', isActive: true },
];

const DEMO_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'Global Trading Co.', phone: '01711000000', address: 'Dhaka, Bangladesh' },
  { id: 's2', name: 'Best Electronics', phone: '01911000000', address: 'Chittagong, Bangladesh' },
];

const DEMO_PRODUCTS: Product[] = [
  { 
    id: 'p1', 
    name: 'Basmati Rice', 
    category: 'Grocery', 
    rate: 120, 
    purchaseRate: 100, 
    openingStock: 500, 
    currentStock: 450,
    imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=200&q=80'
  },
  { 
    id: 'p2', 
    name: 'Soybean Oil', 
    category: 'Grocery', 
    rate: 180, 
    purchaseRate: 160, 
    openingStock: 200, 
    currentStock: 20,
    imageUrl: 'https://images.unsplash.com/photo-1474979266404-7caddbedcd45?auto=format&fit=crop&w=200&q=80'
  },
  { 
    id: 'p3', 
    name: 'LED Bulb 12W', 
    category: 'Electronics', 
    rate: 350, 
    purchaseRate: 280, 
    openingStock: 100, 
    currentStock: 95,
    imageUrl: 'https://images.unsplash.com/photo-1550989460-0adf9ea622e2?auto=format&fit=crop&w=200&q=80'
  },
];

const DEMO_TRANSACTIONS: Transaction[] = [
  { id: 't1', date: new Date().toISOString(), type: TransactionType.OUT, productId: 'p1', productName: 'Basmati Rice', quantity: 50, unitPrice: 120, total: 6000, performedBy: '2' },
  { id: 't2', date: new Date().toISOString(), type: TransactionType.OUT, productId: 'p3', productName: 'LED Bulb 12W', quantity: 5, unitPrice: 350, total: 1750, performedBy: '2' },
];

const getInitialState = (): AppState => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }
  return {
    users: DEMO_USERS,
    products: DEMO_PRODUCTS,
    transactions: DEMO_TRANSACTIONS,
    suppliers: DEMO_SUPPLIERS,
    currentUser: null
  };
};

export const loadState = (): AppState => {
  return getInitialState();
};

export const saveState = (state: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const resetData = (): AppState => {
  localStorage.removeItem(STORAGE_KEY);
  return {
    users: DEMO_USERS,
    products: DEMO_PRODUCTS,
    transactions: DEMO_TRANSACTIONS,
    suppliers: DEMO_SUPPLIERS,
    currentUser: null
  };
};
