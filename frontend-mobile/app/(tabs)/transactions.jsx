import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  RefreshControl, ActivityIndicator, TouchableOpacity, ScrollView, Platform
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const MONTHS_NAMES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

function TransactionItem({ item }) {
  const { colors: C } = useTheme();
  const isIncome = item.type === 'income';
  const label = item.title || item.description || 'Sem descrição';
  const d = new Date(item.date || item.createdAt);
  const displayDate = `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`;

  return (
    <View style={[styles.txItem, { borderBottomColor: C.border }]}>
      <View style={[styles.txIcon, { backgroundColor: isIncome ? 'rgba(46,213,115,0.1)' : 'rgba(255,107,107,0.1)' }]}>
        <Ionicons name={isIncome ? 'trending-up' : 'trending-down'} size={20} color={isIncome ? ACCENT.success : ACCENT.danger} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.txTitle, { color: C.text }]} numberOfLines={2}>{label}</Text>
        <View style={styles.txMetaRow}>
          <View style={styles.categoryPill}>
            <Text style={[styles.categoryText, { color: ACCENT.primary }]}>{item.category || 'Geral'}</Text>
          </View>
          <Text style={[styles.txDate, { color: C.muted }]}>{displayDate}</Text>
        </View>
      </View>
      <Text style={[styles.txAmount, { color: isIncome ? ACCENT.success : ACCENT.danger }]}>
        {isIncome ? '+' : '-'}{fmt(item.amount)}
      </Text>
    </View>
  );
}

export default function TransactionsScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year]            = useState(now.getFullYear());
  const [type, setType]   = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);

  async function fetchTx(m, y, t) {
    try {
      const params = { month: m, year: y };
      if (t) params.type = t;
      const res = await api.get('/transactions', { params });
      setTransactions(res.data?.transactions || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { setLoading(true); fetchTx(month, year, type); }, [month, year, type]);
  useFocusEffect(useCallback(() => { fetchTx(month, year, type); }, [month, year, type]));
  const onRefresh = useCallback(() => { setRefreshing(true); fetchTx(month, year, type); }, [month, year, type]);

  if (loading) return (
    <View style={[styles.center, { backgroundColor: C.bg }]}>
      <ActivityIndicator size="large" color={ACCENT.primary} />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <Text style={[styles.title, { color: C.text }]}>Transações</Text>
        <Text style={[styles.subtitle, { color: C.muted }]}>Histórico de Entradas e Saídas</Text>
      </View>

      {/* Pills de mês */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthPills}>
        {MONTHS_NAMES.map((m, i) => {
          const num = i + 1;
          const active = month === num;
          const future = num > now.getMonth() + 1 && year === now.getFullYear();
          return (
            <TouchableOpacity key={m} disabled={future} onPress={() => setMonth(num)}
              style={[styles.pill, { borderColor: active ? ACCENT.primary : C.border, backgroundColor: active ? ACCENT.primary : 'transparent' }, future && { opacity: 0.3 }]}>
              <Text style={[styles.pillText, { color: active ? '#fff' : C.muted }]}>{m}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Filtro tipo */}
      <View style={styles.typeRow}>
        {[{ k: '', l: 'Todos' }, { k: 'income', l: 'Entradas' }, { k: 'expense', l: 'Saídas' }].map(f => (
          <TouchableOpacity key={f.k} onPress={() => setType(f.k)}
            style={[styles.filterBtn, { backgroundColor: type === f.k ? ACCENT.primary : C.surface, borderColor: type === f.k ? ACCENT.primary : C.border }]}>
            <Text style={[styles.filterText, { color: type === f.k ? '#fff' : C.muted }]}>{f.l}</Text>
          </TouchableOpacity>
        ))}
        <Text style={[styles.countLabel, { color: C.muted }]}>{transactions.length} transações</Text>
      </View>

      <FlatList
        data={transactions}
        keyExtractor={item => item.id?.toString()}
        renderItem={({ item }) => <TransactionItem item={item} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.primary} colors={[ACCENT.primary]} />}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={48} color={C.muted} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>Nenhuma transação</Text>
            <Text style={[styles.emptyText, { color: C.muted }]}>
              Não há transações em {MONTHS_NAMES[month - 1]}/{year}.
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  monthPills: { paddingHorizontal: 20, paddingVertical: 10, gap: 6 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, borderWidth: 1.5 },
  pillText: { fontSize: 13, fontWeight: '500' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, marginBottom: 10 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: '600' },
  countLabel: { marginLeft: 'auto', fontSize: 12 },
  txItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  txIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  txTitle: { fontSize: 13, fontWeight: '600' },
  txMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  categoryPill: { backgroundColor: 'rgba(0,191,165,0.1)', paddingHorizontal: 7, paddingVertical: 1, borderRadius: 4 },
  categoryText: { fontSize: 11, fontWeight: '600' },
  txDate: { fontSize: 11 },
  txAmount: { fontSize: 13, fontWeight: '700', flexShrink: 0 },
  empty: { alignItems: 'center', padding: 48, gap: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptyText: { fontSize: 13, textAlign: 'center' },
});
