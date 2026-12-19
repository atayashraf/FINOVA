import api from './api';
import {
  Transaction,
  CreateTransactionPayload,
  TransactionListResponse,
  Summary,
  Analytics,
} from '../types';

/**
 * Transaction service — CRUD, summary, analytics
 */
const transactionService = {
  /**
   * Create a new transaction
   */
  create: async (
    payload: CreateTransactionPayload
  ): Promise<{ message: string; transaction: Transaction }> => {
    const { data } = await api.post('/transactions', payload);
    return data;
  },

  /**
   * Get paginated transactions with optional filters
   */
  getAll: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    category?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<TransactionListResponse> => {
    const { data } = await api.get<TransactionListResponse>('/transactions', {
      params,
    });
    return data;
  },

  /**
   * Get financial summary (income, expense, balance)
   */
  getSummary: async (params?: {
    month?: number;
    year?: number;
  }): Promise<Summary> => {
    const { data } = await api.get<Summary>('/transactions/summary', {
      params,
    });
    return data;
  },

  /**
   * Get analytics data (monthly breakdown, category breakdown, insights)
   */
  getAnalytics: async (year?: number): Promise<Analytics> => {
    const { data } = await api.get<Analytics>('/transactions/analytics', {
      params: { year },
    });
    return data;
  },

  /**
   * Edit an existing transaction
   */
  update: async (
    id: string,
    payload: CreateTransactionPayload
  ): Promise<{ message: string; transaction: Transaction }> => {
    const { data } = await api.put(`/transactions/${id}`, payload);
    return data;
  },

  /**
   * Download all transactions as CSV text
   */
  exportCsv: async (params?: {
    type?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<string> => {
    const { data } = await api.get<string>('/transactions/export', {
      params,
      responseType: 'text',
      // Keep axios from trying to JSON-parse the CSV.
      transformResponse: (raw) => raw,
    });
    return data;
  },

  /**
   * Delete a transaction by ID
   */
  delete: async (id: string): Promise<{ message: string }> => {
    const { data } = await api.delete(`/transactions/${id}`);
    return data;
  },
};

export default transactionService;
