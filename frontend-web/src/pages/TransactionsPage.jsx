import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
import api from '../services/api';

const CATEGORIES = ['Alimentação','Transporte','Moradia','Saúde','Lazer','Educação','Investimento','Salário','Freelance','Outros'];
const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState({ title: '', amount: '', type: 'expense', category: 'Outros', date: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]         = useState('');

  const fetchTransactions = useCallback(() => {
    setLoading(true);
    api.get('/transactions')
      .then(r => setTransactions(r.data.transactions))
      .catch(() => setError('Não foi possível carregar as transações.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  async function handleCreate(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/transactions', form);
      setForm({ title: '', amount: '', type: 'expense', category: 'Outros', date: '' });
      setShowForm(false);
      fetchTransactions();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao salvar transação.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Remover esta transação?')) return;
    await api.delete(`/transactions/${id}`);
    fetchTransactions();
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Transações</h2>
          <p className="page-subtitle">Histórico de entradas e saídas</p>
        </div>
        <button id="btn-nova-transacao" className="btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> Nova transação
        </button>
      </div>

      {/* Formulário */}
      {showForm && (
        <div className="card">
          <h3 className="card-label" style={{ marginBottom: '1rem' }}>Adicionar transação</h3>
          {error && <div className="alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
          <form onSubmit={handleCreate} className="transaction-form">
            <input
              id="tx-title"
              className="form-input"
              placeholder="Descrição (ex: Aluguel, Salário...)"
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              className="form-input"
              placeholder="Valor (ex: 1500.00)"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              required
            />
            <select
              id="tx-type"
              className="form-input"
              value={form.type}
              onChange={e => setForm({ ...form, type: e.target.value })}
            >
              <option value="expense">Saída (Despesa)</option>
              <option value="income">Entrada (Receita)</option>
            </select>
            <select
              id="tx-category"
              className="form-input"
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
            >
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              id="tx-date"
              type="date"
              className="form-input"
              value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
            />
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button id="btn-salvar-tx" type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Salvando...' : 'Salvar'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista */}
      <div className="card">
        {loading && <p className="page-loading">Carregando...</p>}
        {!loading && transactions.length === 0 && (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
            Nenhuma transação ainda. Adicione sua primeira!
          </p>
        )}
        <ul className="tx-list">
          {transactions.map(tx => (
            <li key={tx.id} className="tx-item">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {tx.type === 'income'
                  ? <ArrowUpCircle size={20} color="var(--color-success)" />
                  : <ArrowDownCircle size={20} color="var(--color-danger)" />
                }
                <div>
                  <p className="tx-title">{tx.title}</p>
                  <p className="tx-meta">{tx.category} · {new Date(tx.date).toLocaleDateString('pt-BR')}</p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className="tx-amount" style={{ color: tx.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)' }}>
                  {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                </span>
                <button className="btn-icon-danger" onClick={() => handleDelete(tx.id)} title="Remover">
                  <Trash2 size={16} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
