import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────
// DASHBOARD — Dados calculados para exibição no painel inicial
// ─────────────────────────────────────────────────────────────
export async function getDashboard(req, res) {
  try {
    const userId = req.userId;

    // Parâmetros opcionais: ?month=4&year=2026  (padrão = mês atual)
    const now = new Date();
    const month = parseInt(req.query.month) || (now.getMonth() + 1);
    const year  = parseInt(req.query.year)  || now.getFullYear();

    // Período do mês selecionado
    const start = new Date(year, month - 1, 1);
    const end   = new Date(year, month, 0, 23, 59, 59);

    // Pegar todas as transações para saldo acumulado no sistema
    const allTransactions = await prisma.transaction.findMany({ where: { userId } });

    // Saldo acumulado de TUDO que foi cadastrado no sistema (não é o saldo real do banco)
    let systemBalance = 0;
    allTransactions.forEach(t => {
      if (t.type === 'income')  systemBalance += t.amount;
      if (t.type === 'expense') systemBalance -= t.amount;
    });

    // Filtrar transações do mês selecionado
    const monthlyTx = allTransactions.filter(t => t.date >= start && t.date <= end);
    const totalIncome  = monthlyTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = monthlyTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const monthResult  = totalIncome - totalExpense; // positivo = sobrou, negativo = gastou mais

    // Buscar (ou criar) perfil financeiro
    const profile = await prisma.financialProfile.upsert({
      where:  { userId },
      update: {},
      create: { userId },
    });

    const monthlyIncome    = profile?.monthlyIncome || 0;
    const savingsPercent   = profile?.recommendedSavingsPercent || 20;
    const spendingLimit    = profile?.recommendedSpendingLimit || monthlyIncome * 0.8;
    const savedAmount      = profile?.savedAmount || 0;
    const savingsGoal      = profile?.savingsGoal || 0;
    const emergencyGoal    = profile?.emergencyReserveGoal || 0;
    const suggestedSavings = (monthlyIncome * savingsPercent) / 100;
    const freeToSpend      = Math.max(0, spendingLimit - totalExpense);

    // ── Histórico dos últimos 6 meses (para comparação) ─────────
    const history = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(year, month - 1 - i, 1);
      const hStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const hEnd   = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const hTx    = allTransactions.filter(t => t.date >= hStart && t.date <= hEnd);
      const hIncome  = hTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const hExpense = hTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      history.push({
        label: d.toLocaleString('pt-BR', { month: 'short', year: '2-digit' }),
        month: d.getMonth() + 1,
        year: d.getFullYear(),
        income: hIncome,
        expense: hExpense,
        result: hIncome - hExpense,
      });
    }

    // ── Alertas inteligentes ────────────────────────────────────
    const alerts = [];
    if (totalExpense > spendingLimit && spendingLimit > 0) {
      alerts.push({ type: 'danger', message: '⚠️ Você está gastando acima do recomendado este mês!' });
    } else if (totalExpense > spendingLimit * 0.85 && spendingLimit > 0) {
      alerts.push({ type: 'warning', message: '📊 Atenção: você já usou mais de 85% do limite. Cuidado com despesas variáveis!' });
    }

    if (emergencyGoal > 0) {
      if (savedAmount < emergencyGoal * 0.5) {
        alerts.push({ type: 'warning', message: '🏦 Sua reserva de emergência está abaixo da metade da meta.' });
      } else if (savedAmount >= emergencyGoal) {
        if (monthResult > suggestedSavings) {
          alerts.push({ type: 'success', message: '📈 Sua reserva de emergência está feita! Há margem para investir.' });
        }
      } else {
        if (monthResult > suggestedSavings) {
          alerts.push({ type: 'success', message: '💰 Boa hora para guardar mais e atingir sua reserva!' });
        }
      }
    } else if (monthResult > suggestedSavings) {
      alerts.push({ type: 'success', message: '💰 Boa hora para guardar! Você tem sobra este mês.' });
    }

    if (alerts.length === 0) {
      alerts.push({ type: 'success', message: '✅ Seu caixa está saudável. Continue assim!' });
    }

    // ── Status do mês ───────────────────────────────────────────
    let status = 'seguro';
    if (totalExpense > spendingLimit && spendingLimit > 0)              status = 'risco';
    else if (totalExpense > spendingLimit * 0.85 && spendingLimit > 0) status = 'atencao';
    else if (savedAmount >= emergencyGoal && monthResult > suggestedSavings && emergencyGoal > 0) status = 'investir';
    else if (monthResult > suggestedSavings)                            status = 'otimo';

    return res.status(200).json({
      period: { month, year },
      totalIncome,
      totalExpense,
      monthResult,
      systemBalance,       // saldo acumulado de tudo no sistema (não é o saldo real do banco)
      suggestedSavings,
      savedAmount,
      freeToSpend,
      spendingLimit,
      savingsPercent,
      status,
      alerts,
    });
  } catch (error) {
    console.error('Erro ao calcular dashboard:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
