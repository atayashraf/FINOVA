import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { STORAGE_KEYS } from '../constants';
import { CreateTransactionPayload } from '../types';
import transactionService from '../services/transaction.service';

/**
 * Custom hook for offline-first transaction support.
 * Queues transactions when offline and syncs when connection is restored.
 */
export const useOfflineSync = () => {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // ─── Monitor network status ──────────────────────────────────────
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      const connected = state.isConnected ?? false;
      setIsOnline(connected);

      if (connected) {
        syncPendingTransactions();
      }
    });

    // Check initial pending count
    loadPendingCount();

    return () => unsubscribe();
  }, []);

  // ─── Load pending transaction count ──────────────────────────────
  const loadPendingCount = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(
        STORAGE_KEYS.OFFLINE_TRANSACTIONS
      );
      const pending = stored ? JSON.parse(stored) : [];
      setPendingCount(pending.length);
    } catch {
      setPendingCount(0);
    }
  }, []);

  // ─── Save transaction offline ────────────────────────────────────
  const saveOffline = useCallback(
    async (transaction: CreateTransactionPayload) => {
      try {
        const stored = await AsyncStorage.getItem(
          STORAGE_KEYS.OFFLINE_TRANSACTIONS
        );
        const pending = stored ? JSON.parse(stored) : [];

        pending.push({
          ...transaction,
          offlineId: Date.now().toString(),
          savedAt: new Date().toISOString(),
        });

        await AsyncStorage.setItem(
          STORAGE_KEYS.OFFLINE_TRANSACTIONS,
          JSON.stringify(pending)
        );

        setPendingCount(pending.length);
        return true;
      } catch (error) {
        console.error('Failed to save offline:', error);
        return false;
      }
    },
    []
  );

  // ─── Sync pending transactions ───────────────────────────────────
  const syncPendingTransactions = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem(
        STORAGE_KEYS.OFFLINE_TRANSACTIONS
      );
      const pending = stored ? JSON.parse(stored) : [];

      if (pending.length === 0) return;

      setIsSyncing(true);

      const failed: any[] = [];

      for (const transaction of pending) {
        try {
          const { offlineId, savedAt, ...payload } = transaction;
          await transactionService.create(payload);
        } catch {
          failed.push(transaction);
        }
      }

      // Keep only failed transactions
      await AsyncStorage.setItem(
        STORAGE_KEYS.OFFLINE_TRANSACTIONS,
        JSON.stringify(failed)
      );

      setPendingCount(failed.length);
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    saveOffline,
    syncPendingTransactions,
  };
};
