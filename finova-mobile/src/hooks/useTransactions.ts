import { useState, useCallback, useMemo, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import transactionService from '../services/transaction.service';
import { Transaction, Summary, TransactionListResponse } from '../types';

/**
 * Custom hook for managing transactions with pagination, loading states, and refresh.
 */
export const useTransactions = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    transactionCount: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ─── Fetch Transactions ──────────────────────────────────────────
  const fetchTransactions = useCallback(
    async (
      pageNum: number = 1,
      refresh: boolean = false,
      silent: boolean = false
    ) => {
      try {
        // `silent` refetches in the background without spinners/skeletons.
        if (refresh) setIsRefreshing(true);
        else if (!silent) setIsLoading(true);
        setError(null);

        const response: TransactionListResponse =
          await transactionService.getAll({
            page: pageNum,
            limit: 20,
          });

        if (refresh || pageNum === 1) {
          setTransactions(response.transactions);
        } else {
          setTransactions((prev) => [...prev, ...response.transactions]);
        }

        setPage(pageNum);
        setHasMore(pageNum < response.pagination.pages);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch transactions');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  // ─── Fetch Summary ──────────────────────────────────────────────
  const fetchSummary = useCallback(async () => {
    try {
      const data = await transactionService.getSummary();
      setSummary(data);
    } catch (err: any) {
      console.warn('Failed to fetch summary:', err.message);
    }
  }, []);

  // ─── Load More (Pagination) ──────────────────────────────────────
  const loadMore = useCallback(() => {
    if (!isLoading && hasMore) {
      fetchTransactions(page + 1);
    }
  }, [isLoading, hasMore, page, fetchTransactions]);

  // ─── Refresh ────────────────────────────────────────────────────
  const refresh = useCallback(() => {
    fetchTransactions(1, true);
    fetchSummary();
  }, [fetchTransactions, fetchSummary]);

  // ─── Delete Transaction ──────────────────────────────────────────
  const deleteTransaction = useCallback(
    async (id: string) => {
      try {
        await transactionService.delete(id);
        setTransactions((prev) => prev.filter((t) => t._id !== id));
        fetchSummary(); // Recalculate summary
      } catch (err: any) {
        throw new Error(err.message || 'Failed to delete transaction');
      }
    },
    [fetchSummary]
  );

  // ─── Recent Transactions (for dashboard) ────────────────────────
  const recentTransactions = useMemo(
    () => transactions.slice(0, 5),
    [transactions]
  );

  // ─── Load on focus ──────────────────────────────────────────────
  // First focus shows the skeleton; later focuses (e.g. returning from
  // AddTransaction) refresh silently so new entries appear immediately.
  const hasLoaded = useRef(false);
  useFocusEffect(
    useCallback(() => {
      fetchTransactions(1, false, hasLoaded.current);
      fetchSummary();
      hasLoaded.current = true;
    }, [fetchTransactions, fetchSummary])
  );

  return {
    transactions,
    recentTransactions,
    summary,
    isLoading,
    isRefreshing,
    hasMore,
    error,
    loadMore,
    refresh,
    deleteTransaction,
    fetchTransactions,
    fetchSummary,
  };
};
