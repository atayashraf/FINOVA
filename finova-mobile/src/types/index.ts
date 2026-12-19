// ─── User ──────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  currency: string;
  biometricEnabled: boolean;
  avatar?: string;
  createdAt: string;
}

// ─── Auth ──────────────────────────────────────────────────────────
export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

// ─── Transaction ───────────────────────────────────────────────────
export type TransactionType = 'income' | 'expense';

export interface Transaction {
  _id: string;
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string;
  createdAt: string;
}

export interface CreateTransactionPayload {
  type: TransactionType;
  amount: number;
  category: string;
  note?: string;
  date?: string;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

// ─── Summary ───────────────────────────────────────────────────────
export interface Summary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  transactionCount: number;
}

// ─── Analytics ─────────────────────────────────────────────────────
export interface MonthlyData {
  month: number;
  income: number;
  expense: number;
}

export interface CategoryData {
  category: string;
  type: TransactionType;
  total: number;
  count: number;
}

export interface Insights {
  spendingChange: number | null;
  message: string;
}

export interface Analytics {
  year: number;
  monthly: MonthlyData[];
  categories: CategoryData[];
  insights: Insights;
}

// ─── Budgets ───────────────────────────────────────────────────────
export interface BudgetItem {
  category: string;
  limit: number | null;
  spent: number;
  remaining: number | null;
  percent: number | null;
}

export interface BudgetOverview {
  month: number;
  year: number;
  budgets: BudgetItem[];
  totals: {
    limit: number;
    spent: number;
    remaining: number;
    overBudgetCount: number;
  };
}

// ─── Navigation ────────────────────────────────────────────────────
export type RootStackParamList = {
  Splash: undefined;
  Login: undefined;
  Register: undefined;
  Main: undefined;
  // Pass a transaction to open the form in edit mode.
  AddTransaction: { transaction?: Transaction } | undefined;
  Web3: undefined;
  Budgets: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Transactions: undefined;
  Analytics: undefined;
  Profile: undefined;
};
