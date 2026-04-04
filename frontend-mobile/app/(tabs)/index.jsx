import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  ActivityIndicator, TouchableOpacity, Modal, Pressable,
  TextInput, Alert, Image, Switch, Platform, PanResponder
} from 'react-native';
import { StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { useTheme, ACCENT } from '../../src/contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../src/services/api';
import RNAndroidNotificationListener from 'react-native-android-notification-listener';
import { isSyncEnabled, setSyncEnabled } from '../../src/services/NotificationSync';

const MONTHS = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];

const STATUS_LABEL = {
  investir: '🚀 Margem para investimento!',
  otimo:    '✨ Ótima fase para guardar!',
  seguro:   '✅ Situação segura',
  atencao:  '⚠️ Atenção com os gastos',
  risco:    '🔴 Risco de excesso de gastos',
};
const STATUS_COLOR = {
  investir: '#8B5CF6', otimo: '#2ED573', seguro: '#00BFA5', atencao: '#FFC107', risco: '#FF6B6B',
};

const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

// ── StatCard ──────────────────────────────────────────────────
function StatCard({ icon, label, value, color, note, C }) {
  return (
    <View style={[s.statCard, { backgroundColor: C.surface, borderColor: C.border, borderLeftColor: color }]}>
      <Ionicons name={icon} size={18} color={color} style={{ marginBottom: 4 }} />
      <Text style={[s.statLabel, { color: C.muted }]}>{label}</Text>
      <Text style={[s.statValue, { color }]}>{value}</Text>
      {note ? <Text style={[s.statNote, { color: C.muted }]}>{note}</Text> : null}
    </View>
  );
}

// ── AlertBadge ────────────────────────────────────────────────
function AlertBadge({ type, message }) {
  const colors = {
    success: { bg: 'rgba(46,213,115,0.1)',  border: 'rgba(46,213,115,0.3)',  text: '#1a9e52' },
    warning: { bg: 'rgba(255,193,7,0.1)',   border: 'rgba(255,193,7,0.35)', text: '#a07a00' },
    danger:  { bg: 'rgba(255,107,107,0.1)', border: 'rgba(255,107,107,0.3)', text: '#c0392b' },
  }[type] || { bg: 'rgba(0,191,165,0.1)', border: 'rgba(0,191,165,0.3)', text: ACCENT.primary };
  return (
    <View style={[s.alertBadge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <Text style={[s.alertText, { color: colors.text }]}>{message}</Text>
    </View>
  );
}

// ── ProfileSheet ──────────────────────────────────────────────
function ProfileSheet({ visible, onClose, user, logout }) {
  const { isDark, toggleTheme, colors: C } = useTheme();
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [autoSync, setAutoSync] = useState(false);

  useEffect(() => {
    if (visible) {
      isSyncEnabled().then(setAutoSync);
    }
  }, [visible]);

  const handleToggleSync = async (val) => {
    if (val && Platform.OS === 'android') {
      const status = await RNAndroidNotificationListener.getPermissionStatus();
      if (status !== 'authorized') {
        Alert.alert(
          'Permissão Necessária',
          'Para ler notificações de bancos, você precisa autorizar o TACash nas configurações do Android.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Configurar', onPress: () => RNAndroidNotificationListener.requestPermission() }
          ]
        );
        return;
      }
    }
    await setSyncEnabled(val);
    setAutoSync(val);
  };

  async function handleSave() {
    setSaving(true);
    try {
      await api.put('/finance/account', form);
      setSuccess('Dados atualizados! ✓');
      setTimeout(() => setSuccess(''), 3000);
    } catch { Alert.alert('Erro', 'Não foi possível salvar.'); }
    finally { setSaving(false); }
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 5 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx),
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 20) {
          onClose();
        }
      }
    })
  ).current;

  function handleLogout() {
    onClose();
    Alert.alert('Sair', 'Deseja realmente sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => logout() },
    ]);
  }

  const initials = user?.name
    ?.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose}>
        <View
          style={[s.sheet, { backgroundColor: C.surface }]} 
          {...panResponder.panHandlers}
        >
          <Pressable onPress={e => e.stopPropagation()}>
          <View style={[s.handle, { backgroundColor: C.border }]} />

          {/* Avatar */}
          <View style={s.profileRow}>
            <View style={[s.avatar, { backgroundColor: ACCENT.primary }]}>
              <Text style={s.avatarText}>{initials}</Text>
            </View>
            <View>
              <Text style={[s.profileName, { color: C.text }]}>{user?.name || 'Usuário'}</Text>
              <Text style={[s.profileEmail, { color: C.muted }]}>{user?.email}</Text>
            </View>
          </View>

          <View style={[s.divider, { backgroundColor: C.border }]} />

          {/* Form */}
          <Text style={[s.sectionLabel, { color: C.muted }]}>DADOS PESSOAIS</Text>
          {success ? <Text style={s.successMsg}>{success}</Text> : null}

          {[
            { key: 'name',  label: 'Nome completo', icon: 'person-outline',  keyboard: 'default' },
            { key: 'email', label: 'E-mail',         icon: 'mail-outline',   keyboard: 'email-address' },
          ].map(f => (
            <View key={f.key} style={s.formGroup}>
              <Text style={[s.formLabel, { color: C.muted }]}>{f.label}</Text>
              <View style={[s.inputRow, { backgroundColor: C.input, borderColor: C.border }]}>
                <Ionicons name={f.icon} size={16} color={C.muted} style={{ marginRight: 8 }} />
                <TextInput
                  style={[s.input, { color: C.text }]}
                  value={form[f.key]}
                  placeholderTextColor={C.muted}
                  keyboardType={f.keyboard}
                  autoCapitalize={f.key === 'email' ? 'none' : 'words'}
                  onChangeText={v => setForm({ ...form, [f.key]: v })}
                />
              </View>
            </View>
          ))}

          <View style={s.infoNote}>
            <Ionicons name="shield-checkmark" size={15} color={ACCENT.primary} />
            <Text style={[s.infoNoteText, { color: C.muted }]}>Seus dados são protegidos e não serão compartilhados.</Text>
          </View>

          <TouchableOpacity style={s.saveBtn} onPress={handleSave} disabled={saving}>
            {saving
              ? <ActivityIndicator color="#fff" size="small" />
              : <><Ionicons name="save-outline" size={17} color="#fff" /><Text style={s.saveBtnText}> Atualizar dados</Text></>
            }
          </TouchableOpacity>

          {/* Tema */}
          <View style={[s.divider, { backgroundColor: C.border, marginTop: 16 }]} />
          <Text style={[s.sectionLabel, { color: C.muted }]}>APARÊNCIA</Text>
          <View style={s.themeRow}>
            <Ionicons
              name={isDark ? 'moon-outline' : 'sunny-outline'}
              size={20}
              color={isDark ? ACCENT.purple : ACCENT.warning}
            />
            <Text style={[s.themeLabel, { color: C.text }]}>{isDark ? 'Modo Escuro' : 'Modo Claro'}</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: '#ccc', true: `${ACCENT.primary}88` }}
              thumbColor={isDark ? ACCENT.primary : '#999'}
            />
          </View>

          {/* Sincronização Automática (Android) */}
          {Platform.OS === 'android' && (
            <View style={s.themeRow}>
              <Ionicons name="flash-outline" size={20} color={ACCENT.primary} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[s.themeLabel, { color: C.text }]}>Sincronização Automática</Text>
                <Text style={{ fontSize: 10, color: C.muted }}>Lê notificações de bancos (Beta)</Text>
              </View>
              <Switch
                value={autoSync}
                onValueChange={handleToggleSync}
                trackColor={{ false: '#ccc', true: `${ACCENT.primary}88` }}
                thumbColor={autoSync ? ACCENT.primary : '#999'}
              />
            </View>
          )}

          {/* Logout */}
          <View style={[s.divider, { backgroundColor: C.border }]} />
          <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={18} color={ACCENT.danger} />
            <Text style={s.logoutText}>Sair da conta</Text>
          </TouchableOpacity>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

// ── DASHBOARD ─────────────────────────────────────────────────
export default function DashboardScreen() {
  const { user, logout } = useAuth();
  const { colors: C } = useTheme();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selYear,  setSelYear]  = useState(now.getFullYear());
  const [data,     setData]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);

  async function fetchDashboard(m, y) {
    try {
      const res = await api.get('/finance/dashboard', { params: { month: m, year: y } });
      setData(res.data);
    } catch (err) {
      console.error('Dashboard:', err.response?.data || err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { fetchDashboard(selMonth, selYear); }, [selMonth, selYear]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboard(selMonth, selYear);
  }, [selMonth, selYear]);

  function navigate(dir) {
    let m = selMonth + dir, y = selYear;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setSelMonth(m); setSelYear(y); setLoading(true);
  }

  const isCurrentMonth = selMonth === (now.getMonth() + 1) && selYear === now.getFullYear();
  const sc = data ? (STATUS_COLOR[data.status] || ACCENT.primary) : ACCENT.primary;
  const initials = user?.name?.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase() || '?';

  if (loading) return (
    <View style={[s.container, { backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }]}>
      <ActivityIndicator size="large" color={ACCENT.primary} />
    </View>
  );

  return (
    <>
      <ScrollView
        style={[s.container, { backgroundColor: C.bg }]}
        contentContainerStyle={{ paddingBottom: 100 }}
        scrollIndicatorInsets={{ right: 1 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.primary} colors={[ACCENT.primary]} />
        }
      >
        {/* Header */}
        <View style={[s.header, { paddingTop: 8 }]}>
          <View style={s.logoRow}>
            <Image source={require('../../assets/images/logo.png')} style={s.logo} resizeMode="contain" />
            <Text style={[s.logoText, { color: ACCENT.primary }]}>TACash</Text>
          </View>
          <TouchableOpacity onPress={() => setProfileVisible(true)} style={[s.avatarCircle, { backgroundColor: ACCENT.primary }]}>
            <Text style={s.avatarText}>{initials}</Text>
          </TouchableOpacity>
        </View>

        <View style={s.pageTitle}>
          <Text style={[s.title, { color: C.text }]}>Dashboard</Text>
          <Text style={[s.subtitle, { color: C.muted }]}>Resumo financeiro mensal</Text>
        </View>

        {/* Mês */}
        <View style={[s.monthNav, { backgroundColor: C.surface, borderColor: C.border }]}>
          <TouchableOpacity onPress={() => navigate(-1)} style={s.monthBtn}>
            <Ionicons name="chevron-back" size={18} color={C.muted} />
          </TouchableOpacity>
          <Text style={[s.monthLabel, { color: C.text }]}>{MONTHS[selMonth - 1]} {selYear}</Text>
          <TouchableOpacity onPress={() => navigate(1)} style={s.monthBtn} disabled={isCurrentMonth}>
            <Ionicons name="chevron-forward" size={18} color={isCurrentMonth ? C.border : C.muted} />
          </TouchableOpacity>
        </View>

        {/* Status badge */}
        {data?.status && (
          <View style={[s.statusBadge, { backgroundColor: `${sc}22`, borderColor: `${sc}44` }]}>
            <Text style={[s.statusText, { color: sc }]}>{STATUS_LABEL[data.status]}</Text>
          </View>
        )}

        {/* 6 cards 2 por linha */}
        <View style={s.statsGrid}>
          {[
            { icon: 'trending-up-outline',      label: 'Entradas no mês',        value: fmt(data?.totalIncome),    color: ACCENT.success },
            { icon: 'trending-down-outline',    label: 'Saídas no mês',          value: fmt(data?.totalExpense),   color: ACCENT.danger },
            { icon: 'wallet-outline',           label: 'Resultado do mês',       value: fmt(data?.monthResult),    color: data?.monthResult >= 0 ? ACCENT.success : ACCENT.danger, note: data?.monthResult >= 0 ? '↑ Mês positivo' : '↓ Mês negativo' },
            { icon: 'cash-outline',             label: 'Sugestão de poupança',   value: fmt(data?.suggestedSavings), color: ACCENT.purple },
            { icon: 'shield-checkmark-outline', label: 'Já guardado',            value: fmt(data?.savedAmount),    color: ACCENT.primary },
            { icon: 'alert-circle-outline',     label: 'Disponível p/ gastar',   value: fmt(data?.freeToSpend),    color: ACCENT.warning },
          ].map((card, i) => (
            <StatCard key={i} {...card} C={C} />
          ))}
        </View>

        {/* Saldo no sistema */}
        <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Ionicons name="information-circle-outline" size={20} color={C.muted} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={[s.cardLabel, { color: C.muted }]}>SALDO NO SISTEMA</Text>
              <Text style={[s.systemBalance, { color: (data?.systemBalance ?? 0) >= 0 ? ACCENT.success : ACCENT.danger }]}>
                {fmt(data?.systemBalance)}
              </Text>
              <Text style={[s.systemNote, { color: C.muted }]}>
                Calculado com base em todas as transações registradas no TACash.
              </Text>
            </View>
          </View>
        </View>

        {/* Barra de gastos */}
        {data?.spendingLimit > 0 && (
          <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={[s.cardLabel, { color: C.muted }]}>LIMITE DE GASTOS — {MONTHS[selMonth - 1].toUpperCase()}</Text>
            <View style={[s.progressBg, { backgroundColor: C.border }]}>
              <View style={[s.progressFill, {
                width: `${Math.min(100, (data.totalExpense / data.spendingLimit) * 100)}%`,
                backgroundColor: sc,
              }]} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[s.progressLabel, { color: C.muted }]}>{fmt(data.totalExpense)} gastos</Text>
              <Text style={[s.progressLabel, { color: C.muted }]}>Limite: {fmt(data.spendingLimit)}</Text>
            </View>
          </View>
        )}

        {/* Alertas */}
        {data?.alerts?.length > 0 && (
          <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={[s.cardLabel, { color: C.muted }]}>ALERTAS E DICAS</Text>
            <View style={{ gap: 8 }}>
              {data.alerts.map((a, i) => <AlertBadge key={i} type={a.type} message={a.message} />)}
            </View>
          </View>
        )}

        {/* Últimas transações */}
        {data?.recentTransactions?.length > 0 && (
          <View style={[s.card, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={[s.cardLabel, { color: C.muted }]}>ÚLTIMAS TRANSAÇÕES</Text>
            {data.recentTransactions.slice(0, 5).map((tx) => {
              const isIncome = tx.type === 'income';
              // Exibe data em UTC para evitar bug de fuso horário em datas importadas via CSV
              const d = new Date(tx.date || tx.createdAt);
              const displayDate = `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')}/${d.getUTCFullYear()}`;
              return (
                <View key={tx.id} style={[s.txItem, { borderTopColor: C.border }]}>
                  <View style={[s.txIcon, { backgroundColor: isIncome ? 'rgba(46,213,115,0.1)' : 'rgba(255,107,107,0.1)' }]}>
                    <Ionicons name={isIncome ? 'trending-up' : 'trending-down'} size={18} color={isIncome ? ACCENT.success : ACCENT.danger} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.txDesc, { color: C.text }]} numberOfLines={1}>{tx.title || tx.description || 'Sem descrição'}</Text>
                    <Text style={[s.txMeta, { color: C.muted }]}>{tx.category || 'Geral'} · {displayDate}</Text>
                  </View>
                  <Text style={[s.txAmount, { color: isIncome ? ACCENT.success : ACCENT.danger }]}>
                    {isIncome ? '+' : '-'}{fmt(tx.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ProfileSheet visible={profileVisible} onClose={() => setProfileVisible(false)} user={user} logout={logout} />
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 4 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 30, height: 30, borderRadius: 8 },
  logoText: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  avatarCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#0F1117', fontWeight: '800', fontSize: 15 },

  pageTitle: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  title: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, marginTop: 2 },

  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginHorizontal: 20, marginBottom: 10, borderRadius: 10, padding: 10, borderWidth: 1 },
  monthBtn: { padding: 4 },
  monthLabel: { fontWeight: '600', fontSize: 15, minWidth: 140, textAlign: 'center' },

  statusBadge: { marginHorizontal: 20, marginBottom: 12, padding: 9, borderRadius: 20, borderWidth: 1, alignItems: 'center' },
  statusText: { fontWeight: '600', fontSize: 13 },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20, marginBottom: 10 },
  statCard: {
    flex: 1, flexBasis: '47%', maxWidth: '49%',
    padding: 11, borderRadius: 12, borderWidth: 1, borderLeftWidth: 3,
  },
  statLabel: { fontSize: 10, fontWeight: '500', marginBottom: 2 },
  statValue: { fontSize: 15, fontWeight: '700' },
  statNote: { fontSize: 10, marginTop: 1 },

  card: { marginHorizontal: 20, marginBottom: 10, padding: 16, borderRadius: 14, borderWidth: 1 },
  cardLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, marginBottom: 10 },
  systemBalance: { fontSize: 24, fontWeight: '700', marginBottom: 4 },
  systemNote: { fontSize: 11, lineHeight: 16 },
  progressBg: { height: 10, borderRadius: 99, overflow: 'hidden', marginBottom: 6 },
  progressFill: { height: '100%', borderRadius: 99 },
  progressLabel: { fontSize: 12 },
  alertBadge: { padding: 10, borderRadius: 10, borderWidth: 1 },
  alertText: { fontSize: 13, fontWeight: '500' },
  txItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
  txIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  txDesc: { fontSize: 13, fontWeight: '600' },
  txMeta: { fontSize: 11, marginTop: 2 },
  txAmount: { fontSize: 13, fontWeight: '700' },

  // Sheet de Perfil
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 48, borderTopWidth: 1 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 20 },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  profileName: { fontSize: 16, fontWeight: '700' },
  profileEmail: { fontSize: 12, marginTop: 2 },
  divider: { height: 1, marginVertical: 14 },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, marginBottom: 10 },
  successMsg: { color: '#1a9e52', backgroundColor: 'rgba(46,213,115,0.1)', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(46,213,115,0.3)' },
  formGroup: { marginBottom: 10 },
  formLabel: { fontSize: 12, fontWeight: '600', marginBottom: 5 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10 },
  input: { flex: 1, fontSize: 15 },
  infoNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: 'rgba(0,191,165,0.06)', borderWidth: 1, borderColor: 'rgba(0,191,165,0.18)', borderRadius: 10, padding: 12, marginBottom: 14 },
  infoNoteText: { fontSize: 12, flex: 1, lineHeight: 18 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT.primary, borderRadius: 10, padding: 13 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  themeLabel: { flex: 1, fontSize: 14, fontWeight: '500' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 4 },
  logoutText: { color: ACCENT.danger, fontSize: 14, fontWeight: '600' },
});
