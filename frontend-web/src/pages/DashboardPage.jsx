import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  ShieldCheck, AlertTriangle, ChevronLeft, ChevronRight, Info, Activity,
} from 'lucide-react';
import api from '../services/api';

// ─── helpers ────────────────────────────────────────────────────
const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const MONTHS = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];

// ─── sub-components ─────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color, note }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ color }}><Icon size={22} /></div>
      <div style={{ flex: 1 }}>
        <p className="stat-label">{label}</p>
        <p className="stat-value" style={{ color }}>{value}</p>
        {note && <p className="stat-note">{note}</p>}
      </div>
    </div>
  );
}

function AlertBadge({ type, message }) {
  const c = {
    success: { bg: 'rgba(46,213,115,0.1)',  border: 'rgba(46,213,115,0.3)',  text: '#1a9e52' },
    warning: { bg: 'rgba(255,193,7,0.1)',   border: 'rgba(255,193,7,0.35)', text: '#a07a00' },
    danger:  { bg: 'rgba(255,107,107,0.1)', border: 'rgba(255,107,107,0.3)',text: '#c0392b' },
  }[type] || {};
  return (
    <div className="alert-badge" style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}>
      {message}
    </div>
  );
}

// ─── Tabela de histórico de meses ───────────────────────────────
function HistoryTable({ history, onSelectMonth }) {
  return (
    <div className="card">
      <p className="card-label">Comparativo dos últimos 6 meses</p>
      <div style={{ overflowX: 'auto' }}>
        <table className="history-table">
          <thead>
            <tr>
              <th>Mês</th>
              <th>Entradas</th>
              <th>Saídas</th>
              <th>Resultado</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr
                key={`${h.month}-${h.year}`}
                className="history-row"
                onClick={() => onSelectMonth(h.month, h.year)}
                title="Clique para ver este mês na dashboard"
              >
                <td>{h.label}</td>
                <td style={{ color: 'var(--color-success)' }}>{fmt(h.income)}</td>
                <td style={{ color: 'var(--color-danger)'  }}>{fmt(h.expense)}</td>
                <td style={{ color: h.result >= 0 ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 700 }}>
                  {h.result >= 0 ? '+' : ''}{fmt(h.result)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="stat-note" style={{ marginTop: '0.6rem' }}>
        💡 Clique em qualquer mês para visualizá-lo na dashboard.
      </p>
    </div>
  );
}

// ─── MAIN ────────────────────────────────────────────────────────
export default function DashboardPage() {
  const now = new Date();
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selYear,  setSelYear]  = useState(now.getFullYear());
  const [data,         setData]         = useState(null);
  const [predictive,   setPredictive]   = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  const fetchDashboard = useCallback((m, y) => {
    setLoading(true);
    Promise.all([
      api.get('/finance/dashboard', { params: { month: m, year: y } }),
      api.get('/finance/analysis/alerts'),
    ])
      .then(([dashRes, alertsRes]) => {
        setData(dashRes.data);
        setPredictive(alertsRes.data.alerts || []);
      })
      .catch(() => setError('Não foi possível carregar o dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchDashboard(selMonth, selYear); }, [fetchDashboard, selMonth, selYear]);

  function navigate(dir) {
    let m = selMonth + dir;
    let y = selYear;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setSelMonth(m);
    setSelYear(y);
  }

  if (loading) return <div className="page-loading">Carregando dashboard…</div>;
  if (error)   return <div className="page-error">{error}</div>;

  const STATUS_COLOR = {
    investir: '#8B5CF6', otimo: '#2ED573',
    seguro: '#00BFA5',   atencao: '#FFC107', risco: '#FF6B6B',
  };
  const STATUS_LABEL = {
    investir: '🚀 Margem para investimento!',
    otimo:    '✨ Ótima fase para guardar!',
    seguro:   '✅ Situação financeira segura',
    atencao:  '⚠️ Atenção com os gastos',
    risco:    '🔴 Risco de excesso de gastos',
  };

  const sc      = STATUS_COLOR[data.status] || '#00BFA5';
  const isCurrentMonth = selMonth === (now.getMonth() + 1) && selYear === now.getFullYear();

  return (
    <div className="page">
      {/* Cabeçalho com navegação de mês */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">Resumo financeiro mensal</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="month-nav">
            <button className="month-nav-btn" onClick={() => navigate(-1)} title="Mês anterior">
              <ChevronLeft size={18} />
            </button>
            <span className="month-nav-label">
              {MONTHS[selMonth - 1]} {selYear}
            </span>
            <button
              className="month-nav-btn"
              onClick={() => navigate(1)}
              disabled={isCurrentMonth}
              title="Próximo mês"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <span
            className="status-badge"
            style={{ background: `${sc}22`, color: sc, border: `1px solid ${sc}44` }}
          >
            {STATUS_LABEL[data.status]}
          </span>
        </div>
      </div>

      {/* Cards de estatísticas do mês selecionado */}
      <div className="stats-grid">
        <StatCard
          icon={TrendingUp}
          label="Entradas no mês"
          value={fmt(data.totalIncome)}
          color="var(--color-success)"
        />
        <StatCard
          icon={TrendingDown}
          label="Saídas no mês"
          value={fmt(data.totalExpense)}
          color="var(--color-danger)"
        />
        <StatCard
          icon={Wallet}
          label="Resultado do mês"
          value={fmt(data.monthResult)}
          color={data.monthResult >= 0 ? 'var(--color-success)' : 'var(--color-danger)'}
          note={data.monthResult >= 0 ? '↑ Mês positivo' : '↓ Mês negativo'}
        />
        <StatCard
          icon={PiggyBank}
          label="Sugestão de poupança"
          value={fmt(data.suggestedSavings)}
          color="#8B5CF6"
        />
        <StatCard
          icon={ShieldCheck}
          label="Já guardado (acumulado)"
          value={fmt(data.savedAmount)}
          color="#00BFA5"
        />
        <StatCard
          icon={AlertTriangle}
          label="Disponível para gastar"
          value={fmt(data.freeToSpend)}
          color="#F59E0B"
        />
      </div>

      {/* Saldo no sistema com aviso */}
      <div className="card system-balance-card">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <Info size={20} style={{ color: 'var(--text-muted)', marginTop: '0.1rem', flexShrink: 0 }} />
          <div>
            <p className="card-label" style={{ marginBottom: '0.25rem' }}>
              Saldo no sistema (somente transações registradas)
            </p>
            <p style={{ fontSize: '1.4rem', fontWeight: 700, color: data.systemBalance >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
              {fmt(data.systemBalance)}
            </p>
            <p className="stat-note" style={{ marginTop: '0.3rem' }}>
              Este saldo é calculado com base em todas as transações importadas ou cadastradas
              manualmente no TACash. Ele pode ser diferente do saldo real no seu banco, pois
              não inclui movimentações que não foram registradas aqui.
            </p>
          </div>
        </div>
      </div>

      {/* Barra de progresso de gastos */}
      <div className="card">
        <p className="card-label">Limite de gastos — {MONTHS[selMonth - 1]} {selYear}</p>
        <div className="progress-bar-bg">
          <div
            className="progress-bar-fill"
            style={{
              width: `${Math.min(100, data.spendingLimit > 0 ? (data.totalExpense / data.spendingLimit) * 100 : 0)}%`,
              background: sc,
            }}
          />
        </div>
        <div className="progress-bar-labels">
          <span>{fmt(data.totalExpense)} gastos</span>
          <span>Limite: {fmt(data.spendingLimit)}</span>
        </div>
      </div>

      {/* Alertas do mês */}
      <div className="card">
        <p className="card-label">Alertas e dicas</p>
        <div className="alerts-list">
          {data.alerts.map((a, i) => <AlertBadge key={i} type={a.type} message={a.message} />)}
        </div>
      </div>

      {/* Alertas preditivos */}
      {predictive.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Activity size={16} style={{ color: 'var(--primary)' }} />
            <p className="card-label" style={{ marginBottom: 0 }}>Alertas preditivos</p>
          </div>
          <div className="alerts-list">
            {predictive.map((a, i) => <AlertBadge key={i} type={a.type === 'info' ? 'warning' : a.type} message={a.message} />)}
          </div>
        </div>
      )}

      {/* Histórico comparativo */}
      {data.history && (
        <HistoryTable
          history={data.history}
          onSelectMonth={(m, y) => { setSelMonth(m); setSelYear(y); }}
        />
      )}
    </div>
  );
}
