import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Wallet, PiggyBank, ShieldCheck, AlertTriangle } from 'lucide-react';
import api from '../services/api';

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="stat-card">
      <div className="stat-icon" style={{ color }}>
        <Icon size={22} />
      </div>
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value" style={{ color }}>{value}</p>
      </div>
    </div>
  );
}

function AlertBadge({ type, message }) {
  const colors = {
    success: { bg: 'rgba(46,213,115,0.12)', border: 'rgba(46,213,115,0.3)', text: '#1a9e52' },
    warning: { bg: 'rgba(255,193,7,0.12)',  border: 'rgba(255,193,7,0.3)',  text: '#a07a00' },
    danger:  { bg: 'rgba(255,107,107,0.12)',border: 'rgba(255,107,107,0.3)',text: '#c0392b' },
  };
  const c = colors[type] || colors.success;
  return (
    <div className="alert-badge" style={{ background: c.bg, border: `1px solid ${c.border}`, color: c.text }}>
      {message}
    </div>
  );
}

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function DashboardPage() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    api.get('/finance/dashboard')
      .then(r => setData(r.data))
      .catch(() => setError('Não foi possível carregar o dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading">Carregando dashboard...</div>;
  if (error)   return <div className="page-error">{error}</div>;

  const statusColors = {
    otimo:   '#2ED573',
    seguro:  '#00BFA5',
    atencao: '#FFC107',
    risco:   '#FF6B6B',
  };
  const statusLabels = {
    otimo:   '✨ Ótima fase para guardar!',
    seguro:  '✅ Situação financeira segura',
    atencao: '⚠️ Atenção com os gastos',
    risco:   '🔴 Risco de excesso de gastos',
  };

  const statusColor = statusColors[data.status] || '#00BFA5';

  return (
    <div className="page">
      {/* Cabeçalho da página */}
      <div className="page-header">
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">
            {new Date().toLocaleString('pt-BR', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <span className="status-badge" style={{ background: `${statusColor}22`, color: statusColor, border: `1px solid ${statusColor}44` }}>
          {statusLabels[data.status]}
        </span>
      </div>

      {/* Cards de estatísticas */}
      <div className="stats-grid">
        <StatCard icon={TrendingUp}   label="Entradas no mês"       value={fmt(data.totalIncome)}    color="var(--color-success)" />
        <StatCard icon={TrendingDown} label="Saídas no mês"          value={fmt(data.totalExpense)}   color="var(--color-danger)" />
        <StatCard icon={Wallet}       label="Saldo atual"             value={fmt(data.balance)}        color={statusColor} />
        <StatCard icon={PiggyBank}    label="Sugestão de poupança"   value={fmt(data.suggestedSavings)} color="#8B5CF6" />
        <StatCard icon={ShieldCheck}  label="Já guardado"            value={fmt(data.savedAmount)}    color="#00BFA5" />
        <StatCard icon={AlertTriangle}label="Disponível para gastar" value={fmt(data.freeToSpend)}    color="#F59E0B" />
      </div>

      {/* Barra de progresso de gastos */}
      <div className="card">
        <p className="card-label">Limite de gastos do mês</p>
        <div className="progress-bar-bg">
          <div
            className="progress-bar-fill"
            style={{
              width: `${Math.min(100, data.spendingLimit > 0 ? (data.totalExpense / data.spendingLimit) * 100 : 0)}%`,
              background: statusColor,
            }}
          />
        </div>
        <div className="progress-bar-labels">
          <span>{fmt(data.totalExpense)} gastos</span>
          <span>Limite: {fmt(data.spendingLimit)}</span>
        </div>
      </div>

      {/* Alertas */}
      <div className="card">
        <p className="card-label">Alertas e dicas</p>
        <div className="alerts-list">
          {data.alerts.map((a, i) => (
            <AlertBadge key={i} type={a.type} message={a.message} />
          ))}
        </div>
      </div>
    </div>
  );
}
