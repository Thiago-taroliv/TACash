import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────────────
// CONSELHEIRO DE COMPRAS — Analisa se o usuário pode fazer uma compra
// Métricas usadas: Regra 50/30/20, Reserva de Emergência, Fluxo de Caixa
// ─────────────────────────────────────────────────────────────────────
export async function analyzePurchase(req, res) {
  try {
    const userId = req.userId;
    const { purchaseValue, installments = 1, description = 'esta compra' } = req.body;

    const value = parseFloat(purchaseValue);
    const parcelas = parseInt(installments) || 1;

    if (!value || value <= 0) {
      return res.status(400).json({ error: 'Informe um valor válido para a compra.' });
    }

    // Buscar perfil financeiro
    const profile = await prisma.financialProfile.findUnique({ where: { userId } });
    const income         = profile?.monthlyIncome || 0;
    const savedAmount    = profile?.savedAmount || 0;
    const emergencyGoal  = profile?.emergencyReserveGoal || 0;
    const savingsPercent = profile?.recommendedSavingsPercent || 20;
    const spendingLimit  = profile?.recommendedSpendingLimit || income * 0.8;

    // Buscar contas fixas ativas
    const fixedExpenses = await prisma.fixedExpense.findMany({
      where: { userId, active: true },
    });
    const totalFixed = fixedExpenses.reduce((s, e) => s + e.amount, 0);

    // Buscar transações do mês atual
    const now   = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const monthTx = await prisma.transaction.findMany({
      where: { userId, date: { gte: start, lte: end } },
    });
    const spentThisMonth = monthTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    // ── Métricas da Regra 50/30/20 ──────────────────────────────
    const limit50 = income * 0.50; // necessidades
    const limit30 = income * 0.30; // desejos
    const limit20 = income * 0.20; // poupança/reserva

    const monthlyInstallment = value / parcelas;

    // Quanto ainda cabe nos 30% este mês
    const spentOnWants       = Math.max(0, spentThisMonth - totalFixed);
    const remainingWantsBudget = Math.max(0, limit30 - spentOnWants);

    // ── Verificações ──────────────────────────────────────────────
    const checks = {
      // 1. Cabe no orçamento de desejos deste mês?
      fitsInWantsBudget: monthlyInstallment <= remainingWantsBudget,
      // 2. Reserva de emergência está OK? (pelo menos 50% da meta)
      emergencyFundOk: emergencyGoal <= 0 || savedAmount >= emergencyGoal * 0.5,
      // 3. Não vai usar reserva de emergência?
      notDrainingReserve: value <= (income - totalFixed - spentThisMonth),
      // 4. Limite mensal não estoura?
      fitsInMonthlyLimit: (spentThisMonth + monthlyInstallment) <= spendingLimit,
    };

    const passedChecks = Object.values(checks).filter(Boolean).length;
    const totalChecks  = Object.keys(checks).length;

    // ── Decisão ──────────────────────────────────────────────────
    let decision, icon;
    if (passedChecks === totalChecks) {
      decision = 'sim';        icon = '✅';
    } else if (passedChecks >= 2) {
      decision = 'cautela';    icon = '⚠️';
    } else {
      decision = 'nao';        icon = '❌';
    }

    // ── Texto explicativo personalizado ───────────────────────────
    const fmtBRL = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    let explanation = '';
    const compra = description || 'esta compra';

    if (decision === 'sim') {
      explanation = `Boa notícia! Com base na sua renda de ${fmtBRL(income)}, você tem ${fmtBRL(remainingWantsBudget)} disponíveis no seu orçamento de desejos (30% da renda) este mês. ${compra.charAt(0).toUpperCase() + compra.slice(1)} cabe no seu planejamento sem comprometer contas essenciais ou sua reserva de emergência.${parcelas > 1 ? ` A parcela de ${fmtBRL(monthlyInstallment)}/mês é viável para o seu fluxo de caixa.` : ''} Você pode fazer essa compra com tranquilidade! 🎉`;
    } else if (decision === 'cautela') {
      const problems = [];
      if (!checks.fitsInWantsBudget)
        problems.push(`o valor ultrapassa os ${fmtBRL(remainingWantsBudget)} ainda disponíveis no seu limite de desejos deste mês`);
      if (!checks.emergencyFundOk)
        problems.push(`sua reserva de emergência está abaixo de 50% da meta (${fmtBRL(savedAmount)} de ${fmtBRL(emergencyGoal)})`);
      if (!checks.fitsInMonthlyLimit)
        problems.push(`seus gastos totais do mês ultrapassariam o limite recomendado de ${fmtBRL(spendingLimit)}`);
      explanation = `É possível, mas com cautela. ${problems.join(' e ').charAt(0).toUpperCase() + problems.join(' e ').slice(1)}. Avalie se ${compra} é uma necessidade real agora ou se pode esperar mais um mês para comprar com mais segurança.`;
    } else {
      const problems = [];
      if (!checks.fitsInWantsBudget)
        problems.push(`seu orçamento de desejos este mês já está em ${fmtBRL(spentOnWants)} de ${fmtBRL(limit30)} (limite 30% da renda)`);
      if (!checks.emergencyFundOk)
        problems.push(`sua reserva de emergência está baixa (${fmtBRL(savedAmount)} de ${fmtBRL(emergencyGoal)} — recomendado ao menos 50%)`);
      if (!checks.fitsInMonthlyLimit)
        problems.push(`o gasto total do mês ultrapassaria ${fmtBRL(spendingLimit)}`);
      explanation = `Não é o momento ideal para ${compra}. ${problems.join('; ').charAt(0).toUpperCase() + problems.join('; ').slice(1)}. Para evitar dívidas ou comprometer sua saúde financeira, sugerimos adiar essa compra e reservar ${fmtBRL(Math.ceil(value / 3))} por mês durante 3 meses para comprá-la à vista com segurança.`;
    }

    return res.status(200).json({
      decision,
      icon,
      explanation,
      metrics: {
        monthlyIncome:         income,
        spendingLimit,
        spentThisMonth,
        totalFixed,
        remainingWantsBudget,
        monthlyInstallment,
        savedAmount,
        emergencyGoal,
        limit30,
        checks,
      },
    });
  } catch (error) {
    console.error('Erro no conselheiro:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
