import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { COLORS, SIZES } from '../constants';
import { Transaction } from '../types';
import { formatCurrency, formatRelativeTime } from '../utils/helpers';

interface TransactionItemProps {
  transaction: Transaction;
  currency?: string;
  onDelete?: (id: string) => void;
  onPress?: (transaction: Transaction) => void;
}

const TransactionItem: React.FC<TransactionItemProps> = ({
  transaction,
  currency = 'USD',
  onDelete,
  onPress,
}) => {
  const isIncome = transaction.type === 'income';

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => onDelete?.(transaction._id),
        },
      ]
    );
  }, [transaction._id, onDelete]);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress ? () => onPress(transaction) : undefined}
      onLongPress={handleDelete}
      accessibilityHint="Tap to edit, long-press to delete"
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: isIncome ? '#E8F5E9' : '#FFEBEE' },
        ]}
      >
        <Text style={styles.iconText}>{isIncome ? '↗' : '↘'}</Text>
      </View>

      <View style={styles.details}>
        <Text style={styles.category}>{transaction.category}</Text>
        <Text style={styles.note} numberOfLines={1}>
          {transaction.note || formatRelativeTime(transaction.date)}
        </Text>
      </View>

      <View style={styles.amountContainer}>
        <Text
          style={[
            styles.amount,
            { color: isIncome ? COLORS.income : COLORS.expense },
          ]}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(transaction.amount, currency)}
        </Text>
        <Text style={styles.date}>
          {formatRelativeTime(transaction.date)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SIZES.padding,
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 20,
  },
  details: {
    flex: 1,
  },
  category: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  note: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amountContainer: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: SIZES.base,
    fontWeight: '700',
  },
  date: {
    fontSize: SIZES.xs,
    color: COLORS.textLight,
    marginTop: 2,
  },
});

export default React.memo(TransactionItem);
