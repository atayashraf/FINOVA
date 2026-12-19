import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import budgetService from '../../services/budget.service';
import { useAuth } from '../../context/AuthContext';
import { BudgetItem, BudgetOverview } from '../../types';
import { COLORS, SIZES, CATEGORIES, MONTH_NAMES, CURRENCY_SYMBOLS } from '../../constants';
import { formatCurrency } from '../../utils/helpers';
import { TransactionSkeleton } from '../../components/SkeletonLoader';
import LoadingSpinner from '../../components/LoadingSpinner';

const categoryColor = (category: string) =>
  CATEGORIES.EXPENSE.find((c) => c.label === category)?.color ?? COLORS.textLight;

/** Green under 80%, amber 80–100%, red when over budget. */
const progressColor = (percent: number) => {
  if (percent > 100) return COLORS.expense;
  if (percent >= 80) return COLORS.warning;
  return COLORS.income;
};

/**
 * Budgets — set a monthly spending limit per expense category and see
 * how much of it has been used this month.
 */
const BudgetsScreen: React.FC = () => {
  const { user } = useAuth();
  const currency = user?.currency || 'USD';
  const symbol = CURRENCY_SYMBOLS[currency] || '$';

  const [overview, setOverview] = useState<BudgetOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [limitText, setLimitText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const loadedOnce = useRef(false);

  const load = useCallback(async (refresh = false) => {
    try {
      if (refresh) setIsRefreshing(true);
      const data = await budgetService.getAll();
      setOverview(data);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to load budgets');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(loadedOnce.current);
      loadedOnce.current = true;
    }, [load])
  );

  const startEditing = useCallback((item: BudgetItem) => {
    setEditingCategory(item.category);
    setLimitText(item.limit ? String(item.limit) : '');
  }, []);

  const cancelEditing = useCallback(() => {
    setEditingCategory(null);
    setLimitText('');
  }, []);

  const saveLimit = useCallback(async () => {
    if (!editingCategory) return;
    const limit = parseFloat(limitText);
    if (!Number.isFinite(limit) || limit <= 0) {
      Alert.alert('Invalid amount', 'Enter a limit greater than 0.');
      return;
    }
    try {
      setIsSaving(true);
      await budgetService.set(editingCategory, limit);
      cancelEditing();
      await load();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save budget');
    } finally {
      setIsSaving(false);
    }
  }, [editingCategory, limitText, cancelEditing, load]);

  const removeLimit = useCallback(
    (category: string) => {
      Alert.alert('Remove budget', `Stop tracking a limit for ${category}?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await budgetService.remove(category);
              cancelEditing();
              await load();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to remove budget');
            }
          },
        },
      ]);
    },
    [cancelEditing, load]
  );

  if (isLoading && !overview) {
    return <TransactionSkeleton />;
  }

  const totals = overview?.totals;
  const hasAnyBudget = !!totals && totals.limit > 0;
  const totalPercent = hasAnyBudget
    ? Math.round((totals!.spent / totals!.limit) * 100)
    : 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => load(true)}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* ─── Monthly overview ───────────────────────────────────────── */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            {overview ? `${MONTH_NAMES[overview.month - 1]} ${overview.year}` : ''}
          </Text>
          {hasAnyBudget ? (
            <>
              <Text style={styles.summaryValue}>
                {formatCurrency(totals!.spent, currency)}
                <Text style={styles.summaryOf}>
                  {' '}of {formatCurrency(totals!.limit, currency)}
                </Text>
              </Text>
              <View style={styles.summaryTrack}>
                <View
                  style={[
                    styles.summaryFill,
                    { width: `${Math.min(totalPercent, 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.summaryNote}>
                {totals!.remaining >= 0
                  ? `${formatCurrency(totals!.remaining, currency)} left to spend`
                  : `${formatCurrency(totals!.remaining, currency)} over budget`}
                {totals!.overBudgetCount > 0
                  ? ` · ${totals!.overBudgetCount} categor${totals!.overBudgetCount === 1 ? 'y' : 'ies'} over`
                  : ''}
              </Text>
            </>
          ) : (
            <Text style={styles.summaryNote}>
              Tap a category below to set a monthly spending limit.
            </Text>
          )}
        </View>

        {/* ─── Categories ─────────────────────────────────────────────── */}
        {overview?.budgets.map((item) => {
          const isEditingRow = editingCategory === item.category;
          const percent = item.percent ?? 0;

          return (
            <TouchableOpacity
              key={item.category}
              style={styles.row}
              activeOpacity={0.8}
              onPress={() => !isEditingRow && startEditing(item)}
            >
              <View style={styles.rowHeader}>
                <View
                  style={[styles.dot, { backgroundColor: categoryColor(item.category) }]}
                />
                <Text style={styles.category}>{item.category}</Text>
                <Text style={styles.amounts}>
                  {formatCurrency(item.spent, currency)}
                  {item.limit !== null
                    ? ` / ${formatCurrency(item.limit, currency)}`
                    : ''}
                </Text>
              </View>

              {item.limit !== null ? (
                <>
                  <View style={styles.track}>
                    <View
                      style={[
                        styles.fill,
                        {
                          width: `${Math.min(percent, 100)}%`,
                          backgroundColor: progressColor(percent),
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.status,
                      percent > 100 && { color: COLORS.expense, fontWeight: '600' },
                    ]}
                  >
                    {item.remaining! >= 0
                      ? `${percent}% used · ${formatCurrency(item.remaining!, currency)} left`
                      : `${percent}% used · ${formatCurrency(item.remaining!, currency)} over`}
                  </Text>
                </>
              ) : (
                !isEditingRow && <Text style={styles.status}>No limit set · tap to add</Text>
              )}

              {isEditingRow && (
                <View style={styles.editor}>
                  <View style={styles.inputWrap}>
                    <Text style={styles.inputSymbol}>{symbol}</Text>
                    <TextInput
                      style={styles.input}
                      value={limitText}
                      onChangeText={(t) =>
                        setLimitText(t.replace(',', '.').replace(/[^0-9.]/g, ''))
                      }
                      placeholder="Monthly limit"
                      placeholderTextColor={COLORS.textLight}
                      keyboardType="decimal-pad"
                      autoFocus
                      onSubmitEditing={saveLimit}
                    />
                  </View>
                  <View style={styles.editorButtons}>
                    {item.limit !== null && (
                      <TouchableOpacity onPress={() => removeLimit(item.category)}>
                        <Text style={styles.removeText}>Remove</Text>
                      </TouchableOpacity>
                    )}
                    <View style={styles.flex} />
                    <TouchableOpacity onPress={cancelEditing} style={styles.cancelButton}>
                      <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={saveLimit}
                      style={styles.saveButton}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <LoadingSpinner size="small" color={COLORS.white} style={styles.spinner} />
                      ) : (
                        <Text style={styles.saveText}>Save</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SIZES.padding, paddingBottom: 40 },

  summaryCard: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusLg,
    padding: SIZES.paddingLg,
    marginBottom: SIZES.padding,
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: SIZES.md,
    fontWeight: '600',
  },
  summaryValue: {
    color: COLORS.white,
    fontSize: SIZES.xxl,
    fontWeight: '800',
    marginTop: 6,
  },
  summaryOf: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: SIZES.base,
    fontWeight: '600',
  },
  summaryTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 12,
    overflow: 'hidden',
  },
  summaryFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.white,
  },
  summaryNote: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: SIZES.sm,
    marginTop: 10,
  },

  row: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    marginBottom: 10,
  },
  rowHeader: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  category: {
    flex: 1,
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  amounts: { fontSize: SIZES.md, color: COLORS.text, fontWeight: '600' },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.divider,
    marginTop: 10,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
  status: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 6,
  },

  editor: { marginTop: 12 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 12,
  },
  inputSymbol: {
    fontSize: SIZES.base,
    color: COLORS.textSecondary,
    marginRight: 6,
  },
  input: {
    flex: 1,
    fontSize: SIZES.base,
    color: COLORS.text,
    paddingVertical: 10,
  },
  editorButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  removeText: { color: COLORS.error, fontWeight: '600', fontSize: SIZES.md },
  cancelButton: { paddingHorizontal: 14, paddingVertical: 8 },
  cancelText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: SIZES.md },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 18,
    paddingVertical: 8,
    minWidth: 70,
    alignItems: 'center',
  },
  saveText: { color: COLORS.white, fontWeight: '700', fontSize: SIZES.md },
  spinner: { padding: 0 },
});

export default BudgetsScreen;
