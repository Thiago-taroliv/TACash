import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function ProfilePage() {
  const { user } = useAuth();
  const [form, setForm]         = useState({
    monthlyIncome: '', fixedExpenses: '', variableExpenses: '',
    savedAmount: '', savingsGoal: '', recommendedSavingsPercent: 20, emergencyReserveGoal: '',
  });
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [success, setSuccess]   = useState('');
  const [error, setError]       = useState('');

  useEffect(() => {
    api.get('/finance/profile').then(r => {
      const p = r.data.profile;
      setForm({
        monthlyIncome: p.monthlyIncome || '',
        fixedExpenses: p.fixedExpenses || '',
        variableExpenses: p.variableExpenses || '',
        savedAmount: p.savedAmount || '',
        savingsGoal: p.savingsGoal || '',
        recommendedSavingsPercent: p.recommendedSavingsPercent || 20,
        emergencyReserveGoal: p.emergencyReserveGoal || '',
      });
    }).finally(() => setLoading(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true); setError(''); setSuccess('');
    try {
      await api.put('/finance/profile', form);
      setSuccess('Perfil financeiro atualizado com sucesso!');
    } catch {
      setError('Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  }

  const income  = parseFloat(form.monthlyIncome) || 0;
  const pct     = parseFloat(form.recommendedSavingsPercent) || 20;
  const limit   = income - (income * pct) / 100;

  if (loading) return <div className="page-loading">Carregando perfil...</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Perfil Financeiro</h2>
          <p className="page-subtitle">Olá, {user?.name}! Configure sua renda e metas abaixo.</p>
        </div>
      </div>

      <div className="card">
        {error   && <div className="alert-error"   style={{ marginBottom: '1rem' }}>{error}</div>}
        {success && <div className="alert-success" style={{ marginBottom: '1rem' }}>{success}</div>}

        <form onSubmit={handleSubmit} className="profile-form">
          <FieldGroup label="Renda mensal (R$)" id="income">
            <input id="income" type="number" step="0.01" className="form-input"
              placeholder="Ex: 3500.00" value={form.monthlyIncome}
              onChange={e => setForm({ ...form, monthlyIncome: e.target.value })} />
          </FieldGroup>

          <FieldGroup label="Gastos fixos mensais (R$)" id="fixed">
            <input id="fixed" type="number" step="0.01" className="form-input"
              placeholder="Ex: 1200.00" value={form.fixedExpenses}
              onChange={e => setForm({ ...form, fixedExpenses: e.target.value })} />
          </FieldGroup>

          <FieldGroup label="Gastos variáveis mensais (R$)" id="variable">
            <input id="variable" type="number" step="0.01" className="form-input"
              placeholder="Ex: 600.00" value={form.variableExpenses}
              onChange={e => setForm({ ...form, variableExpenses: e.target.value })} />
          </FieldGroup>

          <FieldGroup label="Quanto já guardou (R$)" id="saved">
            <input id="saved" type="number" step="0.01" className="form-input"
              placeholder="Ex: 500.00" value={form.savedAmount}
              onChange={e => setForm({ ...form, savedAmount: e.target.value })} />
          </FieldGroup>

          <FieldGroup label="Meta de poupança (R$)" id="goal">
            <input id="goal" type="number" step="0.01" className="form-input"
              placeholder="Ex: 10000.00" value={form.savingsGoal}
              onChange={e => setForm({ ...form, savingsGoal: e.target.value })} />
          </FieldGroup>

          <FieldGroup label="Meta de reserva de emergência (R$)" id="emergency">
            <input id="emergency" type="number" step="0.01" className="form-input"
              placeholder="Ex: 6000.00" value={form.emergencyReserveGoal}
              onChange={e => setForm({ ...form, emergencyReserveGoal: e.target.value })} />
          </FieldGroup>

          <FieldGroup label={`Porcentagem para poupar: ${pct}%`} id="savings-pct">
            <input id="savings-pct" type="range" min="5" max="50" step="5"
              className="range-input" value={pct}
              onChange={e => setForm({ ...form, recommendedSavingsPercent: e.target.value })} />
          </FieldGroup>

          {/* Preview calculado */}
          {income > 0 && (
            <div className="profile-preview">
              <p>💡 Com esses dados, seu limite de gastos recomendado é <strong>{fmt(limit)}/mês</strong> ({100 - pct}% da renda).</p>
            </div>
          )}

          <button id="btn-salvar-perfil" type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Salvando...' : <><Save size={18} /> Salvar perfil</>}
          </button>
        </form>
      </div>
    </div>
  );
}

function FieldGroup({ label, id, children }) {
  return (
    <div className="form-group">
      <label htmlFor={id} className="form-label">{label}</label>
      {children}
    </div>
  );
}
