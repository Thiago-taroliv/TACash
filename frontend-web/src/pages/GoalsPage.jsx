import { useState, useEffect, useCallback } from 'react';
import { Target, Plus, Trash2, TrendingUp, CalendarClock, CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';

const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const EMOJIS = ['🎯','✈️','💻','🏠','🚗','📱','🎓','💍','🌴','🏋️','🎸','💡'];

function GoalCard({ goal, onDeposit, onDelete }) {
  const [depositValue, setDepositValue] = useState('');
  const [depositing, setDepositing]     = useState(false);
  const [openDeposit, setOpenDeposit]   = useState(false);
  const [openDetails, setOpenDetails]   = useState(false);

  const isCompleted = goal.completed || goal.progressPct >= 100;
  const isLate      = goal.daysLeft < 0 && !isCompleted;

  const barColor = isCompleted
    ? 'var(--color-success)'
    : isLate
    ? 'var(--color-danger)'
    : 'var(--primary)';

  async function handleDeposit(e) {
    e.preventDefault();
    if (!depositValue || parseFloat(depositValue) <= 0) return;
    setDepositing(true);
    await onDeposit(goal.id, parseFloat(depositValue));
    setDepositValue('');
    setOpenDeposit(false);
    setDepositing(false);
    setOpenDetails(false);
  }

  const deadlineDate = new Date(goal.deadline);
  const displayDeadline = `${String(deadlineDate.getUTCDate()).padStart(2,'0')}/${String(deadlineDate.getUTCMonth()+1).padStart(2,'0')}/${deadlineDate.getUTCFullYear()}`;
  const remainingTotal = goal.targetAmount - goal.savedAmount;

  return (
    <>
      <div className={`goal-card ${isCompleted ? 'goal-card--done' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setOpenDetails(true)}>
        <div className="goal-card-header">
          <div className="goal-info" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
            <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{goal.emoji}</span>
            <div style={{ flex: 1 }}>
              <span className="goal-name">{goal.name}</span>
              {isCompleted ? (
                <span className="goal-status goal-status--done"><CheckCircle2 size={13} /> Concluída</span>
              ) : isLate ? (
                <span className="goal-status goal-status--late"><CalendarClock size={13} /> Prazo encerrado</span>
              ) : (
                <span className="goal-status goal-status--active"><CalendarClock size={13} /> Faltam {goal.daysLeft} dias</span>
              )}
            </div>
          </div>
          <button className="btn-icon-danger" onClick={(e) => { e.stopPropagation(); onDelete(goal.id); }} title="Remover meta">
            <Trash2 size={15} />
          </button>
        </div>

        <div className="goal-progress-wrap">
          <div className="goal-progress-bg">
            <div className="goal-progress-fill" style={{ width: `${goal.progressPct}%`, background: barColor }} />
          </div>
          <span className="goal-progress-pct" style={{ color: barColor }}>{goal.progressPct}%</span>
        </div>

        <div className="goal-amounts">
          <span className="goal-saved">{fmt(goal.savedAmount)} guardados</span>
          <span className="goal-target">meta: {fmt(goal.targetAmount)}</span>
        </div>

        {!isCompleted && (
          openDeposit ? (
            <form onSubmit={handleDeposit} className="goal-deposit-form" onClick={e => e.stopPropagation()}>
              <div className="input-prefix-wrap" style={{ flex: 1 }}>
                <span className="input-prefix">R$</span>
                <input
                  type="number" step="0.01" min="0.01" className="form-input input-with-prefix"
                  placeholder="0,00" value={depositValue} onChange={e => setDepositValue(e.target.value)} autoFocus
                />
              </div>
              <button type="submit" className="btn-primary" disabled={depositing} style={{ whiteSpace: 'nowrap', padding: '0.5rem 1rem' }}>
                {depositing ? '...' : 'Confirmar'}
              </button>
              <button type="button" className="btn-ghost" onClick={(e) => { e.stopPropagation(); setOpenDeposit(false); }}>Cancelar</button>
            </form>
          ) : (
            <button className="btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setOpenDeposit(true); }} style={{ marginTop: '0.75rem', width: '100%', border: '1px solid var(--border)', justifyContent: 'center' }}>
              <Plus size={14} /> Registrar depósito
            </button>
          )
        )}
      </div>

      {openDetails && (
        <div className="modal-overlay" onClick={() => setOpenDetails(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 450 }}>
            <h3 className="modal-title" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>{goal.emoji}</span> Detalhes da Meta
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Nome</span>
                <strong>{goal.name}</strong>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Progresso</span>
                <strong style={{ color: barColor }}>{goal.progressPct}% ({fmt(goal.savedAmount)} de {fmt(goal.targetAmount)})</strong>
              </div>

              {!isCompleted && remainingTotal > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Falta Guardar</span>
                  <strong>{fmt(remainingTotal)}</strong>
                </div>
              )}
              
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Prazo Final</span>
                <strong>{displayDeadline}</strong>
              </div>
              
              {!isCompleted && !isLate && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Tempo Restante</span>
                    <strong>{goal.daysLeft} dias</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Investimento Ideal</span>
                    <strong>{fmt(goal.monthlyNeeded)} / mês</strong>
                  </div>
                </>
              )}
            </div>

            <div className="modal-actions" style={{ justifyContent: 'flex-end' }}>
              <button className="btn-ghost" onClick={() => setOpenDetails(false)}>Fechar detalhes</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function GoalsPage() {
  const [goals,      setGoals]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [showForm,   setShowForm]   = useState(false);
  const [error,      setError]      = useState('');
  const [form, setForm] = useState({
    name: '', targetAmount: '', savedAmount: '', deadline: '', emoji: '🎯',
  });
  const [deleteGoalId, setDeleteGoalId] = useState(null);

  const fetchGoals = useCallback(() => {
    setLoading(true);
    api.get('/finance/goals')
      .then(r => setGoals(r.data.goals))
      .catch(() => setError('Não foi possível carregar as metas.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.post('/finance/goals', form);
      setForm({ name: '', targetAmount: '', savedAmount: '', deadline: '', emoji: '🎯' });
      setShowForm(false);
      fetchGoals();
    } catch { setError('Erro ao criar meta.'); }
  }

  async function handleDeposit(id, amount) {
    await api.put(`/finance/goals/${id}`, { deposit: amount });
    fetchGoals();
  }

  function handleDelete(id) {
    setDeleteGoalId(id);
  }

  async function handleDeleteConfirm() {
    if (!deleteGoalId) return;
    await api.delete(`/finance/goals/${deleteGoalId}`);
    setDeleteGoalId(null);
    fetchGoals();
  }

  const activeGoals    = goals.filter(g => !g.completed && g.progressPct < 100);
  const completedGoals = goals.filter(g => g.completed || g.progressPct >= 100);

  if (loading) return <div className="page-loading">Carregando metas…</div>;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Metas Financeiras</h2>
          <p className="page-subtitle">Planeje e acompanhe seus objetivos de poupança</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={17} /> Nova meta
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {/* Formulário de nova meta */}
      {showForm && (
        <div className="card">
          <p className="card-label" style={{ marginBottom: '1.25rem' }}>Criar nova meta</p>
          <form onSubmit={handleCreate} className="goals-form">
            {/* Seletor de emoji */}
            <div className="form-field" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Ícone da meta</label>
              <div className="emoji-picker">
                {EMOJIS.map(e => (
                  <button
                    key={e} type="button"
                    className={`emoji-btn ${form.emoji === e ? 'emoji-btn--active' : ''}`}
                    onClick={() => setForm({ ...form, emoji: e })}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="goal-name">Nome da meta</label>
              <p className="form-hint">Ex: Viagem para o exterior, Notebook novo, Reserva de emergência</p>
              <input
                id="goal-name" className="form-input"
                placeholder="Qual é seu objetivo?"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="goal-target">Valor alvo</label>
              <p className="form-hint">Quanto você precisa juntar no total?</p>
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="goal-target" type="number" step="0.01" min="1"
                  className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.targetAmount}
                  onChange={e => setForm({ ...form, targetAmount: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="goal-saved">Já guardou?</label>
              <p className="form-hint">Se já tem algum valor separado para este objetivo.</p>
              <div className="input-prefix-wrap">
                <span className="input-prefix">R$</span>
                <input
                  id="goal-saved" type="number" step="0.01" min="0"
                  className="form-input input-with-prefix"
                  placeholder="0,00"
                  value={form.savedAmount}
                  onChange={e => setForm({ ...form, savedAmount: e.target.value })}
                />
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="goal-deadline">Prazo</label>
              <p className="form-hint">Até quando quer atingir este objetivo?</p>
              <input
                id="goal-deadline" type="date"
                className="form-input"
                value={form.deadline}
                onChange={e => setForm({ ...form, deadline: e.target.value })}
                required
              />
            </div>

            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn-primary"><Target size={16} /> Criar meta</button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}

      {/* Metas ativas */}
      {goals.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Target size={40} strokeWidth={1.2} style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }} />
            <p style={{ fontWeight: 600 }}>Nenhuma meta cadastrada ainda</p>
            <p>Crie sua primeira meta para começar a monitorar seu progresso.</p>
          </div>
        </div>
      ) : (
        <>
          {activeGoals.length > 0 && (
            <div className="goals-grid">
              {activeGoals.map(g => (
                <GoalCard key={g.id} goal={g} onDeposit={handleDeposit} onDelete={handleDelete} />
              ))}
            </div>
          )}

          {completedGoals.length > 0 && (
            <div>
              <p className="section-divider-label">Concluídas</p>
              <div className="goals-grid">
                {completedGoals.map(g => (
                  <GoalCard key={g.id} goal={g} onDeposit={handleDeposit} onDelete={handleDelete} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        isOpen={!!deleteGoalId}
        title="Remover meta financeira"
        message="Deseja desistir e apagar esta meta permanentemente? Os valores já constados no histórico de transações não serão alterados."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteGoalId(null)}
      />
    </div>
  );
}
