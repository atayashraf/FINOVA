import api from './api';
import {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from '../types';

/**
 * Authentication service — register, login, profile
 */
const authService = {
  /**
   * Register a new user
   */
  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  /**
   * Login with email & password
   */
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  /**
   * Get current user profile
   */
  getProfile: async (): Promise<{ user: User }> => {
    const { data } = await api.get<{ user: User }>('/user/profile');
    return data;
  },

  /**
   * Update user profile
   */
  updateProfile: async (
    updates: Partial<Pick<User, 'name' | 'currency' | 'biometricEnabled'>>
  ): Promise<{ user: User; message: string }> => {
    const { data } = await api.put<{ user: User; message: string }>(
      '/user/profile',
      updates
    );
    return data;
  },
};

export default authService;
