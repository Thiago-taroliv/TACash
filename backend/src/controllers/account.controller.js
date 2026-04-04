import prisma from '../lib/prisma.js';

// ─────────────────────────────────────────────────────────────
// OBTER DADOS DA CONTA
// ─────────────────────────────────────────────────────────────
export async function getAccount(req, res) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    
    if (!user) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }
    
    return res.status(200).json({ account: user });
  } catch (error) {
    console.error('Erro ao buscar conta:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ─────────────────────────────────────────────────────────────
// ATUALIZAR DADOS DA CONTA
// ─────────────────────────────────────────────────────────────
export async function updateAccount(req, res) {
  try {
    const { name, email } = req.body;
    
    // Verificando se já existe outro user com o email
    if (email) {
      const emailExists = await prisma.user.findUnique({ where: { email } });
      if (emailExists && emailExists.id !== req.userId) {
        return res.status(400).json({ error: 'Este e-mail já está em uso.' });
      }
    }

    const updated = await prisma.user.update({
      where: { id: req.userId },
      data: {
        name: name || undefined,
        email: email || undefined,
      },
      select: { id: true, name: true, email: true },
    });

    return res.status(200).json({ account: updated });
  } catch (error) {
    console.error('Erro ao atualizar conta:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
