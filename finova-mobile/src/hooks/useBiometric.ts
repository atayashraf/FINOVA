import { useState, useEffect, useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import SecureStore from '../services/secureStorage';
import { STORAGE_KEYS } from '../constants';

/**
 * Custom hook for biometric authentication (Face ID / Fingerprint).
 */
export const useBiometric = () => {
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('Biometric');

  // ─── Check device capability ─────────────────────────────────────
  useEffect(() => {
    const checkBiometric = async () => {
      try {
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        setIsBiometricAvailable(compatible && enrolled);

        if (compatible) {
          const types =
            await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (
            types.includes(
              LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
            )
          ) {
            setBiometricType('Face ID');
          } else if (
            types.includes(
              LocalAuthentication.AuthenticationType.FINGERPRINT
            )
          ) {
            setBiometricType('Fingerprint');
          }
        }

        // Check if user enabled biometric
        const enabled = await SecureStore.getItemAsync(
          STORAGE_KEYS.BIOMETRIC_ENABLED
        );
        setIsBiometricEnabled(enabled === 'true');
      } catch (error) {
        console.warn('Biometric check failed:', error);
      }
    };

    checkBiometric();
  }, []);

  // ─── Authenticate with biometric ────────────────────────────────
  const authenticate = useCallback(async (): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access Finova',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        fallbackLabel: 'Use Passcode',
      });

      return result.success;
    } catch (error) {
      console.warn('Biometric authentication error:', error);
      return false;
    }
  }, []);

  // ─── Enable / Disable ──────────────────────────────────────────
  const toggleBiometric = useCallback(async (enable: boolean) => {
    if (enable) {
      // Verify biometric before enabling
      const success = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Verify your identity to enable biometric login',
        cancelLabel: 'Cancel',
      });

      if (success.success) {
        await SecureStore.setItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED, 'true');
        setIsBiometricEnabled(true);
        return true;
      }
      return false;
    } else {
      await SecureStore.setItemAsync(STORAGE_KEYS.BIOMETRIC_ENABLED, 'false');
      setIsBiometricEnabled(false);
      return true;
    }
  }, []);

  return {
    isBiometricAvailable,
    isBiometricEnabled,
    biometricType,
    authenticate,
    toggleBiometric,
  };
};
