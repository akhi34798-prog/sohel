
export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF'
}

export enum TransactionType {
  IN = 'IN', // Purchase
  OUT = 'OUT', // Sale
  RETURN = 'RETURN', // Customer Return
  DAMAGE = 'DAMAGE' // Wasted/Destroyed
}

export interface User {
  id: string;
  username: string;
  password?: string; // Simple auth
  role: UserRole;
  isActive: boolean;
  name: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  address: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  unit?: string; // Optional
  imageUrl?: string; // Product Image
  rate: number; // Selling Price
  purchaseRate: number; // Cost Price
  openingStock: number;
  currentStock: number;
}

export interface Transaction {
  id: string;
  date: string; // ISO Date string
  type: TransactionType;
  productId: string;
  productName: string; // Snapshot for reports
  quantity: number;
  unitPrice: number; // Price at moment of transaction
  total: number;
  supplierId?: string; // For IN
  supplierName?: string;
  notes?: string;
  performedBy: string; // User ID
}

export interface AppState {
  users: User[];
  products: Product[];
  transactions: Transaction[];
  suppliers: Supplier[];
  currentUser: User | null;
}
