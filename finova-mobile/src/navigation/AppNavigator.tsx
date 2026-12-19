import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { COLORS, SIZES } from '../constants';
import { RootStackParamList, MainTabParamList } from '../types';

// Auth Screens
import SplashScreen from '../screens/auth/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';

// Main Screens
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import TransactionListScreen from '../screens/transactions/TransactionListScreen';
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen';
import AnalyticsScreen from '../screens/analytics/AnalyticsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

// Web3 Screen
import Web3Screen from '../screens/web3/Web3Screen';
import BudgetsScreen from '../screens/budgets/BudgetsScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

// ─── Bottom Tab Navigator ──────────────────────────────────────────
const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textLight,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopWidth: 0,
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: SIZES.xs,
          fontWeight: '600',
        },
        headerStyle: {
          backgroundColor: COLORS.white,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: SIZES.lg,
          color: COLORS.text,
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabIcon label="🏠" color={color} />
          ),
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Transactions"
        component={TransactionListScreen}
        options={{
          tabBarLabel: 'Transactions',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabIcon label="💳" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          tabBarLabel: 'Analytics',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabIcon label="📊" color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }: { color: string }) => (
            <TabIcon label="👤" color={color} />
          ),
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

// ─── Simple Tab Icon ───────────────────────────────────────────────
import { Text as RNText } from 'react-native';

const TabIcon: React.FC<{ label: string; color: string }> = ({ label }) => {
  // Using emoji as icon — replace with @expo/vector-icons for production
  return <RNText style={{ fontSize: 20 }}>{label}</RNText>;
};

// ─── Root Navigator ────────────────────────────────────────────────
const AppNavigator: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        {isAuthenticated ? (
          // ─── Authenticated Screens ──────────────────
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen
              name="AddTransaction"
              component={AddTransactionScreen}
              options={{
                headerShown: true,
                title: 'Add Transaction',
                headerStyle: { backgroundColor: COLORS.white },
                headerTitleStyle: {
                  fontWeight: '700',
                  color: COLORS.text,
                },
                animation: 'slide_from_bottom',
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="Budgets"
              component={BudgetsScreen}
              options={{
                headerShown: true,
                title: 'Budgets',
                headerStyle: { backgroundColor: COLORS.white },
                headerTitleStyle: { fontWeight: '700', color: COLORS.text },
              }}
            />
            <Stack.Screen
              name="Web3"
              component={Web3Screen}
              options={{
                headerShown: true,
                title: 'Web3 Wallet',
                headerStyle: { backgroundColor: COLORS.white },
                headerTitleStyle: { fontWeight: '700', color: COLORS.text },
              }}
            />
          </>
        ) : (
          // ─── Auth Screens ───────────────────────────
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
