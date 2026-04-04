import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes.js';
import transactionRoutes from './routes/transaction.routes.js';
import financeRoutes from './routes/finance.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3333;

// Middlewares
app.use(cors());
app.use(express.json());

// Rotas
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/finance', financeRoutes);

// Rota de saúde do servidor
app.get('/', (req, res) => {
  res.json({ message: '🚀 TACash API funcionando!', version: '1.0.0' });
});

// Apenas inicia o servidor se não estiver rodando no Vercel (onde process.env.VERCEL é injetado automaticamente)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`✅ Servidor rodando na porta ${PORT}`);
  });
}

export default app;
