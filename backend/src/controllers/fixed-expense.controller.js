import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────
// LISTAR contas fixas do usuário
// ─────────────────────────────────────────────────────────────
export async function getFixedExpenses(req, res) {
  try {
    const expenses = await prisma.fixedExpense.findMany({
      where: { userId: req.userId },
      orderBy: { dueDay: 'asc' },
    });
    return res.status(200).json({ expenses });
  } catch (error) {
    console.error('Erro ao listar contas fixas:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────────────────────────
// CRIAR conta fixa
// ─────────────────────────────────────────────────────────────
export async function createFixedExpense(req, res) {
  try {
    const { name, amount, dueDay, category } = req.body;

    if (!name || !amount || !dueDay) {
      return res.status(400).json({ error: 'Nome, valor e dia de vencimento são obrigatórios.' });
    }

    const expense = await prisma.fixedExpense.create({
      data: {
        userId: req.userId,
        name,
        amount: parseFloat(amount),
        dueDay: parseInt(dueDay),
        category: category || 'Outros',
      },
    });

    return res.status(201).json({ expense });
  } catch (error) {
    console.error('Erro ao criar conta fixa:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────────────────────────
// ATUALIZAR conta fixa
// ─────────────────────────────────────────────────────────────
export async function updateFixedExpense(req, res) {
  try {
    const { id } = req.params;
    const { name, amount, dueDay, category, active } = req.body;

    const existing = await prisma.fixedExpense.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Conta fixa não encontrada.' });
    }

    const expense = await prisma.fixedExpense.update({
      where: { id },
      data: {
        name:     name     ?? existing.name,
        amount:   amount   ? parseFloat(amount)  : existing.amount,
        dueDay:   dueDay   ? parseInt(dueDay)    : existing.dueDay,
        category: category ?? existing.category,
        active:   active   !== undefined ? active : existing.active,
      },
    });

    return res.status(200).json({ expense });
  } catch (error) {
    console.error('Erro ao atualizar conta fixa:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────────────────────────
// DELETAR conta fixa
// ─────────────────────────────────────────────────────────────
export async function deleteFixedExpense(req, res) {
  try {
    const { id } = req.params;

    const existing = await prisma.fixedExpense.findUnique({ where: { id } });
    if (!existing || existing.userId !== req.userId) {
      return res.status(404).json({ error: 'Conta fixa não encontrada.' });
    }

    await prisma.fixedExpense.delete({ where: { id } });
    return res.status(200).json({ message: 'Conta fixa removida.' });
  } catch (error) {
    console.error('Erro ao deletar conta fixa:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
