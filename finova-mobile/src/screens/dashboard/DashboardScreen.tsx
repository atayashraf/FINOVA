import React, { useMemo, useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import budgetService from '../../services/budget.service';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useAuth } from '../../context/AuthContext';
import { useTransactions } from '../../hooks/useTransactions';
import { COLORS, SIZES, MONTH_NAMES } from '../../constants';
import {
  formatCurrency,
  getGreeting,
} from '../../utils/helpers';
import TransactionItem from '../../components/TransactionItem';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, BudgetItem } from '../../types';

type DashboardScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList>;
};

const screenWidth = Dimensions.get('window').width;

const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const { user } = useAuth();
  const {
    recentTransactions,
    summary,
    isLoading,
    isRefreshing,
    refresh,
    deleteTransaction,
  } = useTransactions();

  const currency = user?.currency || 'USD';

  // ─── Budget alerts (categories at/over 80% this month) ─────────
  const [budgetAlerts, setBudgetAlerts] = useState<BudgetItem[]>([]);
  useFocusEffect(
    useCallback(() => {
      budgetService
        .getAll()
        .then(({ budgets }) =>
          setBudgetAlerts(
            budgets
              .filter((b) => b.percent !== null && b.percent >= 80)
              .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))
          )
        )
        .catch(() => setBudgetAlerts([]));
    }, [])
  );

  // ─── Chart Data (Memoized) ──────────────────────────────────────
  const chartData = useMemo(() => {
    const currentMonth = new Date().getMonth();
    const labels: string[] = [];
    const data: number[] = [];

    for (let i = 5; i >= 0; i--) {
      const monthIndex = (currentMonth - i + 12) % 12;
      labels.push(MONTH_NAMES[monthIndex]);
      data.push(Math.random() * 2000 + 500); // Placeholder - will use real data from analytics
    }

    return {
      labels,
      datasets: [{ data, strokeWidth: 2 }],
    };
  }, []);

  const handleDeleteTransaction = useCallback(
    async (id: string) => {
      try {
        await deleteTransaction(id);
      } catch (error: any) {
        console.error('Delete failed:', error.message);
      }
    },
    [deleteTransaction]
  );

  if (isLoading && !isRefreshing) {
    return <DashboardSkeleton />;
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* ─── Greeting ───────────────────────────────────────────────── */}
      <View style={styles.greetingContainer}>
        <Text style={styles.greeting}>{getGreeting()},</Text>
        <Text style={styles.userName}>{user?.name || 'User'}</Text>
      </View>

      {/* ─── Balance Card ───────────────────────────────────────────── */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={styles.balanceAmount}>
          {formatCurrency(summary.balance, currency)}
        </Text>
        <View style={styles.balanceRow}>
          <View style={styles.balanceItem}>
            <Text style={styles.balanceItemIcon}>↗</Text>
            <View>
              <Text style={styles.balanceItemLabel}>Income</Text>
              <Text style={[styles.balanceItemAmount, { color: '#A8E6CF' }]}>
                {formatCurrency(summary.totalIncome, currency)}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.balanceItem}>
            <Text style={styles.balanceItemIcon}>↘</Text>
            <View>
              <Text style={styles.balanceItemLabel}>Expense</Text>
              <Text style={[styles.balanceItemAmount, { color: '#FFB3B3' }]}>
                {formatCurrency(summary.totalExpense, currency)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* ─── Budget Alerts ──────────────────────────────────────────── */}
      {budgetAlerts.length > 0 && (
        <TouchableOpacity
          style={styles.budgetAlert}
          onPress={() => navigation.navigate('Budgets')}
          activeOpacity={0.8}
        >
          <Text style={styles.budgetAlertTitle}>
            {budgetAlerts.some((b) => (b.percent ?? 0) > 100)
              ? '⚠️ Over budget'
              : '⚠️ Close to budget limit'}
          </Text>
          {budgetAlerts.slice(0, 3).map((b) => (
            <Text key={b.category} style={styles.budgetAlertText}>
              {b.category}: {formatCurrency(b.spent, currency)} of{' '}
              {formatCurrency(b.limit ?? 0, currency)} ({b.percent}%)
            </Text>
          ))}
          <Text style={styles.budgetAlertLink}>View budgets →</Text>
        </TouchableOpacity>
      )}

      {/* ─── Spending Overview Chart ────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Spending Overview</Text>
        <View style={styles.chartCard}>
          <LineChart
            data={chartData}
            width={screenWidth - 64}
            height={200}
            chartConfig={{
              backgroundColor: COLORS.white,
              backgroundGradientFrom: COLORS.white,
              backgroundGradientTo: COLORS.white,
              decimalPlaces: 0,
              color: (opacity = 1) => `rgba(108, 92, 231, ${opacity})`,
              labelColor: (opacity = 1) =>
                `rgba(99, 110, 114, ${opacity})`,
              style: { borderRadius: 16 },
              propsForDots: {
                r: '4',
                strokeWidth: '2',
                stroke: COLORS.primary,
              },
              propsForBackgroundLines: {
                strokeDasharray: '',
                stroke: COLORS.divider,
                strokeWidth: 1,
              },
            }}
            bezier
            style={styles.chart}
            withInnerLines={false}
            withOuterLines={false}
          />
        </View>
      </View>

      {/* ─── Recent Transactions ────────────────────────────────────── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity>
            <Text style={styles.seeAllText}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyText}>No transactions yet</Text>
            <Text style={styles.emptySubtext}>
              Add your first transaction to get started
            </Text>
          </View>
        ) : (
          recentTransactions.map((transaction) => (
            <TransactionItem
              key={transaction._id}
              transaction={transaction}
              currency={currency}
              onDelete={handleDeleteTransaction}
              onPress={(t) => navigation.navigate('AddTransaction', { transaction: t })}
            />
          ))
        )}
      </View>

      {/* ─── Quick Add Button ───────────────────────────────────────── */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate('AddTransaction')}
        activeOpacity={0.8}
      >
        <Text style={styles.addButtonText}>+ Add Transaction</Text>
      </TouchableOpacity>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  budgetAlert: {
    marginHorizontal: SIZES.padding,
    marginTop: SIZES.padding,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    backgroundColor: '#FFF4E5',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  budgetAlertTitle: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  budgetAlertText: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  budgetAlertLink: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 8,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  greetingContainer: {
    padding: SIZES.paddingLg,
    paddingBottom: 0,
  },
  greeting: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
  },
  userName: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },

  // Balance Card
  balanceCard: {
    margin: SIZES.paddingLg,
    padding: SIZES.paddingLg,
    backgroundColor: COLORS.darkBackground,
    borderRadius: SIZES.radiusXl,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  balanceLabel: {
    fontSize: SIZES.md,
    color: 'rgba(255,255,255,0.7)',
  },
  balanceAmount: {
    fontSize: SIZES.title,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    alignItems: 'center',
  },
  balanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  balanceItemIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  balanceItemLabel: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  balanceItemAmount: {
    fontSize: SIZES.lg,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginHorizontal: 16,
  },

  // Sections
  section: {
    paddingHorizontal: SIZES.paddingLg,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.primary,
    marginBottom: 12,
  },

  // Chart
  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.padding,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  chart: {
    borderRadius: SIZES.radiusLg,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radiusLg,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  emptySubtext: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },

  // Add Button
  addButton: {
    marginHorizontal: SIZES.paddingLg,
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  addButtonText: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default DashboardScreen;
