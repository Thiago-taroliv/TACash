import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Platform
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

function GoalCard({ goal, C, onDeposit }) {
  const current = parseFloat(goal.savedAmount) || 0;
  const target = parseFloat(goal.targetAmount) || 0;
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  const barColor = pct >= 100 ? ACCENT.success : pct >= 60 ? ACCENT.primary : pct >= 30 ? ACCENT.warning : ACCENT.danger;
  const deadlineDate = new Date(goal.deadline);
  const deadline = `${String(deadlineDate.getUTCDate()).padStart(2,'0')}/${String(deadlineDate.getUTCMonth()+1).padStart(2,'0')}/${deadlineDate.getUTCFullYear()}`;
  const remaining = target - current;

  return (
    <View style={[gc.card, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={gc.cardHeader}>
        <View>
          <Text style={[gc.name, { color: C.text }]}>{goal.name}</Text>
          <Text style={[gc.meta, { color: C.muted }]}>Prazo: {deadline}</Text>
        </View>
        {pct >= 100 && (
          <View style={gc.completedBadge}>
            <Ionicons name="checkmark-circle" size={14} color={ACCENT.success} />
            <Text style={gc.completedText}>Concluída!</Text>
          </View>
        )}
      </View>

      <View style={[gc.progressBg, { backgroundColor: C.border }]}>
        <View style={[gc.progressFill, { width: `${pct}%`, backgroundColor: barColor }]} />
      </View>

      <View style={gc.infoRow}>
        <View>
          <Text style={[gc.infoLabel, { color: C.muted }]}>Guardado</Text>
          <Text style={[gc.infoValue, { color: barColor }]}>{fmt(current)}</Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={[gc.pct, { color: barColor }]}>{pct.toFixed(0)}%</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[gc.infoLabel, { color: C.muted }]}>Meta</Text>
          <Text style={[gc.infoValue, { color: C.text }]}>{fmt(target)}</Text>
        </View>
      </View>

      {remaining > 0 && (
        <Text style={[gc.remaining, { color: C.muted }]}>Faltam {fmt(remaining)} para atingir a meta</Text>
      )}

      {pct < 100 && (
        <TouchableOpacity style={gc.depositBtn} onPress={() => onDeposit(goal)}>
          <Ionicons name="add-circle-outline" size={16} color="#fff" />
          <Text style={gc.depositText}> Registrar depósito</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function GoalsScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', deadline: '', description: '' });
  const [depositing, setDepositing] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchGoals = useCallback(async () => {
    try {
      const res = await api.get('/finance/goals');
      setGoals(res.data.goals || []);
    } catch { /* silente */ }
    finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { setLoading(true); fetchGoals(); }, [fetchGoals]));

  async function handleCreate() {
    if (!form.name || !form.targetAmount || !form.deadline) {
      return Alert.alert('Campos obrigatórios', 'Preencha nome, valor e prazo.');
    }
    setSubmitting(true);
    try {
      await api.post('/finance/goals', form);
      setForm({ name: '', targetAmount: '', deadline: '', description: '' });
      setShowForm(false);
      fetchGoals();
    } catch { Alert.alert('Erro', 'Não foi possível criar a meta.'); }
    finally { setSubmitting(false); }
  }

  async function handleDeposit() {
    if (!depositAmount) return;
    setSubmitting(true);
    try {
      await api.put(`/finance/goals/${depositing.id}`, { deposit: depositAmount });
      setDepositing(null); setDepositAmount('');
      fetchGoals();
    } catch { Alert.alert('Erro', 'Depósito falhou.'); }
    finally { setSubmitting(false); }
  }

  if (loading) return (
    <View style={[st.center, { backgroundColor: C.bg }]}>
      <ActivityIndicator size="large" color={ACCENT.primary} />
    </View>
  );

  const completed = goals.filter(g => (parseFloat(g.savedAmount) || 0) >= parseFloat(g.targetAmount)).length;

  return (
    <ScrollView style={[st.container, { backgroundColor: C.bg }]} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={[st.header, { paddingTop: Math.max(insets.top, 24) + 12, borderBottomColor: C.border }]}>
        <View>
          <Text style={[st.title, { color: C.text }]}>Metas</Text>
          <Text style={[st.subtitle, { color: C.muted }]}>Objetivos de poupança</Text>
        </View>
        {goals.length > 0 && (
          <View style={st.statsRow}>
            <Text style={[st.statNum, { color: ACCENT.primary }]}>{goals.length}</Text>
            <Text style={[st.statLabel, { color: C.muted }]}>metas</Text>
            <View style={[st.statDivider, { backgroundColor: C.border }]} />
            <Text style={[st.statNum, { color: ACCENT.success }]}>{completed}</Text>
            <Text style={[st.statLabel, { color: C.muted }]}>concluídas</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={[st.addBtn, { backgroundColor: C.surface, borderColor: C.border }]}
        onPress={() => setShowForm(!showForm)}>
        <Ionicons name={showForm ? 'chevron-up' : 'add-circle-outline'} size={20} color={ACCENT.primary} />
        <Text style={[st.addBtnText, { color: ACCENT.primary }]}>{showForm ? 'Cancelar' : 'Nova meta'}</Text>
      </TouchableOpacity>

      {showForm && (
        <View style={[st.formCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>CRIAR NOVA META</Text>
          {[
            { key: 'name',         label: 'Nome da meta',   ph: 'Ex: Viagem para Europa',  type: 'default' },
            { key: 'targetAmount', label: 'Valor a guardar',ph: 'R$ 0,00',                  type: 'numeric'  },
            { key: 'deadline',     label: 'Prazo (AAAA-MM-DD)', ph: '2025-12-31',           type: 'default' },
            { key: 'description',  label: 'Descrição',      ph: 'Opcional...',              type: 'default' },
          ].map(f => (
            <View key={f.key} style={{ marginBottom: 12 }}>
              <Text style={[st.formLabel, { color: C.muted }]}>{f.label}</Text>
              <TextInput style={[st.input, { backgroundColor: C.input, borderColor: C.border, color: C.text }]}
                placeholder={f.ph} placeholderTextColor={C.muted} keyboardType={f.type}
                value={form[f.key]} onChangeText={v => setForm({ ...form, [f.key]: v })} />
            </View>
          ))}
          <TouchableOpacity style={st.btn} onPress={handleCreate} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={st.btnText}>Criar meta</Text>}
          </TouchableOpacity>
        </View>
      )}

      {goals.length === 0 ? (
        <View style={[st.emptyCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Ionicons name="flag-outline" size={52} color={C.muted} />
          <Text style={[st.emptyTitle, { color: C.text }]}>Nenhuma meta ainda</Text>
          <Text style={[st.emptyText, { color: C.muted }]}>Crie seu primeiro objetivo e acompanhe o progresso.</Text>
        </View>
      ) : goals.map(g => (
        <GoalCard key={g.id} goal={g} C={C} onDeposit={g => { setDepositing(g); setDepositAmount(''); }} />
      ))}

      {/* Modal de depósito */}
      {depositing && (
        <View style={[st.depositModal, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Text style={[st.cardLabel, { color: C.muted }]}>DEPÓSITO — {depositing.name.toUpperCase()}</Text>
          <View style={[st.prefixWrap, { backgroundColor: C.input, borderColor: C.border }]}>
            <Text style={[st.prefix, { color: C.muted }]}>R$</Text>
            <TextInput style={[st.prefixInput, { color: C.text }]} keyboardType="numeric" placeholder="0,00"
              placeholderTextColor={C.muted} value={depositAmount} onChangeText={setDepositAmount} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TouchableOpacity style={[st.btn, { flex: 1 }]} onPress={handleDeposit} disabled={submitting}>
              <Text style={st.btnText}>{submitting ? '...' : 'Confirmar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[st.btnGhost, { flex: 1, borderColor: C.border }]} onPress={() => setDepositing(null)}>
              <Text style={[st.btnGhostText, { color: C.muted }]}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const gc = StyleSheet.create({
  card: { marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  name: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 11, marginTop: 2 },
  completedBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(46,213,115,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  completedText: { color: ACCENT.success, fontSize: 11, fontWeight: '600' },
  progressBg: { height: 10, borderRadius: 99, overflow: 'hidden', marginBottom: 10 },
  progressFill: { height: '100%', borderRadius: 99 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  infoLabel: { fontSize: 11 },
  infoValue: { fontSize: 14, fontWeight: '700' },
  pct: { fontSize: 20, fontWeight: '800' },
  remaining: { fontSize: 11, marginBottom: 12 },
  depositBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT.primary, borderRadius: 10, padding: 11 },
  depositText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

const st = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statNum: { fontSize: 18, fontWeight: '800' },
  statLabel: { fontSize: 11 },
  statDivider: { width: 1, height: 16, marginHorizontal: 6 },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 20, marginBottom: 12, padding: 14, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed' },
  addBtnText: { fontWeight: '700', fontSize: 14 },
  formCard: { marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 12 },
  formLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  input: { borderWidth: 1.5, borderRadius: 10, padding: 12, fontSize: 15 },
  btn: { alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT.primary, borderRadius: 10, padding: 14 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnGhost: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, padding: 13, borderWidth: 1.5 },
  btnGhostText: { fontWeight: '600', fontSize: 14 },
  emptyCard: { marginHorizontal: 20, padding: 40, borderRadius: 14, borderWidth: 1, alignItems: 'center', gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyText: { fontSize: 13, textAlign: 'center' },
  depositModal: { marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  prefixWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10 },
  prefix: { paddingHorizontal: 12, fontWeight: '600', fontSize: 14 },
  prefixInput: { flex: 1, padding: 12, fontSize: 15 },
});
