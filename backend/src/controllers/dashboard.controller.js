import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────
// DASHBOARD — Dados calculados para exibição no painel inicial
// ─────────────────────────────────────────────────────────────
export async function getDashboard(req, res) {
  try {
    const userId = req.userId;

    // Pegar as transações do mês atual
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const transactions = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
    });

    // Calcular totais
    const totalIncome  = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const balance      = totalIncome - totalExpense;

    // Buscar (ou criar) perfil financeiro — nunca falha por falta de perfil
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

    // ── Gerar alertas inteligentes ──────────────────────────────
    const alerts = [];

    if (totalExpense > spendingLimit && spendingLimit > 0) {
      alerts.push({ type: 'danger', message: '⚠️ Você está gastando acima do recomendado este mês!' });
    } else if (totalExpense > spendingLimit * 0.85 && spendingLimit > 0) {
      alerts.push({ type: 'warning', message: '📊 Atenção: você já usou mais de 85% do seu limite de gastos.' });
    }

    if (balance > suggestedSavings) {
      alerts.push({ type: 'success', message: '💰 Boa hora para guardar! Você tem sobra este mês.' });
    }

    if (savedAmount < emergencyGoal * 0.5 && emergencyGoal > 0) {
      alerts.push({ type: 'warning', message: '🏦 Sua reserva de emergência está abaixo da metade da meta.' });
    }

    if (alerts.length === 0) {
      alerts.push({ type: 'success', message: '✅ Seu caixa está saudável. Continue assim!' });
    }

    // ── Classificação da situação financeira ────────────────────
    let status = 'seguro';
    if (totalExpense > spendingLimit && spendingLimit > 0) status = 'risco';
    else if (totalExpense > spendingLimit * 0.85 && spendingLimit > 0) status = 'atencao';
    else if (balance > suggestedSavings) status = 'otimo';

    return res.status(200).json({
      period: { month: now.getMonth() + 1, year: now.getFullYear() },
      totalIncome,
      totalExpense,
      balance,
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
