import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────
// ANÁLISE POR CATEGORIA — mês atual vs mês anterior
// ─────────────────────────────────────────────────────────────
export async function getCategoryAnalysis(req, res) {
  try {
    const userId = req.userId;
    const now    = new Date();
    const month  = parseInt(req.query.month) || (now.getMonth() + 1);
    const year   = parseInt(req.query.year)  || now.getFullYear();

    const curStart = new Date(year, month - 1, 1);
    const curEnd   = new Date(year, month, 0, 23, 59, 59);

    const prevDate  = new Date(year, month - 2, 1);
    const prevStart = new Date(prevDate.getFullYear(), prevDate.getMonth(), 1);
    const prevEnd   = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0, 23, 59, 59);

    const [curTx, prevTx, profile] = await Promise.all([
      prisma.transaction.findMany({ where: { userId, date: { gte: curStart, lte: curEnd } } }),
      prisma.transaction.findMany({ where: { userId, date: { gte: prevStart, lte: prevEnd } } }),
      prisma.financialProfile.findUnique({ where: { userId } }),
    ]);

    const income = profile?.monthlyIncome || 0;

    function groupByCategory(txs) {
      const map = {};
      txs.filter(t => t.type === 'expense').forEach(t => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
      return map;
    }

    const curGroups  = groupByCategory(curTx);
    const prevGroups = groupByCategory(prevTx);

    // Unir todas as categorias
    const allCategories = [...new Set([...Object.keys(curGroups), ...Object.keys(prevGroups)])];

    const categories = allCategories
      .map(cat => ({
        category:    cat,
        current:     curGroups[cat]  || 0,
        previous:    prevGroups[cat] || 0,
        pctOfIncome: income > 0 ? parseFloat(((curGroups[cat] || 0) / income * 100).toFixed(1)) : 0,
        delta:       (curGroups[cat] || 0) - (prevGroups[cat] || 0),
      }))
      .sort((a, b) => b.current - a.current);

    const totalCurrent  = curTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalPrevious = prevTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    return res.status(200).json({
      period: { month, year },
      categories,
      totalCurrent,
      totalPrevious,
      income,
    });
  } catch (error) {
    console.error('Erro na análise por categoria:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────────────────────────
// ALERTAS PREDITIVOS — baseados na média histórica (últimos 3 meses)
// ─────────────────────────────────────────────────────────────
export async function getPredictiveAlerts(req, res) {
  try {
    const userId = req.userId;
    const now    = new Date();
    const today  = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft    = daysInMonth - today;

    // Mês atual
    const curStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const curEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const curTx    = await prisma.transaction.findMany({
      where: { userId, date: { gte: curStart, lte: curEnd }, type: 'expense' },
    });

    // Últimos 3 meses históricos
    const historyStart = new Date(now.getFullYear(), now.getMonth() - 3, 1);
    const historyEnd   = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const histTx       = await prisma.transaction.findMany({
      where: { userId, date: { gte: historyStart, lte: historyEnd }, type: 'expense' },
    });

    // Agrupar histórico por categoria (média mensal)
    const histByCategory = {};
    histTx.forEach(t => {
      if (!histByCategory[t.category]) histByCategory[t.category] = { total: 0, months: new Set() };
      histByCategory[t.category].total += t.amount;
      histByCategory[t.category].months.add(`${new Date(t.date).getFullYear()}-${new Date(t.date).getMonth()}`);
    });

    // Gasto atual por categoria
    const curByCategory = {};
    curTx.forEach(t => {
      curByCategory[t.category] = (curByCategory[t.category] || 0) + t.amount;
    });

    const alerts = [];

    for (const [cat, data] of Object.entries(histByCategory)) {
      const monthsWithData = data.months.size || 1;
      const avgMonthly     = data.total / monthsWithData;
      const spentNow       = curByCategory[cat] || 0;

      // Ritmo projetado: se já gastou X em Y dias, projeto para fim do mês
      const projected = today > 0 ? (spentNow / today) * daysInMonth : spentNow;

      if (projected > avgMonthly * 1.15 && spentNow > 50) {
        // Projeta ultrapassar média em mais de 15%
        alerts.push({
          type:     'warning',
          category: cat,
          message:  `${cat}: sua média dos últimos ${monthsWithData} ${monthsWithData === 1 ? 'mês' : 'meses'} é R$ ${avgMonthly.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Você já gastou R$ ${spentNow.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} e ainda ${daysLeft === 0 ? 'é o último dia' : `faltam ${daysLeft} dias`}.`,
          avgMonthly:  parseFloat(avgMonthly.toFixed(2)),
          spentNow,
          projected:   parseFloat(projected.toFixed(2)),
          daysLeft,
        });
      } else if (spentNow > avgMonthly * 0.8 && avgMonthly > 100) {
        // Já passou 80% da média — aviso leve
        alerts.push({
          type:     'info',
          category: cat,
          message:  `${cat}: você já usou ${Math.round((spentNow / avgMonthly) * 100)}% da sua média mensal (R$ ${avgMonthly.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}).`,
          avgMonthly:  parseFloat(avgMonthly.toFixed(2)),
          spentNow,
          projected:   parseFloat(projected.toFixed(2)),
          daysLeft,
        });
      }
    }

    return res.status(200).json({
      alerts,
      today,
      daysLeft,
      daysInMonth,
    });
  } catch (error) {
    console.error('Erro nos alertas preditivos:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
