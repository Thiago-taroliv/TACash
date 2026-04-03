import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profile.controller.js';
import { getDashboard } from '../controllers/dashboard.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/profile', getProfile);       // Buscar perfil financeiro
router.put('/profile', updateProfile);    // Atualizar perfil financeiro
router.get('/dashboard', getDashboard);   // Dados processados da dashboard

export default router;
