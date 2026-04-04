import React, { useState, useCallback, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  RefreshControl, ActivityIndicator, TouchableOpacity, ScrollView, Platform,
  Modal, Alert, TextInput
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';
import DateTimePicker from '@react-native-community/datetimepicker';

const MONTHS_NAMES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const CATEGORIES = ['Alimentação','Transporte','Moradia','Saúde','Lazer','Educação','Investimento','Salário','Freelance','Outros'];
const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

function TransactionItem({ item, onEdit, onDelete }) {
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
      <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
        <Text style={[styles.txAmount, { color: isIncome ? ACCENT.success : ACCENT.danger }]}>
          {isIncome ? '+' : '-'}{fmt(item.amount)}
        </Text>
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
          <TouchableOpacity onPress={() => onEdit(item)}>
            <Ionicons name="pencil" size={16} color={C.muted} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(item.id)}>
            <Ionicons name="trash" size={16} color={ACCENT.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function TransactionsScreen() {
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear]   = useState(now.getFullYear());
  const [type, setType]   = useState('');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: '', amount: '', type: 'expense', category: 'Outros', date: new Date() });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleOpenForm = (tx = null) => {
    if (tx) {
      setEditingId(tx.id);
      const d = new Date(tx.date || tx.createdAt);
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
      setForm({ title: tx.title, amount: tx.amount.toString(), type: tx.type, category: tx.category, date: d });
    } else {
      setEditingId(null);
      setForm({ title: '', amount: '', type: 'expense', category: 'Outros', date: new Date() });
    }
    setModalVisible(true);
  };

  const handleSave = async () => {
    setSubmitting(true);
    try {
      const payload = { ...form, date: form.date.toISOString().split('T')[0] };
      if (editingId) {
        await api.put(`/transactions/${editingId}`, payload);
      } else {
        await api.post('/transactions', payload);
      }
      setModalVisible(false);
      fetchTx(month, year, type);
    } catch (err) {
      Alert.alert('Erro', err.response?.data?.error || 'Erro ao salvar.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id) => {
    Alert.alert('Remover Transação', 'Deseja excluir esta transação?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => {
        try {
          await api.delete(`/transactions/${id}`);
          fetchTx(month, year, type);
        } catch (err) { Alert.alert('Erro', 'Não foi possível excluir.'); }
      }}
    ]);
  };

  const handleClearAll = () => {
    Alert.alert('Limpar Tudo', 'Deseja apagar TODAS as transações? Isso não tem volta.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sim', style: 'destructive', onPress: async () => {
        try {
          await api.delete('/transactions/all');
          fetchTx(month, year, type);
        } catch (err) { Alert.alert('Erro', 'Não foi possível limpar.'); }
      }}
    ]);
  };

  async function fetchTx(m, y, t) {
    try {
      const params = {};
      if (m) params.month = m;
      if (y) params.year = y;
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
      <View style={[styles.header, { paddingTop: Platform.OS === 'android' ? 50 : Math.max(insets.top, 50) + 12 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Text style={[styles.title, { color: C.text }]}>Transações</Text>
            <Text style={[styles.subtitle, { color: C.muted }]}>Histórico de Entradas e Saídas</Text>
          </View>
        </View>
        <View style={styles.topActionsRow}>
          <TouchableOpacity style={[styles.btnTop, { backgroundColor: ACCENT.danger }]} onPress={handleClearAll}>
            <Ionicons name="trash" size={16} color="#fff" />
            <Text style={styles.btnTopText}>Limpar Tudo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.btnTop, { backgroundColor: ACCENT.primary }]} onPress={() => handleOpenForm()}>
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.btnTopText}>Nova</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Controles de Ano e Mês */}
      <View style={styles.yearRow}>
        <TouchableOpacity onPress={() => setYear(y => y - 1)} style={styles.yearBtn}>
          <Ionicons name="chevron-back" size={20} color={C.text} />
        </TouchableOpacity>
        <Text style={[styles.yearText, { color: C.text }]}>{year}</Text>
        <TouchableOpacity onPress={() => setYear(y => y + 1)} style={styles.yearBtn}>
          <Ionicons name="chevron-forward" size={20} color={C.text} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthPills}>
        <TouchableOpacity onPress={() => setMonth('')}
          style={[styles.pill, { borderColor: month === '' ? ACCENT.primary : C.border, backgroundColor: month === '' ? ACCENT.primary : 'transparent' }]}>
          <Text style={[styles.pillText, { color: month === '' ? '#fff' : C.muted }]}>Todos</Text>
        </TouchableOpacity>
        {MONTHS_NAMES.map((m, i) => {
          const num = i + 1;
          const active = month === num;
          return (
            <TouchableOpacity key={m} onPress={() => setMonth(num)}
              style={[styles.pill, { borderColor: active ? ACCENT.primary : C.border, backgroundColor: active ? ACCENT.primary : 'transparent' }]}>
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
        renderItem={({ item }) => <TransactionItem item={item} onEdit={handleOpenForm} onDelete={handleDelete} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.primary} colors={[ACCENT.primary]} />}
        ListEmptyComponent={() => (
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={48} color={C.muted} />
            <Text style={[styles.emptyTitle, { color: C.text }]}>Nenhuma transação</Text>
            <Text style={[styles.emptyText, { color: C.muted }]}>
              {month ? `Não há transações em ${MONTHS_NAMES[month - 1]}/${year}.` : 'Nenhuma transação encontrada.'}
            </Text>
          </View>
        )}
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: C.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.text }]}>{editingId ? 'Editar Transação' : 'Nova Transação'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}><Ionicons name="close" size={24} color={C.text} /></TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: 10 }} automaticallyAdjustKeyboardInsets={true}>
              <TextInput
                style={[styles.input, { color: C.text, borderColor: C.border }]}
                placeholder="Título (ex: Aluguel)"
                placeholderTextColor={C.muted}
                value={form.title}
                onChangeText={t => setForm({ ...form, title: t })}
              />
              <TextInput
                style={[styles.input, { color: C.text, borderColor: C.border }]}
                placeholder="Valor (ex: 1500.00)"
                placeholderTextColor={C.muted}
                keyboardType="numeric"
                value={form.amount}
                onChangeText={t => setForm({ ...form, amount: t })}
              />
              
              <Text style={[styles.label, { color: C.text }]}>Tipo</Text>
              <View style={styles.pickerRow}>
                {[{ v: 'expense', l: 'Saída' }, { v: 'income', l: 'Entrada' }].map(t => (
                  <TouchableOpacity key={t.v} onPress={() => setForm({ ...form, type: t.v })}
                    style={[styles.pickerOpt, { backgroundColor: form.type === t.v ? ACCENT.primary : 'transparent', borderColor: form.type === t.v ? ACCENT.primary : C.border }]}>
                    <Text style={{ fontSize: 13, color: form.type === t.v ? '#fff' : C.text }}>{t.l}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.label, { color: C.text }]}>Categoria</Text>
              <View style={styles.pickerRow}>
                {CATEGORIES.map(c => (
                  <TouchableOpacity key={c} onPress={() => setForm({ ...form, category: c })}
                    style={[styles.pickerOpt, { backgroundColor: form.category === c ? ACCENT.primary : 'transparent', borderColor: form.category === c ? ACCENT.primary : C.border }]}>
                    <Text style={{ fontSize: 12, color: form.category === c ? '#fff' : C.text }}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.label, { color: C.text }]}>Data</Text>
              {Platform.OS === 'ios' ? (
                <DateTimePicker
                  value={form.date}
                  mode="date"
                  display="default"
                  locale="pt-BR"
                  onChange={(e, d) => { if(d) setForm({ ...form, date: d }) }}
                  themeVariant={C.bg === '#000000' ? "dark" : "light"}
                />
              ) : (
                <>
                  <TouchableOpacity style={[styles.input, { justifyContent: 'center', borderColor: C.border }]} onPress={() => setShowDatePicker(true)}>
                    <Text style={{ color: C.text }}>{form.date.toLocaleDateString('pt-BR')}</Text>
                  </TouchableOpacity>
                  {showDatePicker && (
                    <DateTimePicker
                      value={form.date}
                      mode="date"
                      display="default"
                      onChange={(e, d) => { setShowDatePicker(false); if(d) setForm({ ...form, date: d }) }}
                    />
                  )}
                </>
              )}

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Salvar</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingHorizontal: 20, paddingBottom: 8 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, gap: 20 },
  yearBtn: { padding: 5 },
  yearText: { fontSize: 16, fontWeight: '600' },
  monthPills: { paddingHorizontal: 20, paddingBottom: 10, gap: 6 },
  pill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, borderWidth: 1.5, height: 32, justifyContent: 'center' },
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
  topActionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btnTop: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  btnTopText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 15, marginBottom: 15 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  pickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 },
  pickerOpt: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  saveBtn: { backgroundColor: '#3498db', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 20, marginBottom: 20 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
