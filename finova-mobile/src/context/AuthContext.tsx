import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import SecureStore from '../services/secureStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, LoginPayload, RegisterPayload } from '../types';
import { STORAGE_KEYS } from '../constants';
import authService from '../services/auth.service';
import { setUnauthorizedHandler } from '../services/api';

// ─── Context Shape ─────────────────────────────────────────────────
interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── Provider ──────────────────────────────────────────────────────
export const AuthProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ─── Auto Login: Check stored token on mount ────────────────────
  useEffect(() => {
    const loadStoredAuth = async () => {
      try {
        const storedToken = await SecureStore.getItemAsync(
          STORAGE_KEYS.AUTH_TOKEN
        );
        if (storedToken) {
          setToken(storedToken);

          // Validate token by fetching profile
          const { user: profile } = await authService.getProfile();
          setUser(profile);
        }
      } catch (error) {
        // Token invalid or expired — clear it
        await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
        await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadStoredAuth();
  }, []);

  // ─── Login ──────────────────────────────────────────────────────
  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authService.login(payload);

    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, response.token);
    await AsyncStorage.setItem(
      STORAGE_KEYS.USER_DATA,
      JSON.stringify(response.user)
    );

    setToken(response.token);
    setUser(response.user);
  }, []);

  // ─── Register ───────────────────────────────────────────────────
  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authService.register(payload);

    await SecureStore.setItemAsync(STORAGE_KEYS.AUTH_TOKEN, response.token);
    await AsyncStorage.setItem(
      STORAGE_KEYS.USER_DATA,
      JSON.stringify(response.user)
    );

    setToken(response.token);
    setUser(response.user);
  }, []);

  // ─── Logout ─────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync(STORAGE_KEYS.AUTH_TOKEN);
    await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
    setToken(null);
    setUser(null);
  }, []);

  // ─── Logout on any 401 (expired / revoked token) ─────────────────
  useEffect(() => {
    setUnauthorizedHandler(() => {
      AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
      setToken(null);
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  // ─── Update User ───────────────────────────────────────────────
  const updateUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
    AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ─── Hook ──────────────────────────────────────────────────────────
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
