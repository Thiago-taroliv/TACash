import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const DECISIONS = {
  sim:     { color: '#1a9e52', bg: 'rgba(46,213,115,0.08)',   border: '#2ED573', icon: 'checkmark-circle', label: 'Pode comprar!' },
  cautela: { color: '#a07a00', bg: 'rgba(255,193,7,0.08)',    border: '#FFC107', icon: 'alert-circle',     label: 'Com cautela'   },
  nao:     { color: '#c0392b', bg: 'rgba(255,107,107,0.08)', border: '#FF6B6B', icon: 'close-circle',     label: 'Não é o momento' },
};

function MetricRow({ label, value, good, C }) {
  return (
    <View style={[st.metricRow, { borderBottomColor: C.border }]}>
      <Text style={[st.metricLabel, { color: C.muted }]}>{label}</Text>
      <Text style={[st.metricValue, { color: good ? ACCENT.success : ACCENT.danger }]}>{good ? '✓' : '✗'} {value}</Text>
    </View>
  );
}

export default function AdvisorScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState({ purchaseValue: '', installments: '1', description: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleAnalyze() {
    if (!form.purchaseValue) return setError('Informe o valor da compra.');
    setLoading(true); setError(''); setResult(null);
    try {
      const res = await api.post('/finance/advisor', form);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao analisar. Preencha seu perfil financeiro primeiro.');
    } finally { setLoading(false); }
  }

  const d = result ? DECISIONS[result.decision] : null;
  const m = result?.metrics;

  return (
    <ScrollView style={[st.container, { backgroundColor: C.bg }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.header, { paddingTop: Platform.OS === 'android' ? 50 : Math.max(insets.top, 50) + 12 }]}>
        <View>
          <Text style={[st.title, { color: C.text }]}>Conselheiro</Text>
          <Text style={[st.subtitle, { color: C.muted }]}>Descubra se você pode fazer uma compra com segurança</Text>
        </View>
        <View style={st.badge}>
          <Ionicons name="hardware-chip-outline" size={14} color={ACCENT.purple} />
          <Text style={st.badgeText}>Análise 50/30/20</Text>
        </View>
      </View>

      <View style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}>
        <Text style={[st.cardLabel, { color: C.muted }]}>💡 SOBRE A COMPRA</Text>

        <Text style={[st.label, { color: C.text }]}>Quanto custa?</Text>
        <Text style={[st.hint, { color: C.muted }]}>Informe o valor total da compra (não a parcela).</Text>
        <View style={[st.prefixWrap, { backgroundColor: C.input, borderColor: C.border }]}>
          <Text style={[st.prefix, { color: C.muted }]}>R$</Text>
          <TextInput style={[st.prefixInput, { color: C.text }]} keyboardType="numeric" placeholder="0,00"
            placeholderTextColor={C.muted} value={form.purchaseValue}
            onChangeText={v => setForm({ ...form, purchaseValue: v })} />
        </View>

        <Text style={[st.label, { color: C.text, marginTop: 14 }]}>Vai parcelar?</Text>
        <View style={st.sliderRow}>
          {['1','2','3','6','9','12'].map(n => (
            <TouchableOpacity key={n} onPress={() => setForm({ ...form, installments: n })}
              style={[st.pctBtn, { borderColor: form.installments === n ? ACCENT.primary : C.border, backgroundColor: form.installments === n ? ACCENT.primary : C.input }]}>
              <Text style={[st.pctText, { color: form.installments === n ? '#fff' : C.muted }]}>
                {n === '1' ? 'À vista' : `${n}x`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[st.label, { color: C.text }]}>O que é essa compra? <Text style={{ fontWeight: '400', color: C.muted }}>(opcional)</Text></Text>
        <TextInput style={[st.input, { backgroundColor: C.input, borderColor: C.border, color: C.text }]}
          placeholder="Descreva brevemente..." placeholderTextColor={C.muted}
          value={form.description} onChangeText={v => setForm({ ...form, description: v })} />

        {error ? <Text style={st.errorBox}>{error}</Text> : null}

        <TouchableOpacity style={[st.btn, { marginTop: 8 }]} onPress={handleAnalyze} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" size="small" /> :
            <><Ionicons name="cart-outline" size={18} color="#fff" /><Text style={st.btnText}> Analisar compra</Text></>}
        </TouchableOpacity>
      </View>

      {result && d && (
        <View style={[st.resultCard, { backgroundColor: d.bg, borderColor: d.border }]}>
          <View style={st.resultHeader}>
            <Ionicons name={d.icon} size={44} color={d.color} />
            <View style={{ flex: 1 }}>
              <Text style={[st.resultLabel, { color: d.color }]}>{d.label}</Text>
              <Text style={[st.resultSub, { color: C.muted }]}>
                {form.description || 'Compra'} · {fmt(parseFloat(form.purchaseValue))}
                {parseInt(form.installments) > 1 && ` em ${form.installments}x de ${fmt(m.monthlyInstallment)}`}
              </Text>
            </View>
          </View>

          <View style={[st.explanationBox, { backgroundColor: C.surface }]}>
            <Text style={[st.explanationText, { color: C.text }]}>{result.explanation}</Text>
          </View>

          <Text style={[st.cardLabel, { color: C.muted, marginBottom: 12 }]}>ANÁLISE DETALHADA</Text>
          {[
            { icon: 'wallet-outline',        label: 'Orçamento disponível',   value: fmt(m.remainingWantsBudget), sub: `de ${fmt(m.limit30)} (30% da renda)`, color: ACCENT.primary },
            { icon: 'shield-outline',        label: 'Reserva de emergência',  value: fmt(m.savedAmount),          sub: `meta: ${fmt(m.emergencyGoal)}`,        color: ACCENT.purple },
            { icon: 'trending-down-outline', label: 'Gastos deste mês',       value: fmt(m.spentThisMonth),       sub: `limite: ${fmt(m.spendingLimit)}`,      color: ACCENT.danger },
          ].map((item, i) => (
            <View key={i} style={[st.metricCard, { backgroundColor: C.surface, borderColor: C.border }]}>
              <Ionicons name={item.icon} size={18} color={item.color} />
              <Text style={[st.metricItemLabel, { color: C.muted }]}>{item.label}</Text>
              <Text style={[st.metricItemValue, { color: item.color }]}>{item.value}</Text>
              <Text style={[st.metricItemSub, { color: C.muted }]}>{item.sub}</Text>
            </View>
          ))}

          <View style={[st.checksCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <MetricRow C={C} label="Cabe no orçamento de desejos"      value={m.checks.fitsInWantsBudget ? 'Sim' : 'Não'}   good={m.checks.fitsInWantsBudget} />
            <MetricRow C={C} label="Reserva de emergência acima de 50%" value={m.checks.emergencyFundOk ? 'Sim' : 'Não'}     good={m.checks.emergencyFundOk} />
            <MetricRow C={C} label="Não compromete o caixa"             value={m.checks.notDrainingReserve ? 'Sim' : 'Não'} good={m.checks.notDrainingReserve} />
            <MetricRow C={C} label="Não estoura limite mensal"          value={m.checks.fitsInMonthlyLimit ? 'Sim' : 'Não'} good={m.checks.fitsInMonthlyLimit} />
          </View>

          <Text style={[st.footnote, { color: C.muted }]}>Análise baseada na Regra 50/30/20, reserva de emergência e fluxo de caixa mensal.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 20, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 12, marginTop: 2, maxWidth: 200 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(139,92,246,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(139,92,246,0.25)' },
  badgeText: { color: ACCENT.purple, fontSize: 11, fontWeight: '600' },
  card: { marginHorizontal: 20, marginBottom: 16, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 2 },
  hint: { fontSize: 11, marginBottom: 6 },
  prefixWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10 },
  prefix: { paddingHorizontal: 12, fontWeight: '600', fontSize: 14 },
  prefixInput: { flex: 1, padding: 12, fontSize: 15 },
  input: { borderWidth: 1.5, borderRadius: 10, padding: 13, fontSize: 15, marginTop: 6 },
  sliderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 },
  pctBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1 },
  pctText: { fontSize: 13, fontWeight: '600' },
  errorBox: { color: '#c0392b', backgroundColor: 'rgba(255,107,107,0.1)', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,107,107,0.3)' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT.primary, borderRadius: 10, padding: 15 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  resultCard: { marginHorizontal: 20, marginBottom: 16, padding: 20, borderRadius: 16, borderWidth: 1.5 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  resultLabel: { fontSize: 22, fontWeight: '800' },
  resultSub: { fontSize: 13, marginTop: 2 },
  explanationBox: { borderRadius: 12, padding: 14, marginBottom: 16 },
  explanationText: { fontSize: 14, lineHeight: 22 },
  metricCard: { borderRadius: 10, padding: 12, borderWidth: 1, gap: 3, marginBottom: 8 },
  metricItemLabel: { fontSize: 11 },
  metricItemValue: { fontSize: 16, fontWeight: '700' },
  metricItemSub: { fontSize: 11 },
  checksCard: { borderRadius: 12, overflow: 'hidden', marginBottom: 12, borderWidth: 1 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  metricLabel: { fontSize: 13, flex: 1 },
  metricValue: { fontWeight: '600', fontSize: 13 },
  footnote: { fontSize: 11, textAlign: 'center' },
});
