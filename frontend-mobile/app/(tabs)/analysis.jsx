import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const FULL_MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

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

function CategoryTab({ month, year, onNavigate, C }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    api.get('/finance/analysis/categories', { params: { month, year } })
      .then(res => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [month, year]));

  if (loading) return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={ACCENT.primary} />
    </View>
  );

  const cats = data?.categories || [];
  const totalExpense = cats.reduce((s, c) => s + c.current, 0);

  return (
    <View style={{ paddingBottom: 40 }}>
      {/* Navegador de Mês */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 12, gap: 16 }}>
        <TouchableOpacity onPress={() => onNavigate(-1)} style={st.navBtn}>
          <Ionicons name="chevron-back" size={20} color={C.text} />
        </TouchableOpacity>
        <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, minWidth: 120, textAlign: 'center' }}>
          {FULL_MONTHS[month - 1].toUpperCase()} {year}
        </Text>
        <TouchableOpacity onPress={() => onNavigate(1)} style={st.navBtn}>
          <Ionicons name="chevron-forward" size={20} color={C.text} />
        </TouchableOpacity>
      </View>

      {/* Barras por categoria */}
      {cats.length > 0 ? (
        <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>GASTOS POR CATEGORIA</Text>
          {cats.filter(c => c.current > 0)
               .sort((a, b) => b.current - a.current)
               .map(c => (
                 <CategoryBar key={c.category} category={c.category} amount={c.current} total={totalExpense} C={C} />
               ))}
        </View>
      ) : (
        <View style={[st.emptyCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Ionicons name="bar-chart-outline" size={48} color={C.muted} />
          <Text style={[{ color: C.text, fontSize: 15, fontWeight: '600' }]}>Sem dados para exibir</Text>
        </View>
      )}

      {/* Comparativo com mês anterior */}
      {cats.length > 0 && (
        <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>VS MÊS ANTERIOR</Text>
          {cats.map((cat, i) => {
            const improved = cat.delta < 0;
            const same = cat.delta === 0;
            const deltaColor = same ? C.muted : improved ? ACCENT.success : ACCENT.danger;
            const iconName = same ? "remove" : improved ? "trending-down" : "trending-up";
            
            return (
              <View key={i} style={[st.compRow, { borderBottomColor: C.border }]}>
                <Text style={[st.compLabel, { color: C.text }]} numberOfLines={1}>{cat.category}</Text>
                <View style={{ alignItems: 'flex-end', minWidth: 80 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{fmt(cat.current)}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 }}>
                    <Ionicons name={iconName} size={10} color={deltaColor} />
                    <Text style={{ fontSize: 11, color: deltaColor, fontWeight: '600' }}>
                      {same ? '-' : `${improved ? '-' : '+'}${fmt(Math.abs(cat.delta))}`}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

function CalendarTab({ month, year, onNavigate, C }) {
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get('/finance/fixed-expenses'),
      api.get('/transactions', { params: { month, year } }),
    ]).then(([fixedRes, txRes]) => {
      setFixedExpenses(fixedRes.data.expenses || []);
      setTransactions(txRes.data.transactions || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [month, year]));

  if (loading) return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={ACCENT.primary} />
    </View>
  );

  const now = new Date();
  const today = now.getDate();
  const isCurrentMonth = month === (now.getMonth() + 1) && year === now.getFullYear();

  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Dom
  const daysInMonth = new Date(year, month, 0).getDate();

  const expensesByDay = {};
  fixedExpenses.filter(e => e.active).forEach(e => {
    const day = e.dueDay;
    if (!expensesByDay[day]) expensesByDay[day] = [];
    expensesByDay[day].push(e);
  });

  function isPaid(expense) {
    return transactions.some(t => t.type === 'expense' && Math.abs(t.amount - expense.amount) < 0.01);
  }

  function getDayStatus(day, expenses) {
    if (!expenses || expenses.length === 0) return null;
    const allPaid = expenses.every(e => isPaid(e));
    if (allPaid) return 'paid';
    if (!isCurrentMonth) return 'unpaid';
    if (day < today) return 'late';
    if (day <= today + 3) return 'due-soon';
    return 'upcoming';
  }

  const STATUS_COLORS = {
    'paid': ACCENT.success,
    'due-soon': '#F59E0B',
    'late': ACCENT.danger,
    'upcoming': C.muted,
    'unpaid': C.muted,
  };

  const days = [];
  for (let pad = 0; pad < firstDayOfWeek; pad++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  // Agrupando eventos para a lista inferior
  const sortedDaysWithEvents = Object.keys(expensesByDay).map(Number).sort((a,b)=>a-b);

  return (
    <View style={{ paddingBottom: 40 }}>
      {/* Bloco Superior (Calendário) semelhante ao screenshot */}
      <View style={[cal.calWrap, { backgroundColor: C.surface, borderColor: C.border }]}>
        <View style={cal.calHeader}>
          <TouchableOpacity onPress={() => onNavigate(-1)} style={st.navBtn}>
            <Ionicons name="chevron-back" size={20} color={C.text} />
          </TouchableOpacity>
          <Text style={[cal.calTitle, { color: C.text }]}>{FULL_MONTHS[month - 1].toUpperCase()} {year}</Text>
          <TouchableOpacity onPress={() => onNavigate(1)} style={st.navBtn}>
            <Ionicons name="chevron-forward" size={20} color={C.text} />
          </TouchableOpacity>
        </View>

        <View style={cal.gridRow}>
          {['D','S','T','Q','Q','S','S'].map((d, i) => (
            <Text key={i} style={[cal.weekDay, { color: C.muted }]}>{d}</Text>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {days.map((d, i) => {
            if (!d) return <View key={`pad-${i}`} style={cal.dayCell} />;
            const exps = expensesByDay[d];
            const status = getDayStatus(d, exps);
            const isToday = isCurrentMonth && d === today;

            return (
              <View key={i} style={cal.dayCell}>
                <View style={[
                  cal.dayCircle,
                  status && { backgroundColor: STATUS_COLORS[status] + '22' },
                  isToday && { borderWidth: 1.5, borderColor: ACCENT.primary }
                ]}>
                  <Text style={[
                    cal.dayText, 
                    { color: isToday ? ACCENT.primary : status ? STATUS_COLORS[status] : C.text },
                    status && { fontWeight: '700' }
                  ]}>{d}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Lista Inferior */}
      <View style={{ paddingHorizontal: 20, marginTop: 12 }}>
        {sortedDaysWithEvents.length === 0 ? (
          <Text style={{ color: C.muted, textAlign: 'center', marginTop: 20 }}>Nenhum evento neste mês.</Text>
        ) : (
          sortedDaysWithEvents.map(dayNum => {
            const dateObj = new Date(year, month - 1, dayNum);
            const wDay = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][dateObj.getDay()];
            const exps = expensesByDay[dayNum];

            return (
              <View key={dayNum} style={{ flexDirection: 'row', gap: 16, marginBottom: 20 }}>
                <View style={{ width: 45, alignItems: 'center' }}>
                  <Text style={{ color: C.muted, fontSize: 13, fontWeight: '600' }}>{wDay}</Text>
                  <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>{dayNum}</Text>
                </View>

                <View style={{ flex: 1, gap: 8 }}>
                  {exps.map(e => {
                    const stColor = STATUS_COLORS[getDayStatus(dayNum, [e])];
                    return (
                      <View key={e.id} style={[cal.eventCard, { backgroundColor: stColor + '15', borderLeftColor: stColor }]}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{e.name}</Text>
                        <Text style={{ fontSize: 13, color: stColor, fontWeight: '600', marginTop: 2 }}>
                          {fmt(e.amount)}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

export default function AnalysisScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  
  const [tab, setTab] = useState('categories'); // 'categories' | 'calendar'
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  function handleNavigate(dir) {
    let m = month + dir;
    let y = year;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setMonth(m);
    setYear(y);
  }

  return (
    <ScrollView style={[st.container, { backgroundColor: C.bg }]} stickyHeaderIndices={[1]} showsVerticalScrollIndicator={false}>
      <View style={[st.header, { paddingTop: Platform.OS === 'android' ? 50 : Math.max(insets.top, 50) + 12 }]}>
        <Text style={[st.title, { color: C.text }]}>Análises</Text>
        <Text style={[st.subtitle, { color: C.muted }]}>Entenda seus padrões de gastos</Text>
      </View>

      <View style={{ backgroundColor: C.bg, zIndex: 10, paddingHorizontal: 20, paddingBottom: 12 }}>
        <View style={[st.tabContainer, { backgroundColor: C.input, borderColor: C.border }]}>
          <TouchableOpacity 
            style={[st.tabBtn, tab === 'categories' && { backgroundColor: ACCENT.primary }]}
            onPress={() => setTab('categories')}
          >
            <Ionicons name="bar-chart-outline" size={16} color={tab === 'categories' ? '#fff' : C.muted} />
            <Text style={[st.tabText, { color: tab === 'categories' ? '#fff' : C.muted }]}>Categorias</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[st.tabBtn, tab === 'calendar' && { backgroundColor: ACCENT.primary }]}
            onPress={() => setTab('calendar')}
          >
            <Ionicons name="calendar-outline" size={16} color={tab === 'calendar' ? '#fff' : C.muted} />
            <Text style={[st.tabText, { color: tab === 'calendar' ? '#fff' : C.muted }]}>Calendário</Text>
          </TouchableOpacity>
        </View>
      </View>

      {tab === 'categories' ? (
        <CategoryTab month={month} year={year} onNavigate={handleNavigate} C={C} />
      ) : (
        <CalendarTab month={month} year={year} onNavigate={handleNavigate} C={C} />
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

const cal = StyleSheet.create({
  calWrap: { marginHorizontal: 20, marginTop: 10, paddingBottom: 20, paddingTop: 16, borderRadius: 24, borderWidth: 1 },
  calHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 16 },
  calTitle: { fontSize: 16, fontWeight: '800' },
  gridRow: { flexDirection: 'row', marginBottom: 8 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '600' },
  dayCell: { width: '14.28%', height: 44, justifyContent: 'center', alignItems: 'center' },
  dayCircle: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center' },
  dayText: { fontSize: 14 },
  eventCard: { padding: 12, borderRadius: 12, borderLeftWidth: 4 }
});

const st = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, marginTop: 4 },
  tabContainer: { flexDirection: 'row', padding: 4, borderRadius: 12, borderWidth: 1 },
  tabBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 8 },
  tabText: { fontSize: 13, fontWeight: '600' },
  navBtn: { padding: 8 },
  card: { marginHorizontal: 20, marginBottom: 16, padding: 18, borderRadius: 16, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 16 },
  emptyCard: { marginHorizontal: 20, padding: 40, borderRadius: 16, borderWidth: 1, alignItems: 'center', gap: 12 },
  compRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1 },
  compLabel: { fontSize: 14, fontWeight: '600', flex: 1 },
});
