import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────
// LISTAR METAS
// ─────────────────────────────────────────
export async function getGoals(req, res) {
  try {
    const goals = await prisma.goal.findMany({
      where: { userId: req.userId },
      orderBy: { deadline: 'asc' },
    });

    const now = new Date();

    const enriched = goals.map(g => {
      const monthsLeft = Math.max(
        1,
        Math.ceil(
          (new Date(g.deadline) - now) / (1000 * 60 * 60 * 24 * 30.44)
        )
      );
      const remaining      = Math.max(0, g.targetAmount - g.savedAmount);
      const monthlyNeeded  = parseFloat((remaining / monthsLeft).toFixed(2));
      const progressPct    = Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100));
      const daysLeft       = Math.ceil((new Date(g.deadline) - now) / (1000 * 60 * 60 * 24));

      return { ...g, monthsLeft, monthlyNeeded, progressPct, daysLeft, remaining };
    });

    return res.status(200).json({ goals: enriched });
  } catch (error) {
    console.error('Erro ao listar metas:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// CRIAR META
// ─────────────────────────────────────────
export async function createGoal(req, res) {
  try {
    const { name, targetAmount, deadline, emoji, savedAmount } = req.body;

    if (!name || !targetAmount || !deadline) {
      return res.status(400).json({ error: 'Nome, valor alvo e prazo são obrigatórios.' });
    }

    const goal = await prisma.goal.create({
      data: {
        userId:       req.userId,
        name,
        targetAmount: parseFloat(targetAmount),
        savedAmount:  parseFloat(savedAmount || 0),
        deadline:     new Date(deadline),
        emoji:        emoji || '🎯',
      },
    });

    return res.status(201).json({ goal });
  } catch (error) {
    console.error('Erro ao criar meta:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// DEPOSITAR / ATUALIZAR META
// ─────────────────────────────────────────
export async function updateGoal(req, res) {
  try {
    const { id } = req.params;
    const { deposit, savedAmount, name, targetAmount, deadline, emoji, completed } = req.body;

    const existing = await prisma.goal.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Meta não encontrada.' });
    }

    let newSaved = existing.savedAmount;
    if (deposit) newSaved = Math.min(existing.targetAmount, newSaved + parseFloat(deposit));
    if (savedAmount !== undefined) newSaved = parseFloat(savedAmount);

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        name:         name         ?? existing.name,
        targetAmount: targetAmount  ? parseFloat(targetAmount) : existing.targetAmount,
        savedAmount:  newSaved,
        deadline:     deadline      ? new Date(deadline)       : existing.deadline,
        emoji:        emoji         ?? existing.emoji,
        completed:    completed     !== undefined ? completed  : newSaved >= existing.targetAmount,
      },
    });

    return res.status(200).json({ goal });
  } catch (error) {
    console.error('Erro ao atualizar meta:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// DELETAR META
// ─────────────────────────────────────────
export async function deleteGoal(req, res) {
  try {
    const { id } = req.params;
    const existing = await prisma.goal.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Meta não encontrada.' });
    }
    await prisma.goal.delete({ where: { id } });
    return res.status(200).json({ message: 'Meta removida.' });
  } catch (error) {
    console.error('Erro ao deletar meta:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
