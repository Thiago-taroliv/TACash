import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Platform
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

function CategoryBar({ category, amount, total, C }) {
  const pct = total > 0 ? (amount / total) * 100 : 0;
  const color = pct > 40 ? ACCENT.danger : pct > 25 ? ACCENT.warning : ACCENT.primary;
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={ab.barHeader}>
        <Text style={[ab.catName, { color: C.text }]}>{category}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={[ab.catPct, { color: C.muted }]}>{pct.toFixed(0)}%</Text>
          <Text style={[ab.catAmt, { color }]}>{fmt(amount)}</Text>
        </View>
      </View>
      <View style={[ab.barBg, { backgroundColor: C.border }]}>
        <View style={[ab.barFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function AnalysisScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year]            = useState(now.getFullYear());
  const [data, setData]   = useState(null);
  const [loading, setLoading] = useState(true);

  async function fetchAnalysis(m, y) {
    setLoading(true);
    try {
      const res = await api.get('/finance/analysis/categories', { params: { month: m, year: y } });
      setData(res.data);
    } catch { /* silente */ }
    finally { setLoading(false); }
  }

  useFocusEffect(useCallback(() => { fetchAnalysis(month, year); }, [month, year]));

  if (loading) return (
    <View style={[st.center, { backgroundColor: C.bg }]}>
      <ActivityIndicator size="large" color={ACCENT.primary} />
    </View>
  );

  const cats = data?.byCategory || [];
  const totalExpense = cats.reduce((s, c) => s + c.totalExpense, 0);
  const totalIncome  = cats.reduce((s, c) => s + c.totalIncome,  0);
  const prevMonth = data?.previousMonth;

  return (
    <ScrollView style={[st.container, { backgroundColor: C.bg }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.header, { paddingTop: Math.max(insets.top, 24) + 12 }]}>
        <Text style={[st.title, { color: C.text }]}>Análises</Text>
        <Text style={[st.subtitle, { color: C.muted }]}>Gastos por categoria</Text>
      </View>

      {/* Pills de mês */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 10, gap: 6 }}>
        {MONTHS.map((m, i) => {
          const num = i + 1;
          const active = month === num;
          const future = num > now.getMonth() + 1 && year === now.getFullYear();
          return (
            <TouchableOpacity key={m} disabled={future} onPress={() => { setMonth(num); fetchAnalysis(num, year); }}
              style={[st.pill, { borderColor: active ? ACCENT.primary : C.border, backgroundColor: active ? ACCENT.primary : 'transparent' }, future && { opacity: 0.3 }]}>
              <Text style={[st.pillText, { color: active ? '#fff' : C.muted }]}>{m}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Resumo */}
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 12 }}>
        {[
          { label: 'Total de Saídas', value: fmt(totalExpense), color: ACCENT.danger, icon: 'trending-down-outline' },
          { label: 'Total de Entradas', value: fmt(totalIncome), color: ACCENT.success, icon: 'trending-up-outline' },
        ].map((item, i) => (
          <View key={i} style={[st.resumeCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Ionicons name={item.icon} size={18} color={item.color} style={{ marginBottom: 4 }} />
            <Text style={[st.resumeLabel, { color: C.muted }]}>{item.label}</Text>
            <Text style={[st.resumeValue, { color: item.color }]}>{item.value}</Text>
          </View>
        ))}
      </View>

      {/* Barras por categoria */}
      {cats.length > 0 ? (
        <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>DISTRIBUIÇÃO DE SAÍDAS</Text>
          {cats.filter(c => c.totalExpense > 0)
               .sort((a, b) => b.totalExpense - a.totalExpense)
               .map(c => (
                 <CategoryBar key={c.category} category={c.category} amount={c.totalExpense} total={totalExpense} C={C} />
               ))}
        </View>
      ) : (
        <View style={[st.emptyCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Ionicons name="bar-chart-outline" size={48} color={C.muted} />
          <Text style={[{ color: C.text, fontSize: 15, fontWeight: '600' }]}>Sem dados para exibir</Text>
          <Text style={[{ color: C.muted, fontSize: 13, textAlign: 'center' }]}>
            Não há transações em {MONTHS[month - 1]}/{year}.
          </Text>
        </View>
      )}

      {/* Comparativo com mês anterior */}
      {prevMonth && (
        <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>COMPARATIVO COM MÊS ANTERIOR</Text>
          {[
            { label: 'Entradas',  curr: totalIncome,  prev: prevMonth.totalIncome },
            { label: 'Saídas',    curr: totalExpense, prev: prevMonth.totalExpense },
          ].map((row, i) => {
            const diff = row.curr - row.prev;
            const up = diff >= 0;
            const pct = row.prev > 0 ? Math.abs(diff / row.prev * 100).toFixed(0) : '—';
            const isExpense = row.label === 'Saídas';
            const good = isExpense ? !up : up;
            return (
              <View key={i} style={[st.compRow, { borderBottomColor: C.border }]}>
                <Text style={[st.compLabel, { color: C.text }]}>{row.label}</Text>
                <Text style={[st.compPrev, { color: C.muted }]}>{fmt(row.prev)}</Text>
                <Text style={[st.compCurr, { color: good ? ACCENT.success : ACCENT.danger }]}>
                  {fmt(row.curr)} {diff !== 0 && `(${up ? '+' : '-'}${pct}%)`}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const ab = StyleSheet.create({
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  catName: { fontSize: 13, fontWeight: '500', flex: 1 },
  catPct: { fontSize: 12 },
  catAmt: { fontSize: 13, fontWeight: '700', minWidth: 90, textAlign: 'right' },
  barBg: { height: 8, borderRadius: 99, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 99 },
});

const st = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, borderWidth: 1.5 },
  pillText: { fontSize: 13, fontWeight: '500' },
  resumeCard: { flex: 1, borderRadius: 12, padding: 14, borderWidth: 1 },
  resumeLabel: { fontSize: 10, marginBottom: 2 },
  resumeValue: { fontSize: 15, fontWeight: '700' },
  card: { marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 14 },
  emptyCard: { marginHorizontal: 20, padding: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center', gap: 12 },
  compRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, gap: 8 },
  compLabel: { fontSize: 13, fontWeight: '600', flex: 1 },
  compPrev: { fontSize: 13, minWidth: 80, textAlign: 'right' },
  compCurr: { fontSize: 13, fontWeight: '700', minWidth: 100, textAlign: 'right' },
});
