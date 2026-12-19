import api from './api';
import { BudgetOverview } from '../types';

/**
 * Budget service — monthly spending limits per expense category
 */
const budgetService = {
  /**
   * Every expense category with its limit (if any) and spending this month
   */
  getAll: async (params?: {
    month?: number;
    year?: number;
  }): Promise<BudgetOverview> => {
    const { data } = await api.get<BudgetOverview>('/budgets', { params });
    return data;
  },

  /**
   * Create or update the monthly limit for a category
   */
  set: async (category: string, limit: number): Promise<void> => {
    await api.put(`/budgets/${encodeURIComponent(category)}`, { limit });
  },

  /**
   * Remove a category's limit
   */
  remove: async (category: string): Promise<void> => {
    await api.delete(`/budgets/${encodeURIComponent(category)}`);
  },
};

export default budgetService;
