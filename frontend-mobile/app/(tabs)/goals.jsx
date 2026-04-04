import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert, Platform, KeyboardAvoidingView, Modal
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const EMOJIS = ['🎯','✈️','💻','🏠','🚗','📱','🎓','💍','🌴','🏋️','🎸','💡'];

function GoalCard({ goal, C, onDeposit, onDelete, onDetails }) {
  const current = parseFloat(goal.savedAmount) || 0;
  const target = parseFloat(goal.targetAmount) || 0;
  const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
  const barColor = pct >= 100 ? ACCENT.success : pct >= 60 ? ACCENT.primary : pct >= 30 ? ACCENT.warning : ACCENT.danger;
  
  // Calculate days left to match web
  const deadlineDate = new Date(goal.deadline);
  const now = new Date();
  const diffTime = deadlineDate - now;
  const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isCompleted = pct >= 100;
  const isLate = daysLeft < 0 && !isCompleted;

  return (
    <TouchableOpacity 
      style={[gc.card, { backgroundColor: C.surface, borderColor: C.border }]} 
      activeOpacity={0.7} 
      onPress={() => onDetails({ ...goal, daysLeft, pct, barColor, current, target, isCompleted, isLate, deadlineDate })}
    >
      <View style={gc.cardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          <Text style={gc.emoji}>{goal.emoji || '🎯'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[gc.name, { color: C.text }]} numberOfLines={1}>{goal.name}</Text>
            {isCompleted ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Ionicons name="checkmark-circle" size={12} color={ACCENT.success} />
                <Text style={[gc.meta, { color: ACCENT.success }]}>Concluída!</Text>
              </View>
            ) : isLate ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Ionicons name="calendar" size={12} color={ACCENT.danger} />
                <Text style={[gc.meta, { color: ACCENT.danger }]}>Prazo encerrado</Text>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <Ionicons name="calendar" size={12} color={C.muted} />
                <Text style={[gc.meta, { color: C.muted }]}>Faltam {daysLeft} dias</Text>
              </View>
            )}
          </View>
        </View>
        <TouchableOpacity style={gc.deleteBtn} onPress={() => onDelete(goal.id)}>
          <Ionicons name="trash-outline" size={17} color={ACCENT.danger} />
        </TouchableOpacity>
      </View>

      <View style={[gc.progressBg, { backgroundColor: C.border }]}>
        <View style={[gc.progressFill, { width: `${pct}%`, backgroundColor: barColor }]} />
      </View>

      <View style={gc.infoRow}>
        <View style={{ flex: 1 }}>
          <Text style={[gc.infoValue, { color: C.text }]}>
            {fmt(current)} <Text style={[gc.infoLabel, { color: C.muted }]}>guardados</Text>
          </Text>
        </View>
        <Text style={[gc.pct, { color: barColor }]}>{pct.toFixed(0)}%</Text>
      </View>

      <Text style={[gc.infoLabel, { color: C.muted }]}>meta: {fmt(target)}</Text>

      {pct < 100 && (
        <TouchableOpacity style={[gc.depositBtn, { backgroundColor: 'transparent', borderColor: C.border }]} 
          onPress={(e) => { 
            e.stopPropagation(); 
            onDeposit(goal); 
          }}>
          <Ionicons name="add" size={16} color={C.text} />
          <Text style={[gc.depositText, { color: C.text }]}> Registrar depósito</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

export default function GoalsScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', targetAmount: '', deadline: '', description: '', emoji: '🎯' });
  const [depositing, setDepositing] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  const [detailsModal, setDetailsModal] = useState(null);

  const fetchGoals = useCallback(async () => {
    try {
      const res = await api.get('/finance/goals');
      setGoals(res.data.goals || []);
    } catch { /* silente */ }
    finally { setRefreshing(false); setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { 
    if (!loading) setRefreshing(true);
    fetchGoals(); 
  }, [fetchGoals, loading]));

  async function handleCreate() {
    if (!form.name || !form.targetAmount || !form.deadline) {
      return Alert.alert('Campos obrigatórios', 'Preencha nome, valor e prazo.');
    }
    setSubmitting(true);
    try {
      await api.post('/finance/goals', form);
      setForm({ name: '', targetAmount: '', deadline: '', description: '', emoji: '🎯' });
      setShowForm(false);
      fetchGoals();
    } catch { Alert.alert('Erro', 'Não foi possível criar a meta.'); }
    finally { setSubmitting(false); }
  }

  function handleDelete(id) {
    Alert.alert('Remover Meta', 'Deseja desistir e apagar esta meta permanentemente?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        try {
          await api.delete(`/finance/goals/${id}`);
          fetchGoals();
        } catch { Alert.alert('Erro', 'Não foi possível excluir.'); }
      }}
    ]);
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
      <View style={[st.header, { paddingTop: Platform.OS === 'android' ? 50 : Math.max(insets.top, 50) + 12 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.title, { color: C.text }]}>Metas Financeiras</Text>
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
          
          <Text style={[st.formLabel, { color: C.muted }]}>Ícone da meta</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 5 }}>
              {EMOJIS.map(e => (
                <TouchableOpacity key={e} onPress={() => setForm({...form, emoji: e})}
                  style={[st.emojiBtn, form.emoji === e && { backgroundColor: ACCENT.primary, borderColor: ACCENT.primary }]}>
                  <Text style={{ fontSize: 20 }}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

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
        <GoalCard key={g.id} goal={g} C={C} onDeposit={g => { setDepositing(g); setDepositAmount(''); }} onDelete={handleDelete} onDetails={setDetailsModal} />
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

      {/* Modal de Detalhes */}
      <Modal visible={!!detailsModal} transparent animationType="fade" onRequestClose={() => setDetailsModal(null)}>
        {detailsModal && (() => {
          const m = detailsModal;
          const displayDeadline = `${String(m.deadlineDate.getUTCDate()).padStart(2,'0')}/${String(m.deadlineDate.getUTCMonth()+1).padStart(2,'0')}/${m.deadlineDate.getUTCFullYear()}`;
          const remainingTotal = m.target - m.current;
          let monthsCount = Math.ceil(m.daysLeft / 30);
          if (monthsCount < 1) monthsCount = 1;
          const monthlyNeeded = remainingTotal > 0 ? (remainingTotal / monthsCount) : 0;
          
          return (
            <View style={st.modalOverlay}>
              <View style={[st.detailsContent, { backgroundColor: C.surface, borderColor: C.border }]}>
                <View style={[st.header, { borderBottomWidth: 0, paddingHorizontal: 0, paddingBottom: 0, marginBottom: 16 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 24 }}>{m.emoji || '🎯'}</Text>
                    <Text style={[st.detailsTitle, { color: C.text }]}>Detalhes da Meta</Text>
                  </View>
                  <TouchableOpacity onPress={() => setDetailsModal(null)}>
                    <Ionicons name="close" size={24} color={C.text} />
                  </TouchableOpacity>
                </View>

                <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                  <Text style={[st.infoLabel, { color: C.muted }]}>Nome da meta</Text>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{m.name}</Text>
                </View>

                <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                  <Text style={[st.infoLabel, { color: C.muted }]}>Progresso</Text>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: m.barColor }}>
                    {m.pct.toFixed(0)}% <Text style={{ fontSize: 13, color: C.muted, fontWeight: '500' }}>({fmt(m.current)} de {fmt(m.target)})</Text>
                  </Text>
                </View>

                {!m.isCompleted && remainingTotal > 0 && (
                  <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                    <Text style={[st.infoLabel, { color: C.muted }]}>Falta Guardar</Text>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{fmt(remainingTotal)}</Text>
                  </View>
                )}

                <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                  <Text style={[st.infoLabel, { color: C.muted }]}>Prazo Final</Text>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{displayDeadline}</Text>
                </View>

                {!m.isCompleted && !m.isLate && (
                  <>
                    <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                      <Text style={[st.infoLabel, { color: C.muted }]}>Tempo Restante</Text>
                      <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{m.daysLeft} dias</Text>
                    </View>
                    <View style={[st.detailRow, { borderBottomColor: C.border }]}>
                      <Text style={[st.infoLabel, { color: C.muted }]}>Investimento Ideal</Text>
                      <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{fmt(monthlyNeeded)} / mês</Text>
                    </View>
                  </>
                )}

                <TouchableOpacity style={[st.btn, { marginTop: 16 }]} onPress={() => setDetailsModal(null)}>
                  <Text style={st.btnText}>Fechar</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}
      </Modal>

    </ScrollView>
  );
}

const gc = StyleSheet.create({
  card: { marginHorizontal: 20, marginBottom: 16, padding: 18, borderRadius: 16, borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  emoji: { fontSize: 24 },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 1 },
  deleteBtn: { padding: 6, marginRight: -6 },
  progressBg: { height: 8, borderRadius: 99, overflow: 'hidden', marginBottom: 12 },
  progressFill: { height: '100%', borderRadius: 99 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  infoLabel: { fontSize: 12 },
  infoValue: { fontSize: 15, fontWeight: '700' },
  pct: { fontSize: 18, fontWeight: '800' },
  depositBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, padding: 12, marginTop: 12 },
  depositText: { fontWeight: '700', fontSize: 14 },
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
  emojiBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#333' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24, zIndex: 1000 },
  detailsContent: { padding: 24, borderRadius: 20, borderWidth: 1, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5 },
  detailsTitle: { fontSize: 18, fontWeight: '700' },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  infoLabel: { fontSize: 13, fontWeight: '500' }
});
