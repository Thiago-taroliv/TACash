import { Router } from 'express';
import { 
  register, login, 
  forgotPassword, resetPassword, 
  verifyPin 
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

// POST /api/auth/register -> Criar nova conta
router.post('/register', register);

// POST /api/auth/login -> Fazer login
router.post('/login', login);

// POST /api/auth/forgot-password -> Recuperar senha
router.post('/forgot-password', forgotPassword);

// POST /api/auth/reset-password -> Redefinir senha com token
router.post('/reset-password', resetPassword);

// POST /api/auth/verify-pin -> Verificar PIN periódico
router.post('/verify-pin', authenticate, verifyPin);

export default router;
