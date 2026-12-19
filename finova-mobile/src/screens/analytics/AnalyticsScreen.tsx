import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { BarChart, PieChart } from 'react-native-chart-kit';
import transactionService from '../../services/transaction.service';
import { COLORS, SIZES, MONTH_NAMES } from '../../constants';
import { Analytics, CategoryData } from '../../types';
import { formatCurrency, getCategoryColor } from '../../utils/helpers';
import { DashboardSkeleton } from '../../components/SkeletonLoader';
import { useAuth } from '../../context/AuthContext';
import { useFocusEffect } from '@react-navigation/native';

const screenWidth = Dimensions.get('window').width;

const AnalyticsScreen: React.FC = () => {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const analyticsLoaded = useRef(false);
  const { user } = useAuth();
  const currency = user?.currency || 'USD';

  const fetchAnalytics = useCallback(async (refresh = false) => {
    try {
      if (refresh) setIsRefreshing(true);
      else setIsLoading(true);

      const data = await transactionService.getAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Reload whenever the tab is shown, so newly added transactions appear.
  useFocusEffect(
    useCallback(() => {
      fetchAnalytics(analyticsLoaded.current);
      analyticsLoaded.current = true;
    }, [fetchAnalytics])
  );

  // ─── Monthly Bar Chart Data (Memoized) ──────────────────────────
  const barChartData = useMemo(() => {
    if (!analytics) return null;

    const currentMonth = new Date().getMonth();
    const startMonth = Math.max(0, currentMonth - 5);
    const months = analytics.monthly.slice(startMonth, currentMonth + 1);

    return {
      labels: months.map((m) => MONTH_NAMES[m.month - 1]),
      datasets: [
        {
          data: months.map((m) => m.expense || 0),
        },
      ],
    };
  }, [analytics]);

  // ─── Pie Chart Data (Memoized) ──────────────────────────────────
  const pieChartData = useMemo(() => {
    if (!analytics) return [];

    const expenseCategories = analytics.categories
      .filter((c: CategoryData) => c.type === 'expense')
      .slice(0, 6)
      .map((c: CategoryData) => ({
        name: c.category,
        amount: c.total,
        color: getCategoryColor(c.category),
        legendFontColor: COLORS.textSecondary,
        legendFontSize: 12,
      }));

    return expenseCategories;
  }, [analytics]);

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => fetchAnalytics(true)}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* ─── Insights Card ──────────────────────────────────────────── */}
      {analytics?.insights && (
        <View style={styles.insightCard}>
          <Text style={styles.insightIcon}>💡</Text>
          <Text style={styles.insightText}>
            {analytics.insights.message}
          </Text>
          {analytics.insights.spendingChange !== null && (
            <View
              style={[
                styles.changeBadge,
                {
                  backgroundColor:
                    analytics.insights.spendingChange > 0
                      ? COLORS.expense + '20'
                      : COLORS.income + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.changeText,
                  {
                    color:
                      analytics.insights.spendingChange > 0
                        ? COLORS.expense
                        : COLORS.income,
                  },
                ]}
              >
                {analytics.insights.spendingChange > 0 ? '↑' : '↓'}{' '}
                {Math.abs(analytics.insights.spendingChange)}%
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ─── Monthly Spending Chart ─────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Monthly Spending</Text>
        <View style={styles.chartCard}>
          {barChartData && barChartData.datasets[0].data.some((d) => d > 0) ? (
            <BarChart
              data={barChartData}
              width={screenWidth - 64}
              height={220}
              yAxisLabel="$"
              yAxisSuffix=""
              chartConfig={{
                backgroundColor: COLORS.white,
                backgroundGradientFrom: COLORS.white,
                backgroundGradientTo: COLORS.white,
                decimalPlaces: 0,
                color: (opacity = 1) =>
                  `rgba(108, 92, 231, ${opacity})`,
                labelColor: (opacity = 1) =>
                  `rgba(99, 110, 114, ${opacity})`,
                barPercentage: 0.6,
                propsForBackgroundLines: {
                  strokeDasharray: '',
                  stroke: COLORS.divider,
                },
              }}
              style={styles.chart}
              showBarTops={false}
              fromZero
            />
          ) : (
            <View style={styles.noData}>
              <Text style={styles.noDataText}>
                No spending data available yet
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* ─── Category Breakdown ─────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Expense by Category</Text>
        <View style={styles.chartCard}>
          {pieChartData.length > 0 ? (
            <PieChart
              data={pieChartData}
              width={screenWidth - 64}
              height={220}
              chartConfig={{
                color: (opacity = 1) =>
                  `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          ) : (
            <View style={styles.noData}>
              <Text style={styles.noDataText}>
                No category data available yet
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* ─── Category List ──────────────────────────────────────────── */}
      {analytics && analytics.categories.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Categories</Text>
          {analytics.categories
            .filter((c) => c.type === 'expense')
            .slice(0, 5)
            .map((cat, index) => (
              <View key={`${cat.category}-${index}`} style={styles.categoryRow}>
                <View style={styles.categoryLeft}>
                  <View
                    style={[
                      styles.categoryDot,
                      { backgroundColor: getCategoryColor(cat.category) },
                    ]}
                  />
                  <View>
                    <Text style={styles.categoryName}>{cat.category}</Text>
                    <Text style={styles.categoryCount}>
                      {cat.count} transaction{cat.count !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
                <Text style={styles.categoryAmount}>
                  {formatCurrency(cat.total, currency)}
                </Text>
              </View>
            ))}
        </View>
      )}

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Insights
  insightCard: {
    margin: SIZES.paddingLg,
    padding: SIZES.padding,
    backgroundColor: COLORS.primary + '10',
    borderRadius: SIZES.radiusLg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  insightIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  insightText: {
    flex: 1,
    fontSize: SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },
  changeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SIZES.radiusXl,
    marginTop: 8,
  },
  changeText: {
    fontSize: SIZES.sm,
    fontWeight: '700',
  },

  // Sections
  section: {
    paddingHorizontal: SIZES.paddingLg,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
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
  noData: {
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataText: {
    fontSize: SIZES.md,
    color: COLORS.textLight,
  },

  // Category List
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    marginBottom: 8,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  categoryName: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  categoryCount: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  categoryAmount: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.expense,
  },
});

export default AnalyticsScreen;
