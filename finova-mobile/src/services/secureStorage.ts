import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Thin wrapper over expo-secure-store.
 * On iOS/Android values go to the Keychain/Keystore. expo-secure-store has no
 * web implementation, so the browser preview falls back to localStorage
 * (fine for local development, not a secure store).
 */
const isWeb = Platform.OS === 'web';

const secureStorage = {
  getItemAsync: async (key: string): Promise<string | null> =>
    isWeb ? globalThis.localStorage?.getItem(key) ?? null : SecureStore.getItemAsync(key),

  setItemAsync: async (key: string, value: string): Promise<void> => {
    if (isWeb) globalThis.localStorage?.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  },

  deleteItemAsync: async (key: string): Promise<void> => {
    if (isWeb) globalThis.localStorage?.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  },
};

export default secureStorage;
