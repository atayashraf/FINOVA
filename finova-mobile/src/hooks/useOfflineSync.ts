import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { STORAGE_KEYS } from '../constants';
import { CreateTransactionPayload } from '../types';
import transactionService from '../services/transaction.service';

type PendingTransaction = CreateTransactionPayload & {
  offlineId: string;
  savedAt: string;
};

const readPending = async (): Promise<PendingTransaction[]> => {
  const stored = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_TRANSACTIONS);
  return stored ? JSON.parse(stored) : [];
};

let syncInFlight: Promise<number | undefined> | null = null;

/** Uploads queued transactions; returns how many are still pending. */
const runSync = async (): Promise<number | undefined> => {
  try {
    const pending = await readPending();
    if (pending.length === 0) return 0;

    const synced = new Set<string>();
    for (const transaction of pending) {
      try {
        const { offlineId, savedAt, ...payload } = transaction;
        await transactionService.create(payload);
        synced.add(offlineId);
      } catch {
        // Leave it queued and retry on the next sync.
      }
    }

    // Re-read so items queued while we were uploading are not lost.
    const remaining = (await readPending()).filter(
      (t) => !synced.has(t.offlineId)
    );
    await AsyncStorage.setItem(
      STORAGE_KEYS.OFFLINE_TRANSACTIONS,
      JSON.stringify(remaining)
    );
    return remaining.length;
  } catch (error) {
    console.error('Sync failed:', error);
    return undefined;
  }
};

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
          offlineId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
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
  // Several screens mount this hook; a shared in-flight promise ensures
  // only one sync runs at a time, so queued items are never posted twice.
  const syncPendingTransactions = useCallback(async () => {
    if (!syncInFlight) {
      syncInFlight = runSync().finally(() => {
        syncInFlight = null;
      });
    }
    setIsSyncing(true);
    try {
      const remaining = await syncInFlight;
      if (remaining !== undefined) setPendingCount(remaining);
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
