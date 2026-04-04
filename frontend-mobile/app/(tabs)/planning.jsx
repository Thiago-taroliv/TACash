import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Platform
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const CATEGORIES = ['Moradia','Transporte','Alimentação','Saúde','Educação','Lazer','Assinaturas','Seguros','Investimento','Outros'];
const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function PlanningScreen() {
  const { user } = useAuth();
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();

  const [form, setForm] = useState({
    monthlyIncome: '', variableExpenses: '', savedAmount: '',
    savingsGoal: '', recommendedSavingsPercent: 20, emergencyReserveGoal: '',
  });
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [newExpense, setNewExpense] = useState({ name: '', amount: '', dueDay: '5', category: 'Moradia' });
  const [addingExpense, setAddingExpense] = useState(false);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [success, setSuccess]   = useState('');
  const [error, setError]       = useState('');

  useEffect(() => {
    Promise.all([api.get('/finance/profile'), api.get('/finance/fixed-expenses')])
      .then(([profileRes, fixedRes]) => {
        const p = profileRes.data.profile;
        setForm({
          monthlyIncome: p.monthlyIncome?.toString() || '',
          variableExpenses: p.variableExpenses?.toString() || '',
          savedAmount: p.savedAmount?.toString() || '',
          savingsGoal: p.savingsGoal?.toString() || '',
          recommendedSavingsPercent: p.recommendedSavingsPercent || 20,
          emergencyReserveGoal: p.emergencyReserveGoal?.toString() || '',
        });
        setFixedExpenses(fixedRes.data.expenses || []);
      })
      .catch(() => setError('Erro ao carregar perfil.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.put('/finance/profile', form);
      setSuccess('Perfil atualizado com sucesso! ✓');
      setTimeout(() => setSuccess(''), 3000);
    } catch { setError('Erro ao salvar. Tente novamente.'); }
    finally { setSaving(false); }
  }

  async function handleAddExpense() {
    if (!newExpense.name || !newExpense.amount) return;
    try {
      const res = await api.post('/finance/fixed-expenses', newExpense);
      setFixedExpenses(prev => [...prev, res.data.expense].sort((a, b) => a.dueDay - b.dueDay));
      setNewExpense({ name: '', amount: '', dueDay: '5', category: 'Moradia' });
      setAddingExpense(false);
    } catch { setError('Erro ao adicionar conta fixa.'); }
  }

  async function handleDeleteExpense(id) {
    Alert.alert('Remover', 'Deseja apagar esta conta fixa?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: async () => {
        await api.delete(`/finance/fixed-expenses/${id}`);
        setFixedExpenses(prev => prev.filter(e => e.id !== id));
      }},
    ]);
  }

  const income = parseFloat(form.monthlyIncome) || 0;
  const pct = parseFloat(form.recommendedSavingsPercent) || 20;
  const totalFixed = fixedExpenses.reduce((s, e) => s + e.amount, 0);
  const spendingLimit = income - (income * pct) / 100 - totalFixed;

  if (loading) return (
    <View style={[st.center, { backgroundColor: C.bg }]}>
      <ActivityIndicator size="large" color={ACCENT.primary} />
    </View>
  );

  return (
    <ScrollView style={[st.container, { backgroundColor: C.bg }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.header, { paddingTop: Platform.OS === 'android' ? 50 : Math.max(insets.top, 50) + 12, borderBottomColor: C.border }]}>
        <View>
          <Text style={[st.title, { color: C.text }]}>Planejamento Mensal</Text>
        </View>
        <Text style={[st.subtitle, { color: C.muted }]}>Olá, {user?.name?.split(' ')[0]}! Configure sua renda e metas.</Text>
      </View>

      {error  ? <Text style={st.alertDanger}>{error}</Text>  : null}
      {success ? <Text style={st.alertSuccess}>{success}</Text> : null}

      {/* Renda */}
      <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[st.cardLabel, { color: C.muted }]}>💰 RENDA E PLANEJAMENTO</Text>
        <Text style={[st.cardSub, { color: C.muted }]}>Informe sua renda e defina o quanto quer guardar todo mês.</Text>

        {[
          { key: 'monthlyIncome',        label: 'Renda mensal líquida',         hint: 'O que você recebe após impostos.' },
          { key: 'variableExpenses',     label: 'Gastos variáveis estimados',   hint: 'Alimentação, lazer, compras esporádicas.' },
          { key: 'savedAmount',          label: 'Quanto já guardou (poupança)', hint: 'Total guardado em contas ou investimentos.' },
          { key: 'savingsGoal',          label: 'Meta de poupança total',       hint: 'Valor total que quer acumular.' },
          { key: 'emergencyReserveGoal', label: 'Meta de reserva de emergência',hint: `Recomendado: ${fmt(totalFixed * 6)}` },
        ].map(({ key, label, hint }) => (
          <View key={key} style={st.formGroup}>
            <Text style={[st.label, { color: C.muted }]}>{label}</Text>
            <Text style={[st.hint, { color: C.muted, opacity: 0.6 }]}>{hint}</Text>
            <View style={[st.prefixWrap, { backgroundColor: C.input, borderColor: C.border }]}>
              <Text style={[st.prefix, { color: C.muted }]}>R$</Text>
              <TextInput
                style={[st.prefixInput, { color: C.text }]}
                keyboardType="numeric" placeholder="0,00" placeholderTextColor={C.muted}
                value={form[key]?.toString()} onChangeText={v => setForm({ ...form, [key]: v })}
              />
            </View>
          </View>
        ))}

        <Text style={[st.label, { color: C.muted }]}>% da renda para guardar — {pct}%</Text>
        <Text style={[st.hint, { color: C.muted, opacity: 0.6 }]}>Regra 50/30/20 recomenda pelo menos 20%.</Text>
        <View style={st.sliderRow}>
          {[5, 10, 15, 20, 25, 30].map(p => (
            <TouchableOpacity key={p} onPress={() => setForm({ ...form, recommendedSavingsPercent: p })}
              style={[st.pctBtn, { borderColor: pct === p ? ACCENT.primary : C.border, backgroundColor: pct === p ? ACCENT.primary : C.input }]}>
              <Text style={[st.pctText, { color: pct === p ? '#fff' : C.muted }]}>{p}%</Text>
            </TouchableOpacity>
          ))}
        </View>

        {income > 0 && (
          <View style={st.previewGrid}>
            {[
              { label: 'Limite disponível', value: fmt(spendingLimit), color: ACCENT.primary },
              { label: 'Guardar/mês',       value: fmt(income * pct / 100), color: ACCENT.purple },
              { label: 'Total fixas',       value: fmt(totalFixed),          color: ACCENT.danger },
            ].map((item, i) => (
              <View key={i} style={[st.previewItem, { backgroundColor: C.input, borderColor: C.border }]}>
                <Text style={[st.previewLabel, { color: C.muted }]}>{item.label}</Text>
                <Text style={[st.previewValue, { color: item.color }]}>{item.value}</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity style={st.btn} onPress={handleSave} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" size="small" /> :
            <><Ionicons name="save-outline" size={17} color="#fff" /><Text style={st.btnText}> Salvar perfil</Text></>}
        </TouchableOpacity>
      </View>

      {/* Contas Fixas */}
      <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[st.cardLabel, { color: C.muted }]}>📅 CONTAS FIXAS MENSAIS</Text>
        <Text style={[st.cardSub, { color: C.muted }]}>Aluguel, internet, academia... Tudo que vence todo mês.</Text>

        {fixedExpenses.length === 0 ? (
          <View style={st.emptyState}>
            <Ionicons name="card-outline" size={36} color={C.muted} />
            <Text style={[st.emptyText, { color: C.muted }]}>Nenhuma conta fixa cadastrada ainda.</Text>
          </View>
        ) : (
          <>
            {fixedExpenses.map(exp => (
              <View key={exp.id} style={[st.expenseItem, { borderBottomColor: C.border }]}>
                <View style={st.expenseDue}>
                  <Ionicons name="calendar-outline" size={13} color={C.muted} />
                  <Text style={[st.expenseDueText, { color: C.muted }]}>Dia {exp.dueDay}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[st.expenseName, { color: C.text }]}>{exp.name}</Text>
                  <Text style={[st.expenseCategory, { color: C.muted }]}>{exp.category}</Text>
                </View>
                <Text style={[st.expenseAmount, { color: ACCENT.danger }]}>{fmt(exp.amount)}</Text>
                <TouchableOpacity onPress={() => handleDeleteExpense(exp.id)}>
                  <Ionicons name="trash-outline" size={18} color={ACCENT.danger} />
                </TouchableOpacity>
              </View>
            ))}
            <View style={[st.expenseTotal, { borderTopColor: C.border }]}>
              <Text style={[{ color: C.muted, fontSize: 13 }]}>Total mensal</Text>
              <Text style={{ color: ACCENT.danger, fontWeight: '700', fontSize: 14 }}>{fmt(totalFixed)}</Text>
            </View>
          </>
        )}

        {addingExpense ? (
          <View style={{ marginTop: 16, gap: 10 }}>
            <TextInput style={[st.input, { backgroundColor: C.input, borderColor: C.border, color: C.text }]}
              placeholder="Nome da conta (ex: Aluguel)" placeholderTextColor={C.muted}
              value={newExpense.name} onChangeText={v => setNewExpense({ ...newExpense, name: v })} />
            <View style={[st.prefixWrap, { backgroundColor: C.input, borderColor: C.border }]}>
              <Text style={[st.prefix, { color: C.muted }]}>R$</Text>
              <TextInput style={[st.prefixInput, { color: C.text }]} keyboardType="numeric" placeholder="0,00"
                placeholderTextColor={C.muted} value={newExpense.amount}
                onChangeText={v => setNewExpense({ ...newExpense, amount: v })} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={[st.btn, { flex: 1 }]} onPress={handleAddExpense}><Text style={st.btnText}>Adicionar</Text></TouchableOpacity>
              <TouchableOpacity style={[st.btnGhost, { flex: 1, borderColor: C.border }]} onPress={() => setAddingExpense(false)}>
                <Text style={[st.btnGhostText, { color: C.muted }]}>Cancelar</Text></TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={[st.btnGhost, { marginTop: 12, borderColor: C.border }]} onPress={() => setAddingExpense(true)}>
            <Ionicons name="add" size={16} color={C.muted} />
            <Text style={[st.btnGhostText, { color: C.muted }]}> Adicionar conta fixa</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  alertDanger: { marginHorizontal: 20, marginBottom: 10, padding: 12, borderRadius: 10, fontSize: 13, backgroundColor: 'rgba(255,107,107,0.1)', color: '#c0392b', borderWidth: 1, borderColor: 'rgba(255,107,107,0.3)' },
  alertSuccess: { marginHorizontal: 20, marginBottom: 10, padding: 12, borderRadius: 10, fontSize: 13, backgroundColor: 'rgba(46,213,115,0.1)', color: '#1a9e52', borderWidth: 1, borderColor: 'rgba(46,213,115,0.3)' },
  card: { marginHorizontal: 20, marginBottom: 16, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 4 },
  cardSub: { fontSize: 12, marginBottom: 16, lineHeight: 18 },
  formGroup: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 2 },
  hint: { fontSize: 11, marginBottom: 6 },
  prefixWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10 },
  prefix: { paddingHorizontal: 12, fontWeight: '600', fontSize: 14 },
  prefixInput: { flex: 1, padding: 12, fontSize: 15 },
  input: { borderWidth: 1.5, borderRadius: 10, padding: 13, fontSize: 15 },
  sliderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 16 },
  pctBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  pctText: { fontSize: 13, fontWeight: '600' },
  previewGrid: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  previewItem: { flex: 1, borderRadius: 10, padding: 10, borderWidth: 1 },
  previewLabel: { fontSize: 10, marginBottom: 4 },
  previewValue: { fontSize: 13, fontWeight: '700' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT.primary, borderRadius: 10, padding: 14 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnGhost: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 13, borderWidth: 1.5 },
  btnGhostText: { fontWeight: '600', fontSize: 14 },
  emptyState: { alignItems: 'center', padding: 24, gap: 8 },
  emptyText: { fontSize: 13 },
  expenseItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1 },
  expenseDue: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 56 },
  expenseDueText: { fontSize: 12 },
  expenseName: { fontSize: 13, fontWeight: '600' },
  expenseCategory: { fontSize: 11 },
  expenseAmount: { fontWeight: '700', fontSize: 13 },
  expenseTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, marginTop: 4, borderTopWidth: 1.5, borderStyle: 'dashed' },
});
