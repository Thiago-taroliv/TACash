import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { useRouter } from 'expo-router';

const C = {
  bg: '#0F1117', surface: '#1A1D27', primary: '#00BFA5', danger: '#FF6B6B',
  text: '#E8EAF0', muted: '#6B7280', border: 'rgba(255,255,255,0.07)',
};

function MenuSection({ label, children }) {
  return (
    <View style={s.menuSection}>
      <Text style={s.sectionLabel}>{label}</Text>
      <View style={s.menuCard}>{children}</View>
    </View>
  );
}

function MenuItem({ icon, label, sublabel, onPress, danger, chevron = true }) {
  const color = danger ? C.danger : C.primary;
  return (
    <TouchableOpacity
      style={[s.menuItem, danger && { borderBottomWidth: 0 }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[s.menuIcon, { backgroundColor: danger ? 'rgba(255,107,107,0.1)' : 'rgba(0,191,165,0.08)' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.menuLabel, danger && { color: C.danger }]}>{label}</Text>
        {sublabel ? <Text style={s.menuSub}>{sublabel}</Text> : null}
      </View>
      {chevron && <Ionicons name="chevron-forward" size={16} color={C.muted} />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();

  function handleLogout() {
    Alert.alert('Sair', 'Deseja realmente sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair', style: 'destructive',
        onPress: async () => {
          await logout();
          // AuthGuard em _layout.jsx cuidará do redirect automaticamente
        },
      },
    ]);
  }

  const firstName = user?.name?.split(' ')[0] || 'Usuário';
  const lastName  = user?.name?.split(' ').slice(1).join(' ') || '';
  const initials  = user?.name
    ?.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase()
    || 'U';

  return (
    <ScrollView style={s.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.title}>Perfil</Text>
      </View>

      {/* Card do usuário — idêntico ao sidebar-footer do Web */}
      <View style={s.profileCard}>
        <View style={s.avatarCircle}>
          <Text style={s.avatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{user?.name || 'Usuário'}</Text>
          <Text style={s.email} numberOfLines={1}>{user?.email}</Text>
        </View>
        <View style={s.pinBadge}>
          <Ionicons name="shield-checkmark" size={13} color={C.primary} />
          <Text style={s.pinBadgeText}>PIN Ativo</Text>
        </View>
      </View>

      {/* Menu — espelha o menu lateral do Web */}
      <MenuSection label="NAVEGAÇÃO">
        <MenuItem
          icon="home-outline" label="Dashboard"
          sublabel="Resumo financeiro mensal"
          onPress={() => router.push('/(tabs)')}
        />
        <MenuItem
          icon="swap-vertical-outline" label="Transações"
          sublabel="Histórico de entradas e saídas"
          onPress={() => router.push('/(tabs)/transactions')}
        />
        <MenuItem
          icon="calendar-outline" label="Planejamento"
          sublabel="Renda, contas fixas e metas"
          onPress={() => router.push('/(tabs)/planning')}
        />
        <MenuItem
          icon="hardware-chip-outline" label="Conselheiro"
          sublabel="Análise 50/30/20 de compras"
          onPress={() => router.push('/(tabs)/advisor')}
        />
        <MenuItem
          icon="flag-outline" label="Metas"
          sublabel="Objetivos de poupança"
          onPress={() => router.push('/(tabs)/goals')}
        />
        <MenuItem
          icon="bar-chart-outline" label="Análises"
          sublabel="Gastos por categoria"
          onPress={() => router.push('/(tabs)/analysis')}
        />
      </MenuSection>

      <MenuSection label="CONTA">
        <MenuItem
          icon="log-out-outline" label="Sair da conta"
          onPress={handleLogout} danger chevron={false}
        />
      </MenuSection>

      {/* Rodapé */}
      <Text style={s.version}>TACash · Controle Financeiro Pessoal</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16 },
  title: { color: C.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },

  profileCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    marginHorizontal: 20, marginBottom: 24, padding: 16,
    backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border,
  },
  avatarCircle: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#0F1117', fontWeight: '800', fontSize: 20 },
  name: { color: C.text, fontSize: 15, fontWeight: '700' },
  email: { color: C.muted, fontSize: 12, marginTop: 2 },
  pinBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,191,165,0.1)', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 20,
  },
  pinBadgeText: { color: C.primary, fontSize: 11, fontWeight: '600' },

  menuSection: { paddingHorizontal: 20, marginBottom: 20 },
  sectionLabel: { color: C.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
  menuCard: { backgroundColor: C.surface, borderRadius: 14, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 13, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  menuIcon: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  menuLabel: { color: C.text, fontSize: 14, fontWeight: '600' },
  menuSub: { color: C.muted, fontSize: 11, marginTop: 1 },

  version: { color: C.muted, fontSize: 11, textAlign: 'center', paddingTop: 8 },
});
