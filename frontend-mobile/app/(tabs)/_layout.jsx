import { withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { Navigator } = createMaterialTopTabNavigator();
const MaterialTopTabs = withLayoutContext(Navigator);

export default function TabsLayout() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <MaterialTopTabs
      tabBarPosition="bottom"
      screenOptions={{
        headerShown: false,
        swipeEnabled: true,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 72 + (Platform.OS === 'ios' ? insets.bottom : 10),
          paddingBottom: Platform.OS === 'ios' ? insets.bottom : 0,
          elevation: 8,
          shadowOpacity: 0.1
        },
        tabBarActiveTintColor: ACCENT.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600', textTransform: 'none', marginBottom: 6},
        tabBarIconStyle: { width: 28, height: 28, marginBottom: 6 },
        tabBarIndicatorStyle: { height: 0 },
        tabBarShowIcon: true,
        tabBarShowLabel: true,
        tabBarItemStyle: { 
        paddingHorizontal: 0},
      }}
      
    >
      <MaterialTopTabs.Screen name="index" options={{ title: 'Dash',
        tabBarIcon: ({ color }) => <Ionicons name="grid-outline" size={25} color={color} /> }} />
      <MaterialTopTabs.Screen name="transactions" options={{ title: 'Transaç..',
        tabBarIcon: ({ color }) => <Ionicons name="swap-horizontal-outline" size={25} color={color} /> }} />
      <MaterialTopTabs.Screen name="planning" options={{ title: 'Planej...',
        tabBarIcon: ({ color }) => <Ionicons name="person-outline" size={25} color={color} /> }} />
      <MaterialTopTabs.Screen name="advisor" options={{ title: 'Consel...',
        tabBarIcon: ({ color }) => <Ionicons name="hardware-chip-outline" size={25} color={color} /> }} />
      <MaterialTopTabs.Screen name="goals" options={{ title: 'Metas',
        tabBarIcon: ({ color }) => <Ionicons name="radio-button-on-outline" size={25} color={color} /> }} />
      <MaterialTopTabs.Screen name="analysis" options={{ title: 'Análises',
        tabBarIcon: ({ color }) => <Ionicons name="bar-chart-outline" size={25} color={color} /> }} />
    </MaterialTopTabs>
  );
}
