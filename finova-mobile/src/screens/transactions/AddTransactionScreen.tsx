import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import transactionService from '../../services/transaction.service';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { transactionSchema } from '../../utils/validation';
import { COLORS, SIZES, CATEGORIES } from '../../constants';
import { RootStackParamList, CreateTransactionPayload, TransactionType } from '../../types';
import LoadingSpinner from '../../components/LoadingSpinner';

type AddTransactionScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'AddTransaction'>;
};

const AddTransactionScreen: React.FC<AddTransactionScreenProps> = ({
  navigation,
}) => {
  const [selectedType, setSelectedType] = useState<TransactionType>('expense');
  const [isLoading, setIsLoading] = useState(false);
  const { isOnline, saveOffline } = useOfflineSync();

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateTransactionPayload>({
    resolver: yupResolver(transactionSchema) as any,
    defaultValues: {
      type: 'expense',
      amount: 0,
      category: '',
      note: '',
    },
  });

  const watchCategory = watch('category');

  const handleTypeChange = useCallback(
    (type: TransactionType) => {
      setSelectedType(type);
      setValue('type', type);
      setValue('category', ''); // Reset category when type changes
    },
    [setValue]
  );

  const categories =
    selectedType === 'expense' ? CATEGORIES.EXPENSE : CATEGORIES.INCOME;

  const onSubmit = async (data: CreateTransactionPayload) => {
    try {
      setIsLoading(true);

      if (!isOnline) {
        const saved = await saveOffline(data);
        if (saved) {
          Alert.alert(
            'Saved Offline',
            'Transaction will sync when you are back online.',
            [{ text: 'OK', onPress: () => navigation.goBack() }]
          );
        }
        return;
      }

      await transactionService.create({
        ...data,
        date: new Date().toISOString(),
      });

      Alert.alert('Success', 'Transaction added successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to add transaction');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Offline Banner */}
        {!isOnline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>
              📡 You're offline. Transaction will be saved locally.
            </Text>
          </View>
        )}

        {/* Type Selector */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              selectedType === 'expense' && styles.typeButtonActiveExpense,
            ]}
            onPress={() => handleTypeChange('expense')}
          >
            <Text
              style={[
                styles.typeButtonText,
                selectedType === 'expense' && styles.typeButtonTextActive,
              ]}
            >
              Expense
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              selectedType === 'income' && styles.typeButtonActiveIncome,
            ]}
            onPress={() => handleTypeChange('income')}
          >
            <Text
              style={[
                styles.typeButtonText,
                selectedType === 'income' && styles.typeButtonTextActive,
              ]}
            >
              Income
            </Text>
          </TouchableOpacity>
        </View>

        {/* Amount Input */}
        <View style={styles.amountContainer}>
          <Text style={styles.currencySymbol}>$</Text>
          <Controller
            control={control}
            name="amount"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.amountInput}
                placeholder="0.00"
                placeholderTextColor={COLORS.textLight}
                keyboardType="decimal-pad"
                onChangeText={(text) => onChange(parseFloat(text) || 0)}
                value={value ? String(value) : ''}
              />
            )}
          />
        </View>
        {errors.amount && (
          <Text style={styles.errorText}>{errors.amount.message}</Text>
        )}

        {/* Category Grid */}
        <Text style={styles.label}>Category</Text>
        <View style={styles.categoryGrid}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.label}
              style={[
                styles.categoryButton,
                { borderColor: cat.color },
                watchCategory === cat.label && {
                  backgroundColor: cat.color + '20',
                  borderWidth: 2,
                },
              ]}
              onPress={() => setValue('category', cat.label)}
            >
              <View
                style={[
                  styles.categoryDot,
                  { backgroundColor: cat.color },
                ]}
              />
              <Text style={styles.categoryLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {errors.category && (
          <Text style={styles.errorText}>{errors.category.message}</Text>
        )}

        {/* Note Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Note (optional)</Text>
          <Controller
            control={control}
            name="note"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.noteInput}
                placeholder="Add a note..."
                placeholderTextColor={COLORS.textLight}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value || ''}
              />
            )}
          />
          {errors.note && (
            <Text style={styles.errorText}>{errors.note.message}</Text>
          )}
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            {
              backgroundColor:
                selectedType === 'expense' ? COLORS.expense : COLORS.income,
            },
          ]}
          onPress={handleSubmit(onSubmit)}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <LoadingSpinner size="small" color={COLORS.white} />
          ) : (
            <Text style={styles.submitButtonText}>
              {selectedType === 'expense' ? 'Add Expense' : 'Add Income'}
            </Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SIZES.paddingLg,
  },
  offlineBanner: {
    backgroundColor: COLORS.warning + '20',
    padding: 12,
    borderRadius: SIZES.radiusSm,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
  },
  offlineBannerText: {
    fontSize: SIZES.sm,
    color: COLORS.text,
  },

  // Type Selector
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: 4,
    marginBottom: 24,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: SIZES.radiusSm,
    alignItems: 'center',
  },
  typeButtonActiveExpense: {
    backgroundColor: COLORS.expense,
  },
  typeButtonActiveIncome: {
    backgroundColor: COLORS.income,
  },
  typeButtonText: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  typeButtonTextActive: {
    color: COLORS.white,
  },

  // Amount
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  currencySymbol: {
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.text,
    marginRight: 4,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: '800',
    color: COLORS.text,
    minWidth: 100,
    textAlign: 'center',
  },

  // Categories
  label: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 12,
    marginTop: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: SIZES.radiusXl,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  categoryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  categoryLabel: {
    fontSize: SIZES.md,
    color: COLORS.text,
    fontWeight: '500',
  },

  // Note
  inputGroup: {
    marginTop: 8,
    marginBottom: 24,
  },
  noteInput: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    fontSize: SIZES.base,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 80,
  },

  errorText: {
    fontSize: SIZES.sm,
    color: COLORS.error,
    marginBottom: 8,
  },

  // Submit
  submitButton: {
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  submitButtonText: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default AddTransactionScreen;
