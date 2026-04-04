import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Trash2, ArrowUpCircle, ArrowDownCircle, UploadCloud, Filter, Edit3, X, Check } from 'lucide-react';
import api from '../services/api';
import ConfirmModal from '../components/ConfirmModal';

const CATEGORIES = ['Alimentação','Transporte','Moradia','Saúde','Lazer','Educação','Investimento','Salário','Freelance','Outros'];
const MONTHS_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const fmt = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState({ title: '', amount: '', type: 'expense', category: 'Outros', date: '' });
  
  // Filtros
  const now = new Date();
  const [filters, setFilters] = useState({ month: now.getMonth() + 1, year: now.getFullYear(), type: '', category: '' });
  
  // Modais
  const [deleteId, setDeleteId] = useState(null);
  const [clearAllModal, setClearAllModal] = useState(false);

  // Edição inline
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm]   = useState({ title: '', amount: '', type: '', category: '', date: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting]   = useState(false);
  const [error, setError]         = useState('');
  const fileInputRef              = useRef(null);

  const fetchTransactions = useCallback(() => {
    setLoading(true);
    const params = {};
    if (filters.month) params.month = filters.month;
    if (filters.year)  params.year = filters.year;
    if (filters.type)  params.type = filters.type;
    if (filters.category) params.category = filters.category;

    api.get('/transactions', { params })
      .then(r => setTransactions(r.data.transactions))
      .catch(() => setError('Não foi possível carregar as transações.'))
      .finally(() => setLoading(false));
  }, [filters]);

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

  async function handleDeleteConfirm() {
    if (!deleteId) return;
    await api.delete(`/transactions/${deleteId}`);
    setDeleteId(null);
    fetchTransactions();
  }

  function handleEditClick(tx) {
    setEditingId(tx.id);
    const d = new Date(tx.date);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    setEditForm({
      title: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      date: d.toISOString().split('T')[0]
    });
  }

  async function handleEditSubmit(e) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      await api.put(`/transactions/${editingId}`, editForm);
      setEditingId(null);
      fetchTransactions();
    } catch {
      setError('Erro ao atualizar transação.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleClearAllConfirm() {
    await api.delete('/transactions/all');
    setClearAllModal(false);
    fetchTransactions();
  }

  async function handleImportCSV(e) {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    setError('');

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target.result;
        const lines = text.split('\n');
        const rows = [];

        // Ignora cabeçalho (i = 1)
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          // Formato Nubank: Data,Valor,Identificador,Descrição
          const parts = line.split(',');
          if (parts.length < 4) continue;

          const dateStr = parts[0]; 
          const valStr = parts[1];
          const title = parts.slice(3).join(',').trim();

          const [d, m, y] = dateStr.split('/');
          if (!y || !m || !d) continue;
          
          const isoDate = `${y}-${m}-${d}`;
          const valNum = parseFloat(valStr);
          if (isNaN(valNum)) continue;

          rows.push({
            date: isoDate,
            amount: Math.abs(valNum),
            type: valNum < 0 ? 'expense' : 'income',
            category: 'Outros',
            title: title.replace(/^"|"$/g, '') // remove aspas do nome
          });
        }

        if (rows.length === 0) {
          setError('Nenhuma transação válida encontrada no CSV.');
          setImporting(false);
          return;
        }

        await api.post('/transactions/import-csv', { rows });
        fetchTransactions();
      } catch (err) {
        setError(err.response?.data?.error || 'Erro ao importar CSV. Verifique se o padrão é do Nubank.');
      } finally {
        setImporting(false);
        e.target.value = null; 
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Transações</h2>
          <p className="page-subtitle">Histórico de entradas e saídas</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept=".csv" onChange={handleImportCSV} />
          
          <button className="btn-ghost" onClick={() => fileInputRef.current.click()} disabled={importing}>
            <UploadCloud size={18} /> {importing ? 'Importando...' : 'Extrato Nubank (.csv)'}
          </button>

          <button className="btn-danger" onClick={() => setClearAllModal(true)}>
            <Trash2 size={18} /> Limpar tudo
          </button>

          <button id="btn-nova-transacao" className="btn-primary" onClick={() => setShowForm(!showForm)}>
            <Plus size={18} /> Nova transação
          </button>
        </div>
      </div>

      {/* Barra de Filtros */}
      <div className="card" style={{ padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        
        {/* Filtros em linha */}
        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <p className="card-label" style={{ marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Filter size={15} /> Filtros
          </p>
          
          <div className="filter-group">
            <label className="filter-label">Ano</label>
            <select className="filter-select" value={filters.year} onChange={e => setFilters({...filters, year: e.target.value})}>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Tipo de Lançamento</label>
            <select className="filter-select" value={filters.type} onChange={e => setFilters({...filters, type: e.target.value})}>
              <option value="">Todos os tipos</option>
              <option value="income">Entradas (+)</option>
              <option value="expense">Saídas (-)</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Categoria</label>
            <select className="filter-select" value={filters.category} onChange={e => setFilters({...filters, category: e.target.value})}>
              <option value="">Qualquer Categoria</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {/* Pilulas de Meses (Calendário Horizontal) */}
        <div className="filter-group" style={{ marginTop: '0.25rem' }}>
          <label className="filter-label" style={{ marginBottom: '0.4rem' }}>Filtro de Mês</label>
          <div className="month-pill-scroll">
            <button 
              className={`month-pill ${filters.month === '' ? 'month-pill--active' : ''}`}
              onClick={() => setFilters({ ...filters, month: '' })}
            >
              Todos
            </button>
            {MONTHS_NAMES.map((m, i) => (
              <button 
                key={i+1}
                className={`month-pill ${parseInt(filters.month) === i+1 ? 'month-pill--active' : ''}`}
                onClick={() => setFilters({ ...filters, month: i+1 })}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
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
              {editingId === tx.id ? (
                // FORMULÁRIO INLINE
                <form className="tx-item-expanded" onSubmit={handleEditSubmit}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <span className="tx-title" style={{ color: 'var(--primary)' }}>Editando Transação</span>
                    <button type="button" className="btn-icon-danger" onClick={() => setEditingId(null)}><X size={16} /></button>
                  </div>
                  <div className="tx-edit-form">
                    <input className="form-input" placeholder="Título" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} required />
                    <input type="number" step="0.01" className="form-input" placeholder="Valor" value={editForm.amount} onChange={e => setEditForm({...editForm, amount: e.target.value})} required />
                    <select className="form-input" value={editForm.type} onChange={e => setEditForm({...editForm, type: e.target.value})}>
                      <option value="expense">Saída</option>
                      <option value="income">Entrada</option>
                    </select>
                    <select className="form-input" value={editForm.category} onChange={e => setEditForm({...editForm, category: e.target.value})}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <input type="date" className="form-input" value={editForm.date} onChange={e => setEditForm({...editForm, date: e.target.value})} required />
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                    <button type="submit" className="btn-primary" style={{ padding: '0.4rem 1rem' }} disabled={savingEdit}>
                      <Check size={15} /> {savingEdit ? 'Salvando...' : 'Salvar edição'}
                    </button>
                  </div>
                </form>
              ) : (
                // VISUALIZAÇÃO PADRÃO
                <div className="tx-item-content">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    {tx.type === 'income'
                      ? <ArrowUpCircle size={20} color="var(--color-success)" />
                      : <ArrowDownCircle size={20} color="var(--color-danger)" />
                    }
                    <div>
                      <p className="tx-title">{tx.title}</p>
                      <p className="tx-meta">{tx.category} · {new Date(tx.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span className="tx-amount" style={{ color: tx.type === 'income' ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {tx.type === 'income' ? '+' : '-'}{fmt(tx.amount)}
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn-ghost" style={{ padding: '0.3rem', minHeight: 'auto', border: 'none' }} onClick={() => handleEditClick(tx)} title="Editar">
                        <Edit3 size={16} />
                      </button>
                      <button className="btn-icon-danger" onClick={() => setDeleteId(tx.id)} title="Remover">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      <ConfirmModal
        isOpen={!!deleteId}
        title="Remover transação"
        message="Tem certeza que deseja apagar este registro? Ele deixará de constar no seu saldo do sistema e relatórios."
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmModal
        isOpen={clearAllModal}
        title="Limpar TODAS as transações"
        message="ATENÇÃO: Você está prestes a apagar permanentemente todas as suas transações. Todas as suas movimentações de meses anteriores, gráficos e análises serão zerados. Seu perfil e contas fixas serão mantidos. Deseja prosseguir?"
        confirmText="Sim, apagar tudo"
        onConfirm={handleClearAllConfirm}
        onCancel={() => setClearAllModal(false)}
      />
    </div>
  );
}
