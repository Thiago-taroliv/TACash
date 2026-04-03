import { Router } from 'express';
import { register, login } from '../controllers/auth.controller.js';

const router = Router();

// POST /api/auth/register -> Criar nova conta
router.post('/register', register);

// POST /api/auth/login -> Fazer login
router.post('/login', login);

export default router;
