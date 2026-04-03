import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────
// CRIAR TRANSAÇÃO MANUAL
// ─────────────────────────────────────────
export async function createTransaction(req, res) {
  try {
    const { title, amount, type, category, date, source } = req.body;
    const userId = req.userId;

    if (!title || !amount || !type || !category) {
      return res.status(400).json({ error: 'Título, valor, tipo e categoria são obrigatórios.' });
    }

    if (!['income', 'expense'].includes(type)) {
      return res.status(400).json({ error: 'Tipo deve ser "income" (entrada) ou "expense" (saída).' });
    }

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        title,
        amount: parseFloat(amount),
        type,
        category,
        source: source || 'manual',
        date: date ? new Date(date) : new Date(),
      },
    });

    return res.status(201).json({ message: 'Transação criada com sucesso!', transaction });
  } catch (error) {
    console.error('Erro ao criar transação:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// LISTAR TRANSAÇÕES (com filtros opcionais)
// ─────────────────────────────────────────
export async function getTransactions(req, res) {
  try {
    const userId = req.userId;
    const { type, category, month, year } = req.query;

    // Monta o filtro dinamicamente com base nos parâmetros recebidos
    const where = { userId };
    if (type) where.type = type;
    if (category) where.category = category;
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end   = new Date(year, month, 0, 23, 59, 59);
      where.date  = { gte: start, lte: end };
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    return res.status(200).json({ transactions });
  } catch (error) {
    console.error('Erro ao listar transações:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// DELETAR TRANSAÇÃO
// ─────────────────────────────────────────
export async function deleteTransaction(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const transaction = await prisma.transaction.findUnique({ where: { id } });

    if (!transaction || transaction.userId !== userId) {
      return res.status(404).json({ error: 'Transação não encontrada.' });
    }

    await prisma.transaction.delete({ where: { id } });
    return res.status(200).json({ message: 'Transação removida com sucesso!' });
  } catch (error) {
    console.error('Erro ao deletar transação:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────
// IMPORTAR TRANSAÇÕES VIA CSV
// ─────────────────────────────────────────
export async function importCsv(req, res) {
  try {
    const { rows } = req.body; // Espera array: [{ title, amount, type, category, date }]
    const userId = req.userId;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'Envie um array de transações em "rows".' });
    }

    let imported = 0;
    let skipped  = 0;

    for (const row of rows) {
      const { title, amount, type, category, date } = row;

      // Valida cada linha antes de salvar
      if (!title || !amount || !['income', 'expense'].includes(type)) {
        skipped++;
        continue;
      }

      await prisma.transaction.create({
        data: {
          userId,
          title,
          amount: parseFloat(amount),
          type,
          category: category || 'Outros',
          source: 'csv',
          date: date ? new Date(date) : new Date(),
        },
      });
      imported++;
    }

    // Registra o log de importação
    await prisma.importLog.create({
      data: {
        userId,
        sourceType: 'csv',
        status: 'success',
        message: `${imported} transações importadas, ${skipped} ignoradas.`,
      },
    });

    return res.status(200).json({
      message: `Importação concluída: ${imported} salvas, ${skipped} ignoradas.`,
    });
  } catch (error) {
    console.error('Erro ao importar CSV:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
