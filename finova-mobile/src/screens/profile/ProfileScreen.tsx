import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import transactionService from '../../services/transaction.service';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { RootStackParamList } from '../../types';
import { useBiometric } from '../../hooks/useBiometric';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import authService from '../../services/auth.service';
import { COLORS, SIZES, CURRENCY_SYMBOLS } from '../../constants';
import { formatDate } from '../../utils/helpers';

const ProfileScreen: React.FC = () => {
  const { user, logout, updateUser } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    isBiometricAvailable,
    isBiometricEnabled,
    biometricType,
    toggleBiometric,
  } = useBiometric();
  const { pendingCount, isSyncing, syncPendingTransactions, isOnline } =
    useOfflineSync();

  const [isExporting, setIsExporting] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState(
    user?.currency || 'USD'
  );

  // ─── Toggle Biometric ───────────────────────────────────────────
  const handleBiometricToggle = useCallback(
    async (value: boolean) => {
      const success = await toggleBiometric(value);
      if (success && user) {
        try {
          const { user: updatedUser } = await authService.updateProfile({
            biometricEnabled: value,
          });
          updateUser(updatedUser);
        } catch (error) {
          console.warn('Failed to update biometric preference on server');
        }
      }
    },
    [toggleBiometric, user, updateUser]
  );

  // ─── Change Currency ────────────────────────────────────────────
  const handleCurrencyChange = useCallback(
    async (currency: string) => {
      setSelectedCurrency(currency);
      try {
        const { user: updatedUser } = await authService.updateProfile({
          currency,
        });
        updateUser(updatedUser);
      } catch (error) {
        console.warn('Failed to update currency');
      }
    },
    [updateUser]
  );

  // ─── Logout ─────────────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    Alert.alert('Logout', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  }, [logout]);

  // ─── Export CSV ─────────────────────────────────────────────────
  // Downloads every transaction as a CSV file and opens the share sheet
  // (save to Files/Drive, email, open in Sheets/Excel, ...).
  const handleExport = useCallback(async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'You need an internet connection to export.');
      return;
    }
    try {
      setIsExporting(true);
      const csv = await transactionService.exportCsv();
      const filename = `finova-transactions-${new Date().toISOString().slice(0, 10)}.csv`;

      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
        return;
      }

      const uri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.writeAsStringAsync(uri, csv, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export transactions',
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        Alert.alert('Exported', `Saved to ${uri}`);
      }
    } catch (error: any) {
      Alert.alert('Export failed', error.message || 'Could not export transactions');
    } finally {
      setIsExporting(false);
    }
  }, [isOnline]);

  // ─── Manual Sync ────────────────────────────────────────────────
  const handleSync = useCallback(() => {
    if (!isOnline) {
      Alert.alert('Offline', 'You need an internet connection to sync.');
      return;
    }
    syncPendingTransactions();
  }, [isOnline, syncPendingTransactions]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* ─── Profile Header ─────────────────────────────────────────── */}
      <View style={styles.profileHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </Text>
        </View>
        <Text style={styles.name}>{user?.name || 'User'}</Text>
        <Text style={styles.email}>{user?.email || ''}</Text>
        <Text style={styles.memberSince}>
          Member since {user?.createdAt ? formatDate(user.createdAt) : ''}
        </Text>
      </View>

      {/* ─── Security Section ───────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Security</Text>

        {isBiometricAvailable && (
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>
                {biometricType} Login
              </Text>
              <Text style={styles.settingDescription}>
                Use {biometricType} to quickly sign in
              </Text>
            </View>
            <Switch
              value={isBiometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{
                false: COLORS.border,
                true: COLORS.primaryLight,
              }}
              thumbColor={
                isBiometricEnabled ? COLORS.primary : COLORS.textLight
              }
            />
          </View>
        )}
      </View>

      {/* ─── Preferences Section ────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Currency</Text>
            <Text style={styles.settingDescription}>
              Select your preferred currency
            </Text>
          </View>
        </View>

        <View style={styles.currencyGrid}>
          {Object.entries(CURRENCY_SYMBOLS).map(([code, symbol]) => (
            <TouchableOpacity
              key={code}
              style={[
                styles.currencyButton,
                selectedCurrency === code && styles.currencyButtonActive,
              ]}
              onPress={() => handleCurrencyChange(code)}
            >
              <Text
                style={[
                  styles.currencySymbol,
                  selectedCurrency === code && styles.currencyTextActive,
                ]}
              >
                {symbol}
              </Text>
              <Text
                style={[
                  styles.currencyCode,
                  selectedCurrency === code && styles.currencyTextActive,
                ]}
              >
                {code}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ─── Money Section ───────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Money</Text>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => navigation.navigate('Budgets')}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Budgets</Text>
            <Text style={styles.settingDescription}>
              Set monthly spending limits per category
            </Text>
          </View>
          <Text style={styles.settingDescription}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingRow}
          onPress={handleExport}
          disabled={isExporting}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Export Transactions</Text>
            <Text style={styles.settingDescription}>
              {isExporting
                ? 'Preparing CSV…'
                : 'Download all transactions as a CSV spreadsheet'}
            </Text>
          </View>
          <Text style={styles.settingDescription}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ─── Data Section ───────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data</Text>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Offline Transactions</Text>
            <Text style={styles.settingDescription}>
              {pendingCount > 0
                ? `${pendingCount} transaction${pendingCount !== 1 ? 's' : ''} pending sync`
                : 'All data is synced'}
            </Text>
          </View>
          {pendingCount > 0 && (
            <TouchableOpacity
              style={styles.syncButton}
              onPress={handleSync}
              disabled={isSyncing}
            >
              <Text style={styles.syncButtonText}>
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Network Status</Text>
            <Text style={styles.settingDescription}>
              {isOnline ? '🟢 Connected' : '🔴 Offline'}
            </Text>
          </View>
        </View>
      </View>

      {/* ─── Web3 ───────────────────────────────────────────────────── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Web3</Text>
        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => navigation.navigate('Web3')}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Ethereum Wallet</Text>
            <Text style={styles.settingDescription}>
              Create a Sepolia testnet wallet and send test ETH
            </Text>
          </View>
          <Text style={styles.settingDescription}>›</Text>
        </TouchableOpacity>
      </View>

      {/* ─── Logout ─────────────────────────────────────────────────── */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      {/* ─── App Info ───────────────────────────────────────────────── */}
      <View style={styles.appInfo}>
        <Text style={styles.appInfoText}>Finova v1.0.0</Text>
        <Text style={styles.appInfoText}>Smart Personal Finance</Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: SIZES.paddingLg,
    backgroundColor: COLORS.darkBackground,
    borderBottomLeftRadius: SIZES.radiusXl,
    borderBottomRightRadius: SIZES.radiusXl,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.white,
  },
  name: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.white,
  },
  email: {
    fontSize: SIZES.md,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 4,
  },
  memberSince: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 8,
  },

  // Sections
  section: {
    padding: SIZES.paddingLg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },

  // Setting Row
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: SIZES.base,
    fontWeight: '600',
    color: COLORS.text,
  },
  settingDescription: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Currency
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  currencyButton: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    minWidth: 70,
  },
  currencyButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  currencySymbol: {
    fontSize: SIZES.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  currencyCode: {
    fontSize: SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  currencyTextActive: {
    color: COLORS.white,
  },

  // Sync
  syncButton: {
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
  },
  syncButtonText: {
    color: COLORS.primary,
    fontWeight: '600',
    fontSize: SIZES.sm,
  },

  // Logout
  logoutButton: {
    margin: SIZES.paddingLg,
    padding: SIZES.padding,
    borderRadius: SIZES.radius,
    borderWidth: 1.5,
    borderColor: COLORS.error,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.error,
  },

  // App Info
  appInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  appInfoText: {
    fontSize: SIZES.sm,
    color: COLORS.textLight,
  },
});

export default ProfileScreen;
