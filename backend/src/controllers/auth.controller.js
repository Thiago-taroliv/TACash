import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import prisma from '../lib/prisma.js';

// ───────────────────────────────────────────────
// REGISTRO DE NOVO USUÁRIO
// ───────────────────────────────────────────────
export async function register(req, res) {
  try {
    const { name, email, password, pin } = req.body;

    // 1. Validação básica dos campos
    if (!name || !email || !password || !pin) {
      return res.status(400).json({ error: 'Nome, email, senha e PIN são obrigatórios.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });
    }
    
    if (pin.length !== 6 || isNaN(pin)) {
      return res.status(400).json({ error: 'O código PIN de segurança deve ter 6 dígitos exatos de números.' });
    }

    // 2. Verificar se o email já está cadastrado
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: 'Esse email já está em uso.' });
    }

    // 3. Criar o hash da senha e do PIN
    const passwordHash = await bcrypt.hash(password, 10);
    const systemPinHash = await bcrypt.hash(pin, 10);

    // 4. Salvar o novo usuário no banco
    const user = await prisma.user.create({
      data: { name, email, passwordHash, systemPinHash, lastPinVerified: new Date() },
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

    // 4. O Sistema de PIN Whatsapp vai ser gerenciado silenciosamente no Frontend.
    // Basta nós passarmos se o PIN está habilitado e qual a data da última verificação real
    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Login realizado com sucesso!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        hasPin: !!user.systemPinHash,
        lastPinVerified: user.lastPinVerified
      },
    });
  } catch (error) {
    console.error('Erro no login:', error);
    return res.status(500).json({ error: 'Erro interno no servidor.' });
  }
}

// ───────────────────────────────────────────────
// ESQUECI A SENHA
// ───────────────────────────────────────────────
export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email é obrigatório.' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      // Retornar OK por segurança contra brute force de enumeração de e-mails
      return res.status(200).json({ message: 'Se o email existir, um link de recuperação foi enviado.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetPasswordExpires = new Date(Date.now() + 3600000); // +1 hora

    await prisma.user.update({
      where: { id: user.id },
      data: { resetPasswordToken: resetToken, resetPasswordExpires },
    });

    // Simular o envio de e-mail via Ethereal (falso local para testes)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });

    const resetUrl = `http://localhost:5173/reset-password?token=${resetToken}`;
    
    const info = await transporter.sendMail({
      from: '"TACash Security" <security@tacash.app>',
      to: user.email,
      subject: 'Recuperação de Senha - TACash',
      text: `Você solicitou a recuperação de senha. Acesse o link para redefinir: ${resetUrl}`,
      html: `<p>Você solicitou a recuperação de senha. Clique no link baixo para redefinir:</p><a href="${resetUrl}">${resetUrl}</a><p>Se você não solicitou, ignore este e-mail.</p>`,
    });

    console.log(`\n===========================================`);
    console.log(`📧 E-MAIL DE RECUPERAÇÃO ENVIADO!`);
    console.log(`🔗 Link falso: ${nodemailer.getTestMessageUrl(info)}`);
    console.log(`🔑 Token bruto: ${resetToken}`);
    console.log(`===========================================\n`);

    return res.status(200).json({ message: 'Se o email existir, um link de recuperação foi enviado.' });
  } catch (err) {
    console.error('Erro forgotPassword:', err);
    return res.status(500).json({ error: 'Erro no servidor interno.' });
  }
}

// ───────────────────────────────────────────────
// RESETAR A SENHA
// ───────────────────────────────────────────────
export async function resetPassword(req, res) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ error: 'Token e nova senha são obrigatórios.' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'A senha deve ter pelo menos 6 caracteres.' });

    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: token,
        resetPasswordExpires: { gt: new Date() } // maior que agora
      }
    });

    if (!user) return res.status(400).json({ error: 'Token inválido ou expirado.' });

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null
      }
    });

    return res.status(200).json({ message: 'Senha alterada com sucesso! Faça login.' });
  } catch (err) {
    console.error('Erro resetPassword:', err);
    return res.status(500).json({ error: 'Erro no servidor interno.' });
  }
}

// ───────────────────────────────────────────────
// VERIFICAR PIN (Desbloquear Overlays)
// ───────────────────────────────────────────────
export async function verifyPin(req, res) {
  try {
    const userId = req.userId;
    const { pin } = req.body;

    if (!pin) return res.status(400).json({ error: 'O PIN é obrigatório.' });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.systemPinHash) {
      return res.status(400).json({ error: 'Nenhum PIN foi configurado para este usuário.' });
    }

    // Compara o PIN digitado com o PIN Hasheado da conta
    const isValid = await bcrypt.compare(pin, user.systemPinHash);
    
    if (!isValid) return res.status(401).json({ error: 'PIN Incorreto.' });

    // Ok! Passou. Renovar Data da Última Verificação
    await prisma.user.update({
      where: { id: userId },
      data: { lastPinVerified: new Date() }
    });

    return res.status(200).json({ message: 'Acesso Liberado!' });
  } catch (err) {
    console.error('Erro verifyPin:', err);
    return res.status(500).json({ error: 'Erro de servidor.' });
  }
}

