import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';

// ───────────────────────────────────────────────
// REGISTRO DE NOVO USUÁRIO
// ───────────────────────────────────────────────
export async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    // 1. Validação básica dos campos
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nome, email e senha são obrigatórios.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    // 2. Verificar se o email já está cadastrado
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Esse email já está em uso.' });
    }

    // 3. Criar o hash da senha (nunca salvamos a senha em texto puro!)
    const passwordHash = await bcrypt.hash(password, 10);

    // 4. Salvar o novo usuário no banco
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
    });

    // 5. Também criar um perfil financeiro vazio para o usuário
    await prisma.financialProfile.create({
      data: { userId: user.id },
    });

    return res.status(201).json({
      message: 'Conta criada com sucesso!',
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    console.error('Erro no registro:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ───────────────────────────────────────────────
// LOGIN
// ───────────────────────────────────────────────
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    // 1. Validação básica
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    // 2. Buscar o usuário pelo email
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Mensagem genérica por segurança (não revelamos se o email existe ou não)
      return res.status(401).json({ error: 'Email ou senha incorretos.' });
    }

    // 3. Comparar a senha enviada com o hash salvo
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Email ou senha incorretos.' });
    }

    // 4. Gerar o Token JWT (o "ingresso" que comprovará o login nas próximas requisições)
    const token = jwt.sign(
      { userId: user.id },                      // dados dentro do token
      process.env.JWT_SECRET,                   // chave secreta do .env
      { expiresIn: '7d' }                       // token expira em 7 dias
    );

    return res.status(200).json({
      message: 'Login realizado com sucesso!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        twoFactorEnabled: user.twoFactorEnabled,
      },
    });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}
