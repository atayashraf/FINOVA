import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { ethers } from 'ethers';
import { COLORS, SIZES } from '../../constants';
import LoadingSpinner from '../../components/LoadingSpinner';

/**
 * Web3 Screen — Ethereum wallet integration (testnet).
 * Features:
 * - Generate / import wallet
 * - Check ETH balance
 * - Send test transaction
 */
const Web3Screen: React.FC = () => {
  const [wallet, setWallet] = useState<ethers.HDNodeWallet | null>(null);
  const [balance, setBalance] = useState<string>('0');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [txHash, setTxHash] = useState('');

  // Using Sepolia testnet
  const TESTNET_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
  const EXPLORER_URL = 'https://sepolia.etherscan.io';

  // ─── Create New Wallet ──────────────────────────────────────────
  const createWallet = useCallback(() => {
    try {
      const newWallet = ethers.Wallet.createRandom();
      setWallet(newWallet as ethers.HDNodeWallet);
      setBalance('0');
      setTxHash('');

      Alert.alert(
        'Wallet Created!',
        `Address: ${newWallet.address}\n\nIMPORTANT: Save your mnemonic phrase securely!\n\n${(newWallet as ethers.HDNodeWallet).mnemonic?.phrase}`,
        [{ text: 'I Saved It' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create wallet');
    }
  }, []);

  // ─── Check Balance ──────────────────────────────────────────────
  const checkBalance = useCallback(async () => {
    if (!wallet) return;

    try {
      setIsLoading(true);
      const provider = new ethers.JsonRpcProvider(TESTNET_RPC);
      const balanceWei = await provider.getBalance(wallet.address);
      const balanceEth = ethers.formatEther(balanceWei);
      setBalance(parseFloat(balanceEth).toFixed(6));
    } catch (error: any) {
      Alert.alert('Error', 'Failed to fetch balance. Check your connection.');
    } finally {
      setIsLoading(false);
    }
  }, [wallet]);

  // ─── Send Transaction ──────────────────────────────────────────
  const sendTransaction = useCallback(async () => {
    if (!wallet) return;

    if (!recipientAddress || !ethers.isAddress(recipientAddress)) {
      Alert.alert('Error', 'Please enter a valid Ethereum address');
      return;
    }

    if (!sendAmount || parseFloat(sendAmount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    try {
      setIsLoading(true);

      const provider = new ethers.JsonRpcProvider(TESTNET_RPC);
      const connectedWallet = wallet.connect(provider);

      const tx = await connectedWallet.sendTransaction({
        to: recipientAddress,
        value: ethers.parseEther(sendAmount),
      });

      setTxHash(tx.hash);

      Alert.alert(
        'Transaction Sent!',
        `Hash: ${tx.hash}\n\nWaiting for confirmation...`,
        [
          {
            text: 'View on Etherscan',
            onPress: () =>
              Linking.openURL(`${EXPLORER_URL}/tx/${tx.hash}`),
          },
          { text: 'OK' },
        ]
      );

      // Wait for confirmation
      await tx.wait();
      checkBalance();
    } catch (error: any) {
      Alert.alert(
        'Transaction Failed',
        error.message || 'Insufficient funds or network error'
      );
    } finally {
      setIsLoading(false);
    }
  }, [wallet, recipientAddress, sendAmount, checkBalance]);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* ─── Header ─────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.title}>Web3 Wallet</Text>
        <Text style={styles.subtitle}>Ethereum Sepolia Testnet</Text>
      </View>

      {/* ─── Wallet Section ─────────────────────────────────────────── */}
      {!wallet ? (
        <View style={styles.section}>
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🔐</Text>
            <Text style={styles.emptyTitle}>No Wallet Connected</Text>
            <Text style={styles.emptySubtext}>
              Create a new wallet to interact with Ethereum
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={createWallet}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Create New Wallet</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* ─── Wallet Info ───────────────────────────────────────────── */}
          <View style={styles.walletCard}>
            <Text style={styles.walletLabel}>Wallet Address</Text>
            <Text style={styles.walletAddress} selectable>
              {wallet.address}
            </Text>

            <View style={styles.balanceContainer}>
              <Text style={styles.balanceLabel}>Balance</Text>
              <Text style={styles.balanceValue}>{balance} ETH</Text>
            </View>

            <TouchableOpacity
              style={styles.refreshButton}
              onPress={checkBalance}
              disabled={isLoading}
            >
              {isLoading ? (
                <LoadingSpinner size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.refreshButtonText}>Refresh Balance</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* ─── Send Transaction ──────────────────────────────────────── */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Send ETH</Text>

            <Text style={styles.label}>Recipient Address</Text>
            <TextInput
              style={styles.input}
              placeholder="0x..."
              placeholderTextColor={COLORS.textLight}
              value={recipientAddress}
              onChangeText={setRecipientAddress}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Amount (ETH)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.001"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
              value={sendAmount}
              onChangeText={setSendAmount}
            />

            <TouchableOpacity
              style={[styles.primaryButton, { backgroundColor: '#F39C12' }]}
              onPress={sendTransaction}
              disabled={isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <LoadingSpinner size="small" color={COLORS.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Send Transaction</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* ─── Transaction Hash ──────────────────────────────────────── */}
          {txHash && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Last Transaction</Text>
              <TouchableOpacity
                onPress={() =>
                  Linking.openURL(`${EXPLORER_URL}/tx/${txHash}`)
                }
              >
                <Text style={styles.txHash}>{txHash}</Text>
                <Text style={styles.txLink}>
                  View on Etherscan →
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ─── Faucet Info ───────────────────────────────────────────── */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>💧 Need Test ETH?</Text>
            <Text style={styles.infoText}>
              Get free Sepolia ETH from a faucet to test transactions.
            </Text>
            <TouchableOpacity
              onPress={() =>
                Linking.openURL('https://sepoliafaucet.com')
              }
            >
              <Text style={styles.infoLink}>Open Sepolia Faucet →</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    padding: SIZES.paddingLg,
    paddingBottom: 0,
  },
  title: {
    fontSize: SIZES.xxl,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 4,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 12,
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

  // Section
  section: {
    padding: SIZES.paddingLg,
  },
  sectionTitle: {
    fontSize: SIZES.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 16,
  },

  // Wallet Card
  walletCard: {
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
  walletLabel: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  walletAddress: {
    fontSize: SIZES.sm,
    color: COLORS.white,
    marginTop: 4,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  balanceContainer: {
    marginTop: 20,
  },
  balanceLabel: {
    fontSize: SIZES.sm,
    color: 'rgba(255,255,255,0.6)',
  },
  balanceValue: {
    fontSize: SIZES.xxxl,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 4,
  },
  refreshButton: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: SIZES.radiusSm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  refreshButtonText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: SIZES.sm,
  },

  // Form
  label: {
    fontSize: SIZES.md,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: COLORS.white,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    fontSize: SIZES.base,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },

  // Buttons
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: SIZES.radius,
    padding: SIZES.padding,
    alignItems: 'center',
    height: 52,
    justifyContent: 'center',
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  primaryButtonText: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.white,
  },

  // Transaction Hash
  txHash: {
    fontSize: SIZES.sm,
    color: COLORS.primary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  txLink: {
    fontSize: SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 8,
  },

  // Info Card
  infoCard: {
    margin: SIZES.paddingLg,
    padding: SIZES.padding,
    backgroundColor: COLORS.info + '15',
    borderRadius: SIZES.radiusLg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.info,
  },
  infoTitle: {
    fontSize: SIZES.base,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  infoText: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
  },
  infoLink: {
    fontSize: SIZES.md,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 8,
  },
});

export default Web3Screen;
