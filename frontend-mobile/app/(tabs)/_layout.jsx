import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';

// O componente precisa chamar useTheme() para reagir às mudanças de tema
export default function TabsLayout() {
  const { colors: C } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor: C.border,
          borderTopWidth: 1,
          height: 66,
          paddingBottom: 10,
          paddingTop: 6,
        },
        tabBarActiveTintColor: ACCENT.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard',
        tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transações',
        tabBarIcon: ({ color, size }) => <Ionicons name="swap-horizontal-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="planning" options={{ title: 'Planejamento',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="advisor" options={{ title: 'Conselheiro',
        tabBarIcon: ({ color, size }) => <Ionicons name="hardware-chip-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="goals" options={{ title: 'Metas',
        tabBarIcon: ({ color, size }) => <Ionicons name="radio-button-on-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="analysis" options={{ title: 'Análises',
        tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="more"    options={{ href: null }} />
    </Tabs>
  );
}
