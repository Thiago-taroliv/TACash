import { useState } from 'react';
import { BrainCircuit, ShoppingCart, CheckCircle2, AlertCircle, XCircle, TrendingDown, Wallet, Shield } from 'lucide-react';
import api from '../services/api';

const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const pct = (v) => `${Math.round(v * 100) / 100}%`;

function MetricRow({ label, value, good }) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-value" style={{ color: good ? 'var(--color-success)' : 'var(--color-danger)' }}>
        {good ? '✓' : '✗'} {value}
      </span>
    </div>
  );
}

export default function AdvisorPage() {
  const [form, setForm] = useState({
    purchaseValue: '',
    installments: '1',
    description: '',
  });
  const [result,    setResult]    = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');

  async function handleAnalyze(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post('/finance/advisor', form);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao analisar. Verifique se seu perfil financeiro está preenchido.');
    } finally {
      setLoading(false);
    }
  }

  const decisionStyles = {
    sim:     { bg: 'rgba(46,213,115,0.08)',  border: '#2ED573', icon: CheckCircle2,  color: '#1a9e52', label: 'Pode comprar!' },
    cautela: { bg: 'rgba(255,193,7,0.08)',   border: '#FFC107', icon: AlertCircle,   color: '#a07a00', label: 'Com cautela' },
    nao:     { bg: 'rgba(255,107,107,0.08)', border: '#FF6B6B', icon: XCircle,       color: '#c0392b', label: 'Não é o momento' },
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Conselheiro Financeiro</h2>
          <p className="page-subtitle">Descubra se você pode fazer uma compra com segurança</p>
        </div>
        <div className="advisor-badge">
          <BrainCircuit size={18} />
          <span>Análise 50/30/20</span>
        </div>
      </div>

      {/* Card de entrada */}
      <div className="card">
        <p className="card-label">💡 Sobre a compra</p>
        <form onSubmit={handleAnalyze} className="advisor-form">
          <div className="form-field">
            <label className="form-label" htmlFor="purchase-value">
              Quanto custa?
            </label>
            <p className="form-hint">Informe o valor total da compra (não a parcela).</p>
            <div className="input-prefix-wrap">
              <span className="input-prefix">R$</span>
              <input
                id="purchase-value"
                type="number" step="0.01" min="0.01"
                className="form-input input-with-prefix"
                placeholder="0,00"
                value={form.purchaseValue}
                onChange={e => setForm({ ...form, purchaseValue: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="installments">
              Vai parcelar?
            </label>
            <p className="form-hint">Em quantas vezes pretende pagar? Selecione 1 para pagamento à vista.</p>
            <select
              id="installments"
              className="form-input"
              value={form.installments}
              onChange={e => setForm({ ...form, installments: e.target.value })}
            >
              <option value="1">À vista (1x)</option>
              {[2,3,4,5,6,7,8,9,10,11,12].map(n => (
                <option key={n} value={n}>{n}x</option>
              ))}
            </select>
          </div>

          <div className="form-field" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="description">
              O que é essa compra? <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(opcional)</span>
            </label>
            <p className="form-hint">Ex: "Notebook", "Tênis novo", "Viagem para o litoral".</p>
            <input
              id="description"
              type="text"
              className="form-input"
              placeholder="Descreva brevemente..."
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </div>

          {error && <div className="alert-error" style={{ gridColumn: '1 / -1' }}>{error}</div>}

          <div style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="btn-primary btn-lg" disabled={loading}>
              {loading ? (
                <><span className="spinner" /> Analisando...</>
              ) : (
                <><ShoppingCart size={18} /> Analisar compra</>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Resultado */}
      {result && (() => {
        const style = decisionStyles[result.decision];
        const Icon  = style.icon;
        const m     = result.metrics;
        return (
          <div className="advisor-result" style={{ background: style.bg, borderColor: style.border }}>
            {/* Cabeçalho do resultado */}
            <div className="advisor-result-header">
              <Icon size={40} color={style.color} strokeWidth={1.5} />
              <div>
                <p className="advisor-result-label" style={{ color: style.color }}>{style.label}</p>
                <p className="advisor-result-sub">
                  {form.description || 'Compra'} · {fmt(parseFloat(form.purchaseValue))}
                  {parseInt(form.installments) > 1 && ` em ${form.installments}x de ${fmt(m.monthlyInstallment)}`}
                </p>
              </div>
            </div>

            {/* Texto explicativo */}
            <p className="advisor-explanation">{result.explanation}</p>

            {/* Breakdown das métricas */}
            <div className="advisor-metrics">
              <p className="card-label" style={{ marginBottom: '0.75rem' }}>Análise detalhada</p>

              <div className="advisor-metrics-grid">
                <div className="advisor-metric-card">
                  <Wallet size={18} color="var(--primary)" />
                  <div>
                    <p className="metric-item-label">Orçamento de desejos disponível</p>
                    <p className="metric-item-value">{fmt(m.remainingWantsBudget)}</p>
                    <p className="metric-item-sub">de {fmt(m.limit30)} (30% da renda)</p>
                  </div>
                </div>
                <div className="advisor-metric-card">
                  <Shield size={18} color="#8B5CF6" />
                  <div>
                    <p className="metric-item-label">Reserva de emergência</p>
                    <p className="metric-item-value">{fmt(m.savedAmount)}</p>
                    <p className="metric-item-sub">meta: {fmt(m.emergencyGoal)}</p>
                  </div>
                </div>
                <div className="advisor-metric-card">
                  <TrendingDown size={18} color="var(--color-danger)" />
                  <div>
                    <p className="metric-item-label">Gastos já feitos no mês</p>
                    <p className="metric-item-value">{fmt(m.spentThisMonth)}</p>
                    <p className="metric-item-sub">limite: {fmt(m.spendingLimit)}</p>
                  </div>
                </div>
              </div>

              <div className="metrics-checks">
                <MetricRow
                  label="Cabe no orçamento de desejos deste mês"
                  value={m.checks.fitsInWantsBudget ? 'Sim' : 'Não'}
                  good={m.checks.fitsInWantsBudget}
                />
                <MetricRow
                  label="Reserva de emergência acima de 50%"
                  value={m.checks.emergencyFundOk ? 'Sim' : 'Não'}
                  good={m.checks.emergencyFundOk}
                />
                <MetricRow
                  label="Não compromete o dinheiro em caixa"
                  value={m.checks.notDrainingReserve ? 'Sim' : 'Não'}
                  good={m.checks.notDrainingReserve}
                />
                <MetricRow
                  label="Não estoura o limite mensal total"
                  value={m.checks.fitsInMonthlyLimit ? 'Sim' : 'Não'}
                  good={m.checks.fitsInMonthlyLimit}
                />
              </div>
            </div>

            <p className="advisor-footnote">
              Análise baseada na Regra 50/30/20, verificação da reserva de emergência e impacto no fluxo de caixa mensal.
            </p>
          </div>
        );
      })()}
    </div>
  );
}
