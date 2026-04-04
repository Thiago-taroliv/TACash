import { Router } from 'express';
import {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteAllTransactions,
  deleteTransaction,
  importCsv,
} from '../controllers/transaction.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// Todas as rotas de transação exigem login (authenticate)
router.use(authenticate);

router.post('/', createTransaction);          // Criar transação manual
router.get('/', getTransactions);             // Listar transações
router.put('/:id', updateTransaction);        // Atualizar transação
router.delete('/all', deleteAllTransactions); // Limpar TODAS as transações
router.delete('/:id', deleteTransaction);     // Deletar transação
router.post('/import-csv', importCsv);        // Importar CSV

export default router;
