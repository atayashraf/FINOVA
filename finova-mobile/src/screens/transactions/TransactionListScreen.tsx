import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTransactions } from '../../hooks/useTransactions';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SIZES } from '../../constants';
import { RootStackParamList, Transaction } from '../../types';
import TransactionItem from '../../components/TransactionItem';
import { TransactionSkeleton } from '../../components/SkeletonLoader';
import LoadingSpinner from '../../components/LoadingSpinner';

type TransactionListScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const TransactionListScreen: React.FC<TransactionListScreenProps> = ({
  navigation,
}) => {
  const { user } = useAuth();
  const {
    transactions,
    isLoading,
    isRefreshing,
    hasMore,
    refresh,
    loadMore,
    deleteTransaction,
  } = useTransactions();

  const currency = user?.currency || 'USD';

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteTransaction(id);
      } catch (error: any) {
        console.error('Delete failed:', error.message);
      }
    },
    [deleteTransaction]
  );

  const handleEdit = useCallback(
    (transaction: Transaction) =>
      navigation.navigate('AddTransaction', { transaction }),
    [navigation]
  );

  const renderItem = useCallback(
    ({ item }: { item: Transaction }) => (
      <TransactionItem
        transaction={item}
        currency={currency}
        onDelete={handleDelete}
        onPress={handleEdit}
      />
    ),
    [currency, handleDelete, handleEdit]
  );

  const keyExtractor = useCallback(
    (item: Transaction) => item._id,
    []
  );

  const renderFooter = useCallback(() => {
    if (!hasMore) return null;
    return <LoadingSpinner size="small" />;
  }, [hasMore]);

  const renderEmpty = useCallback(
    () => (
      <View style={styles.emptyState}>
        <Text style={styles.emptyIcon}>💰</Text>
        <Text style={styles.emptyTitle}>No Transactions</Text>
        <Text style={styles.emptySubtext}>
          Start tracking your income and expenses
        </Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('AddTransaction')}
        >
          <Text style={styles.addButtonText}>Add First Transaction</Text>
        </TouchableOpacity>
      </View>
    ),
    [navigation]
  );

  if (isLoading && !isRefreshing && transactions.length === 0) {
    return <TransactionSkeleton />;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={transactions}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        // ─── Performance Optimizations ──────────────
        removeClippedSubviews={true}
        maxToRenderPerBatch={15}
        windowSize={10}
        initialNumToRender={10}
        getItemLayout={(_, index) => ({
          length: 80,
          offset: 80 * index,
          index,
        })}
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddTransaction')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SIZES.padding,
    paddingBottom: 80,
  },
  emptyState: {
    alignItems: 'center',
    padding: 60,
    marginTop: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  emptySubtext: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 8,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 20,
  },
  addButtonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: SIZES.base,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  fabText: {
    fontSize: 28,
    color: COLORS.white,
    fontWeight: '600',
    lineHeight: 30,
  },
});

export default TransactionListScreen;
