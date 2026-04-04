import { useState, useEffect, useCallback } from 'react';
import { BarChart2, CalendarDays, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Cell,
} from 'recharts';
import api from '../services/api';

const fmt = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const MONTH_NAMES = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];

const CATEGORY_COLORS = [
  '#00BFA5','#8B5CF6','#F59E0B','#FF6B6B','#2ED573',
  '#3B82F6','#EC4899','#14B8A6','#F97316','#6366F1',
];

// ── Aba: Análise por categoria ────────────────────────────────
function CategoryTab({ month, year, onNavigate }) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get('/finance/analysis/categories', { params: { month, year } })
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, [month, year]);

  if (loading) return <div className="page-loading">Carregando análise…</div>;
  if (!data)   return null;

  const now = new Date();
  const isCurrentMonth = month === (now.getMonth() + 1) && year === now.getFullYear();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Seletor de mês */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div className="month-nav">
          <button className="month-nav-btn" onClick={() => onNavigate(-1)}><ChevronLeft size={18} /></button>
          <span className="month-nav-label">{MONTH_NAMES[month - 1]} {year}</span>
          <button className="month-nav-btn" onClick={() => onNavigate(1)} disabled={isCurrentMonth}>
            <ChevronRight size={18} />
          </button>
        </div>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          vs {MONTH_NAMES[month === 1 ? 11 : month - 2]} {month === 1 ? year - 1 : year}
        </span>
      </div>

      {data.categories.length === 0 ? (
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
          Nenhuma despesa registrada neste mês.
        </p>
      ) : (
        <>
          {/* Gráfico de barras */}
          <div className="card">
            <p className="card-label">Gastos por categoria — {MONTH_NAMES[month - 1]}</p>
            <div style={{ height: 280, marginTop: '0.5rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.categories.slice(0, 8)}
                  layout="vertical"
                  margin={{ left: 16, right: 24, top: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={v => `R$ ${(v / 1000).toFixed(0)}k`}
                    style={{ fontSize: '0.72rem' }}
                    tick={{ fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={90}
                    style={{ fontSize: '0.78rem' }}
                    tick={{ fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [fmt(value), 'Gasto']}
                    contentStyle={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      fontSize: '0.82rem',
                    }}
                  />
                  <Bar dataKey="current" radius={[0, 6, 6, 0]}>
                    {data.categories.slice(0, 8).map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Tabela comparativa */}
          <div className="card">
            <p className="card-label">Comparativo vs mês anterior</p>
            <div style={{ overflowX: 'auto' }}>
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Categoria</th>
                    <th>{MONTH_NAMES[month - 1]}</th>
                    <th>Mês anterior</th>
                    <th>Variação</th>
                    <th>% da renda</th>
                  </tr>
                </thead>
                <tbody>
                  {data.categories.map((cat, i) => {
                    const improved = cat.delta < 0;
                    const same     = cat.delta === 0;
                    const DeltaIcon = same ? Minus : improved ? TrendingDown : TrendingUp;
                    const deltaColor = same
                      ? 'var(--text-muted)'
                      : improved
                      ? 'var(--color-success)'
                      : 'var(--color-danger)';

                    return (
                      <tr key={cat.category} className="history-row" style={{ cursor: 'default' }}>
                        <td>
                          <span style={{
                            display: 'inline-block',
                            width: 10, height: 10,
                            borderRadius: '50%',
                            background: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
                            marginRight: '0.5rem',
                          }} />
                          {cat.category}
                        </td>
                        <td style={{ fontWeight: 600 }}>{fmt(cat.current)}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{fmt(cat.previous)}</td>
                        <td>
                          <span style={{ color: deltaColor, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <DeltaIcon size={13} />
                            {same ? '—' : `${improved ? '-' : '+'}${fmt(Math.abs(cat.delta))}`}
                          </span>
                        </td>
                        <td style={{ color: cat.pctOfIncome > 30 ? 'var(--color-danger)' : 'var(--text-muted)' }}>
                          {cat.pctOfIncome}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ── Aba: Calendário Financeiro ────────────────────────────────
function CalendarTab({ month, year }) {
  const [fixedExpenses, setFixedExpenses] = useState([]);
  const [transactions,  setTransactions]  = useState([]);
  const [loading,       setLoading]       = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/finance/fixed-expenses'),
      api.get('/transactions', { params: { month, year } }),
    ]).then(([fixedRes, txRes]) => {
      setFixedExpenses(fixedRes.data.expenses || []);
      setTransactions(txRes.data.transactions || []);
    }).finally(() => setLoading(false));
  }, [month, year]);

  if (loading) return <div className="page-loading">Carregando calendário…</div>;

  const now     = new Date();
  const today   = now.getDate();
  const isCurrentMonth = month === (now.getMonth() + 1) && year === now.getFullYear();

  // Primeiro dia da semana do mês (0=Dom)
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
  const daysInMonth    = new Date(year, month, 0).getDate();

  // Monta mapa de contas por dia
  const expensesByDay = {};
  fixedExpenses.filter(e => e.active).forEach(e => {
    const day = e.dueDay;
    if (!expensesByDay[day]) expensesByDay[day] = [];
    expensesByDay[day].push(e);
  });

  // Verifica se conta foi paga neste mês (existe transação com valor próximo)
  function isPaid(expense) {
    return transactions.some(t =>
      t.type     === 'expense' &&
      Math.abs(t.amount - expense.amount) < 0.01
    );
  }

  function getDayStatus(day, expenses) {
    if (!expenses || expenses.length === 0) return null;
    const allPaid = expenses.every(e => isPaid(e));
    if (allPaid) return 'paid';
    if (!isCurrentMonth) return 'unpaid';
    if (day < today) return 'late';
    if (day <= today + 3) return 'due-soon';
    return 'upcoming';
  }

  const totalExpenses = fixedExpenses.filter(e => e.active).length;
  const paidCount     = fixedExpenses.filter(e => e.active && isPaid(e)).length;

  const days = [];
  for (let pad = 0; pad < firstDayOfWeek; pad++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const STATUS_DOT_COLOR = {
    paid:     'var(--color-success)',
    'due-soon': '#F59E0B',
    late:     'var(--color-danger)',
    upcoming: 'var(--text-muted)',
    unpaid:   'var(--text-muted)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Resumo */}
      <div className="card calendar-summary">
        <div className="cal-summary-item">
          <span className="cal-dot" style={{ background: 'var(--color-success)' }} />
          <span><strong>{paidCount}</strong> conta{paidCount !== 1 ? 's' : ''} paga{paidCount !== 1 ? 's' : ''}</span>
        </div>
        <div className="cal-summary-item">
          <span className="cal-dot" style={{ background: 'var(--color-danger)' }} />
          <span><strong>{totalExpenses - paidCount}</strong> pendente{totalExpenses - paidCount !== 1 ? 's' : ''}</span>
        </div>
        <div className="cal-summary-item" style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          <span className="cal-dot" style={{ background: 'var(--color-success)' }} /> Pago</div>
        <div className="cal-summary-item" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          <span className="cal-dot" style={{ background: '#F59E0B' }} /> Próximo</div>
        <div className="cal-summary-item" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          <span className="cal-dot" style={{ background: 'var(--color-danger)' }} /> Atrasado</div>
      </div>

      {/* Grade */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div className="calendar-grid-header">
          {['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d => (
            <div key={d} className="cal-weekday">{d}</div>
          ))}
        </div>
        <div className="calendar-grid">
          {days.map((day, idx) => {
            if (!day) return <div key={idx} className="cal-day cal-day--empty" />;
            const dayExpenses = expensesByDay[day];
            const status      = getDayStatus(day, dayExpenses);
            const isToday     = isCurrentMonth && day === today;

            return (
              <div
                key={idx}
                className={`cal-day ${isToday ? 'cal-day--today' : ''} ${dayExpenses ? 'cal-day--has-event' : ''}`}
              >
                <span className="cal-day-num">{day}</span>
                {dayExpenses && dayExpenses.map(e => (
                  <div
                    key={e.id}
                    className="cal-event"
                    style={{ background: `${STATUS_DOT_COLOR[status]}22`, borderColor: STATUS_DOT_COLOR[status] }}
                    title={`${e.name} — ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(e.amount)}`}
                  >
                    <span style={{ color: STATUS_DOT_COLOR[status], fontWeight: 600, fontSize: '0.68rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {e.name}
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── MAIN ─────────────────────────────────────────────────────
export default function AnalysisPage() {
  const [tab, setTab]   = useState('categories');
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year,  setYear]  = useState(now.getFullYear());

  function navigate(dir) {
    let m = month + dir;
    let y = year;
    if (m < 1)  { m = 12; y--; }
    if (m > 12) { m = 1;  y++; }
    setMonth(m);
    setYear(y);
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Análises</h2>
          <p className="page-subtitle">Entenda seus padrões de gastos</p>
        </div>
      </div>

      {/* Abas */}
      <div className="tab-bar">
        <button
          className={`tab-btn ${tab === 'categories' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('categories')}
        >
          <BarChart2 size={16} /> Por categoria
        </button>
        <button
          className={`tab-btn ${tab === 'calendar' ? 'tab-btn--active' : ''}`}
          onClick={() => setTab('calendar')}
        >
          <CalendarDays size={16} /> Calendário financeiro
        </button>
      </div>

      {tab === 'categories' && (
        <CategoryTab month={month} year={year} onNavigate={navigate} />
      )}
      {tab === 'calendar' && (
        <CalendarTab month={month} year={year} />
      )}
    </div>
  );
}
