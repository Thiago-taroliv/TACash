import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────
// BUSCAR PERFIL FINANCEIRO
// ─────────────────────────────────────────
export async function getProfile(req, res) {
  try {
    // Usa upsert: se o perfil não existir, cria um vazio automaticamente
    const profile = await prisma.financialProfile.upsert({
      where:  { userId: req.userId },
      update: {},                        // não altera nada ao buscar
      create: { userId: req.userId },    // cria um perfil vazio se não existir
    });

    return res.status(200).json({ profile });
  } catch (error) {
    console.error('Erro ao buscar perfil:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// ATUALIZAR PERFIL FINANCEIRO
// ─────────────────────────────────────────
export async function updateProfile(req, res) {
  try {
    const {
      monthlyIncome,
      fixedExpenses,
      variableExpenses,
      savedAmount,
      savingsGoal,
      recommendedSavingsPercent,
      emergencyReserveGoal,
    } = req.body;

    const savingsPercent = parseFloat(recommendedSavingsPercent) || 20;
    const income = parseFloat(monthlyIncome) || 0;
    const recommendedSpendingLimit = parseFloat((income - (income * savingsPercent) / 100).toFixed(2));

    const data = {
      monthlyIncome:             income,
      fixedExpenses:             parseFloat(fixedExpenses)   || 0,
      variableExpenses:          parseFloat(variableExpenses) || 0,
      savedAmount:               parseFloat(savedAmount)     || 0,
      savingsGoal:               parseFloat(savingsGoal)     || 0,
      recommendedSavingsPercent: savingsPercent,
      recommendedSpendingLimit,
      emergencyReserveGoal:      parseFloat(emergencyReserveGoal) || 0,
    };

    // Usa upsert: se o perfil não existir, cria com os dados; se existir, atualiza
    const profile = await prisma.financialProfile.upsert({
      where:  { userId: req.userId },
      update: data,
      create: { userId: req.userId, ...data },
    });

    return res.status(200).json({ message: 'Perfil atualizado com sucesso!', profile });
  } catch (error) {
    console.error('Erro ao atualizar perfil:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
