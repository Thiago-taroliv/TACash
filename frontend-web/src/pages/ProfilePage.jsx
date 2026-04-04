import { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Calendar, CreditCard, Info } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import ConfirmModal from '../components/ConfirmModal';

const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const CATEGORIES = [
  'Moradia','Transporte','Alimentação','Saúde','Educação',
  'Lazer','Assinaturas','Seguros','Investimento','Outros',
];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

// ── Componente de campo com rótulo + dica ───────────────────
function FormField({ label, hint, id, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">{label}</label>
      {hint && <p className="form-hint">{hint}</p>}
      {children}
    </div>
  );
}

// ── Seção com título separador ──────────────────────────────
function Section({ title, subtitle, children }) {
  return (
    <div className="profile-section">
      <div className="profile-section-header">
        <h3 className="profile-section-title">{title}</h3>
        {subtitle && <p className="profile-section-sub">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();

  // Dados gerais do perfil
  const [form, setForm] = useState({
    monthlyIncome: '',
    variableExpenses: '',
    savedAmount: '',
    savingsGoal: '',
    recommendedSavingsPercent: 20,
    emergencyReserveGoal: '',
  });

  // Contas fixas
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [newExpense, setNewExpense] = useState({
    name: '', amount: '', dueDay: '5', category: 'Moradia',
  });
  const [addingExpense, setAddingExpense] = useState(false);
  const [deleteExpenseId, setDeleteExpenseId] = useState(null);

  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [success,  setSuccess]  = useState('');
  const [error,    setError]    = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/finance/profile'),
      api.get('/finance/fixed-expenses'),
    ]).then(([profileRes, fixedRes]) => {
      const p = profileRes.data.profile;
      setForm({
        monthlyIncome:             p.monthlyIncome             || '',
        variableExpenses:          p.variableExpenses          || '',
        savedAmount:               p.savedAmount               || '',
        savingsGoal:               p.savingsGoal               || '',
        recommendedSavingsPercent: p.recommendedSavingsPercent || 20,
        emergencyReserveGoal:      p.emergencyReserveGoal      || '',
      });
      setFixedExpenses(fixedRes.data.expenses || []);
    }).finally(() => setLoading(false));
  }, []);

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.put('/finance/profile', form);
      setSuccess('Perfil atualizado com sucesso! ✓');
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleAddExpense(e) {
    e.preventDefault();
    try {
      const res = await api.post('/finance/fixed-expenses', newExpense);
      setFixedExpenses(prev => [...prev, res.data.expense].sort((a, b) => a.dueDay - b.dueDay));
      setNewExpense({ name: '', amount: '', dueDay: '5', category: 'Moradia' });
      setAddingExpense(false);
    } catch {
      setError('Erro ao adicionar conta fixa.');
    }
  }

  async function handleDeleteExpenseConfirm() {
    if (!deleteExpenseId) return;
    await api.delete(`/finance/fixed-expenses/${deleteExpenseId}`);
    setFixedExpenses(prev => prev.filter(e => e.id !== deleteExpenseId));
    setDeleteExpenseId(null);
  }

  const income    = parseFloat(form.monthlyIncome) || 0;
  const pct       = parseFloat(form.recommendedSavingsPercent) || 20;
  const totalFixed = fixedExpenses.reduce((s, e) => s + e.amount, 0);
  const spendingLimit = income - (income * pct) / 100 - totalFixed;
  const emergencyRecommended = totalFixed * 6;

  if (loading) return <div className="page-loading">Carregando perfil…</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Perfil Financeiro</h2>
          <p className="page-subtitle">Olá, {user?.name}! Configure suas metas e contas abaixo.</p>
        </div>
      </div>

      {error   && <div className="alert-error">{error}</div>}
      {success && <div className="alert-success">{success}</div>}

      {/* ── Seção 1: Dados Gerais ── */}
      <div className="card">
        <Section
          title="💰 Renda e Planejamento"
          subtitle="Informe sua renda e defina o quanto quer guardar todo mês."
        >
          <form onSubmit={handleSaveProfile} className="profile-form-grid">
            <FormField
              id="income"
              label="Renda mensal líquida"
              hint="O que você recebe após impostos e descontos (salário + extras)."
            >
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="income" type="number" step="0.01" className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.monthlyIncome}
                  onChange={e => setForm({ ...form, monthlyIncome: e.target.value })}
                />
              </div>
            </FormField>

            <FormField
              id="variable"
              label="Gastos variáveis estimados"
              hint="Alimentação, lazer, compras esporádicas — o que muda todo mês."
            >
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="variable" type="number" step="0.01" className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.variableExpenses}
                  onChange={e => setForm({ ...form, variableExpenses: e.target.value })}
                />
              </div>
            </FormField>

            <FormField
              id="saved"
              label="Quanto já guardou (poupança atual)"
              hint="Soma do que você tem guardado hoje em contas, poupança ou investimentos."
            >
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="saved" type="number" step="0.01" className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.savedAmount}
                  onChange={e => setForm({ ...form, savedAmount: e.target.value })}
                />
              </div>
            </FormField>

            <FormField
              id="goal"
              label="Meta de poupança total"
              hint="Valor total que você quer acumular a longo prazo."
            >
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="goal" type="number" step="0.01" className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.savingsGoal}
                  onChange={e => setForm({ ...form, savingsGoal: e.target.value })}
                />
              </div>
            </FormField>

            <FormField
              id="emergency"
              label="Meta de reserva de emergência"
              hint={`Recomendado: 3 a 6x seus gastos fixos mensais. Sugestão: ${fmt(emergencyRecommended)}.`}
            >
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="emergency" type="number" step="0.01" className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.emergencyReserveGoal}
                  onChange={e => setForm({ ...form, emergencyReserveGoal: e.target.value })}
                />
              </div>
            </FormField>

            <FormField
              id="savings-pct"
              label={`% da renda para guardar — ${pct}%`}
              hint="Regra 50/30/20 recomenda guardar pelo menos 20% da renda todo mês."
            >
              <input
                id="savings-pct" type="range" min="5" max="50" step="5"
                className="range-input"
                value={pct}
                onChange={e => setForm({ ...form, recommendedSavingsPercent: e.target.value })}
              />
              <div className="range-labels"><span>5%</span><span>50%</span></div>
            </FormField>

            {/* Preview calculado */}
            {income > 0 && (
              <div className="profile-preview-grid">
                <div className="preview-item">
                  <span className="preview-label">Limite mensal disponível</span>
                  <span className="preview-value" style={{ color: 'var(--primary)' }}>{fmt(spendingLimit)}</span>
                  <span className="preview-sub">renda – poupança – contas fixas</span>
                </div>
                <div className="preview-item">
                  <span className="preview-label">Guardar por mês</span>
                  <span className="preview-value" style={{ color: '#8B5CF6' }}>{fmt(income * pct / 100)}</span>
                  <span className="preview-sub">{pct}% da sua renda</span>
                </div>
                <div className="preview-item">
                  <span className="preview-label">Total contas fixas</span>
                  <span className="preview-value" style={{ color: 'var(--color-danger)' }}>{fmt(totalFixed)}</span>
                  <span className="preview-sub">{fixedExpenses.length} conta{fixedExpenses.length !== 1 ? 's' : ''} cadastrada{fixedExpenses.length !== 1 ? 's' : ''}</span>
                </div>
              </div>
            )}

            <div className="profile-form-actions">
              <button id="btn-salvar-perfil" type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Salvando…' : <><Save size={17} /> Salvar perfil</>}
              </button>
            </div>
          </form>
        </Section>
      </div>

      {/* ── Seção 2: Contas Fixas ── */}
      <div className="card">
        <Section
          title="📅 Contas Fixas Mensais"
          subtitle="Aluguel, internet, Netflix, academia... Tudo que vence todo mês."
        >
          {/* Lista de contas */}
          {fixedExpenses.length === 0 ? (
            <div className="empty-state">
              <CreditCard size={36} strokeWidth={1.2} style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }} />
              <p>Nenhuma conta fixa cadastrada ainda.</p>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Adicione suas contas recorrentes para ter previsão mensal.</p>
            </div>
          ) : (
            <ul className="fixed-expense-list">
              {fixedExpenses.map(exp => (
                <li key={exp.id} className="fixed-expense-item">
                  <div className="fixed-expense-due">
                    <Calendar size={14} />
                    <span>Dia {exp.dueDay}</span>
                  </div>
                  <div className="fixed-expense-info">
                    <span className="fixed-expense-name">{exp.name}</span>
                    <span className="fixed-expense-category">{exp.category}</span>
                  </div>
                  <span className="fixed-expense-amount">{fmt(exp.amount)}</span>
                  <button
                    className="btn-icon-danger"
                    onClick={() => setDeleteExpenseId(exp.id)}
                    title="Remover"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
              <li className="fixed-expense-total">
                <span>Total mensal em contas fixas</span>
                <span style={{ color: 'var(--color-danger)', fontWeight: 700 }}>{fmt(totalFixed)}</span>
              </li>
            </ul>
          )}

          {/* Formulário de nova conta */}
          {addingExpense ? (
            <form onSubmit={handleAddExpense} className="fixed-expense-form">
              <input
                className="form-input"
                placeholder="Nome da conta (ex: Aluguel)"
                value={newExpense.name}
                onChange={e => setNewExpense({ ...newExpense, name: e.target.value })}
                required
              />
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  type="number" step="0.01" min="0.01"
                  className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={newExpense.amount}
                  onChange={e => setNewExpense({ ...newExpense, amount: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="form-label" style={{ marginBottom: '0.4rem', display: 'block' }}>
                  Dia do vencimento
                </label>
                <select
                  className="form-input"
                  value={newExpense.dueDay}
                  onChange={e => setNewExpense({ ...newExpense, dueDay: e.target.value })}
                >
                  {DAYS.map(d => (
                    <option key={d} value={d}>Dia {String(d).padStart(2, '0')}</option>
                  ))}
                </select>
              </div>
              <select
                className="form-input"
                value={newExpense.category}
                onChange={e => setNewExpense({ ...newExpense, category: e.target.value })}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <div style={{ display: 'flex', gap: '0.75rem', gridColumn: '1 / -1' }}>
                <button type="submit" className="btn-primary"><Plus size={16} /> Adicionar</button>
                <button type="button" className="btn-ghost" onClick={() => setAddingExpense(false)}>Cancelar</button>
              </div>
            </form>
          ) : (
            <button
              className="btn-ghost"
              style={{ marginTop: '1rem' }}
              onClick={() => setAddingExpense(true)}
            >
              <Plus size={16} /> Adicionar conta fixa
            </button>
          )}
        </Section>
      </div>

      {/* Nota informativa */}
      <div className="info-note">
        <Info size={15} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
        <p>
          As contas fixas cadastradas aqui são usadas para calcular o seu <strong>limite disponível para gastar</strong> na Dashboard.
          Elas não são debitadas automaticamente — você ainda precisa lançar o pagamento em Transações.
        </p>
      </div>
      
      <ConfirmModal
        isOpen={!!deleteExpenseId}
        title="Remover conta fixa"
        message="Tem certeza que deseja apagar esta despesa fixa? Isso alterará a sua previsão de gastos para o próximo mês."
        onConfirm={handleDeleteExpenseConfirm}
        onCancel={() => setDeleteExpenseId(null)}
      />
    </div>
  );
}
