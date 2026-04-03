import jwt from 'jsonwebtoken';

// Este middleware protege rotas que exigem login.
// Ele vai ler o token do cabeçalho da requisição e verificar se é válido.
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  // O token vem no formato: "Bearer <token>"
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    // Verifica e decodifica o token usando a chave secreta
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Salva o ID do usuário logado na requisição para usar nas próximas funções
    req.userId = payload.userId;

    next(); // Continua para a próxima função (a rota de verdade)
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido ou expirado. Faça login novamente.' });
  }
}
