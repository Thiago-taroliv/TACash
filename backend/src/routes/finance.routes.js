import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profile.controller.js';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { getFixedExpenses, createFixedExpense, updateFixedExpense, deleteFixedExpense } from '../controllers/fixed-expense.controller.js';
import { analyzePurchase } from '../controllers/advisor.controller.js';
import { getGoals, createGoal, updateGoal, deleteGoal } from '../controllers/goal.controller.js';
import { getCategoryAnalysis, getPredictiveAlerts } from '../controllers/analysis.controller.js';
import { getAccount, updateAccount } from '../controllers/account.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

// Perfil Financeiro
router.get('/profile',    getProfile);
router.put('/profile',    updateProfile);

// Dados da Conta (User)
router.get('/account',    getAccount);
router.put('/account',    updateAccount);

// Dashboard
router.get('/dashboard',  getDashboard);

// Contas fixas
router.get('/fixed-expenses',        getFixedExpenses);
router.post('/fixed-expenses',       createFixedExpense);
router.put('/fixed-expenses/:id',    updateFixedExpense);
router.delete('/fixed-expenses/:id', deleteFixedExpense);

// Conselheiro de compras
router.post('/advisor', analyzePurchase);

// Metas financeiras
router.get('/goals',        getGoals);
router.post('/goals',       createGoal);
router.put('/goals/:id',    updateGoal);
router.delete('/goals/:id', deleteGoal);

// Análises
router.get('/analysis/categories', getCategoryAnalysis);
router.get('/analysis/alerts',     getPredictiveAlerts);

export default router;
